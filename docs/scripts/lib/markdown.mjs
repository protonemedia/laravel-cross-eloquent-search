import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const DOCS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const PACKAGE_ROOT = path.resolve(DOCS_ROOT, '..')

/** Every Markdown page of the docs, relative to the docs root, in a stable order. */
export function markdownPages() {
    const pages = []
    const walk = (directory) => {
        for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            if (['node_modules', '.vitepress', 'dist', 'scripts', 'public'].includes(entry.name)) {
                continue
            }

            const full = path.join(directory, entry.name)

            if (entry.isDirectory()) {
                walk(full)
            } else if (entry.name.endsWith('.md')) {
                pages.push(path.relative(DOCS_ROOT, full))
            }
        }
    }

    walk(DOCS_ROOT)

    return pages.sort()
}

/**
 * The fenced code blocks of a page: their language, `[label]`, code, 1-based line of the opening fence, and
 * whether they sit in a `::: code-group`.
 */
export function codeBlocks(page) {
    const lines = fs.readFileSync(path.join(DOCS_ROOT, page), 'utf-8').split('\n')
    const blocks = []
    let inGroup = false
    let group = 0
    let open = null

    lines.forEach((line, index) => {
        if (open) {
            if (line.trimEnd() === open.fence) {
                blocks.push({ ...open, code: open.code.join('\n') })
                open = null
            } else {
                open.code.push(line)
            }

            return
        }

        if (/^:::\s*code-group/.test(line)) {
            inGroup = true
            group++
            return
        }

        if (inGroup && /^:::\s*$/.test(line)) {
            inGroup = false
            return
        }

        const match = line.match(/^(`{3,})(\S*)\s*(?:\[([^\]]+)\])?/)

        if (match) {
            // A `<!-- rust-check: name argument -->` or `<!-- php-check: ... -->` comment in the three lines before the
            // fence, such as before its code group, is a directive for the block in that language.
            const lang = match[2]
            const directives = [lines[index - 1], lines[index - 2], lines[index - 3]]
                .map((text) => text?.match(/^<!--\s*(rust|php)-check:\s*([\w-]+)(?:\s+(.*?))?\s*-->/))
                .filter((found) => found && found[1] === lang)
            const directive = directives[0]?.[2] ?? null
            const argument = directives[0]?.[3] ?? null
            open = { fence: match[1], lang, label: match[3] ?? null, line: index + 1, inGroup, group: inGroup ? group : null, page, directive, argument, code: [] }
        }
    })

    return blocks
}
