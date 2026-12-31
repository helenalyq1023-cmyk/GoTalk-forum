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

func postIDFromRequest(w http.ResponseWriter, r *http.Request) (int64, bool) {
	postID, err := strconv.ParseInt(r.PathValue("postId"), 10, 64)
	if err != nil || postID <= 0 {
		writeError(w, http.StatusBadRequest, "invalid post ID")
		return 0, false
	}
	return postID, true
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

func scanPostsWithTopics(rows *sql.Rows) ([]model.Post, error) {
	posts := []model.Post{}
	postInd := map[int64]int{}
	for rows.Next() {
		var post model.Post
		var topic model.Topic
		err := rows.Scan(
			&post.ID,
			&post.CreatorID,
			&post.Username,
			&post.Title,
			&post.Content,
			&topic.ID,
			&topic.Creator_id,
			&topic.Name,
			&topic.Description,
		)
		if err != nil {
			return nil, err
		}
		ind, exists := postInd[post.ID]
		if !exists {
			post.Topics = []model.Topic{}
			posts = append(posts, post)
			ind = len(posts) - 1
			postInd[post.ID] = ind
		}
		posts[ind].Topics = append(posts[ind].Topics, topic)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}
	return posts, nil
}

func (s *Server) findPostWithTopics(postID int64) (model.Post, bool, error) {
	rows, err := s.db.Query(`
		SELECT p.id, p.creator_id, u.username, p.title, p.content,
				t.id, t.creator_id, t.name, COALESCE(t.description, '')
		FROM Posts AS p
		INNER JOIN Users AS u ON u.id = p.creator_id
		INNER JOIN Topic_post AS tp ON tp.post_id = p.id
		INNER JOIN Topics AS t ON t.id = tp.topic_id
		WHERE p.id = ?
		ORDER BY t.name
	`, postID)
	if err != nil {
		return model.Post{}, false, err
	}
	defer rows.Close()

	posts, err := scanPostsWithTopics(rows)
	if err != nil {
		return model.Post{}, false, err
	}
	if len(posts) == 0 {
		return model.Post{}, false, nil
	}
	return posts[0], true, nil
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
		SELECT p.id, p.creator_id, u.username, p.title, p.content,
			t.id, t.creator_id, t.name, COALESCE(t.description, '')
		FROM Posts AS p
		INNER JOIN Users AS u ON u.id = p.creator_id
		INNER JOIN Topic_post AS selected_t ON selected_t.post_id = p.id AND selected_t.topic_id = ?
		INNER JOIN Topic_post AS all_topics ON all_topics.post_id = p.id
		INNER JOIN Topics AS t ON t.id = all_topics.topic_id
		ORDER BY p.id DESC, t.name
	`, topicID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not load posts")
		return
	}
	defer rows.Close()

	posts, err := scanPostsWithTopics(rows)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read posts")
		return
	}
	writeJSON(w, http.StatusOK, posts)
}

func (s *Server) getPost(w http.ResponseWriter, r *http.Request) {
	postID, valid := postIDFromRequest(w, r)
	if !valid {
		return
	}
	post, exists, err := s.findPostWithTopics(postID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not load post")
		return
	}
	if !exists {
		writeError(w, http.StatusNotFound, "post not found")
		return
	}
	writeJSON(w, http.StatusOK, post)
}

func (s *Server) createPost(w http.ResponseWriter, r *http.Request) {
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

	var input newPost
	if !decodeJSON(w, r, &input) { // checks if the request body contains valid JSON and is decoded into input
		return
	}
	input.Title = strings.TrimSpace(input.Title)
	input.Content = strings.TrimSpace(input.Content)
	if input.Title == "" {
		writeError(w, http.StatusBadRequest, "post title is required")
		return
	}

	creatorID := currentUserID(r)
	tx, err := s.db.Begin() // Starts a database transaction
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not create post")
		return
	}
	defer tx.Rollback() // Rollbacks any changes if any of the two transactions (Posts and Topic_post) fail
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

	post, exists, err := s.findPostWithTopics(postID)
	if err != nil || !exists {
		writeError(w, http.StatusInternalServerError, "could not load created post")
		return
	}
	writeJSON(w, http.StatusCreated, post)
}

func (s *Server) updatePost(w http.ResponseWriter, r *http.Request) {
	postID, valid := postIDFromRequest(w, r)
	if !valid {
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

	var creatorID int64
	err := s.db.QueryRow(`SELECT creator_id FROM Posts WHERE id = ?`, postID).Scan(&creatorID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "post not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read post")
		return
	}
	if creatorID != currentUserID(r) {
		writeError(w, http.StatusForbidden, "only the post creator can update this post")
		return
	}

	_, err = s.db.Exec(
		`UPDATE Posts SET title = ?, content = ? WHERE id = ?`,
		input.Title, input.Content, postID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not update post")
		return
	}

	post, exists, err := s.findPostWithTopics(postID)
	if err != nil || !exists {
		writeError(w, http.StatusInternalServerError, "could not load updated post")
		return
	}
	writeJSON(w, http.StatusOK, post)
}

func (s *Server) deletePost(w http.ResponseWriter, r *http.Request) {
	postID, valid := postIDFromRequest(w, r)
	if !valid {
		return
	}

	tx, err := s.db.Begin()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not delete post")
		return
	}
	defer tx.Rollback()

	var creatorID int64
	err = tx.QueryRow(`SELECT creator_id FROM Posts WHERE id = ?`, postID).Scan(&creatorID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "post not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read post")
		return
	}
	if creatorID != currentUserID(r) {
		writeError(w, http.StatusForbidden, "only the post creator can delete this post")
		return
	}

	if _, err = tx.Exec(`DELETE FROM Comments WHERE post_id = ?`, postID); err != nil {
		writeError(w, http.StatusInternalServerError, "could not delete post comments")
		return
	}
	if _, err = tx.Exec(`DELETE FROM Topic_post WHERE post_id = ?`, postID); err != nil {
		writeError(w, http.StatusInternalServerError, "could not remove post topics")
		return
	}
	if _, err = tx.Exec(`DELETE FROM Posts WHERE id = ?`, postID); err != nil {
		writeError(w, http.StatusInternalServerError, "could not delete post")
		return
	}
	if err := tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "could not save post deletion")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (s *Server) addPostTopic(w http.ResponseWriter, r *http.Request) {
	postID, valid := postIDFromRequest(w, r)
	if !valid {
		return
	}
	topicID, valid := topicIDFromRequest(w, r)
	if !valid {
		return
	}

	var creatorID int64
	err := s.db.QueryRow(`SELECT creator_id FROM Posts WHERE id = ?`, postID).Scan(&creatorID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "post not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read post")
		return
	}
	if creatorID != currentUserID(r) {
		writeError(w, http.StatusForbidden, "only the post creator can change its topics")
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

	_, err = s.db.Exec(
		`INSERT OR IGNORE INTO Topic_post (post_id, topic_id) VALUES (?, ?)`,
		postID, topicID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not add topic")
		return
	}

	post, found, err := s.findPostWithTopics(postID)
	if err != nil || !found {
		writeError(w, http.StatusInternalServerError, "could not load updated post")
		return
	}
	writeJSON(w, http.StatusOK, post)
}

func (s *Server) removePostTopic(w http.ResponseWriter, r *http.Request) {
	postID, valid := postIDFromRequest(w, r)
	if !valid {
		return
	}
	topicID, valid := topicIDFromRequest(w, r)
	if !valid {
		return
	}

	tx, err := s.db.Begin()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not remove topic")
		return
	}
	defer tx.Rollback()

	var creatorID int64
	err = tx.QueryRow(`SELECT creator_id FROM Posts WHERE id = ?`, postID).Scan(&creatorID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "post not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not read post")
		return
	}
	if creatorID != currentUserID(r) {
		writeError(w, http.StatusForbidden, "only the post creator can change its topics")
		return
	}

	var relationshipExists int
	err = tx.QueryRow(
		`SELECT EXISTS(
			SELECT 1 FROM Topic_post WHERE post_id = ? AND topic_id = ?
		)`,
		postID, topicID,
	).Scan(&relationshipExists)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not check post topic")
		return
	}
	if relationshipExists == 0 {
		writeError(w, http.StatusNotFound, "post-topic relationship not found")
		return
	}

	var topicCount int
	err = tx.QueryRow(`SELECT COUNT(*) FROM Topic_post WHERE post_id = ?`, postID).Scan(&topicCount)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not count post topics")
		return
	}
	if topicCount <= 1 {
		writeError(w, http.StatusConflict, "post must belong to at least one topic")
		return
	}

	_, err = tx.Exec(
		`DELETE FROM Topic_post WHERE post_id = ? AND topic_id = ?`,
		postID, topicID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not remove topic")
		return
	}
	if err := tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "could not save topic removal")
		return
	}

	post, found, err := s.findPostWithTopics(postID)
	if err != nil || !found {
		writeError(w, http.StatusInternalServerError, "could not load updated post")
		return
	}
	writeJSON(w, http.StatusOK, post)
}
