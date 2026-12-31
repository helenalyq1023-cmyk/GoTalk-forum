package api

import (
	"database/sql"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"forum/backend/internal/model"
)

type CommentResponse struct {
	model.Comment
	Username string `json:"username"`
}

type newComment struct {
	Content string `json:"content"`
}

func commentIDFromRequest(w http.ResponseWriter, r *http.Request) (int64, bool) {
	commentID, err := strconv.ParseInt(r.PathValue("commentId"), 10, 64)
	if err != nil || commentID <= 0 {
		writeError(w, http.StatusBadRequest, "invalid comment ID")
		return 0, false
	}
	return commentID, true
}
func (s *Server) commentPostExists(postID int64) (bool, error) {
	var id int64
	err := s.db.QueryRow(
		`SELECT id FROM Posts WHERE id = ?`, postID,
	).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return true, nil
}
func scanComment(rows *sql.Rows) ([]CommentResponse, error) {
	comments := []CommentResponse{}
	for rows.Next() {
		var comment CommentResponse
		err := rows.Scan(&comment.ID, &comment.PostID, &comment.CreatorID, &comment.Content, &comment.CreatedAt, &comment.Username)
		if err != nil {
			return nil, err
		}
		comments = append(comments, comment)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return comments, nil
}
func (s *Server) findComment(postID, commentID int64) (CommentResponse, error) {
	var comment CommentResponse
	err := s.db.QueryRow(`
		SELECT c.id, c.post_id, c.creator_id, c.content, c.created_at, u.username
		FROM comments as c
		JOIN Users AS u ON u.id = c.creator_id
		WHERE c.post_id = ? AND c.id = ?
	`, postID, commentID).Scan(&comment.ID, &comment.PostID, &comment.CreatorID, &comment.Content, &comment.CreatedAt, &comment.Username)
	return comment, err
}
func (s *Server) listComments(w http.ResponseWriter, r *http.Request) {
	postID, valid := postIDFromRequest(w, r)
	if !valid {
		return
	}
	exists, err := s.commentPostExists(postID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not check post")
		return
	}
	if !exists {
		writeError(w, http.StatusNotFound, "post not found")
		return
	}

	rows, err := s.db.Query(`
		SELECT c.id, c.post_id, c.creator_id, c.content, c.created_at, u.username
		FROM Comments AS c
		INNER JOIN Users AS u ON u.id = c.creator_id
		WHERE c.post_id = ?
		ORDER BY c.created_at ASC, c.id`, postID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not load comments")
		return
	}
	defer rows.Close()

	comments, err := scanComment(rows)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read comments")
		return
	}
	writeJSON(w, http.StatusOK, comments)
}
func (s *Server) createComment(w http.ResponseWriter, r *http.Request) {
	postID, valid := postIDFromRequest(w, r)
	if !valid {
		return
	}
	exists, err := s.commentPostExists(postID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not check post")
		return
	}
	if !exists {
		writeError(w, http.StatusNotFound, "topic not found")
		return
	}

	var input newComment
	if !decodeJSON(w, r, &input) {
		return
	}
	input.Content = strings.TrimSpace(input.Content)
	if input.Content == "" {
		writeError(w, http.StatusBadRequest, "comment content is required")
		return
	}

	result, err := s.db.Exec(`INSERT INTO Comments (post_id, creator_id, content, created_at) VALUES (?, ?, ?, ?)`,
		postID, currentUserID(r), input.Content, time.Now().UTC().Format(time.RFC3339Nano))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not create comment")
		return
	}
	commentID, err := result.LastInsertId()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read created comment")
		return
	}
	comment, err := s.findComment(postID, commentID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not load created comment")
		return
	}
	writeJSON(w, http.StatusCreated, comment)
}
func (s *Server) updateComment(w http.ResponseWriter, r *http.Request) {
	postID, valid := postIDFromRequest(w, r)
	if !valid {
		return
	}
	commentID, valid := commentIDFromRequest(w, r)
	if !valid {
		return
	}

	var input newComment
	if !decodeJSON(w, r, &input) {
		return
	}
	input.Content = strings.TrimSpace(input.Content)
	if input.Content == "" {
		writeError(w, http.StatusBadRequest, "comment content is required")
		return
	}

	var creatorID int64
	err := s.db.QueryRow(`
		SELECT creator_id
		FROM Comments
		WHERE id = ? AND post_id = ?
	`, commentID, postID).Scan(&creatorID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "comment not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read comment")
		return
	}
	if creatorID != currentUserID(r) {
		writeError(w, http.StatusForbidden, "only comment creator can update it")
		return
	}

	result, err := s.db.Exec(`
		UPDATE Comments
		SET content = ?
		WHERE id = ? AND post_id = ? AND creator_id = ?
	`, input.Content, commentID, postID, currentUserID(r))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not update comment")
		return
	}

	affected, err := result.RowsAffected()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not check comment update")
		return
	}
	if affected == 0 {
		writeError(w, http.StatusNotFound, "comment not found")
		return
	}
	comment, err := s.findComment(postID, commentID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not load updated comment")
		return
	}
	writeJSON(w, http.StatusOK, comment)
}
func (s *Server) deleteComment(w http.ResponseWriter, r *http.Request) {
	postID, valid := postIDFromRequest(w, r)
	if !valid {
		return
	}
	commentID, valid := commentIDFromRequest(w, r)
	if !valid {
		return
	}

	var creatorID int64
	err := s.db.QueryRow(`
		SELECT creator_id
		FROM Comments
		WHERE id = ? AND post_id = ?
	`, commentID, postID).Scan(&creatorID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "comment not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read comment")
		return
	}
	if creatorID != currentUserID(r) {
		writeError(w, http.StatusForbidden, "only the comment creator can delete it")
		return
	}

	result, err := s.db.Exec(`
		DELETE FROM Comments
		WHERE id = ? AND post_id = ? AND creator_id = ?
	`, commentID, postID, currentUserID(r))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not delete comment")
		return
	}

	affected, err := result.RowsAffected()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not check comment deleted")
		return
	}
	if affected == 0 {
		writeError(w, http.StatusNotFound, "comment not found")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
