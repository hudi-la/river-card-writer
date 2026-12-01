import { beforeEach, expect, it, vi } from 'vitest'
import { useBookStore } from '../state/bookStore'
import { useAuthStore } from '../state/authStore'
import { archiveCopy } from './archiveCopy'
import { saveVersion, loadVersion } from './client'
vi.mock('./client', () => ({ saveVersion: vi.fn(), loadVersion: vi.fn() }))
vi.mock('../lib/supabase', () => ({ cloudEnabled: false, supabase: {} }))
vi.mock('../state/sync', () => ({ flushToCloud: vi.fn(async () => ({ ok: true })) }))
let main: any, copy: any
beforeEach(() => {
  localStorage.clear(); useBookStore.getState().__resetForTest(); vi.clearAllMocks()
  main = useBookStore.getState().addBook('Main')
  copy = useBookStore.getState().addBook('Main · 另一窗口保留')
  useAuthStore.setState({ session: { user: { id: 'owner' } } as any })
  vi.mocked(saveVersion).mockResolvedValue({ id: 'version' } as any)
  vi.mocked(loadVersion).mockResolvedValue({ book: { ...copy, id: main.id, title: main.title } } as any)
})
it('keeps both complete manuscripts and only archives the copy after history readback', async () => {
  await archiveCopy(copy.id, main.id)
  const books = useBookStore.getState().library.books
  expect(books.find(b => b.id === main.id)).toEqual(main)
  const archived = books.find(b => b.id === copy.id)!
  expect(archived.archivedInto).toBe(main.id)
  expect(archived.doc).toEqual(copy.doc); expect(archived.boxes).toEqual(copy.boxes)
  expect(saveVersion).toHaveBeenCalledTimes(2)
  useBookStore.getState().openBook(copy.id)
  expect(useBookStore.getState().activeBook()?.id).toBe(main.id)
})
it('does not hide anything if history readback differs', async () => {
  vi.mocked(loadVersion).mockResolvedValue({ book: { ...main, title: 'wrong' } } as any)
  await expect(archiveCopy(copy.id, main.id)).rejects.toThrow('核验未通过')
  expect(useBookStore.getState().library.books.find(b => b.id === copy.id)?.archivedInto).toBeUndefined()
})
it('does not archive after edits or account changes during the request', async () => {
  vi.mocked(saveVersion).mockImplementationOnce(async () => {
    useBookStore.getState().renameBook(main.id, 'edited during save')
    return { id: 'version' } as any
  })
  await expect(archiveCopy(copy.id, main.id)).rejects.toThrow('发生变化')
  expect(useBookStore.getState().library.books.find(b => b.id === copy.id)?.archivedInto).toBeUndefined()
})
