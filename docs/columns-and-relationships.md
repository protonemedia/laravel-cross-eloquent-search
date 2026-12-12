---
title: Columns and Relationships
description: Constrain each model of a search, search multiple columns and nested relationships, use full-text search, and eager load relationships.
---

# Columns and Relationships

## Constraints and Scoped Queries {#constraints-and-scoped-queries}

To constrain a model, pass a query instead of the model's class name to the `add` method. The query may use [constraints and scopes](https://laravel.com/docs/master/eloquent#query-scopes). In Laravel Rust, pass the query and the columns to the `add_query` method, and constrain the query with `filter`. In Laravel Go, pass a model query and the columns to the `AddQuery` method:

::: code-group

```php [Laravel PHP]
Search::add(Post::published(), 'title')
    ->add(Video::where('views', '>', 2500), 'title')
    ->search('compile');
```

```rust [Laravel Rust]
Hit::search("compile")
    .add_query(Post::query().filter(Post::is_published()), Post::title)
    .add_query(Video::query().filter(Video::views.gt(2500)), Video::title)
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/model"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
posts := model.Query[models.Post]().Scope(models.Published)
videos := model.Query[models.Video]().WhereGt("views", 2500)

hits, err := crossmodelsearch.New("compile").
	AddQuery(posts, "title").
	AddQuery(videos, "title").
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

The search uses the query you pass to find the matching models, and again to load them. A Laravel Rust search runs on the connection of the first model's `#[model(connection)]` attribute, or on the default connection. A Laravel Go search runs on the connection of the context you pass to `Get`, such as the request.

### Soft-Deleted Models {#soft-deleted-models}

Laravel PHP leaves soft-deleted models out of a search, because the `SoftDeletes` trait adds a global scope to every query of the model. Laravel Rust and Laravel Go have no global scopes, so a search also finds the models you soft deleted. To leave them out, filter the query on its `deleted_at` column:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->search('compile');
```

```rust [Laravel Rust]
Hit::search("compile")
    .add_query(Post::query().filter(Post::deleted_at.is_null()), Post::title)
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/model"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
posts := model.Query[models.Post]().WhereNull("deleted_at")

hits, err := crossmodelsearch.New("compile").
	AddQuery(posts, "title").
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

The same goes for relationships: `through(Post::comments, Comment::body)` and `"comments.body"` also match the bodies of soft-deleted comments. Give the relationship a `filter` in Laravel Rust, or a `scope` in Laravel Go, and search through it as before:

<!-- rust-check: compile-only -->
::: code-group

```rust [Laravel Rust]
# use laravel::model::{HasMany, model};
# use crate::models::Comment;
#[model]
pub struct Post {
#     pub id: i64,
    // ...
    #[has_many(filter = Comment::deleted_at.is_null())]
    pub comments: HasMany<Comment>,
}
```

```go [Laravel Go]
# package models
#
# import "go.laravel.com/model"
#
// models/comment.go
func (Comment) WithoutTrashed(q *model.Builder[Comment]) *model.Builder[Comment] {
	return q.WhereNull("deleted_at")
}

// models/post.go
type Post struct {
# 	ID int64
	// ...
	Comments []Comment `json:"comments,omitzero" model:"has_many,scope=WithoutTrashed"`
}
#
# type Comment struct {
# 	ID        int64
# 	PostID    int64
# 	DeletedAt *int64
# }
```

:::

## Multiple Columns per Model {#multiple-columns-per-model}

To search through several columns of a model, pass an array of columns in Laravel PHP, a tuple of columns in Laravel Rust, or several column names to `Add` in Laravel Go:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, ['title', 'body'])
    ->add(Video::class, ['title', 'subtitle'])
    ->search('eloquent');
```

```rust [Laravel Rust]
Hit::search("eloquent")
    .add((Post::title, Post::body))
    .add((Video::title, Video::subtitle))
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
hits, err := crossmodelsearch.New("eloquent").
	Add[models.Post]("title", "body").
	Add[models.Video]("title", "subtitle").
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

