// The smart SQL editor (CodeMirror 6). Loaded only when the setting is on, so
// players with the plain text box never download it.
import { EditorView, keymap, placeholder as placeholderExt, drawSelection } from '@codemirror/view'
import { Compartment, EditorState, Prec } from '@codemirror/state'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import {
  acceptCompletion,
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
  completionStatus,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { sql, MySQL } from '@codemirror/lang-sql'
import { tags } from '@lezer/highlight'
import { insertText } from './insertText'

/** The MySQL functions the engine supports (see registerMysqlFunctions), offered as suggestions. */
export const MYSQL_FUNCTIONS = [
  'NOW',
  'CURDATE',
  'DATE_FORMAT',
  'DATEDIFF',
  'YEAR',
  'MONTH',
  'DAY',
  'DAYOFMONTH',
  'HOUR',
  'MINUTE',
  'SECOND',
  'IF',
  'IFNULL',
  'COALESCE',
  'CONCAT',
]

export interface EditorOptions {
  parent: HTMLElement
  doc: string
  placeholder: string
  /** table → column names, for suggestions. */
  schema: Record<string, string[]>
  label: string
  onChange: (doc: string) => void
  onRun: () => void
  onFocus: (focused: boolean) => void
}

// Colours come from the app's CSS variables, so the editor follows the light/dark theme
const theme = EditorView.theme({
  '&': { color: 'var(--green)', backgroundColor: 'transparent', fontSize: 'inherit' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: 'inherit' },
  '.cm-content': { padding: '0', caretColor: 'var(--green)' },
  '.cm-line': { padding: '0' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--green)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
    backgroundColor: 'var(--green-faint) !important',
  },
  '.cm-placeholder': { color: 'var(--muted)' },
  '.cm-tooltip': { border: '1px solid var(--border-hi)', backgroundColor: 'var(--bg)', color: 'var(--text)' },
  '.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--font-mono)', maxHeight: '12em' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--green-faint)', color: 'var(--green)' },
  '.cm-completionDetail': { color: 'var(--muted)', fontStyle: 'normal' },
})

const highlight = HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--amber)' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--text)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--amber)' },
  { tag: tags.comment, color: 'var(--muted)', fontStyle: 'italic' },
  { tag: [tags.operator, tags.punctuation], color: 'var(--muted)' },
  { tag: [tags.typeName, tags.standard(tags.name)], color: 'var(--amber)' },
])

const functionCompletions: Completion[] = MYSQL_FUNCTIONS.map((label) => ({
  label,
  type: 'function',
  detail: 'function',
  apply: `${label}(`,
}))

/** Tables the query names after FROM, JOIN or DESCRIBE, lower-cased. */
export function tablesInQuery(text: string): Set<string> {
  return new Set([...text.matchAll(/\b(?:FROM|JOIN|DESCRIBE|DESC)\s+`?(\w+)`?/gi)].map((m) => m[1].toLowerCase()))
}

// The built-in source suggests columns only after "table."; this one also suggests
// the columns of the tables already in the query, ranked above keywords
function columnCompletions(schema: Record<string, string[]>) {
  return (ctx: CompletionContext): CompletionResult | null => {
    const word = ctx.matchBefore(/\w+/)
    const from = word?.from ?? ctx.pos
    if ((!word && !ctx.explicit) || ctx.state.sliceDoc(from - 1, from) === '.') return null
    const tables = tablesInQuery(ctx.state.doc.toString())
    const options = Object.entries(schema)
      .filter(([table]) => tables.has(table.toLowerCase()))
      .flatMap(([table, columns]) => columns.map((label) => ({ label, type: 'property', detail: table, boost: 2 })))
    return options.length ? { from, options, validFor: /^\w*$/ } : null
  }
}

// The SQL language holds the schema, so it can be swapped when the schema arrives
const language = new Compartment()

function sqlLanguage(schema: Record<string, string[]>) {
  const lang = sql({ dialect: MySQL, schema, upperCaseKeywords: true })
  return [
    lang,
    lang.language.data.of({ autocomplete: functionCompletions }),
    lang.language.data.of({ autocomplete: columnCompletions(schema) }),
  ]
}

export function createSqlEditor(o: EditorOptions): EditorView {
  return new EditorView({
    parent: o.parent,
    state: EditorState.create({
      doc: o.doc,
      extensions: [
        // Ctrl+Enter (and Cmd+Enter on a Mac) runs the query, ahead of the default "insert blank line"
        Prec.highest(keymap.of(['Ctrl-Enter', 'Mod-Enter'].map((key) => ({ key, run: () => (o.onRun(), true) })))),
        // Tab accepts a suggestion while the list is open (and never leaves the editor then,
        // even in the moment after the list appears when accepting is held off); otherwise
        // it moves focus on, so keyboard users don't get stuck
        keymap.of([{ key: 'Tab', run: (view) => !!completionStatus(view.state) && (acceptCompletion(view), true) }]),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, ...completionKeymap]),
        history(),
        drawSelection(),
        closeBrackets(),
        language.of(sqlLanguage(o.schema)),
        autocompletion({ activateOnTyping: true, icons: false }),
        syntaxHighlighting(highlight),
        placeholderExt(o.placeholder),
        theme,
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': o.label, spellcheck: 'false', autocorrect: 'off' }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) o.onChange(u.state.doc.toString())
          if (u.focusChanged) o.onFocus(u.view.hasFocus)
        }),
      ],
    }),
  })
}

/** Replace the editor's text (e.g. Clear, a schema shortcut or a hint's query). */
export function setDoc(view: EditorView, doc: string) {
  if (view.state.doc.toString() === doc) return
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: doc }, selection: { anchor: doc.length } })
}

/** Insert text at the cursor (or over the selection), spaced from neighbouring words. */
export function insertAtCursor(view: EditorView, text: string) {
  const { from, to } = view.state.selection.main
  const doc = view.state.doc.toString()
  const next = insertText(doc, from, to, text)
  const inserted = next.doc.slice(from, next.doc.length - (doc.length - to))
  view.dispatch({ changes: { from, to, insert: inserted }, selection: { anchor: next.cursor }, scrollIntoView: true })
  view.focus()
}

/** Suggest a new set of tables and columns. */
export function setSchema(view: EditorView, schema: Record<string, string[]>) {
  view.dispatch({ effects: language.reconfigure(sqlLanguage(schema)) })
}
