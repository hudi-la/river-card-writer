import { expect, it } from 'vitest'
import { Editor } from '@tiptap/core'
import { enFormatHtml, readEnFormat, validEnFormat, enPlain, type EnParagraph } from './enFormat'
import { baseExtensions } from './schema'
import { buildItems } from '../ui/TypesetView'
const format: EnParagraph[] = [{ style: 'h1', runs: [{ text: 'Title', em: true }] }, { style: 'quote', runs: [{ text: 'English text', refer: true, underline: true }] }]
const p = (text: string) => ({ type: 'paragraph', attrs: { style: 'body' }, content: [{ type: 'text', text }] })
const card = { type: 'card', attrs: { cardId: 'one', en: enPlain(format), enFormat: format, enSrc: 'stamp', note: 'keep' }, content: [p('中文一'), p('中文二')] }
it('round trips supported formats safely without persisting arbitrary HTML or properties', () => {
 const root = document.createElement('div'); root.innerHTML = enFormatHtml(format)
 expect(readEnFormat(root)).toEqual(format)
 root.innerHTML = '<h1>Title</h1><p>Body <b>bold</b><i>italic</i><u>under</u><s>strike</s></p><ul><li>One</li><li>Two</li></ul><pre>Note</pre>'
 expect(readEnFormat(root).map(p => p.style)).toEqual(['chapter','body','bullet','bullet','note'])
 const dirty = [{ style: 'h1', secret: 'PRIVATE', runs: [{ text: '<img src=x onerror=alert(1)>', em: true, secret: 'PRIVATE' }] }]
 const safe = validEnFormat(dirty, [dirty[0].runs[0].text])!
 expect(JSON.stringify(safe)).not.toContain('PRIVATE')
 expect(enFormatHtml(safe)).not.toContain('<img')
})
it('never replaces newer English with stale or malformed formatting metadata', () => {
 expect(validEnFormat(format, ['Newer text'])).toBeNull()
 expect(validEnFormat([{runs:'bad'}], ['text'])).toBeNull()
 expect(validEnFormat(format, enPlain(format))).toEqual(format)
})
it('independent format survives JSON/HTML and split/merge without changing Chinese or English', () => {
 const e = new Editor({ extensions: baseExtensions, content: { type: 'doc', content: [card] } })
 const html = e.getHTML()
 const round = new Editor({ extensions: baseExtensions, content: html })
 expect(round.getJSON().content![0].attrs!.enFormat).toEqual(format)
 round.destroy()
 const before = e.getJSON().content![0].content
 e.commands.setTextSelection(2 + e.state.doc.firstChild!.firstChild!.nodeSize)
 e.commands.splitCard()
 let cards = e.getJSON().content!
 expect(cards.map(c=>c.attrs!.enFormat)).toEqual([[format[0]],[format[1]]])
 expect(cards.flatMap(c=>c.content!).filter((p: any)=>p.content?.length)).toEqual(before)
 e.commands.setTextSelection(e.state.doc.firstChild!.nodeSize + 2)
 e.commands.mergeCardBackward()
 expect(e.getJSON().content![0].attrs!.enFormat).toEqual(format)
 expect(e.getJSON().content![0].attrs!.en).toEqual(enPlain(format))
 e.destroy()
})
it('reading English and bilingual display uses independent styles and inline marks', () => {
 const doc = { type:'doc',content:[card] }
 const en = buildItems(doc,'en')
 expect(en.map(i=>i.type)).toEqual(['h1','quote'])
 expect(en[1].runs).toEqual(format[1].runs)
 const both = buildItems(doc,'both')
 expect(both.map(i=>i.type)).toEqual(['body','h1','body','quote'])
 expect(buildItems(doc,'zh').map(i=>i.type)).toEqual(['body','body'])
})

it('block selection excludes a zero-character boundary in the previous paragraph', async () => {
 const {trimEnSelection} = await import('./enFormat')
 const root = document.createElement('div'); root.innerHTML='<h2>Title</h2><p>Body</p>';document.body.append(root)
 const range = document.createRange();range.setStart(root.firstChild!.firstChild!,5);range.setEnd(root.lastChild!.firstChild!,4)
 const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range)
 trimEnSelection(root,selection)
 expect(selection.anchorNode).toBe(root.lastChild!.firstChild)
 expect(selection.toString()).toBe('Body')
 root.remove()
})
