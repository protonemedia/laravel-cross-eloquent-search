---
title: Community
description: Run the tests, read the changelog, contribute, report security issues, and find other Laravel packages by the same authors.
---

# Community

## Testing {#testing}

Run the test suite with Composer, Cargo, or the `go` command:

::: code-group

```bash [Laravel PHP]
composer test
```

```bash [Laravel Rust]
cargo test
```

```bash [Laravel Go]
go test -race ./...
```

:::

The Laravel PHP tests run against MySQL by default. Set the `DB_CONNECTION` environment variable to `sqlite` or `pgsql` to use another database. The Laravel Rust tests run against in-memory SQLite, and compare the SQL that a search compiles for MySQL and PostgreSQL. The Laravel Go tests run against in-memory SQLite too, and compare the SQL that a search compiles for MySQL and PostgreSQL.

### Testing the Documentation {#testing-the-documentation}

The documentation lives in the Laravel PHP package and has its own checks, which you may run from its root. The example checks run every Laravel PHP and Laravel Rust example against the same SQLite database and compare what each pair returns, and every Laravel Go example compiles:

```bash
pnpm install
pnpm docs:build                     # Build the site.
pnpm docs:check-links               # Check internal links and the sidebar.
pnpm docs:check-rust ../rust-crate  # Compile and run every Laravel Rust example against a checkout of the crate.
pnpm docs:check-go                  # Compile every Laravel Go example.
pnpm docs:check-php ../php-copy     # Run every Laravel PHP example in a copy of that package.
pnpm docs:check-agree ../php-copy   # Compare the results of each pair of examples.
pnpm docs:dev                       # Preview the site on http://127.0.0.1:5180.
```

The Laravel PHP checks write into the package they run in, so point them at a copy of this package with its Composer dependencies installed. The Laravel Go check compiles the examples against the Laravel Go module's `main` branch, as `docs/scripts/go-examples/go.mod` pins it.

## Changelog {#changelog}

Please see the CHANGELOG of [Laravel PHP](https://github.com/protonemedia/laravel-cross-eloquent-search/blob/master/CHANGELOG.md), [Laravel Rust](https://github.com/protonemedia/laravel-rust-cross-model-search/blob/main/CHANGELOG.md), and [Laravel Go](https://github.com/protonemedia/laravel-go-cross-model-search/blob/main/CHANGELOG.md) for more information about what has changed recently.

## Contributing {#contributing}

Please see the CONTRIBUTING guide of [Laravel PHP](https://github.com/protonemedia/laravel-cross-eloquent-search/blob/master/CONTRIBUTING.md), [Laravel Rust](https://github.com/protonemedia/laravel-rust-cross-model-search/blob/main/CONTRIBUTING.md), and [Laravel Go](https://github.com/protonemedia/laravel-go-cross-model-search/blob/main/CONTRIBUTING.md) for details.

## Security {#security}

To report a security-related issue, please email <pascal@protone.media> for Laravel PHP, or <code@protone.media> for Laravel Rust and Laravel Go, instead of using the issue tracker.

## Credits {#credits}

* [Pascal Baljet](https://github.com/protonemedia)
* [All Contributors](https://github.com/protonemedia/laravel-cross-eloquent-search/graphs/contributors)

## License {#license}

The MIT License (MIT). Please see [License File](https://github.com/protonemedia/laravel-cross-eloquent-search/blob/master/LICENSE.md) for more information.

## Treeware {#treeware}

This package is [Treeware](https://treeware.earth). We ask that you [**buy the world a tree**](https://plant.treeware.earth/pascalbaljetmedia/laravel-cross-eloquent-search) once you use it in production, to thank us for our work. By contributing to the Treeware forest, you'll create employment for local families and restore wildlife habitats.

## Other Laravel Packages {#other-laravel-packages}

* [Inertia Modal](https://inertiaui.com/inertia-modal/docs/introduction): Open any route in a Modal or Slideover without changing your existing routes or controllers.
* [`Inertia Table`](https://inertiaui.com/inertia-table?utm_source=github&utm_campaign=laravel-cross-eloquent-search): The Ultimate Table for Inertia.js with built-in Query Builder.
* [`Laravel Blade On Demand`](https://github.com/protonemedia/laravel-blade-on-demand): Laravel package to compile Blade templates in memory.
* [`Laravel Eloquent Scope as Select`](https://github.com/protonemedia/laravel-eloquent-scope-as-select): Stop duplicating your Eloquent query scopes and constraints in PHP. This package lets you re-use your query scopes and constraints by adding them as a subquery.
* [`Laravel FFMpeg`](https://github.com/protonemedia/laravel-ffmpeg): This package provides an integration with FFmpeg for Laravel. The storage of the files is handled by Laravel's Filesystem.
* [`Laravel MinIO Testing Tools`](https://github.com/protonemedia/laravel-minio-testing-tools): Run your tests against a MinIO S3 server.
* [`Laravel Mixins`](https://github.com/protonemedia/laravel-mixins): A collection of Laravel goodies.
* [`Laravel Paddle`](https://github.com/protonemedia/laravel-paddle): Paddle.com API integration for Laravel with support for webhooks/events.
* [`Laravel Task Runner`](https://github.com/protonemedia/laravel-task-runner): Write Shell scripts like Blade Components and run them locally or on a remote server.
* [`Laravel Verify New Email`](https://github.com/protonemedia/laravel-verify-new-email): This package adds support for verifying new email addresses: when a user updates its email address, it won't replace the old one until the new one is verified.
* [`Laravel XSS Protection`](https://github.com/protonemedia/laravel-xss-protection): Laravel Middleware to protect your app against Cross-site scripting (XSS). It sanitizes request input and Blade echo statements.
