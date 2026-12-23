package api

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"

	"forum/backend/internal/auth"
	"forum/backend/internal/model"
)

type credentials struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type authResponse struct {
	Token string     `json:"token"`
	User  model.User `json:"user"`
}

func (s *Server) register(w http.ResponseWriter, r *http.Request) {
	var input credentials
	if !decodeJSON(w, r, &input) {
		return
	}
	input.Username = strings.TrimSpace(input.Username)
	if len(input.Username) < 3 || len(input.Username) > 30 || len(input.Password) < 8 {
		writeError(w, http.StatusBadRequest, "username must be 3-30 characters and password at least 8 charcters")
		return
	}

	hash, err := auth.HashPassword(input.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not secure password")
		return
	}
	result, err := s.db.Exec(`INSERT INTO users (username, password_hash) VALUES (?, ?)`, input.Username, hash)
	if err != nil {
		writeError(w, http.StatusConflict, "username is already taken")
		return
	}
	userID, _ := result.LastInsertId()
	s.respondWithToken(w, http.StatusCreated, model.User{ID: userID, Username: input.Username})
}

func (s *Server) login(w http.ResponseWriter, r *http.Request) {
	var input credentials
	if !decodeJSON(w, r, &input) {
		return
	}
	var user model.User
	var hash string
	err := s.db.QueryRow(`SELECT id, username, password_hash FROM users WHERE username = ?`, strings.TrimSpace(input.Username)).Scan(&user.ID, &user.Username, &hash)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusUnauthorized, "incorrect username or password")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not log in")
		return
	}
	if !auth.CheckPassword(hash, input.Password) {
		writeError(w, http.StatusUnauthorized, "incorrect username or password")
		return
	}
	s.respondWithToken(w, http.StatusOK, user)
}

func (s *Server) respondWithToken(w http.ResponseWriter, status int, user model.User) {
	token, err := s.tokens.Create(user.ID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "could not create token")
		return
	}
	writeJSON(w, status, authResponse{Token: token, User: user})
}

func (s *Server) me(w http.ResponseWriter, r *http.Request) {
	var user model.User
	err := s.db.QueryRow(`SELECT id, username FROM users WHERE id = ?`, currentUserID(r)).Scan(&user.ID, &user.Username)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "user non longer exists")
		return
	}
	writeJSON(w, http.StatusOK, user)
}
