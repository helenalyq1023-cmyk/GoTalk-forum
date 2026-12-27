package api

import (
	"database/sql"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"forum/backend/internal/model"
)

type newPost struct {
	Title   string `json:"title"`
	Content string `json:"content"`
}

func topicIDFromRequest(w http.ResponseWriter, r *http.Request) (int64, bool) {
	topicID, err := strconv.ParseInt(r.PathValue("topicId"), 10, 64)
	if err != nil || topicID <= 0 {
		writeError(w, http.StatusBadRequest, "invalid topic ID")
		return 0, false
	}
	return topicID, true
}

func (s *Server) topicExists(topicID int64) (bool, error) {
	var id int64
	err := s.db.QueryRow(
		`SELECT id FROM Topics WHERE id = ?`, topicID,
	).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return true, nil
}

func (s *Server) listPosts(w http.ResponseWriter, r *http.Request) {
	topicID, valid := topicIDFromRequest(w, r)
	if !valid {
		return
	}

	exists, err := s.topicExists(topicID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not check topic")
		return
	}
	if !exists {
		writeError(w, http.StatusNotFound, "topic not found")
		return
	}

	rows, err := s.db.Query(`
		SELECT p.id, p.creator_id, p.title, p.content
		FROM Posts As p
		INNER JOIN Topic_post AS tp ON tp.post_id = p.id
		WHERE tp.topic_id = ?
		ORDER BY p.id DESC
	`, topicID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not load posts")
		return
	}
	defer rows.Close()

	posts := []model.Post{}
	for rows.Next() {
		var post model.Post
		if err := rows.Scan(
			&post.ID,
			&post.CreatorID,
			&post.Title,
			&post.Content,
		); err != nil {
			writeError(w, http.StatusInternalServerError, "could not read post")
			return
		}
		posts = append(posts, post)
	}

	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "could not load posts")
		return
	}
	writeJSON(w, http.StatusOK, posts)
}

func (s *Server) createPost(w http.ResponseWriter, r *http.Request) {
	topicID, valid := topicIDFromRequest(w, r)
	if !valid {
		return
	}

	exists, err := s.topicExists(topicID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not find topic")
		return
	}
	if !exists {
		writeError(w, http.StatusNotFound, "topic not found")
		return
	}

	var input newPost
	if !decodeJSON(w, r, &input) {
		return
	}
	input.Title = strings.TrimSpace(input.Title)
	input.Content = strings.TrimSpace(input.Content)
	if input.Title == "" {
		writeError(w, http.StatusBadRequest, "post title is required")
		return
	}

	creatorID := currentUserID(r)
	tx, err := s.db.Begin()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not create post")
		return
	}
	defer tx.Rollback()
	result, err := tx.Exec(
		`INSERT INTO Posts (creator_id, title, content) VALUES (?, ?, ?)`,
		creatorID, input.Title, input.Content,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not create post")
		return
	}
	postID, err := result.LastInsertId()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read created post")
		return
	}
	_, err = tx.Exec(
		`INSERT INTO Topic_post (post_id, topic_id) VALUES (?, ?)`,
		postID, topicID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not add post to topic")
		return
	}
	if err := tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "could not save post")
		return
	}

	post := model.Post{
		ID:        postID,
		CreatorID: creatorID,
		Title:     input.Title,
		Content:   input.Content,
	}
	writeJSON(w, http.StatusCreated, post)
}
