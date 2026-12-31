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
	Username  string  `json:"username"`
	Title     string  `json:"title"`
	Content   string  `json:"content"`
	Topics    []Topic `json:"topics"`
}

type Comment struct {
	ID        int64  `json:"id"`
	PostID    int64  `json:"post_id"`
	CreatorID int64  `json:"creator_id"`
	Content   string `json:"content"`
	CreatedAt string `json:"created_at"`
}
