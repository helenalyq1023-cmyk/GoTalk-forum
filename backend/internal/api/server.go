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
	mux.Handle("GET /api/topics/{topicId}/posts", s.requireUser(http.HandlerFunc(s.listPosts)))
	mux.Handle("POST /api/topics/{topicId}/posts", s.requireUser(http.HandlerFunc(s.createPost)))

	return s.logRequests(mux) // wrap router in a request-logging middleware then return
}
