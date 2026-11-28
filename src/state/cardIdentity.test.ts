import { beforeEach, expect, it } from 'vitest'
import { repairBookCardIds } from './cardIdentity'
import { load, normalizeBook, useBookStore } from './bookStore'
const c = (id:string,text:string) => ({type:'card',attrs:{cardId:id,en:[`English ${text}`],enSrc:'original fingerprint',enAt:'original time',color:'#abcdef',note:'keep note'},content:[{type:'paragraph',attrs:{style:'body'},content:[{type:'text',text,marks:[{type:'emphasis'}]}]}]})
const fixture = () => ({id:'00000000-0000-4000-8000-000000000001',title:'synthetic',updatedAt:'2026-01-01T00:00:00Z',doc:{type:'doc',content:[c('a','标题'),c('b','第二标题'),c('a','正文'),c('b','第二正文'),c('a','第三正文')]},hints:{a:{genre:'other',targets:[{zh:'旧备料',candidates:[]}]},b:{genre:'other',targets:[]},'a:duplicate:3':{genre:'other',targets:[{zh:'保留的历史备料'}]}},translations:{a:['旧模型译文'],b:['另一译文']},boxes:[],settled:{词:'word'},unknownFutureField:{preserve:true}})
beforeEach(()=>{localStorage.clear();useBookStore.getState().__resetForTest()})
it('repairs all duplicate groups without altering any text, translation, note or original association',()=>{
 const original=fixture(), snapshot=structuredClone(original), next=repairBookCardIds(original)
 expect(original).toEqual(snapshot)
 expect(new Set(next.doc.content.map(c=>c.attrs.cardId)).size).toBe(5)
 expect(next.doc.content.map(c=>({...c,attrs:{...c.attrs,cardId:null}}))).toEqual(original.doc.content.map(c=>({...c,attrs:{...c.attrs,cardId:null}})))
 for(let i=0;i<5;i++) {
  const before=original.doc.content[i].attrs.cardId, after=next.doc.content[i].attrs.cardId
  expect(next.hints[after as keyof typeof next.hints]).toEqual(original.hints[before as keyof typeof original.hints])
  expect(next.translations[after as keyof typeof next.translations]).toEqual(original.translations[before as keyof typeof original.translations])
 }
 for(const [id,hints] of Object.entries(original.hints)) expect(next.hints[id as keyof typeof next.hints]).toEqual(hints)
 expect(next.updatedAt).toBe(original.updatedAt)
 expect(next.unknownFutureField).toEqual(original.unknownFutureField)
 expect(repairBookCardIds(next)).toBe(next)
 expect(repairBookCardIds(snapshot)).toEqual(next)
})
it('loading, importing, cloud setLibrary and editor writes all preserve repaired associations',()=>{
 const original=fixture(), expected=repairBookCardIds(original)
 expect(normalizeBook(original)).toEqual(expected)
 localStorage.setItem('card-writer:library',JSON.stringify({books:[original],activeBookId:original.id,universalBoxes:[]}))
 expect(load().books[0]).toEqual(expected)
 useBookStore.getState().setLibrary({books:[original] as any,activeBookId:original.id,universalBoxes:[]})
 const s=useBookStore.getState()
 expect(s.activeBook()).toEqual(expected)
 const newResult={genre:'other',genreReason:'new',targets:[]} as const
 const bodyId=expected.doc.content[2].attrs.cardId
 expect(s.replaceCardHints(original.id,bodyId,newResult as any,s.activeBook()!.hints![bodyId])).toBe(true)
 expect(useBookStore.getState().activeBook()!.hints!.a).toEqual(original.hints.a)
 expect(useBookStore.getState().activeBook()!.hints![bodyId]).toEqual(newResult)
})
