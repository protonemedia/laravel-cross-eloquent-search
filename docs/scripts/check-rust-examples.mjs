#!/usr/bin/env node
// Compiles every Laravel Rust example of the docs against a checkout of the Laravel Rust crate, then runs each one against the SQLite
// database of `examples/seed.sql` and writes what it returned to `target/docs-examples/results.json`, which
// `check-examples-agree.mjs` compares with the Laravel PHP examples.
//
// Each `rust` block becomes a module of a generated crate in `target/docs-examples`, which imports the models and
// the `Hit` enum of `rust-examples/prelude.rs`. Leading `use` lines stay at module level. A block that declares
// items (`#[derive]`, `enum`, `impl`, `fn`, ...) stays at module level as a whole. Any other block becomes the
// body of `async fn example(user, hits, minimum_views)`, so `?`, `.await`, and the variables that the examples
// assume work, and the value of its last statement or `let` is what it returned.
//
// Lines that start with `# ` are setup that the docs site hides, as in rustdoc, and compile with the example.
//
// Directives, in an HTML comment in the three lines before a block or its code group:
//   <!-- rust-check: in-prelude -->      the prelude already contains the block; check that it still does
//   <!-- rust-check: run search() -->    run an item block by awaiting `search()` from its module
//   <!-- rust-check: compile-only -->    compile the block, but don't run it, such as SQL for another database
//
// Usage: node docs/scripts/check-rust-examples.mjs <Laravel Rust crate checkout> [--compile-only]

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import { codeBlocks, DOCS_ROOT, markdownPages, PACKAGE_ROOT } from './lib/markdown.mjs'

