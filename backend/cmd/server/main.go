package main

import (
	"log"
	"net/http"
	"os"

	"forum/backend/internal/api"
	"forum/backend/internal/auth"
	"forum/backend/internal/database"
)

func main() {
	databasePath := envOrDefault("DATABASE_PATH", "data/planner.db")
	db, err := database.Open(databasePath)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	tokens := auth.NewTokenService([]byte(envOrDefault("JWT_SECRET", "development-only-secret-change-me")))
	server := api.NewServer(db, tokens)
	port := envOrDefault("PORT", "8080")

	log.Printf("API listening at http://localhost:%s", port)
	if err := http.ListenAndServe(":"+port, server.Routes()); err != nil {
		log.Fatal(err)
	}
}

func envOrDefault(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
