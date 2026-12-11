//! The application that the documentation's Rust examples assume: the models of the PHP examples and the
//! `Hit` enum from the Installation page. `check-rust-examples.mjs` compiles every Rust example against it.

#![allow(dead_code)]

pub use cross_model_search::{Search, SearchResult, through};
use laravel::db::Condition;
use laravel::model::{BelongsTo, HasMany, model};
use laravel::time::Timestamp;
use serde::Serialize;

#[model]
pub struct User {
    pub id: i64,
    pub name: String,
    pub biography: Option<String>,
    pub admin: bool,
    pub email_verified_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl User {
    pub fn is_verified(&self) -> bool {
        self.email_verified_at.is_some()
    }

    pub fn is_admin(&self) -> bool {
        self.admin
    }
}

#[model]
pub struct Post {
    pub id: i64,
    pub user_id: i64,
    pub video_id: Option<i64>,
    pub page_id: Option<i64>,
    pub title: String,
    pub body: String,
    pub framework: Option<String>,
    pub published_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[belongs_to]
    pub user: BelongsTo<User>,
    #[has_many]
    pub comments: HasMany<Comment>,
}

/// The `published` scope of the PHP examples.
impl Post {
    pub fn is_published() -> Condition {
        Post::published_at.is_not_null()
    }
}

#[model]
pub struct Comment {
    pub id: i64,
    pub post_id: i64,
    pub body: String,
    pub deleted_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct Video {
    pub id: i64,
    pub title: String,
    pub subtitle: Option<String>,
    pub description: Option<String>,
    pub framework: Option<String>,
    pub views: i64,
    pub released_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[has_many]
    pub posts: HasMany<Post>,
    #[has_many]
    pub likes: HasMany<Like>,
}

#[model]
pub struct Like {
    pub id: i64,
    pub video_id: i64,
    pub user_id: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct Blog {
    pub id: i64,
    pub title: String,
    pub subtitle: String,
    pub body: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

#[model]
pub struct Page {
    pub id: i64,
    pub title: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    #[has_many]
    pub posts: HasMany<Post>,
    #[has_many]
    pub sections: HasMany<Section>,
}

#[model]
pub struct Section {
    pub id: i64,
    pub page_id: i64,
    pub title: String,
    pub subtitle: Option<String>,
    pub body: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

/// The search result of the examples, as declared on the Installation page.
#[derive(SearchResult, Serialize)]
#[serde(tag = "type")]
pub enum Hit {
    Post(Post),
    Video(Video),
    Comment(Comment),
    Blog(Blog),
    Page(Page),
}
