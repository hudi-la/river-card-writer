import { beforeEach, expect, it, vi } from 'vitest'
import { buildTranslateRequest, PREP_TRANSLATE } from './prompt'
import { requestTranslation } from './client'
import { useBookStore, normalizeBook } from '../state/bookStore'
import { copyCardAssociations } from '../state/cardIdentity'

beforeEach(() => { localStorage.clear(); useBookStore.getState().__resetForTest() })
it('old manuscripts retain Chinese-to-English requests', () => {
  expect(buildTranslateRequest(['原文']).system).toBe(PREP_TRANSLATE)
})
it('English-to-Chinese reaches the model request and preserves paragraph order', async () => {
  const invoke = vi.fn(async (_name: string, _opts: {body: any}) => ({ data: { text: JSON.stringify({ translation: ['你好', '世界'] }) }, error: null }))
  const result = await requestTranslation(['Hello', 'World'], { invoke, languages: { source: 'en', target: 'zh' } })
  expect(result).toEqual({ok: true, value: ['你好', '世界']})
  const body = invoke.mock.calls[0][1].body
  expect(body.system).toContain('一段英文')
  expect(body.system).toContain('译成中文')
  expect(JSON.parse(body.user)).toEqual(['Hello', 'World'])
})
it('language and emoji metadata survive normalization without changing manuscript content', () => {
  const state = useBookStore.getState()
  const book = state.addBook('Languages'); state.openBook(book.id)
  state.setLanguages({source: 'en', target: 'zh'})
  state.setBookCover(book.id, {colors: ['#ffffff', '#ffffff', '#ffffff'], emoji: '🌿', patternSize: 48})
  state.setCardTranslation('card', ['参考'])
  const saved = normalizeBook(JSON.parse(JSON.stringify(useBookStore.getState().activeBook())))
  expect(saved.doc).toEqual(book.doc)
  expect(saved.languages).toEqual({source: 'en', target: 'zh'})
  expect(saved.translationLanguages?.card).toEqual(saved.languages)
  expect(saved.cover?.emoji).toBe('🌿')
  expect(copyCardAssociations(saved, [{from:'card',to:'copy'}]).translationLanguages?.copy).toEqual(saved.languages)
})
