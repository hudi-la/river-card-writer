import type { Library } from './bookStore'
import { exportLibrary } from './backup'
import { bookToRow, flushToCloud, universalToRow, type SyncSupabaseClient, type CwBookRow } from './sync'
import { SNAPSHOTS_KEY } from './snapshots'

// JSONB does not preserve object key order. Arrays (including paragraph/card order) do matter.
export function canonical(value: any): string {
  return JSON.stringify(value, (_key, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v)
}
export function cloudMatches(library: Library, rows: CwBookRow[], boxes: any[], owner: string): boolean {
  const found = new Map(rows.filter(r => r.owner === owner).map(r => [r.id, r]))
  for (const book of library.books) {
    const remote = found.get(book.id)
    const expected = bookToRow(book, owner, 0)
    if (!remote || canonical([remote.title, remote.data, remote.cover ?? null]) !== canonical([expected.title, expected.data, expected.cover])) return false
  }
  const remoteBoxes = boxes.find(r => r.owner === owner)
  return !!remoteBoxes && canonical(remoteBoxes.data) === canonical(universalToRow(library.universalBoxes, owner).data)
}
export function localSpaceSummary() {
  let chars = 0
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!
    chars += key.length + (localStorage.getItem(key)?.length ?? 0)
  }
  const raw = localStorage.getItem(SNAPSHOTS_KEY)
  const snapshots = raw ? JSON.parse(raw) : []
  return { estimatedBytes: chars * 2, snapshotCount: Array.isArray(snapshots) ? snapshots.length : 0, snapshotBytes: (raw?.length ?? 0) * 2 }
}

// Ordinary backup import can restore every archived version as an additional
// manuscript, without overwriting the current manuscript or losing old materials.
export function exportCleanupBackup(library: Library): string {
  const snapshots = JSON.parse(localStorage.getItem(SNAPSHOTS_KEY) ?? '[]')
  if (!Array.isArray(snapshots)) throw new Error('本地快照格式异常，停止清理。')
  const backup = JSON.parse(exportLibrary(library))
  for (const snapshot of snapshots) {
    if (!Array.isArray(snapshot?.data?.books)) throw new Error('本地快照格式异常，停止清理。')
    const suffix = ` · 自动快照 ${new Date(snapshot.ts).toISOString()}`
    for (const book of snapshot.data.books) backup.books.push({ ...book, id: `snapshot-${snapshot.ts}-${book.id}`, title: book.title + suffix })
    for (const box of snapshot.data.universalBoxes ?? []) backup.universalBoxes.push({ ...box, id: `snapshot-${snapshot.ts}-${box.id}`, name: box.name + suffix })
  }
  backup.localSnapshots = snapshots
  return JSON.stringify(backup, null, 2)
}

type RecoveryStore = { getState(): { library: Library; retryLocalSave(): boolean } }
export async function recoverLocalSpace(store: RecoveryStore, client: SyncSupabaseClient, owner: string, isCurrentOwner: () => boolean) {
  const result = await flushToCloud(client, owner, store.getState().library)
  if (!result.ok) throw new Error('云端保存未完成，未清理本地快照。')
  const current = store.getState().library
  const baseline = canonical([current.books, current.universalBoxes])
  const books = await client.from('cw_books').select('*')
  const boxes = await client.from('cw_universal').select('*')
  if (books.error || boxes.error) throw new Error('无法读回云端核对，未清理本地快照。')
  if (!isCurrentOwner() || baseline !== canonical([store.getState().library.books, store.getState().library.universalBoxes])) throw new Error('核对期间稿件或账户发生变化，请重试；未清理快照。')
  if (!cloudMatches(current, books.data ?? [], boxes.data ?? [], owner)) throw new Error('云端与当前稿件尚未完全一致，未清理本地快照。')
  const before = localSpaceSummary()
  let removed = 0
  if (store.getState().retryLocalSave()) return { removed, before, after: localSpaceSummary(), saved: true }
  // Only rolling snapshots, oldest first. Keep the newest; never touch drafts,
  // tombstones, library, login data or snapshots containing cloud-missing books.
  const cloudIds = new Set((books.data ?? []).map(b => b.id))
  for (;;) {
    if (!isCurrentOwner() || baseline !== canonical([store.getState().library.books, store.getState().library.universalBoxes])) break
    const raw = localStorage.getItem(SNAPSHOTS_KEY)
    const entries = raw ? JSON.parse(raw) : []
    if (!Array.isArray(entries) || entries.length <= 1) break
    const oldest = entries[0]
    if (!Array.isArray(oldest?.data?.books) || oldest.data.books.some((b: any) => !cloudIds.has(b.id))) break
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(entries.slice(1)))
    removed++
    if (store.getState().retryLocalSave()) return { removed, before, after: localSpaceSummary(), saved: true }
  }
  return { removed, before, after: localSpaceSummary(), saved: false }
}
