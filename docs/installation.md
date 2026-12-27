---
title: Installation
description: Check the requirements, install Laravel Cross Eloquent Search with Composer, or Cross Model Search with Cargo or the go command, and declare the result type of your searches.
---

# Installation

## Requirements {#requirements}

Laravel Cross Eloquent Search for Laravel PHP, and Cross Model Search for Laravel Rust and Laravel Go, have the following requirements:

| Dependency | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| Language | PHP 8.3 or higher | Rust 1.99 or higher, edition 2024 | Go 1.27 or higher |
| Framework | Laravel 12.0 or higher | Laravel Rust 0.5, 0.6 or 0.7 | Laravel Go 0.4 to 0.7 |
| Database | MySQL 8.0+, PostgreSQL 12+, or SQLite 3.8+ | MySQL 8.0+, PostgreSQL 12+, or SQLite 3 | MySQL 8.0+, PostgreSQL 12+, or SQLite 3 |

Sounds Like on PostgreSQL requires the `pg_trgm` extension. A Laravel Rust application enables its database driver through one of Laravel Rust's `database-sqlite`, `database-postgres`, or `database-mysql` features. A Laravel Go application registers its driver in the `Drivers` of its options, such as `sqlite.Driver`.

## Installing the Package {#installing-the-package}

Install Laravel Cross Eloquent Search with Composer, or Cross Model Search with Cargo or the `go` command:

::: code-group

```bash [Laravel PHP]
composer require protonemedia/laravel-cross-eloquent-search
```

```bash [Laravel Rust]
cargo add laravel-cross-model-search@0.3.0-beta.2
```

```bash [Laravel Go]
go get github.com/protonemedia/laravel-go-cross-model-search@v0.1.0-beta.3
go mod tidy
```

:::

Laravel discovers the package's service provider, which registers the `Search` facade. The Laravel Rust package needs no registration, because a search starts from your [result type](#declaring-the-result-type). The Laravel Go package needs no registration either, because a search starts with the `crossmodelsearch.New` function. Run `go mod tidy` after `go get`, because `go.mod` lists the module as `// indirect` until your code imports it.

Cargo resolves the Laravel Rust package to the newest Laravel Rust release it supports. Running `cargo update` in a Laravel Rust 0.5 or 0.6 application therefore adds Laravel Rust 0.7 next to the application's own version, and the application no longer compiles. To keep one version, point the package back to the version your application uses, such as 0.6.0:

```bash
cargo update -p laravel-rust@0.7.0 --precise 0.6.0
```

> [!WARNING]
> Cross Model Search for Laravel Rust and Laravel Go is in beta. Releases before 1.0 may include breaking changes to its API, which the [upgrade guide](/upgrade-guide) lists.

## Declaring the Result Type {#declaring-the-result-type}

A Laravel PHP search returns an Eloquent collection, which may hold any model. A Laravel Rust search returns a list of one type, so you declare that type once: an enum with a variant for each model you search through. Derive `SearchResult` on it, and place it next to your models, such as in `src/models/hit.rs`:

::: code-group

```rust [Laravel Rust]
// src/models/hit.rs
use cross_model_search::SearchResult;
use serde::Serialize;

use crate::models::{Blog, Comment, Page, Post, Video};

#[derive(SearchResult, Serialize)]
#[serde(tag = "type")]
pub enum Hit {
    Post(Post),
    Video(Video),
    Comment(Comment),
    Blog(Blog),
    Page(Page),
}
```

:::

Re-export it from `src/models/mod.rs` with `pub use hit::Hit;`, so your handlers import it from `crate::models`, as they do your models.

Each variant holds one model, and each model has one variant. The derive gives the enum a `search` function, so `Hit::search("howto")` starts a search that returns `Hit` values. A search that adds a model the enum doesn't hold fails to compile.

A Laravel Go search needs no result type. It returns a `[]any` that holds the model values, such as `models.Post` and `models.Video`, so a [type switch](/searching#handling-the-results) handles each model.

`Serialize` and `#[serde(tag = "type")]` are optional. They add the model type to the JSON of each result, as described in [Model Identifier](/results#model-identifier).

## Agent Skill {#agent-skill}

The Laravel Rust repository includes a skill for coding agents that covers the Laravel Rust API and its differences from Laravel PHP. Laravel Go has no such skill yet. Laravel Rust applications keep their skills in `.agents/skills`, so download it there from your application's root:

```bash
mkdir -p .agents/skills && curl -sL https://github.com/protonemedia/laravel-rust-cross-model-search/archive/refs/heads/main.tar.gz \
    | tar -xz -C .agents/skills --strip-components=2 laravel-rust-cross-model-search-main/skills/laravel-cross-model-search
```

## The Example Models {#models-in-the-examples}

The examples in this documentation search the same models in Laravel PHP, Laravel Rust, and Laravel Go:

| Model | Columns | Relationships |
| --- | --- | --- |
| `Post` | `title`, `body`, `framework`, `published_at`, `deleted_at` | `comments`, `user` |
| `Video` | `title`, `subtitle`, `description`, `framework`, `views`, `released_at` | `posts`, `likes` |
| `Comment` | `body`, `deleted_at` | |
| `User` | `biography` | |
| `Blog` | `title`, `subtitle`, `body` | |
| `Page` | `title` | `posts`, `sections` |

`Post` and `Comment` use [soft deletes](/columns-and-relationships#soft-deleted-models), and `Post` has a `published` scope. In Laravel PHP, the scope is the `scopePublished` method. In Laravel Rust, it's a function that returns a condition, named `is_published` because `#[model]` already uses each field's name for its column. In Laravel Go, it's a scope function in the `models` package, named `Published`:

<!-- php-check: lint -->
::: code-group

```php [Laravel PHP]
use Illuminate\Database\Eloquent\Builder;

class Post extends Model
{
    public function scopePublished(Builder $query): void
    {
        $query->whereNotNull('published_at');
    }
}
```

<!-- rust-check: in-prelude -->
```rust [Laravel Rust]
use laravel::db::Condition;

impl Post {
    pub fn is_published() -> Condition {
        Post::published_at.is_not_null()
    }
}
```

```go [Laravel Go]
// models/post.go
package models

import "go.laravel.com/model"

func Published(q *model.Builder[Post]) *model.Builder[Post] {
	return q.WhereNotNull("published_at")
}
#
# type Post struct{ ID int64 }
```

:::

In Laravel Rust, `Post::title` is the column that `#[model]` generates for the `title` field, and `Post::comments` is the relationship it generates for the `comments` field. The Laravel Rust examples run in an `async` function that returns a `laravel::Result`, so they may use `.await?`.

In Laravel Go, a search names columns and relationships by their names, as in Laravel PHP, and `Comments` is a field tagged `model:"has_many"`. The Laravel Go examples run in a handler that receives the request `r`, which carries the database connection.
