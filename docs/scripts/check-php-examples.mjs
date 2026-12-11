#!/usr/bin/env node
// Runs every Laravel PHP example of the docs against the Laravel PHP package, on the SQLite database of
// examples/seed.sql, and writes what each one returned to <copy>/tests/DocsExamples/results.json, which
// check-examples-agree.mjs compares with the Laravel Rust examples.
//
// The PHP package must be a copy with its Composer dependencies installed. This script writes into its
// `tests/DocsExamples` folder, so point it at a disposable copy, never at a checkout you commit from:
//
//   rsync -a --exclude .git --exclude node_modules ./ /tmp/php-pkg/ && (cd /tmp/php-pkg && composer install)
//   node docs/scripts/check-php-examples.mjs /tmp/php-pkg
//
// A `<!-- php-check: lint -->` comment before a code group only lints its PHP example, for examples that
// declare classes or show output.

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import { codeBlocks, DOCS_ROOT, markdownPages } from './lib/markdown.mjs'

const target = process.argv[2]

if (!target || !fs.existsSync(path.join(target, 'vendor', 'autoload.php'))) {
    console.error('Usage: node docs/scripts/check-php-examples.mjs <copy of the PHP package with vendor/ installed>')
    process.exit(1)
}

if (fs.existsSync(path.join(target, '.git'))) {
    console.error(`${target} is a Git checkout. Point the script at a disposable copy instead.`)
    process.exit(1)
}

const examples = markdownPages().flatMap((page) =>
    codeBlocks(page)
        .filter((block) => block.lang === 'php')
        .map(({ page, line, code, label, directive }) => ({ page, line, code, label, directive })),
)

const out = path.join(target, 'tests', 'DocsExamples')
fs.mkdirSync(out, { recursive: true })
fs.writeFileSync(path.join(out, 'docs-examples.json'), JSON.stringify(examples, null, 2))

for (const file of ['DocsModels.php', 'DocsExamplesTest.php']) {
    fs.copyFileSync(path.join(DOCS_ROOT, 'scripts', 'php-examples', file), path.join(out, file))
}

fs.copyFileSync(path.join(DOCS_ROOT, 'scripts', 'examples', 'seed.sql'), path.join(out, 'seed.sql'))
fs.rmSync(path.join(out, 'results.json'), { force: true })

console.log(`Running ${examples.length} Laravel PHP examples from ${new Set(examples.map(({ page }) => page)).size} pages...`)

const result = spawnSync('vendor/bin/phpunit', ['--no-coverage', 'tests/DocsExamples/DocsExamplesTest.php'], {
    cwd: target,
    stdio: 'inherit',
    env: { ...process.env, DB_CONNECTION: 'sqlite' },
})

if (result.status === 0) {
    console.log(`Results: ${path.join(out, 'results.json')}`)
}

process.exit(result.status ?? 1)
