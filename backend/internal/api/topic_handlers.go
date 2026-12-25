package api

import (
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
