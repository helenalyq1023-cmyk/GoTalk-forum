package model

type User struct {
	ID       int64  `json:"id"`
	Username string `json:"username"`
}

type Topic struct {
	ID          int64  `json:"id"`
	Creator_id  int64  `json:"creator_id"`
	Name        string `json:"name"`
	Description string `json:"description"`
}

type Post struct {
	ID        int64   `json:"id"`
	CreatorID int64   `json:"creator_id"`
	Title     string  `json:"title"`
	Content   string  `json:"content"`
	Topics    []Topic `json:"topics"`
}
