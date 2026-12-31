package api

import (
	"database/sql"
	"net/http"

	"forum/backend/internal/auth"
)

type Server struct {
	db     *sql.DB
	tokens *auth.TokenService
}

func NewServer(db *sql.DB, tokens *auth.TokenService) *Server {
	return &Server{db: db, tokens: tokens}
}

func (s *Server) Routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/auth/register", s.register)
	mux.HandleFunc("POST /api/auth/login", s.login)
	mux.Handle("GET /api/me", s.requireUser(http.HandlerFunc(s.me)))
	mux.Handle("GET /api/topics", s.requireUser(http.HandlerFunc(s.listTopics)))
	mux.Handle("POST /api/topics", s.requireUser(http.HandlerFunc(s.createTopic)))
	mux.Handle("PATCH /api/topics/{topicId}", s.requireUser(http.HandlerFunc(s.updateTopic)))
	mux.Handle("DELETE /api/topics/{topicId}", s.requireUser(http.HandlerFunc(s.deleteTopic)))

	mux.Handle("GET /api/topics/{topicId}/posts", s.requireUser(http.HandlerFunc(s.listPosts)))
	mux.Handle("POST /api/topics/{topicId}/posts", s.requireUser(http.HandlerFunc(s.createPost)))
	mux.Handle("GET /api/posts/{postId}", s.requireUser(http.HandlerFunc(s.getPost)))
	mux.Handle("PATCH /api/posts/{postId}", s.requireUser(http.HandlerFunc(s.updatePost)))
	mux.Handle("DELETE /api/posts/{postId}", s.requireUser(http.HandlerFunc(s.deletePost)))
	mux.Handle("POST /api/posts/{postId}/topics/{topicId}", s.requireUser(http.HandlerFunc(s.addPostTopic)))
	mux.Handle("DELETE /api/posts/{postId}/topics/{topicId}", s.requireUser(http.HandlerFunc(s.removePostTopic)))

	mux.Handle("GET /api/posts/{postId}/comments", s.requireUser(http.HandlerFunc(s.listComments)))
	mux.Handle("POST /api/posts/{postId}/comments", s.requireUser(http.HandlerFunc(s.createComment)))
	mux.Handle("PATCH /api/posts/{postId}/comments/{commentId}", s.requireUser(http.HandlerFunc(s.updateComment)))
	mux.Handle("DELETE /api/posts/{postId}/comments/{commentId}", s.requireUser(http.HandlerFunc(s.deleteComment)))

	return s.logRequests(mux) // wrap router in a request-logging middleware then return
}