A Laravel Rust tuple holds up to twelve columns, and an array or a `Vec` holds more. Each column is a `String` or an `Option<String>` field. Laravel PHP and Laravel Go also search JSON paths, such as `'title->nl'` or `"title->nl"`. Laravel Go panics where you add a column the model doesn't have.

## Search Through (Nested) Relationships {#search-through-nested-relationships}

You may also search through relationships, and through the relationships of those relationships. Laravel PHP and Laravel Go name them with *dot* notation. In Laravel Rust, the `through` function takes a relationship and the columns of the related model, and nests for deeper relationships:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, ['comments.body'])
    ->add(Video::class, ['posts.user.biography'])
    ->search('solution');
```

```rust [Laravel Rust]
use cross_model_search::through;

Hit::search("solution")
    .add(through(Post::comments, Comment::body))
    .add(through(Video::posts, through(Post::user, User::biography)))
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
hits, err := crossmodelsearch.New("solution").
	Add[models.Post]("comments.body").
	Add[models.Video]("posts.user.biography").
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

A model matches when at least one of its related models matches. The Laravel Rust compiler checks each step, so `through(Post::comments, Video::title)` doesn't compile. Laravel Go checks each step where you add the model, and panics with the relationships and columns the model does have. You may mix a model's own columns with its relationships, such as `['title', 'comments.body']`, `(Post::title, through(Post::comments, Comment::body))`, or `Add[models.Post]("title", "comments.body")`.

