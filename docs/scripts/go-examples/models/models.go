// Package models holds the models that the docs' examples search, with the
// columns and relationships of the docs' example models table.
package models

import (
	"time"

	"go.laravel.com/model"
)

type Post struct {
	ID          int64      `json:"id"`
	VideoID     *int64     `json:"video_id"`
	PageID      *int64     `json:"page_id"`
	UserID      *int64     `json:"user_id"`
	Title       string     `json:"title"`
	Body        string     `json:"body"`
	Framework   *string    `json:"framework"`
	PublishedAt *time.Time `json:"published_at"`
	DeletedAt   *time.Time `json:"deleted_at"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	Comments []Comment `json:"comments,omitzero" model:"has_many"`
	User     *User     `json:"user,omitzero" model:"belongs_to"`
}

// Published keeps the posts that have a publication date.
func Published(q *model.Builder[Post]) *model.Builder[Post] {
	return q.WhereNotNull("published_at")
}

type Video struct {
	ID          int64      `json:"id"`
	Title       string     `json:"title"`
	Subtitle    *string    `json:"subtitle"`
	Description *string    `json:"description"`
	Framework   *string    `json:"framework"`
	Views       int64      `json:"views"`
	ReleasedAt  *time.Time `json:"released_at"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	Posts []Post `json:"posts,omitzero" model:"has_many"`
	Likes []Like `json:"likes,omitzero" model:"has_many"`
}

type Comment struct {
	ID        int64      `json:"id"`
	PostID    int64      `json:"post_id"`
	Body      string     `json:"body"`
	DeletedAt *time.Time `json:"deleted_at"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`
}

type User struct {
	ID        int64   `json:"id"`
	Biography *string `json:"biography"`
}

type Like struct {
	ID      int64 `json:"id"`
	VideoID int64 `json:"video_id"`
}

type Blog struct {
	ID        int64     `json:"id"`
	Title     string    `json:"title"`
	Subtitle  string    `json:"subtitle"`
	Body      string    `json:"body"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Page struct {
	ID        int64     `json:"id"`
	Title     string    `json:"title"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	Posts    []Post    `json:"posts,omitzero" model:"has_many"`
	Sections []Section `json:"sections,omitzero" model:"has_many"`
}

type Section struct {
	ID        int64     `json:"id"`
	PageID    int64     `json:"page_id"`
	Title     string    `json:"title"`
	Subtitle  string    `json:"subtitle"`
	Body      string    `json:"body"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
