import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { renderGuide, renderSections, resolveLink, slugify, highlightJson, highlightSql, REPO_BLOB_URL } from './renderGuide.js'

const BASE = '/ghost-user/'

describe('slugify', () => {
    it('matches GitHub anchors', () => {
        expect(slugify('pack.json reference')).toBe('packjson-reference')
        expect(slugify('database.sql')).toBe('databasesql')
        expect(slugify('How answers are checked')).toBe('how-answers-are-checked')
        expect(slugify('The `check` field')).toBe('the-check-field')
    })
})

describe('resolveLink', () => {
    it('keeps in-page anchors', () => {
        expect(resolveLink('#the-finale', BASE)).toEqual({ href: '#the-finale', external: false })
    })
    it('serves files that ship with the site', () => {
        expect(resolveLink('nexus-breach/pack.json', BASE)).toEqual({ href: '/ghost-user/packs/nexus-breach/pack.json', external: true })
    })
    it('opens other repo files on GitHub', () => {
        expect(resolveLink('../../src/packs/fixtures/minimal-pack.json', BASE))
            .toEqual({ href: `${REPO_BLOB_URL}src/packs/fixtures/minimal-pack.json`, external: true })
    })
    it('keeps files the guide shows itself in the app', () => {
        expect(resolveLink('pack.schema.json', BASE, { 'packs/pack.schema.json': '/guide/schema' }))
            .toEqual({ href: '/ghost-user/guide/schema', external: false, route: '/guide/schema' })
    })
    it('leaves absolute URLs alone', () => {
        expect(resolveLink('https://example.com', BASE)).toEqual({ href: 'https://example.com', external: true })
    })
})

describe('renderGuide', () => {
    const md = [
        '# Writing a pack', '', 'Intro.', '',
        '## Contents', '', '- [Setup](#setup)', '',
        '## Setup', '', 'See [the finale](#the-finale) and [an example](nexus-breach/pack.json).', '',
        '```json', '{ "a": "<b>" }', '```', '',
        '| A | B |', '|---|---|', '| 1 | 2 |', '',
        '### Setup', '',
        '## The finale', '',
    ].join('\n')
    const out = renderGuide(md, { baseUrl: BASE })

    it('lifts the title out of the body', () => {
        expect(out.title).toBe('Writing a pack')
        expect(out.html).not.toContain('<h1')
    })

    it("drops the README's own contents list and builds one from h2/h3", () => {
        expect(out.html).not.toContain('Contents')
        expect(out.toc).toEqual([
            { id: 'setup', text: 'Setup', depth: 2 },
            { id: 'setup-1', text: 'Setup', depth: 3 },
            { id: 'the-finale', text: 'The finale', depth: 2 },
        ])
    })

    it('gives headings anchors', () => {
        expect(out.html).toContain('<h2 id="the-finale">')
    })

    it('marks links to in-app pages for the router', () => {
        const html = renderGuide('[example](nexus-breach/pack.json)', { baseUrl: BASE, routes: { 'packs/nexus-breach/pack.json': '/guide/example' } }).html
        expect(html).toContain('<a href="/ghost-user/guide/example" data-route="/guide/example">example</a>')
    })

    it('rewrites links for the site', () => {
        expect(out.html).toContain('<a href="#the-finale">the finale</a>')
        expect(out.html).toContain('<a href="/ghost-user/packs/nexus-breach/pack.json" target="_blank" rel="noopener">an example</a>')
    })

    it('escapes code and adds a copy button', () => {
        expect(out.html).toContain('<button type="button" class="copy-btn">copy</button>')
        expect(out.html).toContain('{ &quot;a&quot;: &quot;&lt;b&gt;&quot; }')
    })

    it('wraps tables so they can scroll', () => {
        expect(out.html).toContain('<div class="table-wrap"><table>')
    })
})

