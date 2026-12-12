#!/usr/bin/env node
// Checks the built site: every internal link and #anchor resolves, every sidebar entry has a page, every page
// is in the sidebar, and no page loads an external script. Run `pnpm docs:build` first; this reads its output
// (the production build in dist/open-source-docs/laravel-cross-model-search, or the development build in dist).

import fs from 'node:fs'
import path from 'node:path'

import { docsSections } from '../.vitepress/sections.mjs'
import { DOCS_ROOT, markdownPages } from './lib/markdown.mjs'

const production = path.join(DOCS_ROOT, 'dist', 'open-source-docs', 'laravel-cross-model-search')
const root = fs.existsSync(production) ? production : path.join(DOCS_ROOT, 'dist')
const base = root === production ? '/open-source-docs/laravel-cross-model-search/' : '/'
const problems = []

if (!fs.existsSync(path.join(root, 'index.html'))) {
    console.error(`No build found in ${path.relative(DOCS_ROOT, root)}. Run pnpm docs:build first.`)
    process.exit(1)
}

const htmlFiles = []
const walk = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const full = path.join(directory, entry.name)

        if (entry.isDirectory()) {
            walk(full)
        } else if (entry.name.endsWith('.html')) {
            htmlFiles.push(full)
        }
    }
}
walk(root)

/** The HTML file that a site path such as `/searching/sorting` serves. */
function fileFor(sitePath) {
    const relative = decodeURI(sitePath.slice(base.length)).replace(/\/$/, '/index')
    const candidates = [relative, `${relative}.html`, relative.replace(/\.html$/, '') + '.html', path.join(relative, 'index.html')]

    return candidates.map((candidate) => path.join(root, candidate)).find((file) => fs.existsSync(file) && fs.statSync(file).isFile())
}

const ids = new Map()
const idsOf = (file) => {
    if (!ids.has(file)) {
        ids.set(file, new Set([...fs.readFileSync(file, 'utf-8').matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])))
    }

    return ids.get(file)
}

let links = 0

for (const file of htmlFiles) {
    const html = fs.readFileSync(file, 'utf-8')
    const page = path.relative(root, file)

    for (const [, src] of html.matchAll(/<script[^>]*\ssrc="(https?:)?\/\/[^"]*"/g)) {
        problems.push(`${page}: loads an external script`)
    }

    // Only the article's links: the sidebar and nav are checked through sections.mjs below.
    const article = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? ''

    for (const [, href] of article.matchAll(/<a[^>]*\shref="([^"]+)"/g)) {
        if (/^(https?:|mailto:|\/\/)/.test(href)) {
            continue
        }

        links++
        const [target, anchor] = href.startsWith('#') ? [null, href.slice(1)] : href.split('#')
        const targetFile = target === null ? file : fileFor(target)

        if (!targetFile) {
            problems.push(`${page}: broken link ${href}`)
            continue
        }

        if (anchor && !idsOf(targetFile).has(decodeURIComponent(anchor))) {
            problems.push(`${page}: missing anchor ${href}`)
        }
    }
}

const sidebarLinks = docsSections.flatMap((section) => section.items.map((item) => item.link))

for (const link of sidebarLinks) {
    if (!fs.existsSync(path.join(DOCS_ROOT, `${link.slice(1)}.md`))) {
        problems.push(`sections.mjs: ${link} has no page`)
    }
}

for (const page of markdownPages()) {
    const link = `/${page.replace(/\.md$/, '')}`

    if (link !== '/index' && !sidebarLinks.includes(link)) {
        problems.push(`${page}: not in the sidebar`)
    }
}

if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
}

console.log(`Checked ${links} internal links on ${htmlFiles.length} pages and ${sidebarLinks.length} sidebar entries in ${path.relative(DOCS_ROOT, root)}: no problems.`)
