#!/usr/bin/env node
// Compares what each pair of examples returned: the Laravel PHP and the Laravel Rust block of a code group ran
// against the same database (examples/seed.sql), so they must find the same models, in the same order, on the same
// page. Run check-rust-examples.mjs and check-php-examples.mjs first.
//
// A `<!-- rust-check: differs reason -->` directive on the Laravel Rust block accepts a difference that the page
// documents next to the example.
//
// Usage: node docs/scripts/check-examples-agree.mjs <PHP package copy>

import fs from 'node:fs'
import path from 'node:path'

import { codeBlocks, markdownPages, PACKAGE_ROOT } from './lib/markdown.mjs'

const php = JSON.parse(fs.readFileSync(path.join(process.argv[2] ?? '', 'tests', 'DocsExamples', 'results.json'), 'utf-8'))
const rust = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'target', 'docs-examples', 'results.json'), 'utf-8'))

let agreed = 0
const accepted = []
const skipped = []
const disagreed = []

for (const page of markdownPages()) {
    const groups = Map.groupBy(codeBlocks(page).filter((block) => block.group !== null), (block) => block.group)

    for (const blocks of groups.values()) {
        const phpBlock = blocks.find((block) => block.lang === 'php')
        const rustBlock = blocks.find((block) => block.lang === 'rust')

        if (!phpBlock || !rustBlock) {
            continue
        }

        const where = `${page}:${phpBlock.line}`
        const left = php[`${page}:${phpBlock.line}`]
        const right = rust[`${page}:${rustBlock.line}`]

        if (left === undefined || right === undefined) {
            skipped.push(`${where}: ${left === undefined ? 'Laravel PHP' : 'Laravel Rust'} example didn't run (${phpBlock.directive ?? rustBlock.directive ?? 'no value'})`)
        } else if (left === right) {
            agreed++
        } else if (rustBlock.directive === 'differs') {
            accepted.push(`${where}: ${rustBlock.argument}\n    Laravel PHP:  ${left}\n    Laravel Rust: ${right}`)
        } else {
            disagreed.push(`${where}\n    Laravel PHP:  ${left}\n    Laravel Rust: ${right}`)
        }
    }
}

console.log(`${agreed} pairs of examples returned the same results.`)

for (const [title, list] of [['Documented differences', accepted], ['Not compared', skipped]]) {
    if (list.length) {
        console.log(`\n${title}:\n- ${list.join('\n- ')}`)
    }
}

if (disagreed.length) {
    console.error(`\nThese pairs returned different results:\n- ${disagreed.join('\n- ')}`)
    process.exit(1)
}
