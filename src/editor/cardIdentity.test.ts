import { Editor } from '@tiptap/core'
import { expect, it } from 'vitest'
import { baseExtensions } from './schema'
const card = (text: string) => ({ type: 'card', attrs: { cardId: 'same', en: ['English'], enSrc: 'confirmed', note: 'note' }, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })
it('pasting a complete card cannot duplicate its identity or drop its text/English', () => {
 const e = new Editor({ extensions: baseExtensions, content: {type:'doc',content:[card('中文正文')]} })
 e.commands.insertContentAt(e.state.doc.content.size, card('粘贴正文'))
 const cards = e.getJSON().content!
 expect(new Set(cards.map(c=>c.attrs!.cardId)).size).toBe(2)
 expect(cards.map(c=>c.attrs!.en)).toEqual([['English'],['English']])
 expect(cards.map((c:any)=>c.content![0].content![0].text)).toEqual(['中文正文','粘贴正文'])
 e.commands.undo(); expect(e.getJSON().content).toHaveLength(1)
 e.commands.redo(); expect(new Set(e.getJSON().content!.map(c=>c.attrs!.cardId)).size).toBe(2)
 e.destroy()
})
it('split gives the second card a new identity', () => {
 const e = new Editor({ extensions: baseExtensions, content: {type:'doc',content:[card('中文正文')]} })
 e.commands.setTextSelection(4); e.commands.splitCard()
 expect(new Set(e.getJSON().content!.map(c=>c.attrs!.cardId)).size).toBe(2)
 e.destroy()
})
it('a pasted copy before the original leaves the original ID attached to the original', () => {
 const e = new Editor({ extensions: baseExtensions, content: {type:'doc',content:[card('原文')]} })
 e.commands.insertContentAt(0, card('粘贴正文'))
 const cards=e.getJSON().content!
 expect(cards[1].attrs!.cardId).toBe('same')
 expect(cards[0].attrs!.cardId).not.toBe('same')
 e.destroy()
})
