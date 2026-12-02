// Turns the pack authoring guide (public/packs/README.md) into HTML for the
// in-app guide page. The README stays the single source: it reads well on
// GitHub and is rendered here with heading anchors, a contents list, copyable
// code blocks and links that work from the site.

import { Marked } from 'marked'

export interface ResolvedLink {
  href: string
  external: boolean
  /** In-app page for files the guide shows itself. */
  route?: string
}

export interface GuideOptions {
  /** The site's base URL, e.g. "/ghost-user/". */
  baseUrl: string
  /** In-app pages for served files (see resolveLink). */
  routes?: Record<string, string>
}

export interface TocEntry {
  id: string
  text: string
  depth: number
}

export const REPO_BLOB_URL = 'https://github.com/creepingitreal/ghost-user/blob/master/'

const escapeHtml = (s: unknown) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const stripTags = (s: string) => s.replace(/<[^>]+>/g, '')

/** GitHub-style heading anchor, so README links like #packjson-reference keep working. */
export function slugify(text: string): string {
  return stripTags(String(text))
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

/**
 * Where a README link should point from the site. Links are relative to
 * public/packs/: files the guide shows itself (`routes`, keyed by served path,
 * e.g. "packs/pack.schema.json") stay in the app; other files under public/ are
 * served (under `baseUrl`); anything else in the repo (e.g. src/…) opens on GitHub.
 */
export function resolveLink(href: string, baseUrl: string, routes: Record<string, string> = {}): ResolvedLink {
  if (href.startsWith('#')) return { href, external: false }
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return { href, external: true }
  const repoPath = new URL(href, 'https://repo.invalid/public/packs/').pathname
  if (repoPath.startsWith('/public/')) {
    const served = repoPath.slice('/public/'.length)
    const route = routes[served]
    if (route) return { href: baseUrl + route.replace(/^\//, ''), external: false, route }
    return { href: baseUrl + served, external: true }
  }
  return { href: REPO_BLOB_URL + repoPath.slice(1), external: true }
}

// The page builds its own contents list, so the README's is left out
const withoutContents = (md: string) => md.replace(/^## Contents\n[\s\S]*?(?=^## )/m, '')

export function renderGuide(
  markdown: string,
  { baseUrl, routes = {} }: GuideOptions,
): { title: string; html: string; toc: TocEntry[] } {
  let title = ''
  const toc: TocEntry[] = []
  const used = new Map<string, number>()

  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }) {
        const inner = this.parser.parseInline(tokens)
        if (depth === 1) {
          title = stripTags(inner)
          return ''
        }
        const base = slugify(text)
        const n = used.get(base) ?? 0
        used.set(base, n + 1)
        const id = n ? `${base}-${n}` : base
        if (depth <= 3) toc.push({ id, text: stripTags(inner), depth })
        return `<h${depth} id="${id}">${inner}<a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${depth}>\n`
      },
      link({ href, title: linkTitle, tokens }) {
        const inner = this.parser.parseInline(tokens)
        const target = resolveLink(href, baseUrl, routes)
        const attrs = [`href="${escapeHtml(target.href)}"`]
        if (target.route) attrs.push(`data-route="${escapeHtml(target.route)}"`)
        if (linkTitle) attrs.push(`title="${escapeHtml(linkTitle)}"`)
        if (target.external) attrs.push('target="_blank" rel="noopener"')
        return `<a ${attrs.join(' ')}>${inner}</a>`
      },
      code({ text, lang }) {
        const label = lang ? `<span class="code-lang">${escapeHtml(lang)}</span>` : ''
        return (
          `<div class="code-block">${label}<button type="button" class="copy-btn">copy</button>` +
          `<pre><code>${escapeHtml(text)}</code></pre></div>\n`
        )
      },
    },
  })

  // Wide tables scroll sideways instead of stretching the page
  const html = marked
    .parse(withoutContents(markdown), { async: false })
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, '</table></div>')
  return { title, html, toc }
}

const JSON_TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g

/** Escape JSON text and wrap keys, strings, numbers and literals in spans for colouring. */
export function highlightJson(text: string): string {
  let out = ''
  let last = 0
  for (const m of text.matchAll(JSON_TOKEN)) {
    out += escapeHtml(text.slice(last, m.index))
    const [token, str, colon, literal] = m
    if (str) out += `<span class="${colon ? 'j-key' : 'j-str'}">${escapeHtml(str)}</span>${colon ?? ''}`
    else out += `<span class="${literal ? 'j-lit' : 'j-num'}">${token}</span>`
    last = m.index + token.length
  }
  return out + escapeHtml(text.slice(last))
}

const SQL_KEYWORDS = [
  'SELECT',
  'FROM',
  'WHERE',
  'AND',
  'OR',
  'NOT',
  'NULL',
  'IS',
  'IN',
  'LIKE',
  'AS',
  'ON',
  'JOIN',
  'LEFT',
  'INNER',
  'GROUP',
  'BY',
  'ORDER',
  'HAVING',
  'LIMIT',
  'DISTINCT',
  'WITH',
  'CREATE',
  'TABLE',
  'DROP',
  'IF',
  'EXISTS',
  'INSERT',
  'INTO',
  'VALUES',
  'PRIMARY',
  'KEY',
  'FOREIGN',
  'REFERENCES',
  'UNIQUE',
  'DEFAULT',
  'INDEX',
  'INTEGER',
  'INT',
  'TEXT',
  'REAL',
  'VARCHAR',
  'CHAR',
  'DECIMAL',
  'BOOLEAN',
  'DATE',
  'DATETIME',
  'TIMESTAMP',
]
const SQL_TOKEN = new RegExp(
  String.raw`(--[^\n]*|/\*[\s\S]*?\*/)|('(?:''|\\.|[^'\\])*')|\b(\d+(?:\.\d+)?)\b|\b(${SQL_KEYWORDS.join('|')})\b`,
  'gi',
)

/** Escape SQL text and wrap comments, strings, numbers and keywords in spans for colouring. */
export function highlightSql(text: string): string {
  let out = ''
  let last = 0
  for (const m of text.matchAll(SQL_TOKEN)) {
    const [token, comment, str, num] = m
    const cls = comment ? 's-com' : str ? 's-str' : num ? 's-num' : 's-key'
    out += escapeHtml(text.slice(last, m.index)) + `<span class="${cls}">${escapeHtml(token)}</span>`
    last = m.index + token.length
  }
  return out + escapeHtml(text.slice(last))
}

/** Render a markdown file as separate pages, one per `##` section (used for the tips). */
export function renderSections(
  markdown: string,
  options: GuideOptions,
): { title: string; sections: { id: string; title: string; html: string }[] } {
  const [head, ...chunks] = markdown.split(/^(?=## )/m)
  const title = renderGuide(head, options).title
  const sections = chunks.map((chunk) => {
    const out = renderGuide(chunk, options)
    return { id: out.toc[0].id, title: out.toc[0].text, html: out.html }
  })
  return { title, sections }
}
