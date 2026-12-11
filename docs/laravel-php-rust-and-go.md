---
title: Laravel PHP, Rust, and Go
description: Compare the setup, syntax, behavior, defaults, and features of Laravel Cross Eloquent Search for Laravel PHP, and Cross Model Search for Laravel Rust and Laravel Go.
---

# Laravel PHP, Rust, and Go

Choose **Laravel PHP**, **Laravel Rust**, or **Laravel Go** above a code example. Your choice applies to every example and is remembered when you change pages.

Every implementation searches several models with one union query, sorts and paginates the combined rows in the database, and then loads each model type with its own query. Each follows the conventions of its framework: Laravel PHP returns Eloquent models in a collection, Laravel Rust returns a typed result with a variant per model, and Laravel Go returns the model values in a `[]any`.

## Setup {#setup}

| | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| Package | Laravel Cross Eloquent Search | Cross Model Search for Laravel Rust | Cross Model Search for Laravel Go |
| Status | Stable, version 3 | Beta, version 0.2.0-beta.1 | Beta, version 0.1.0-beta.1 |
| [Install](/installation#installing-the-package) | `composer require protonemedia/laravel-cross-eloquent-search` | `cargo add laravel-cross-model-search@0.2.0-beta.1` | `go get github.com/protonemedia/laravel-go-cross-model-search@v0.1.0-beta.1` |
| Register | Laravel discovers the service provider, which registers the `Search` facade | Nothing to register | Nothing to register |
| [Result type](/installation#declaring-the-result-type) | Eloquent models in a collection | An enum with a variant per model and `#[derive(SearchResult)]` | The model values in a `[]any` |
| Database driver | The application's Laravel connection | The application's Laravel Rust connection, with the `database-sqlite`, `database-postgres`, or `database-mysql` feature | The connection of the context you pass, such as the request |

## Syntax {#syntax}

| Task | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| [Start a search](/searching#basic-usage) | `Search::add(...)` or `Search::new()` | `Hit::search("howto")` or `Search::<Hit>::new("howto")` | `crossmodelsearch.New("howto")` |
| Add a model | `add(Post::class, 'title')` | `add(Post::title)` | `Add[models.Post]("title")` |
| [Constrain a model](/columns-and-relationships#constraints-and-scoped-queries) | `add(Post::published(), 'title')` | `add_query(Post::query().filter(Post::is_published()), Post::title)` | `AddQuery(model.Query[models.Post]().Scope(models.Published), "title")` |
| [Several columns](/columns-and-relationships#multiple-columns-per-model) | `['title', 'body']` | `(Post::title, Post::body)` | `"title", "body"` |
| [Relationships](/columns-and-relationships#search-through-nested-relationships) | `'posts.user.biography'` | `through(Video::posts, through(Post::user, User::biography))` | `"posts.user.biography"`, or `Through[models.Video, models.User]("posts.user", "biography")` |
| [Full-text relationships](/columns-and-relationships#searching-relationships) | `['posts' => ['title', 'body']]` | `through(Page::posts, (Post::title, Post::body))` | `WhereHas` with `db.FullText` on the model's query |
| [Order column](/searching#ordering-by-a-column) | Third argument of `add`, or `orderBy('published_at')` after `add` | `order_by(Post::published_at)` | `OrderBy("published_at")` after `Add` |
| [Order by model](/searching#ordering-by-model-type) | `orderByModel([Post::class, Video::class])` | `order_by_model::<(Post, Video)>()` | `OrderByModel(models.Post{}, models.Video{})` |
| [Full-text mode](/columns-and-relationships#full-text-search) | `addFullText(Video::class, 'title', ['mode' => 'boolean'])` | `add_full_text_with(Video::title, db::Search::boolean)` | `AddFullText[models.Video]("title").FullTextMode(db.Boolean)` |
| [Options](/searching#matching-terms) | `beginWithWildcard()`, `endWithWildcard(false)`, `ignoreCase()` | `begin_with_wildcard()`, `dont_end_with_wildcard()`, `ignore_case()` | `BeginWithWildcard()`, `EndWithWildcard(false)`, `IgnoreCase()` |
| [Optional values](/searching#conditional-clauses) | `when($value, fn ($search, $value) => ...)` | `when_some(value, \|search, value\| ...)` | `When(value != 0, func(s *crossmodelsearch.Search) *crossmodelsearch.Search { ... })` |
| [Paginate](/searching#pagination) | `paginate($perPage = 15, $pageName = 'page', $page = null)` before `search` | `paginate(15).page_name("page").page(1)`, then `.await` | `Paginate(r, r.Page(15))`, or `r.PageNamed("page", 15)` |
| [Search without a term](/results#getting-results-without-searching) | `add(Post::class)` and `search()` | `add(Post::title)` and `Hit::search("")` | `Add[models.Post]()` and `crossmodelsearch.New("")` |
| Run | `search('howto')` returns a collection or a paginator | `get().await?` returns a `Vec<Hit>`, and `paginate(15).await?` a `Paginator<Hit>` | `Get(r)` returns a `[]any`, and `Paginate(r, r.Page(15))` a `*pagination.Paginator[any]` |
| [Count](/results#counting-records) | `count('compile')` returns an `int` | `count().await?` returns a `u64` | `Count(r)` returns an `int` |
| [Parse terms](/results#standalone-parser) | `Search::parseTerms($terms, $callback)` returns a collection | `parse_terms(terms)` returns a `Vec<String>` | `crossmodelsearch.ParseTerms(terms)` returns a `[]string` |

## Behavior and Defaults {#behavior-and-defaults}

| | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| [Default order column](/searching#basic-usage) | The model's *updated* column, which the model may customize, or else its primary key | The model's `updated_at` field, or else its primary key | The model's `updated_at` column, or else its primary key |
| [`%` and `_` in a term](/searching#wildcards) | Wildcards | Match only themselves | Match only themselves, escaped with a backslash |
| [Case in `LIKE` matches](/searching#wildcards) | Ignored on MySQL and SQLite with their default collations, and compared on PostgreSQL unless you call `ignoreCase` | Ignored on every database | Ignored on MySQL and SQLite with their default collations, and compared on PostgreSQL unless you call `IgnoreCase` |
| [Both wildcards off](/searching#wildcards) | `column LIKE 'term'` | `lower(column) = lower(term)` | `column LIKE 'term'` |
| [The keyword `0`](/searching#multi-word-search) | Left out, so the search matches every model | Searched for | Searched for |
| [Soft-deleted models](/columns-and-relationships#soft-deleted-models) | Left out by the `SoftDeletes` scope | Found, unless the query or relationship filters on `deleted_at` | Found, unless the query or relationship filters on `deleted_at` |
| [Ties in the order](/searching#ordering-by-a-column) | Left to the database | Broken by the order of adding, then by key | Broken by the order of adding, then by key |
| [Order columns on PostgreSQL](/searching#ordering-by-a-column) | Compared as text | Compared as text | Compared as text |
| [Relevance through relationships](/searching#ordering-by-relevance) | `OrderByRelevanceException` | Counts the model's own columns only | `ErrOrderByRelevance` |
| [Relevance of full-text models](/searching#ordering-by-relevance) | Term occurrences, as for every other model | The database's own score on MySQL and PostgreSQL | Term occurrences, as for every other model |
| [Full-text search on PostgreSQL](/columns-and-relationships#database-differences) | A prefix match of each word with `to_tsquery` | Whole, stemmed words with `plainto_tsquery`, `websearch_to_tsquery`, or `phraseto_tsquery` | Whole, stemmed words with `plainto_tsquery`, `websearch_to_tsquery`, or `phraseto_tsquery` |
| [Full-text search on SQLite](/columns-and-relationships#database-differences) | `LIKE` matches that leave out rows with a `NULL` column | `LIKE` matches that keep rows with a `NULL` column | `LIKE` matches that leave out rows with a `NULL` column |
| [Query string in page links](/searching#query-string-parameters) | Kept after calling `withQueryString` | Always kept, and extended with `appends` | Kept after calling `WithQueryString`, or replaced with `Appends` |
| [Model identifier](/results#model-identifier) | `includeModelType('type')` and the model's `searchType` method | `#[serde(tag = "type")]` and `#[serde(rename = "...")]` on the enum | A struct that embeds the model after a `type` field, built with the paginator's `Map` method |
| [Missing model at load time](/how-it-works#errors) | `null` in the results | `MissingModelError` | `*MissingModelError` |
| [No models added](/how-it-works#errors) | `Error` from the empty union | `NoModelsError` | `ErrNoModels` |
| Connection | The first model's connection | The first model's `#[model(connection)]`, or the default connection | The connection of the context you pass |

A search term may hold the characters that `LIKE` gives a meaning to. In Laravel PHP, `%` and `_` stay wildcards, so a search for `100%` also finds *1000*. Laravel Rust and Laravel Go match them as typed: Laravel Rust through the framework's escaping, and Laravel Go by putting a backslash before each `%`, `_`, and `\` and adding `escape '\'` to the condition, as Laravel Go's own `search` package does. An exact match compares with `=`, so it needs no escaping in any implementation.

## Feature Availability {#feature-availability}

<a id="features-not-in-laravel-rust"></a>
<a id="only-in-laravel-rust"></a>

Most features are available in every implementation. These are available in some of them:

| Feature | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| [Sounds Like](/columns-and-relationships#sounds-like) | `soundsLike` | No. On MySQL, filter with `soundex` through `db::raw!`. | No. On MySQL, filter with `soundex` through `WhereRaw`. |
| [Tapping into the searcher](/searching#tapping-into-the-searcher) | `tap` | No. Pass the search to a function, or use `when(true, ...)`. | No. Pass the search to a function, or use `When(true, ...)`. |
| Adding many models in one call | `addMany` | No. Chain `add`. | No. Chain `Add`. |
| [Full-text search through relationships](/columns-and-relationships#searching-relationships) | Yes | Yes | No. Filter the model's query with `WhereHas` and `db.FullText`. |
| [Adding the model type to each result](/results#model-identifier) | `includeModelType` | Serde's `tag` | No. Map each result with the paginator's `Map` method. |
| [JSON path columns](/columns-and-relationships#multiple-columns-per-model), such as `'title->nl'` | Yes | No | Yes |
| Table prefixes | Yes | No, because Laravel Rust connections have no table prefix | No, because Laravel Go connections have no table prefix |
| [Prefix matches in PostgreSQL full-text search](/columns-and-relationships#database-differences) | Yes | No | No |
| [Ignoring case in relationship columns on PostgreSQL](/searching#ignoring-case) | Yes | Yes | With `Through`. A column in dot notation, such as `"comments.body"`, is compared with the keyword as you wrote it. |
| Customizing the *updated* column | Yes | No | No. Call `OrderBy` after `Add`. |
| [Typed results with an exhaustive `match`](/searching#handling-the-results) | No | Yes | No. Use a type switch. |
| [Compile-time checks of columns and relationships](/columns-and-relationships#search-through-nested-relationships) | No | Yes | No. A column the model doesn't have panics where you add the model. |
| [Inspecting the union without running it](/how-it-works#debugging-queries) | No. Use Laravel's query log. | `to_sql` | `ToSQL` |
| Keys of any type on PostgreSQL, such as UUIDs | No. The union types the key columns as `bigint`. | Yes | Yes |
| [Stable order of ties](/searching#ordering-by-a-column) | No | Yes | Yes |
