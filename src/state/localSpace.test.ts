import { beforeEach, expect, it, vi } from 'vitest'
import { canonical, recoverLocalSpace, exportCleanupBackup } from './localSpace'
import { bookToRow, universalToRow, type SyncSupabaseClient } from './sync'
import { SNAPSHOTS_KEY, pushSnapshot } from './snapshots'
import type { Library } from './bookStore'
const owner = 'owner'
let library: Library
beforeEach(() => {
  localStorage.clear()
  library = { books: [{ id: 'abc', title: '稿件', doc: { type: 'doc', content: [{ type: 'card', attrs: { en: ['English'], enFormat: [{ style: 'h1' }] }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '正文' }] }] }] }, boxes: [], hints: { c: { marker: '备料' } } as any, translations: { c: ['译文'] } }], activeBookId: 'abc', universalBoxes: [{ id: 'box', name: '素材', cards: [] }] }
})
function setup() {
  const rows = library.books.map(b => bookToRow(b, owner, 0))
  const boxes = [universalToRow(library.universalBoxes, owner)]
  const client: SyncSupabaseClient = { from: table => ({ select: async () => ({ data: table === 'cw_books' ? rows : boxes, error: null }), upsert: async () => ({ error: null }), delete: () => ({ eq: async () => ({ error: null }) }) }) }
  const retryLocalSave = vi.fn(() => JSON.parse(localStorage.getItem(SNAPSHOTS_KEY) ?? '[]').length <= 2)
  const store = { getState: () => ({ library, retryLocalSave }) }
  for (let ts = 1; ts <= 4; ts++) pushSnapshot(library, ts)
  localStorage.setItem('card-writer:draft:abc', 'untouched draft')
  localStorage.setItem('login', 'untouched login')
  return { client, store, rows, boxes, retryLocalSave }
}
it('read-verifies full cloud content before oldest-first pruning and stops as soon as writes succeed', async () => {
  const { client, store } = setup()
  const result = await recoverLocalSpace(store, client, owner, () => true)
  expect(result.saved).toBe(true); expect(result.removed).toBe(2)
  expect(JSON.parse(localStorage.getItem(SNAPSHOTS_KEY)!).map((e: any) => e.ts)).toEqual([3, 4])
  expect(localStorage.getItem('card-writer:draft:abc')).toBe('untouched draft')
  expect(localStorage.getItem('login')).toBe('untouched login')
})
it.each(['doc', 'hints', 'translations', 'boxes'])('refuses deletion when cloud %s differs', async field => {
  const { client, store, rows } = setup()
  rows[0].data = { ...rows[0].data, [field]: {} }
  const before = localStorage.getItem(SNAPSHOTS_KEY)
  await expect(recoverLocalSpace(store, client, owner, () => true)).rejects.toThrow('尚未完全一致')
  expect(localStorage.getItem(SNAPSHOTS_KEY)).toBe(before)
})
it('refuses cleanup on account switch or concurrent edits during readback', async () => {
  const { client, store } = setup()
  const before = localStorage.getItem(SNAPSHOTS_KEY)
  await expect(recoverLocalSpace(store, client, owner, () => false)).rejects.toThrow('发生变化')
  expect(localStorage.getItem(SNAPSHOTS_KEY)).toBe(before)
  const original = client.from
  client.from = t => ({ ...original(t), select: async () => { const data = await original(t).select(); library = { ...library, books: library.books.map(b => ({ ...b, title: 'changed' })) }; return data } })
  await expect(recoverLocalSpace(store, client, owner, () => true)).rejects.toThrow('发生变化')
  expect(localStorage.getItem(SNAPSHOTS_KEY)).toBe(before)
})
it('preserves newest snapshot and snapshot-only manuscripts even when local save still fails', async () => {
  const { client, store, retryLocalSave } = setup()
  retryLocalSave.mockReturnValue(false)
  let result = await recoverLocalSpace(store, client, owner, () => true)
  expect(result.removed).toBe(3); expect(result.saved).toBe(false)
  const entries = JSON.parse(localStorage.getItem(SNAPSHOTS_KEY)!)
  entries.unshift({ ts: 0, data: { books: [{ id: 'cloud-missing' }] } })
  localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(entries))
  result = await recoverLocalSpace(store, client, owner, () => true)
  expect(result.removed).toBe(0)
})
it('does not remove snapshots after failed database reads', async () => {
  const { client, store } = setup()
  const original = client.from
  client.from = t => ({ ...original(t), select: async () => ({ data: null, error: { message: 'offline' } }) })
  const before = localStorage.getItem(SNAPSHOTS_KEY)
  await expect(recoverLocalSpace(store, client, owner, () => true)).rejects.toThrow('无法读回')
  expect(localStorage.getItem(SNAPSHOTS_KEY)).toBe(before)
})
it('compares JSONB key order independently while preserving array order', () => {
  expect(canonical({ b: [1, 2], a: 1 })).toBe(canonical({ a: 1, b: [1, 2] }))
  expect(canonical([1, 2])).not.toBe(canonical([2, 1]))
})

it('exports older snapshots in the ordinary restorable backup format without altering current data', async () => {
  const { parseBackup } = await import('./backup')
  setup()
  const before = canonical(library)
  const result = parseBackup(exportCleanupBackup(library))
  expect(result.ok).toBe(true)
  if (!result.ok) throw new Error(result.error)
  expect(result.books).toHaveLength(5)
  expect(result.books[1].hints).toEqual(library.books[0].hints)
  expect(result.books[1].doc).toEqual(library.books[0].doc)
  expect(result.books[1].translations).toEqual(library.books[0].translations)
  expect(result.universalBoxes).toHaveLength(5)
  expect(canonical(library)).toBe(before)
})