const OUT = path.join(PACKAGE_ROOT, 'target', 'docs-examples')
const ITEM = /^(#\[|#!\[|pub |enum |struct |impl[ <]|fn |async fn |mod |trait |const |static |type )/m
const compileOnly = process.argv.includes('--compile-only')
const crate = process.argv.slice(2).find((argument) => !argument.startsWith('--'))

if (!crate || !fs.existsSync(path.join(crate, 'Cargo.toml'))) {
    console.error('Usage: node docs/scripts/check-rust-examples.mjs <Laravel Rust crate checkout> [--compile-only]')
    process.exit(1)
}

// A line that starts with `# `, or a lone `#`, is setup that the docs site hides, as in rustdoc. It runs with the example.
const withSetup = (code) => code.replace(/^#( |$)/gm, '')
const blocks = markdownPages().flatMap((page) =>
    codeBlocks(page)
        .filter((block) => block.lang === 'rust')
        .map((block) => ({ ...block, code: withSetup(block.code) })),
)
const prelude = fs.readFileSync(path.join(DOCS_ROOT, 'scripts', 'rust-examples', 'prelude.rs'), 'utf-8')
const squash = (text) => text.replace(/\s+/g, ' ').trim()

const drifted = blocks
    .filter((block) => block.directive === 'in-prelude')
    .filter((block) => !squash(prelude).includes(squash(block.code.replace(/^use .*;$/gm, ''))))

if (drifted.length) {
    for (const block of drifted) {
        console.error(`${block.page}:${block.line} is marked in-prelude, but rust-examples/prelude.rs doesn't contain it.`)
    }

    process.exit(1)
}

const examples = blocks
    .filter((block) => block.directive !== 'in-prelude')
    .map((block) => ({ ...block, module: `${block.page.replace(/\.md$/, '').replace(/[^a-z0-9]+/gi, '_')}_L${block.line}`.toLowerCase() }))

/** Split Rust code into its top-level statements, keeping a trailing block such as a `for` loop. */
function statements(code) {
    const parts = []
    let depth = 0
    let current = ''

    for (let index = 0; index < code.length; index++) {
        const character = code[index]

        if (character === '"') {
            let end = index + 1
            while (end < code.length && code[end] !== '"') end += code[end] === '\\' ? 2 : 1
            current += code.slice(index, end + 1)
            index = end
            continue
        }

        if (code.startsWith('//', index)) {
            const end = code.indexOf('\n', index)
            current += code.slice(index, end === -1 ? code.length : end)
            index = (end === -1 ? code.length : end) - 1
            continue
        }

        current += character

        if ('([{'.includes(character)) {
            depth++
        } else if (')]}'.includes(character)) {
            depth--
        } else if (character === ';' && depth === 0) {
            parts.push(current)
            current = ''
        }
    }

    return current.trim() ? [...parts, current] : parts
}

/** The body of `example`, with the value of its last statement bound to `__result`. */
function capturing(body) {
    const parts = statements(body)
    const last = parts.at(-1) ?? ''
    const bare = last.replace(/^(\s*\/\/[^\n]*\n)*/, '').trim()
    const binding = bare.match(/^let\s+(\w+)\b/)

    if (binding) {
        return `${body}\n    let __result = &${binding[1]};`
    }

    if (/^(for|while|if|match|println!|loop)\b/.test(bare) || !bare.endsWith(';')) {
        return `${body}\n    let __result = &();`
    }

    return `${parts.slice(0, -1).join('')}\n    let __result = &{ ${last.trim().replace(/;$/, '')} };`
}

function moduleSource({ code, page, line }) {
    const lines = code.split('\n')
    let split = 0

    while (split < lines.length && (/^use .*;\s*$/.test(lines[split]) || lines[split].trim() === '')) {
        split++
    }

    const uses = lines.slice(0, split).join('\n')
    const rest = lines.slice(split).join('\n')
    const header = `//! ${page}:${line}\n#![allow(unused, clippy::all)]\n\nuse crate::prelude::*;\n${uses}\n\n`

    if (ITEM.test(rest)) {
        return { source: `${header}${rest}\n`, items: true }
    }

    return {
        source: `${header}pub async fn example(user: &User, hits: Vec<Hit>, minimum_views: Option<i64>) -> laravel::Result<String> {\n${capturing(rest)}\n    Ok(crate::describe(__result))\n}\n`,
        items: false,
    }
}

fs.rmSync(path.join(OUT, 'src'), { recursive: true, force: true })
fs.rmSync(path.join(OUT, 'tests'), { recursive: true, force: true })
fs.mkdirSync(path.join(OUT, 'src'), { recursive: true })
fs.mkdirSync(path.join(OUT, 'tests'), { recursive: true })

fs.writeFileSync(
    path.join(OUT, 'Cargo.toml'),
    `# Generated by docs/scripts/check-rust-examples.mjs. Don't edit.
[package]
name = "cross-model-search-docs-examples"
version = "0.0.0"
edition = "2024"
publish = false

[workspace]

[dependencies]
cross_model_search = { package = "laravel-cross-model-search", path = ${JSON.stringify(path.resolve(crate))} }
laravel = { package = "laravel-rust", version = ">=0.5, <0.8", default-features = false, features = ["database-sqlite", "database-postgres", "database-mysql"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
tokio = { version = "1", features = ["macros", "rt-multi-thread"] }
`,
)

fs.copyFileSync(path.join(DOCS_ROOT, 'scripts', 'rust-examples', 'prelude.rs'), path.join(OUT, 'src', 'prelude.rs'))

const runs = []

// `db::query!` takes a string literal, so the seed is inlined. It has no `{` captures, which `unprepared` refuses.
const seedSql = fs.readFileSync(path.join(DOCS_ROOT, 'scripts', 'examples', 'seed.sql'), 'utf-8')

if (seedSql.includes('{')) {
    console.error('examples/seed.sql may not contain `{`, which db::query! reads as a captured variable.')
    process.exit(1)
}

const seedLiteral = JSON.stringify(seedSql)

for (const example of examples) {
    const { source, items } = moduleSource(example)
    fs.writeFileSync(path.join(OUT, 'src', `${example.module}.rs`), source)

    if (example.directive === 'compile-only') {
        continue
    }

    if (!items) {
        runs.push({ example, call: `crate_::${example.module}::example(&user, hits, Some(2500)).await` })
    } else if (example.directive === 'run') {
        runs.push({ example, call: `crate_::${example.module}::${example.argument}.await.map(|value| crate_::describe(&value))` })
    }
}

fs.writeFileSync(
    path.join(OUT, 'src', 'lib.rs'),
    `//! Generated by docs/scripts/check-rust-examples.mjs. Don't edit.

pub mod prelude;

/// The \`crate::models\` module that the examples import from.
pub mod models {
    pub use crate::prelude::*;
}

/// What an example returned, in the words that the Laravel PHP runner uses: the labels of the results, such as
/// \`results: Post#1,Video#2\`, a page of them, a count, or a list of terms.
pub fn describe<T: serde::Serialize + ?Sized>(value: &T) -> String {
    use serde_json::Value;

    let label = |hit: &Value| Some(format!("{}#{}", hit.get("type")?.as_str()?, hit.get("id")?));
    let labels = |hits: &[Value]| {
        hits.iter()
            .map(|hit| label(hit).unwrap_or_else(|| hit.to_string()))
            .collect::<Vec<_>>()
            .join(",")
    };

    match serde_json::to_value(value).unwrap_or(Value::Null) {
        Value::Null => "none".to_owned(),
        Value::Number(count) => format!("count: {count}"),
        Value::Array(items) if !items.is_empty() && items.iter().all(Value::is_string) => {
            format!("terms: {}", items.iter().filter_map(Value::as_str).collect::<Vec<_>>().join(","))
        }
        Value::Array(items) => format!("results: {}", labels(&items)),
        Value::Object(page) if page.contains_key("data") => {
            let items = page["data"].as_array().cloned().unwrap_or_default();
            match page.get("total") {
                Some(total) => format!("page of {total}: {}", labels(&items)),
                None => format!("page: {}", labels(&items)),
            }
        }
        other => other.to_string(),
    }
}

${examples.map(({ module }) => `pub mod ${module};`).join('\n')}
`,
)

fs.writeFileSync(
    path.join(OUT, 'tests', 'run.rs'),
    `//! Generated by docs/scripts/check-rust-examples.mjs. Don't edit.

use cross_model_search_docs_examples as crate_;
use crate_::prelude::*;
use laravel::config::database::ConnectionConfig;
use laravel::db;
use laravel::testing::prelude::*;

fn app() -> Application {
    Application::configure()
        .for_testing(env!("CARGO_MANIFEST_DIR"))
        .with_config(|config, _| {
            let mut connection = ConnectionConfig::new("sqlite::memory:");
            connection.max_connections = 1;
            config.database.default = "app".into();
            config.database.add_connection("app", connection);
        })
        .create()
}

#[tokio::test]
async fn run_every_example() {
    let mut results = serde_json::Map::new();

${runs
    .map(
        ({ example, call }) => `    {
        let app = app();
        let described = app
            .scope(async || -> laravel::Result<String> {
                db::query!(${seedLiteral}).unprepared().await?;
                let user = User::query().first().await?.expect("the seed has a user");
                let hits = Hit::search("howto").add(Post::title).add(Video::title).get().await?;
                ${call}
            })
            .await;
        results.insert(${JSON.stringify(`${example.page}:${example.line}`)}.to_owned(), match described {
            Ok(text) => text.into(),
            Err(error) => format!("error: {error}").into(),
        });
    }`,
    )
    .join('\n')}

    std::fs::write(
        concat!(env!("CARGO_MANIFEST_DIR"), "/results.json"),
        serde_json::to_string_pretty(&results).unwrap(),
    )
    .unwrap();
}
`,
)

const env = { ...process.env, CARGO_TARGET_DIR: path.join(PACKAGE_ROOT, 'target'), PATH: `${process.env.HOME}/.cargo/bin:${process.env.PATH}` }

console.log(`${blocks.length - examples.length} examples match the prelude. Checking ${examples.length} Laravel Rust examples from ${new Set(examples.map(({ page }) => page)).size} pages...`)

const check = spawnSync('cargo', ['check', '--quiet', '--message-format', 'short', '--all-targets'], { cwd: OUT, stdio: 'inherit', env })

if (check.status !== 0) {
    console.error('\nSome Laravel Rust examples failed to compile. Each file in target/docs-examples/src names its page and line.')
    process.exit(check.status ?? 1)
}

console.log(`All ${examples.length} Laravel Rust examples compile.`)

if (compileOnly) {
    process.exit(0)
}

const run = spawnSync('cargo', ['test', '--quiet', '--test', 'run'], { cwd: OUT, stdio: 'inherit', env })

if (run.status !== 0) {
    process.exit(run.status ?? 1)
}

const results = JSON.parse(fs.readFileSync(path.join(OUT, 'results.json'), 'utf-8'))
const failed = Object.entries(results).filter(([, text]) => text.startsWith('error:'))

for (const [where, text] of Object.entries(results)) {
    console.log(`  ${where.padEnd(42)} ${text}`)
}

if (failed.length) {
    console.error(`\n${failed.length} of ${runs.length} Laravel Rust examples failed when run.`)
    process.exit(1)
}

console.log(`Ran ${runs.length} Laravel Rust examples without errors. Results: target/docs-examples/results.json`)
