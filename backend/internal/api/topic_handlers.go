package api

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"

	"forum/backend/internal/model"
)

type newTopic struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

func (s *Server) listTopics(w http.ResponseWriter, r *http.Request) {
	rows, err := s.db.Query(`
		SELECT id, creator_id, name, COALESCE(description, '')
		FROM Topics
		ORDER BY id DESC
	`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not load topics")
		return
	}
	defer rows.Close()

	topics := []model.Topic{}
	for rows.Next() {
		var topic model.Topic
		if err := rows.Scan(
			&topic.ID,
			&topic.Creator_id,
			&topic.Name,
			&topic.Description,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "could not read topic")
			return
		}
		topics = append(topics, topic)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "could not load topics")
		return
	}
	writeJSON(w, http.StatusOK, topics)
}

func (s *Server) createTopic(w http.ResponseWriter, r *http.Request) {
	var input newTopic
	if !decodeJSON(w, r, &input) {
		return
	}
	input.Name = strings.TrimSpace(input.Name)
	input.Description = strings.TrimSpace(input.Description)

	if input.Name == "" {
		writeError(w, http.StatusBadRequest, "topic name is required")
		return
	}

	creatorID := currentUserID(r)

	result, err := s.db.Exec(
		`INSERT INTO Topics (creator_id, name, description) VALUES (?, ?, ?)`,
		creatorID,
		input.Name,
		input.Description,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not create topic")
		return
	}

	topicID, err := result.LastInsertId()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read created topic")
		return
	}

	topic := model.Topic{
		ID:          topicID,
		Creator_id:  creatorID,
		Name:        input.Name,
		Description: input.Description,
	}
	writeJSON(w, http.StatusCreated, topic)
}

func (s *Server) updateTopic(w http.ResponseWriter, r *http.Request) {
	topicID, valid := topicIDFromRequest(w, r)
	if !valid {
		return
	}

	var input newTopic
	if !decodeJSON(w, r, &input) {
		return
	}

	input.Name = strings.TrimSpace(input.Name)
	input.Description = strings.TrimSpace(input.Description)
	if input.Name == "" {
		writeError(w, http.StatusBadRequest, "topic name is required")
		return
	}
	var creatorID int64
	err := s.db.QueryRow(`SELECT creator_id FROM Topics WHERE id = ?`, topicID).Scan(&creatorID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "topic not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read topic")
		return
	}
	if creatorID != currentUserID(r) {
		writeError(w, http.StatusForbidden, "only the topic creator can update this topic")
		return
	}

	_, err = s.db.Exec(
		`UPDATE Topics SET name = ?, description = ? WHERE id = ?`, input.Name, input.Description, topicID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not update topic")
		return
	}

	topic := model.Topic{
		ID:          topicID,
		Creator_id:  creatorID,
		Name:        input.Name,
		Description: input.Description,
	}
	writeJSON(w, http.StatusOK, topic)
}

func (s *Server) deleteTopic(w http.ResponseWriter, r *http.Request) {
	topicID, valid := topicIDFromRequest(w, r)
	if !valid {
		return
	}
	tx, err := s.db.Begin()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not delete topic")
		return
	}
	defer tx.Rollback()

	var creatorID int64
	err = tx.QueryRow(`SELECT creator_id FROM Topics WHERE id = ?`, topicID).Scan(&creatorID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "topic not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read topic")
		return
	}

	userID := currentUserID(r)
	if creatorID != userID {
		writeError(w, http.StatusForbidden, "only the topic creator can delete the topic")
		return
	}

	var hasOtherUserPosts int
	err = tx.QueryRow(
		`SELECT EXISTS(
			SELECT 1
			FROM Topic_post AS tp
			INNER JOIN Posts AS p on p.id = tp.post_id
			WHERE tp.topic_id = ? AND p.creator_id != ?
		)`, topicID, userID).Scan(&hasOtherUserPosts)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not check topic posts")
		return
	}
	if hasOtherUserPosts != 0 {
		writeError(w, http.StatusConflict, "topic contains posts created by another user")
		return
	}
	var causeOrphanPost int
	err = tx.QueryRow(
		`SELECT EXISTS(
			SELECT 1
			FROM Topic_post AS curr_link
			WHERE curr_link.topic_id = ? AND NOT EXISTS (
				SELECT 1
				FROM Topic_post AS other_link
				WHERE other_link.post_id = curr_link.post_id AND other_link.topic_id != ?
			)
		)`, topicID, topicID).Scan(&causeOrphanPost)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not check post topics")
		return
	}
	if causeOrphanPost != 0 {
		writeError(w, http.StatusConflict, "every post must belong to another topic before this topic can be deleted")
		return
	}
	_, err = tx.Exec(`DELETE FROM Topic_post WHERE topic_id = ?`, topicID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not remove topic relationships")
		return
	}

	_, err = tx.Exec(`DELETE FROM Topics WHERE id = ?`, topicID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not delete topic")
		return
	}
	if err := tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "could not save topic deletion")
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
