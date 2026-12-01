import { useBookStore, type Book } from '../state/bookStore'
import { useAuthStore } from '../state/authStore'
import { supabase } from '../lib/supabase'
import { flushToCloud } from '../state/sync'
import { contentKey } from '../state/conflictHistory'
import { saveVersion, loadVersion } from './client'

// Archive is reversible metadata, not deletion. The complete source row remains
// in the database AND is read-verified in the main manuscript's version history.
export async function archiveCopy(copyId: string, mainId: string) {
  const owner = useAuthStore.getState().session?.user.id
  if (!owner || !supabase) throw new Error('请先登录以保留云端版本历史。')
  const state = useBookStore.getState()
  const copy = state.library.books.find(b => b.id === copyId)
  const main = state.library.books.find(b => b.id === mainId)
  if (!copy || !main || copyId === mainId || main.archivedInto) throw new Error('主稿或副本已改变，请重新选择。')
  const copyKey = contentKey(copy), mainKey = contentKey(main)
  const unchanged = () => {
    const books = useBookStore.getState().library.books
    return useAuthStore.getState().session?.user.id === owner &&
      books.some(b => b.id === copyId && contentKey(b) === copyKey) && books.some(b => b.id === mainId && contentKey(b) === mainKey)
  }
  await saveVersion(main, 'safety', '整理副本前的主稿', owner)
  if (!unchanged()) throw new Error('整理期间稿件或账户发生变化，未归档。')
  const historical: Book = { ...structuredClone(copy), id: mainId, title: main.title }
  delete historical.archivedInto
  const saved = await saveVersion(historical, 'safety', `旧副本 · ${copy.updatedAt ?? copy.title}`.slice(0, 100), owner)
  const readback = await loadVersion(saved.id, mainId)
  if (contentKey(readback.book) !== contentKey(historical)) throw new Error('历史版本核验未通过，未归档。')
  if (!unchanged()) throw new Error('整理期间稿件或账户发生变化，未归档。')
  const latest = useBookStore.getState()
  latest.setLibrary({ ...latest.library, books: latest.library.books.map(b => b.id === copyId ? { ...b, archivedInto: mainId, updatedAt: new Date().toISOString() } : b) })
  const result = await flushToCloud(supabase, owner, useBookStore.getState().library)
  if (!result.ok) throw new Error('版本已保留；归档标记尚未同步，请重试云端保存。')
}
