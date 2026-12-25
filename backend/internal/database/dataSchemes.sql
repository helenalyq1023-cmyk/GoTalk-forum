PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS "Users" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS "Posts" (
	"id"	INTEGER,
	"creator_id"	INTEGER NOT NULL,
	"title"	TEXT NOT NULL,
	"content"	TEXT NOT NULL,
	PRIMARY KEY("id" AUTOINCREMENT),
	FOREIGN KEY("creator_id") REFERENCES "Users"("id")
);

CREATE TABLE IF NOT EXISTS "Topics" (
	"id"	INTEGER,
	"creator_id"	INTEGER NOT NULL,
	"name"	TEXT NOT NULL,
	"description"	TEXT,
	PRIMARY KEY("id" AUTOINCREMENT),
	FOREIGN KEY("creator_id") REFERENCES "Users"("id")
);

CREATE TABLE IF NOT EXISTS "Topic_post" (
	"post_id"	INTEGER,
	"topic_id"	INTEGER,
	PRIMARY KEY("post_id","topic_id"),
	FOREIGN KEY("post_id") REFERENCES "Posts"("id"),
	FOREIGN KEY("topic_id") REFERENCES "Topics"("id")
);

CREATE TABLE IF NOT EXISTS "Comments" (
	"id"	INTEGER,
	"post_id"	INTEGER NOT NULL,
	"creator_id"	INTEGER NOT NULL,
	"content"	TEXT NOT NULL,
	"created_at"	TEXT NOT NULL,
	PRIMARY KEY("id" AUTOINCREMENT),
	FOREIGN KEY("creator_id") REFERENCES "Users"("id"),
	FOREIGN KEY("post_id") REFERENCES "Posts"("id")
);