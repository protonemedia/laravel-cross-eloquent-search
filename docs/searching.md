---
title: Searching
description: Search several models at once, match terms with wildcards or exactly, sort the combined results, and paginate them.
---

# Searching

## Basic Usage {#basic-usage}

Start your search by adding one or more models to search through. Call the `add` method with the model and the column you'd like to search through, then run the search with the search term.

In Laravel PHP, `add` takes the model's class name, and the `search` method takes the term and returns an Eloquent collection. In Laravel Rust, the term starts the search, `add` takes the model's typed column, and the `get` method returns a `Vec` of your [result type](/installation#declaring-the-result-type). In Laravel Go, `crossmodelsearch.New` starts the search with the term, `Add` takes the model as a type argument and the column names, and the `Get` method returns a `[]any` of models:

::: code-group

```php [Laravel PHP]
use ProtoneMedia\LaravelCrossEloquentSearch\Search;

$results = Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->search('howto');
```

```rust [Laravel Rust]
let hits = Hit::search("howto")
    .add(Post::title)
    .add(Video::title)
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
hits, err := crossmodelsearch.New("howto").
	Add[models.Post]("title").
	Add[models.Video]("title").
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

The results are sorted in ascending order by the *updated* column by default, which is the `updated_at` column in most cases. Models without timestamps are sorted by their primary key. You may also [order by another column](#ordering-by-a-column).

Laravel PHP reads the *updated* column from the model, so a [customized](https://laravel.com/docs/master/eloquent#timestamps) `UPDATED_AT` constant or `getUpdatedAtColumn` method changes it. Laravel Rust uses the model's `updated_at` field. Laravel Go uses the model's `updated_at` column.

<a id="starting-with-new"></a>

### Starting a Search {#starting-a-search}

To keep your indentation consistent, you may start a Laravel PHP search with the `new` method on the facade. In Laravel Rust, `Search::new` does the same as your result type's `search` function, which helps when the type implements [`SearchResult` by hand](/how-it-works#implementing-searchresult-by-hand). A Laravel Go search is a value, so you may store it in a variable and run it later:

::: code-group

```php [Laravel PHP]
Search::new()
    ->add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->search('howto');
```

```rust [Laravel Rust]
use cross_model_search::Search;

Search::<Hit>::new("howto")
    .add(Post::title)
    .add(Video::title)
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
search := crossmodelsearch.New("howto").
	Add[models.Post]("title").
	Add[models.Video]("title")

hits, err := search.Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

### Handling the Results {#handling-the-results}

A Laravel PHP search returns the models themselves. A Laravel Rust search returns a variant of your enum for each result, so you handle each model with a `match`. The compiler reports a model that you add to the enum but forget to handle. A Laravel Go search returns the model values, so you handle each model with a type switch:

::: code-group

```php [Laravel PHP]
foreach ($results as $result) {
    echo match (true) {
        $result instanceof Post => "Post: {$result->title}",
        $result instanceof Video => "Video: {$result->title}",
    };
}
```

```rust [Laravel Rust]
# let hits = Hit::search("howto").add(Post::title).add(Video::title).get().await?;
for hit in &hits {
    match hit {
        Hit::Post(post) => println!("Post: {}", post.title),
        Hit::Video(video) => println!("Video: {}", video.title),
        Hit::Comment(comment) => println!("Comment: {}", comment.body),
        Hit::Blog(blog) => println!("Blog: {}", blog.title),
        Hit::Page(page) => println!("Page: {}", page.title),
    }
}
```

```go [Laravel Go]
# import (
# 	"fmt"
#
# 	"app/models"
# )
#
# func _(hits []any) {
for _, hit := range hits {
	switch hit := hit.(type) {
	case models.Post:
		fmt.Println("Post:", hit.Title)
	case models.Video:
		fmt.Println("Video:", hit.Title)
	}
}
# }
```

:::

### Conditional Clauses {#conditional-clauses}

The `when` method applies clauses only when a condition is true. For example, you may search posts only for verified users and videos only for admins:

::: code-group

```php [Laravel PHP]
// $user is the authenticated user.
Search::new()
    ->when($user->isVerified(), fn ($search) => $search->add(Post::class, 'title'))
    ->when($user->isAdmin(), fn ($search) => $search->add(Video::class, 'title'))
    ->search('howto');
```

```rust [Laravel Rust]
// user is the authenticated user.
Hit::search("howto")
    .when(user.is_verified(), |search| search.add(Post::title))
    .when(user.is_admin(), |search| search.add(Video::title))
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
# func _(r *web.Request, verified, admin bool) *web.Response {
// verified and admin come from the authenticated user.
hits, err := crossmodelsearch.New("howto").
	When(verified, func(s *crossmodelsearch.Search) *crossmodelsearch.Search {
		return s.Add[models.Post]("title")
	}).
	When(admin, func(s *crossmodelsearch.Search) *crossmodelsearch.Search {
		return s.Add[models.Video]("title")
	}).
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

A search without any models fails, as described in [Errors](/how-it-works#errors).

To apply clauses with an optional value, pass the value to `when` in Laravel PHP, which hands it to the closure when it's truthy. Laravel Rust has the `when_some` method for an `Option`. In Laravel Go, pass the check of the value to `When`, and the closure reads the value itself:

::: code-group

```php [Laravel PHP]
// $minimumViews is an optional filter, such as a query parameter.
Search::add(Post::class, 'title')
    ->when($minimumViews, fn ($search, $views) => $search->add(Video::where('views', '>=', $views), 'title'))
    ->search('howto');
```

```rust [Laravel Rust]
// minimum_views is an optional filter, such as a query parameter.
Hit::search("howto")
    .add(Post::title)
    .when_some(minimum_views, |search, views| {
        search.add_query(Video::query().filter(Video::views.ge(views)), Video::title)
    })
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
# func _(r *web.Request, minimumViews int64) *web.Response {
// minimumViews is an optional filter, such as a query parameter.
hits, err := crossmodelsearch.New("howto").
	Add[models.Post]("title").
	When(minimumViews > 0, func(s *crossmodelsearch.Search) *crossmodelsearch.Search {
		videos := model.Query[models.Video]().WhereGe("views", minimumViews)

		return s.AddQuery(videos, "title")
	}).
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

### Reusing a Search {#tapping-into-the-searcher}

In Laravel PHP, the `tap` method hands the searcher to a closure in the middle of a chain. In Laravel Rust and Laravel Go, a search is a plain value, so you may write a function that takes and returns it, and call that function wherever the same clauses apply:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->tap(fn ($searcher) => $searcher->orderByDesc())
    ->search('laravel');
```

<!-- rust-check: run latest("laravel") -->
```rust [Laravel Rust]
use cross_model_search::Search;

fn newest_first(search: Search<Hit>) -> Search<Hit> {
    search.order_by_desc()
}

pub async fn latest(terms: &str) -> laravel::Result<Vec<Hit>> {
    newest_first(
        Hit::search(terms)
            .add(Post::title)
            .add(Video::title),
    )
    .get()
    .await
}
```

```go [Laravel Go]
# import (
# 	"context"
#
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
#
# 	"app/models"
# )
#
func newestFirst(search *crossmodelsearch.Search) *crossmodelsearch.Search {
	return search.OrderByDesc()
}

func Latest(ctx context.Context, terms string) ([]any, error) {
	return newestFirst(
		crossmodelsearch.New(terms).
			Add[models.Post]("title").
			Add[models.Video]("title"),
	).Get(ctx)
}
```

:::

A Laravel Rust search may also be cloned and run more than once, and its `Debug` output lists its terms, models, and options. Each method of a Laravel Go search returns a new search and leaves the one you called it on unchanged, so you may run a search more than once and build several searches from one.

## Matching Terms {#matching-terms}

The search splits the search term into keywords and matches each keyword in each column. The options below change how a keyword matches.

### Wildcards {#wildcards}

By default, each keyword gets a wildcard at its end, for partial matching. The search term `apple ios` matches values that start with `apple` or with `ios`. To match a keyword anywhere in a value, call the `beginWithWildcard` method, which matches `%apple%` and `%ios%`:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->beginWithWildcard()
    ->search('os');
```

```rust [Laravel Rust]
Hit::search("os")
    .add(Post::title)
    .add(Video::title)
    .begin_with_wildcard()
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
hits, err := crossmodelsearch.New("os").
	Add[models.Post]("title").
	Add[models.Video]("title").
	BeginWithWildcard().
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

*Note: in version 1 of the Laravel PHP package, this method was called `startWithWildcard`.*

To stop adding a wildcard to the end of each keyword, call the `endWithWildcard` method with `false` in Laravel PHP, the `dont_end_with_wildcard` method in Laravel Rust, or the `EndWithWildcard` method with `false` in Laravel Go. This example matches titles that end with *os*, such as *macOS*:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->beginWithWildcard()
    ->endWithWildcard(false)
    ->search('os');
```

```rust [Laravel Rust]
Hit::search("os")
    .add(Post::title)
    .add(Video::title)
    .begin_with_wildcard()
    .dont_end_with_wildcard()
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
hits, err := crossmodelsearch.New("os").
	Add[models.Post]("title").
	Add[models.Video]("title").
	BeginWithWildcard().
	EndWithWildcard(false).
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

The implementations treat a few terms differently:

| | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| `%` and `_` in a term | Wildcards, so `100%` also matches `1000` | Match only themselves | Match only themselves, so `100%` doesn't match `1000` |
| Case | Ignored on MySQL and SQLite with their default collations. Compared on PostgreSQL, unless you call [`ignoreCase`](#ignoring-case). | Ignored on every database. PostgreSQL uses `ilike`. | Ignored on MySQL and SQLite with their default collations. Compared on PostgreSQL, unless you call [`IgnoreCase`](#ignoring-case). |
| Both wildcards off | `column LIKE 'term'` | `lower(column) = lower(term)` | `column LIKE 'term'` |

### Exact Match {#exact-match}

To match only values that equal a keyword, call the `exactMatch` method. It turns off both wildcards and compares with `=` instead of `LIKE`, so only records with the title "Laravel" match, not titles that contain "Laravel":

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->exactMatch()
    ->search('Laravel');
```

```rust [Laravel Rust]
Hit::search("Laravel")
    .add(Post::title)
    .add(Video::title)
    .exact_match()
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
hits, err := crossmodelsearch.New("Laravel").
	Add[models.Post]("title").
	Add[models.Video]("title").
	ExactMatch().
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

The database's collation decides whether case matters for `=`. The default collations of PostgreSQL and SQLite compare case, and MySQL's don't.

An exact match still splits the search term into keywords, so `eloquent howto` matches values that equal *eloquent* or *howto*, and not *Eloquent howto*. To match a whole value of several words, wrap it in double quotes or turn off parsing, as described in [Multi-word Search](#multi-word-search).

### Ignoring Case {#ignoring-case}

The `ignoreCase` method lowercases each keyword and compares it with the lowercased column. Combined with an exact match, it finds *Laravel*, *laravel*, and *LARAVEL*, but not *Laravel tips*:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->exactMatch()
    ->ignoreCase()
    ->search('laravel');
```

```rust [Laravel Rust]
Hit::search("laravel")
    .add(Post::title)
    .exact_match()
    .ignore_case()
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
hits, err := crossmodelsearch.New("laravel").
	Add[models.Post]("title").
	ExactMatch().
	IgnoreCase().
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Laravel Rust's other matches already ignore case, so `ignore_case` only changes exact matches there. In Laravel PHP and Laravel Go, it also makes `LIKE` matches ignore case on PostgreSQL.

In Laravel Go, `IgnoreCase` lowers a relationship's column only when you add it with [`Through`](/columns-and-relationships#typed-relationships-in-laravel-go), which knows the related model. A relationship column in dot notation, such as `"comments.body"`, is searched with the keyword as you wrote it. On MySQL and SQLite, its matches still ignore case. On PostgreSQL, case matters for it.

### Multi-word Search {#multi-word-search}

Multi-word search is supported out of the box. Wrap a phrase in double quotes to search for it as one keyword:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->search('"macos big sur"');
```

```rust [Laravel Rust]
Hit::search("\"macos big sur\"")
    .add(Post::title)
    .add(Video::title)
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
hits, err := crossmodelsearch.New(`"macos big sur"`).
	Add[models.Post]("title").
	Add[models.Video]("title").
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

To search for the whole term as one keyword without quotes, call the `dontParseTerm` method:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->dontParseTerm()
    ->search('macos big sur');
```

```rust [Laravel Rust]
Hit::search("macos big sur")
    .add(Post::title)
    .add(Video::title)
    .dont_parse_term()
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
hits, err := crossmodelsearch.New("macos big sur").
	Add[models.Post]("title").
	Add[models.Video]("title").
	DontParseTerm().
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Every implementation splits terms the way PHP's `str_getcsv` does: spaces separate the keywords, and double quotes keep a phrase together. Laravel PHP and Laravel Go also follow its rarer rules, which leave out a tab before a phrase's opening quote and keep the character after a backslash inside a phrase. Laravel PHP leaves out the keyword `0`, so its search for `0` matches every model, while Laravel Rust and Laravel Go search for it. The [standalone parser](/results#standalone-parser) runs the same parser on its own.

## Sorting {#sorting}

The database sorts the combined results of every model, so a page of results is in the right order even when it mixes models.

### Ordering by a Column {#ordering-by-a-column}

To sort the results by another column, pass the column to the `add` method as its third argument in Laravel PHP, call the `order_by` method in Laravel Rust, or call the `OrderBy` method right after `Add` in Laravel Go. Call the `orderByDesc` method to sort the results in descending order:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title', 'published_at')
    ->add(Video::class, 'title', 'released_at')
    ->orderByDesc()
    ->search('learn');
```

```rust [Laravel Rust]
Hit::search("learn")
    .add(Post::title)
    .add(Video::title)
    .order_by(Post::published_at)
    .order_by(Video::released_at)
    .order_by_desc()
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
hits, err := crossmodelsearch.New("learn").
	Add[models.Post]("title").OrderBy("published_at").
	Add[models.Video]("title").OrderBy("released_at").
	OrderByDesc().
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Laravel Rust's `order_by` orders the model that the column belongs to, so `Post::published_at` orders the posts, wherever you call it in the chain. A search that doesn't add the model ignores its order column, so a model you add with `when` may keep an unconditional `order_by`. Laravel Go's `OrderBy` orders the model added last, as Laravel PHP's `orderBy` does.

The search compares the order columns of all models with each other, so give them comparable types, such as each model's publication date. On PostgreSQL, the order columns are compared as text, because PostgreSQL combines the rows of a union only when each column has one type. Dates and times sort correctly as text, but numbers don't: `10` sorts before `9`.

On SQLite, dates and times are text, and Laravel PHP and Laravel Go write them differently from Laravel Rust: `2026-12-01 23:58:37` and `2026-12-01T23:58:36+00:00`. In a database that Laravel Rust and one of the others have written to, such as during a move from one to the other, the results don't sort by time: on the same day, every row that Laravel Rust wrote sorts after every row that the others wrote. Convert the rows that Laravel PHP or Laravel Go wrote to one format, such as with `replace(updated_at, ' ', 'T') || '+00:00'` for UTC times.

Laravel Rust and Laravel Go break ties between equal values by the order in which you added the models, and then by their keys, so each page holds the same results every time. Laravel PHP leaves the order of ties to the database.

### Ordering by Relevance {#ordering-by-relevance}

The `orderByRelevance` method sorts the results by the number of occurrences of the search terms. Imagine these two sentences:

* Apple introduces iPhone 13 and iPhone 13 mini
* Apple unveils new iPad mini with breakthrough performance in stunning new design

A search for *Apple iPad* puts the second sentence first, as it holds more matches of the search terms:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->beginWithWildcard()
    ->orderByRelevance()
    ->search('Apple iPad');
```

```rust [Laravel Rust]
Hit::search("Apple iPad")
    .add(Post::title)
    .begin_with_wildcard()
    .order_by_relevance()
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
hits, err := crossmodelsearch.New("Apple iPad").
	Add[models.Post]("title").
	BeginWithWildcard().
	OrderByRelevance().
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Laravel PHP and Laravel Go don't support ordering by relevance when you search through (nested) relationships. Such a search throws an exception in Laravel PHP and returns `crossmodelsearch.ErrOrderByRelevance` in Laravel Go, as described in [Errors](/how-it-works#errors). Laravel Rust counts the terms in each model's own columns only, so a model that matches only through a relationship ranks as if the terms appear zero times:

::: code-group

```rust [Laravel Rust]
use cross_model_search::through;

Hit::search("solution")
    .add((Post::title, through(Post::comments, Comment::body)))
    .order_by_relevance()
    .get()
    .await?;
```

```go [Laravel Go]
# import (
# 	"errors"
#
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
search := crossmodelsearch.New("solution").
	Add[models.Post]("title", "comments.body")

hits, err := search.OrderByRelevance().Get(r)
if errors.Is(err, crossmodelsearch.ErrOrderByRelevance) {
	hits, err = search.Get(r)
}
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Laravel PHP and Laravel Go count term occurrences for every model, including models you add with `addFullText` or `AddFullText`. Laravel Rust orders a model added with [`add_full_text`](/columns-and-relationships#full-text-search) by the database's own score on MySQL and PostgreSQL. That score uses another scale than the occurrence count, so a Laravel Rust search that orders `add` and `add_full_text` models by relevance together may mix them unevenly.

### Ordering by Model Type {#ordering-by-model-type}

To sort the results by model type, call the `orderByModel` method with your preferred order of the models. Laravel Rust takes the models as a tuple type, and Laravel Go takes a zero value of each model:

::: code-group

```php [Laravel PHP]
Search::new()
    ->add(Comment::class, ['body'])
    ->add(Post::class, ['title'])
    ->add(Video::class, ['title', 'description'])
    ->orderByModel([
        Post::class, Video::class, Comment::class,
    ])
    ->search('Artisan School');
```

```rust [Laravel Rust]
Hit::search("Artisan School")
    .add(Comment::body)
    .add(Post::title)
    .add((Video::title, Video::description))
    .order_by_model::<(Post, Video, Comment)>()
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
hits, err := crossmodelsearch.New("Artisan School").
	Add[models.Comment]("body").
	Add[models.Post]("title").
	Add[models.Video]("title", "description").
	OrderByModel(models.Post{}, models.Video{}, models.Comment{}).
	Get(r)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Models you leave out come last. Within each model, the results keep the regular order, or the relevance order when you also call `orderByRelevance`.

## Pagination {#pagination}

We highly recommend paginating your results. Call the `paginate` method to get one page of the results, with a paginator that knows the total number of results.

In Laravel PHP, call `paginate` before `search`, which then returns an instance of `\Illuminate\Contracts\Pagination\LengthAwarePaginator`. Its arguments are [the same](https://laravel.com/docs/master/pagination#introduction) as those of Laravel's database paginator, with 15 results per page by default. In Laravel Rust, `paginate` takes the number of results per page and returns a page that you `.await` for a `Paginator`. In Laravel Go, `Paginate` takes the request and the page that `r.Page` reads from it, and returns a `*pagination.Paginator[any]`:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->paginate()
    ->search('build');
```

```rust [Laravel Rust]
Hit::search("build")
    .add(Post::title)
    .add(Video::title)
    .paginate(15)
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
hits, err := crossmodelsearch.New("build").
	Add[models.Post]("title").
	Add[models.Video]("title").
	Paginate(r, r.Page(15))
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Each reads the current page from the request's `page` query parameter. You may choose another parameter name and page number. Laravel PHP takes them as the second and third arguments of `paginate`, Laravel Rust through the `page_name` and `page` methods, and Laravel Go through `r.PageNamed` and the `Number` field of the page it returns:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->paginate($perPage = 15, $pageName = 'page', $page = 1)
    ->search('build');
```

```rust [Laravel Rust]
Hit::search("build")
    .add(Post::title)
    .add(Video::title)
    .paginate(15)
    .page_name("page")
    .page(1)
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
page := r.PageNamed("page", 15)
page.Number = 1

hits, err := crossmodelsearch.New("build").
	Add[models.Post]("title").
	Add[models.Video]("title").
	Paginate(r, page)
# 	_, _ = hits, err
# 	return nil
# }
```

:::

### Simple Pagination {#simple-pagination}

You may also use [simple pagination](https://laravel.com/docs/master/pagination#simple-pagination), which skips counting the results. Laravel PHP returns an instance of `\Illuminate\Contracts\Pagination\Paginator`, Laravel Rust a `SimplePaginator`, and Laravel Go a `*pagination.SimplePaginator[any]`. None of them is length aware:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->simplePaginate()
    ->search('build');
```

```rust [Laravel Rust]
Hit::search("build")
    .add(Post::title)
    .add(Video::title)
    .simple_paginate(15)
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
hits, err := crossmodelsearch.New("build").
	Add[models.Post]("title").
	Add[models.Video]("title").
	SimplePaginate(r, r.Page(15))
# 	_, _ = hits, err
# 	return nil
# }
```

:::

Simple pagination takes the same page name and page number as `paginate`.

### Query String Parameters {#query-string-parameters}

Laravel Rust's page links keep the request's whole query string, so page 2 of `/search?q=build` links to `/search?q=build&page=2`. Laravel PHP keeps the query string once you call the `withQueryString` method, which reads the current request's query string by default. Laravel Go keeps it once you call the paginator's `WithQueryString` method:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->paginate(15)
    ->withQueryString()
    ->search('build');
```

```rust [Laravel Rust]
Hit::search("build")
    .add(Post::title)
    .add(Video::title)
    .paginate(15)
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
hits, err := crossmodelsearch.New("build").
	Add[models.Post]("title").
	Add[models.Video]("title").
	Paginate(r, r.Page(15))
if err != nil {
	return web.Fail(err)
}

return web.JSON(hits.WithQueryString())
# }
```

:::

To add your own parameters to the page links, pass them to `withQueryString` in Laravel PHP, which then uses them instead of the request's query string. In Laravel Rust, call the paginator's `appends` method, which adds them to the request's query string. In Laravel Go, pass them to the paginator's `Appends` method as `url.Values`, which it uses instead of the request's query string:

::: code-group

```php [Laravel PHP]
Search::add(Post::class, 'title')
    ->add(Video::class, 'title')
    ->paginate(15)
    ->withQueryString(['filter' => 'active', 'sort' => 'date'])
    ->search('build');
```

```rust [Laravel Rust]
Hit::search("build")
    .add(Post::title)
    .add(Video::title)
    .paginate(15)
    .await?
    .appends([("filter", "active"), ("sort", "date")]);
```

```go [Laravel Go]
# import (
# 	"net/url"
#
# 	crossmodelsearch "github.com/protonemedia/laravel-go-cross-model-search"
# 	"go.laravel.com/web"
#
# 	"app/models"
# )
#
# func _(r *web.Request) *web.Response {
hits, err := crossmodelsearch.New("build").
	Add[models.Post]("title").
	Add[models.Video]("title").
	Paginate(r, r.Page(15))
if err != nil {
	return web.Fail(err)
}

return web.JSON(hits.Appends(url.Values{"filter": {"active"}, "sort": {"date"}}))
# }
```

:::
