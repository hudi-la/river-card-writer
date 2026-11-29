import { splitParagraphs } from './enText'

export const EN_STYLES = ['body', 'chapter', 'h1', 'h2', 'bullet', 'quote', 'note'] as const
export type EnStyle = typeof EN_STYLES[number]
export type EnRun = { text: string; em?: true; refer?: true; strike?: true; underline?: true }
export type EnParagraph = { style: EnStyle; runs: EnRun[] }
export const enPlain = (format: EnParagraph[]) => format.map(p => p.runs.map(r => r.text).join(''))
const styleOf = (s: unknown): EnStyle => EN_STYLES.includes(s as EnStyle) ? s as EnStyle : 'body'

// Additive metadata, bound to the exact current text. Old clients may still write en;
// stale formatting must never replace their newer manuscript text.
export function validEnFormat(raw: unknown, en: unknown): EnParagraph[] | null {
  if (!Array.isArray(raw) || !Array.isArray(en) || !en.every(t => typeof t === 'string')) return null
  const out: EnParagraph[] = []
  for (const p of raw) {
    if (!p || !Array.isArray(p.runs)) return null
    const runs: EnRun[] = []
    for (const r of p.runs) {
      if (!r || typeof r.text !== 'string') return null
      runs.push({ text: r.text, ...(r.em === true ? { em: true } : {}), ...(r.refer === true ? { refer: true } : {}), ...(r.strike === true ? { strike: true } : {}), ...(r.underline === true ? { underline: true } : {}) })
    }
    out.push({ style: styleOf(p.style), runs })
  }
  return JSON.stringify(enPlain(out)) === JSON.stringify(splitParagraphs(en)) ? out : null
}
const escape = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const tags: Record<EnStyle, string> = { body: 'p', chapter: 'h1', h1: 'h2', h2: 'h3', bullet: 'li', quote: 'blockquote', note: 'pre' }
export function enFormatHtml(format: EnParagraph[]): string {
  return format.map(p => {
    const text = p.runs.map(r => {
      let s = escape(r.text)
      if (r.em) s = `<strong>${s}</strong>`
      if (r.refer) s = `<em>${s}</em>`
      if (r.strike) s = `<s>${s}</s>`
      if (r.underline) s = `<u>${s}</u>`
      return s
    }).join('')
    const tag = tags[p.style]
    const html = `<${tag}${tag === 'p' ? ' data-style="body"' : ''}>${text || '<br>'}</${tag}>`
    return p.style === 'bullet' ? `<ul>${html}</ul>` : html
  }).join('') || '<p><br></p>'
}

// Read only supported semantics; never persist arbitrary pasted HTML/CSS or URLs.
export function readEnFormat(root: HTMLElement): EnParagraph[] {
  const result: EnParagraph[] = []
  let runs: EnRun[] = []
  let current: EnStyle = styleOf(root.dataset.style)
  const flush = () => {
    if (runs.some(r => r.text.trim())) result.push({ style: current, runs })
    runs = []
  }
  const blocks: Record<string, EnStyle> = { P: 'body', DIV: 'body', H1: 'chapter', H2: 'h1', H3: 'h2', LI: 'bullet', BLOCKQUOTE: 'quote', PRE: 'note' }
  function walk(node: Node, marks: Omit<EnRun, 'text'>, inherited: EnStyle) {
    if (node.nodeType === 3) {
      if (!runs.length) current = inherited
      const parts = (node.nodeValue || '').split('\n')
      parts.forEach((text, i) => { if (i) flush(); if (text) runs.push({ text, ...marks }) })
      return
    }
    if (node.nodeType !== 1) return
    const el = node as HTMLElement
    if (['SCRIPT', 'STYLE', 'IFRAME'].includes(el.tagName)) return
    if (el.tagName === 'BR') { flush(); return }
    const block = el.tagName in blocks
    const style = block ? (['P', 'DIV'].includes(el.tagName) ? (el.dataset.style ? styleOf(el.dataset.style) : inherited) : blocks[el.tagName]) : inherited
    if (block) { flush(); current = style }
    const next = { ...marks }
    if (['B', 'STRONG'].includes(el.tagName) || Number(el.style.fontWeight) >= 600 || el.style.fontWeight === 'bold') next.em = true
    if (el.style.fontWeight === 'normal' || el.style.fontWeight === '400') delete next.em
    if (['I', 'EM'].includes(el.tagName) || el.style.fontStyle === 'italic') next.refer = true
    if (el.style.fontStyle === 'normal') delete next.refer
    if (['S', 'STRIKE'].includes(el.tagName) || el.style.textDecoration.includes('line-through')) next.strike = true
    if (el.tagName === 'U' || el.style.textDecoration.includes('underline')) next.underline = true
    el.childNodes.forEach(n => walk(n, next, style))
    if (block) flush()
  }
  root.childNodes.forEach(n => walk(n, {}, styleOf(root.dataset.style)))
  flush()
  return result
}

// Native selections may start at the preceding paragraph's final text offset.
// Exclude that zero-character boundary so block commands don't format both paragraphs.
export function trimEnSelection(root: HTMLElement, selection: Selection): void {
  if (!selection.rangeCount || selection.isCollapsed) return
  const range = selection.getRangeAt(0).cloneRange()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const texts: Node[] = []
  while (walker.nextNode()) texts.push(walker.currentNode)
  const start = texts.indexOf(range.startContainer)
  const end = texts.indexOf(range.endContainer)
  if (start >= 0 && start < end && range.startOffset === range.startContainer.textContent?.length) range.setStart(texts[start + 1], 0)
  if (end > start && range.endOffset === 0) range.setEnd(texts[end - 1], texts[end - 1].textContent?.length || 0)
  selection.removeAllRanges()
  selection.addRange(range)
}