describe('the shipped authoring guide', () => {
    const readme = fs.readFileSync(path.resolve(import.meta.dirname, '../../public/packs/README.md'), 'utf8')
    const out = renderGuide(readme, { baseUrl: BASE })

    it('has a title and sections', () => {
        expect(out.title).toBe('Writing a content pack')
        expect(out.toc.length).toBeGreaterThan(5)
    })

    it('every in-page link points at a real section', () => {
        const ids = new Set([...out.html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]))
        const anchors = [...out.html.matchAll(/href="#([^"]+)"/g)].map(m => m[1])
        expect(anchors.filter(a => !ids.has(a))).toEqual([])
    })
})

describe('highlightJson', () => {
    it('marks keys, strings, numbers and literals', () => {
        expect(highlightJson('{ "a": "x", "n": -1.5, "b": true, "z": null }')).toBe(
            '{ <span class="j-key">&quot;a&quot;</span>: <span class="j-str">&quot;x&quot;</span>, ' +
            '<span class="j-key">&quot;n&quot;</span>: <span class="j-num">-1.5</span>, ' +
            '<span class="j-key">&quot;b&quot;</span>: <span class="j-lit">true</span>, ' +
            '<span class="j-key">&quot;z&quot;</span>: <span class="j-lit">null</span> }')
    })

    it('escapes HTML and keeps escaped quotes inside strings', () => {
        expect(highlightJson('["<b>", "say \\"hi\\""]')).toBe(
            '[<span class="j-str">&quot;&lt;b&gt;&quot;</span>, <span class="j-str">&quot;say \\&quot;hi\\&quot;&quot;</span>]')
    })

    it('does not colour digits inside strings', () => {
        expect(highlightJson('"v1.0"')).toBe('<span class="j-str">&quot;v1.0&quot;</span>')
    })

    it('keeps the text intact once tags are removed', () => {
        const schema = fs.readFileSync(path.resolve(import.meta.dirname, '../../public/packs/pack.schema.json'), 'utf8')
        const plain = highlightJson(schema).replace(/<[^>]+>/g, '')
            .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
        expect(plain).toBe(schema)
    })
})

describe('highlightSql', () => {
    it('marks keywords, strings, numbers and comments', () => {
        expect(highlightSql("-- seed\nINSERT INTO t VALUES (1, 'it''s');")).toBe(
            '<span class="s-com">-- seed</span>\n<span class="s-key">INSERT</span> <span class="s-key">INTO</span> t ' +
            `<span class="s-key">VALUES</span> (<span class="s-num">1</span>, <span class="s-str">'it''s'</span>);`)
    })

    it('does not colour keywords or numbers inside strings', () => {
        expect(highlightSql("'SELECT 1'")).toBe(`<span class="s-str">'SELECT 1'</span>`)
    })

    it('keeps the text intact once tags are removed', () => {
        const sql = fs.readFileSync(path.resolve(import.meta.dirname, '../../public/packs/nexus-breach/database.sql'), 'utf8')
        const plain = highlightSql(sql).replace(/<[^>]+>/g, '')
            .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
        expect(plain).toBe(sql)
    })
})

describe('renderSections', () => {
    it('splits a file into one page per ## section', () => {
        const out = renderSections('# Tips\n\nIntro.\n\n## Stories\n\nKeep it short.\n\n### Detail\n\nMore.\n\n## Hints\n\nThree steps.\n', { baseUrl: BASE })
        expect(out.title).toBe('Tips')
        expect(out.sections.map(s => [s.id, s.title])).toEqual([['stories', 'Stories'], ['hints', 'Hints']])
        expect(out.sections[0].html).toContain('Keep it short.')
        expect(out.sections[0].html).toContain('<h3 id="detail">')
        expect(out.sections[0].html).not.toContain('Three steps.')
    })

    it('splits the shipped tips', () => {
        const md = fs.readFileSync(path.resolve(import.meta.dirname, '../../public/packs/TIPS.md'), 'utf8')
        const out = renderSections(md, { baseUrl: BASE })
        expect(out.title).toBe('Tips for writing a pack')
        expect(out.sections.map(s => s.id)).toEqual(['stories', 'prompts', 'clues-and-evidence', 'hints', 'answers-and-checks', 'data', 'testing-your-pack'])
    })
})