Laravel PHP and Laravel Go don't support ordering by relevance when you search through relationships, and Laravel Rust counts only the model's own columns. See [Ordering by Relevance](/searching#ordering-by-relevance) for details.

### Typed Relationships in Laravel Go {#typed-relationships-in-laravel-go}

Dot notation names the relationship, but not the related model. If you [ignore case](/searching#ignoring-case), Laravel Go needs that model to lower the related column, so dot notation keeps the column as it is, and on PostgreSQL case still matters there. The `Through` method takes the model and the related model as type arguments, and the relationship and its columns as arguments. It applies to the model added last, and a nested relationship such as `"posts.user"` names the last model:

::: code-group

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
hits, err := crossmodelsearch.New("solution").
	Add[models.Post]("title").Through[models.Post, models.Comment]("comments", "body").
	Add[models.Video]().Through[models.Video, models.User]("posts.user", "biography").
	IgnoreCase().
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Laravel PHP and Laravel Rust lower related columns on every database, so they need no such method. `Through` panics where you call it when the model added last isn't the first type argument, or when the relationship or column doesn't exist.

## Full-Text Search {#full-text-search}

The `addFullText` method searches a model with your database's native full-text search, and its options choose how the database reads the terms, such as MySQL's boolean mode. In Laravel Rust, the `add_full_text` method takes the model's columns, as `add` does, and the `add_full_text_with` method also takes a function that configures the framework's `db::search` condition. To constrain the model, pass a query first to `add_full_text_query` or `add_full_text_query_with`. In Laravel Go, the `AddFullText` method takes the model's columns, and the `FullTextMode` method after it chooses how the database reads the terms. To constrain the model, pass a query to `AddFullTextQuery`:

::: code-group

```php [Laravel PHP]
Search::new()
    ->add(Post::class, 'title')
    ->addFullText(Video::class, 'title', ['mode' => 'boolean'])
    ->addFullText(Blog::class, ['title', 'subtitle', 'body'], ['mode' => 'boolean'])
    ->search('framework -css');
```

```rust [Laravel Rust]
use laravel::db;

Hit::search("framework -css")
    .add(Post::title)
    .add_full_text_with(Video::title, db::Search::boolean)
    .add_full_text_with((Blog::title, Blog::subtitle, Blog::body), db::Search::boolean)
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/db"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
hits, err := crossmodelsearch.New("framework -css").
	Add[models.Post]("title").
	AddFullText[models.Video]("title").FullTextMode(db.Boolean).
	AddFullText[models.Blog]("title", "subtitle", "body").FullTextMode(db.Boolean).
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

The columns you list together need one full-text index, such as `$table->fullText(['title', 'subtitle', 'body'])` in a Laravel PHP migration, `table.full_text(["title", "subtitle", "body"])` in a Laravel Rust migration, or `table.FullText("title", "subtitle", "body")` in a Laravel Go migration. Laravel Rust's `add_full_text` method and Laravel Go's `AddFullText` method search with the database's default mode.

### Searching Relationships {#searching-relationships}

To search through relationships with full-text search, pass an array whose keys are the relationships and whose values are their columns in Laravel PHP. In Laravel Rust, pass `through` with the related columns. Laravel Go's `AddFullText` doesn't search through relationships yet, so filter the model's query with `WhereHas` and the framework's `db.FullText` condition, and add it without columns:

::: code-group

```php [Laravel PHP]
Search::new()
    ->addFullText(Page::class, [
        'posts' => ['title', 'body'],
        'sections' => ['title', 'subtitle', 'body'],
    ])
    ->search('framework -css');
```

```rust [Laravel Rust]
use cross_model_search::through;

Hit::search("framework -css")
    .add_full_text(
        (
            through(Page::posts, (Post::title, Post::body)),
            through(Page::sections, (Section::title, Section::subtitle, Section::body)),
        ),
    )
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/db"
# 	"go.laravel.com/model"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
terms := "framework -css"

pages := model.Query[models.Page]().
	WhereHas("posts", func(q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.WhereFullText(db.FullText{Columns: []string{"title", "body"}, Terms: terms})
	}).
	OrWhereHas("sections", func(q *model.Builder[models.Section]) *model.Builder[models.Section] {
		return q.WhereFullText(db.FullText{Columns: []string{"title", "subtitle", "body"}, Terms: terms})
	})

hits, err := crossmodelsearch.New(terms).
	AddQuery(pages).
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

The search matches each relationship's columns together, in their own `exists` subquery, so each relationship needs one full-text index on its table. In Laravel Rust, you may add the model's own columns to the same tuple, such as `(Page::title, through(Page::posts, ...))`.

### Database Differences {#database-differences}

Each database reads a full-text search in its own way:

| Database | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| MySQL | `MATCH ... AGAINST` through Laravel's `whereFullText`, with the `mode` option | `MATCH ... AGAINST` through `db::search`. `db::Search::boolean` and `db::Search::expanded` choose the mode. | `MATCH ... AGAINST` through `db.FullText`. `FullTextMode(db.Boolean)` and `FullTextMode(db.Expanded)` choose the mode. |
| PostgreSQL | Each word becomes a prefix match, and a word with a `-` in front is excluded, as in `to_tsquery('english', 'framework:* & !css:*')`. The `mode` option has no effect. | `plainto_tsquery` by default, or `websearch_to_tsquery` and `phraseto_tsquery` through `db::Search::websearch` and `db::Search::phrase`. These match whole, stemmed words. `db::Search::boolean` fails. | `plainto_tsquery` by default, or `websearch_to_tsquery` and `phraseto_tsquery` through `db.WebSearch` and `db.Phrase`. These match whole, stemmed words. `db.Boolean` fails. |
| SQLite | Each word must appear in one of the columns, and a word with a `-` in front must appear in none. A row whose column is `NULL` doesn't match. | Each word must appear in one of the columns, and a word with a `-` in front must appear in none. A `NULL` column counts as not containing the word. | Each word must appear in one of the columns, and a word with a `-` in front must appear in none. A row whose column is `NULL` doesn't match. |

On PostgreSQL, Laravel Rust reads the same `-word` syntax through `db::Search::websearch`, and Laravel Go through `db.WebSearch`:

::: code-group

<!-- rust-check: compile-only -->
```rust [Laravel Rust]
use laravel::db;

Hit::search("framework -css")
    .add(Post::title)
    .add_full_text_with(Video::title, db::Search::websearch)
    .add_full_text_with((Blog::title, Blog::subtitle, Blog::body), db::Search::websearch)
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/db"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
hits, err := crossmodelsearch.New("framework -css").
	Add[models.Post]("title").
	AddFullText[models.Video]("title").FullTextMode(db.WebSearch).
	AddFullText[models.Blog]("title", "subtitle", "body").FullTextMode(db.WebSearch).
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Laravel Rust and Laravel Go pass the search term to the database as you give it, without splitting it into keywords or adding wildcards.

## Sounds Like {#sounds-like}

In Laravel PHP, the `soundsLike` method searches for terms that sound similar. Laravel Rust and Laravel Go have no phonetic match that works the same on each database, but on MySQL you may filter each model's query with `soundex`, which is what `SOUNDS LIKE` compares:

::: code-group

```php [Laravel PHP]
Search::new()
    ->add(Post::class, 'framework')
    ->add(Video::class, 'framework')
    ->soundsLike()
    ->search('larafel');
```

<!-- rust-check: compile-only -->
```rust [Laravel Rust]
use laravel::db;

let term = "larafel";

Hit::search("")
    .add_query(Post::query().filter(db::raw!("soundex(framework) = soundex({term})")), ())
    .add_query(Video::query().filter(db::raw!("soundex(framework) = soundex({term})")), ())
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/model"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
term := "larafel"

posts := model.Query[models.Post]().WhereRaw("soundex(framework) = soundex(?)", term)
videos := model.Query[models.Video]().WhereRaw("soundex(framework) = soundex(?)", term)

hits, err := crossmodelsearch.New("").
	AddQuery(posts).
	AddQuery(videos).
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

The Laravel PHP search matches sounds differently on each database. PostgreSQL compares `similarity(column, term) > 0.3`, which requires the `pg_trgm` extension. SQLite compares the lowercased column with a few spelling variants of the term, such as `ph` for `f`, and with the term's first three and last two letters. MySQL has the native `SOUNDS LIKE` operator.

In the Laravel Rust example, `db::raw!` binds `{term}` as a parameter, and in the Laravel Go example, `WhereRaw` binds the `?`. A model added without columns isn't filtered by the search term, so the search runs with an empty one. PostgreSQL offers `soundex` through its `fuzzystrmatch` extension, and SQLite only when it's compiled with `SQLITE_SOUNDEX`.

## Eager Loading Relationships {#eager-loading-relationships}

Eager loading relationships is fully supported as well. Add the relationships to the query you pass to `add` in Laravel PHP, to `add_query` in Laravel Rust, or to `AddQuery` in Laravel Go:

::: code-group

```php [Laravel PHP]
Search::add(Post::with('comments'), 'title')
    ->add(Video::with('likes'), 'title')
    ->search('guitar');
```

```rust [Laravel Rust]
Hit::search("guitar")
    .add_query(Post::query().with(Post::comments), Post::title)
    .add_query(Video::query().with(Video::likes), Video::title)
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/model"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
hits, err := crossmodelsearch.New("guitar").
	AddQuery(model.Query[models.Post]().With("comments"), "title").
	AddQuery(model.Query[models.Video]().With("likes"), "title").
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

The search loads each model type with one query, which runs that model's eager loads. In Laravel Rust, the query may also count a relationship without loading it, such as `Video::query().with_count(Video::likes)`.

Laravel Rust never loads a relationship lazily. Reading one that the model's query didn't load, such as `post.comments` after `add(Post::title)`, panics with the `with` call to add. A result that you serialize, such as in Inertia props, leaves out the relationships it didn't load. Laravel Go never loads a relationship lazily either: a relationship that the model's query didn't load is an empty field, which `omitzero` leaves out of the JSON.
