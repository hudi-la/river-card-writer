import type { Book } from './bookStore'
// Durable outbox for historical revisions. Never creates a bookshelf manuscript.
export const CONFLICT_PREFIX = 'card-writer:conflict:'
const pending = new Map<string, Book>()
const acknowledged = new Set<string>()
export function contentKey(book: Book): string {
  const { updatedAt: _time, ...content } = book
  return JSON.stringify(content, (_key, value) => value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]])) : value)
}
export function pendingConflictHistory(): [string, Book][] {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!
      if (key.startsWith(CONFLICT_PREFIX)) {
        const book = JSON.parse(localStorage.getItem(key)!)
        if (book?.id && book.doc && Array.isArray(book.boxes)) pending.set(key, book)
      }
    }
  } catch { /* In-memory records still protect failed local writes until cloud acknowledgement. */ }
  return [...pending]
}
export function retainConflictHistory(book: Book) {
  const content = contentKey(book)
  if (acknowledged.has(content)) return
  const existing = pendingConflictHistory().find(([, b]) => contentKey(b) === content)
  const key = existing?.[0] ?? CONFLICT_PREFIX + crypto.randomUUID()
  const copy = structuredClone(book)
  pending.set(key, copy)
  // Throw before overwriting any original draft if the historical record cannot be persisted.
  localStorage.setItem(key, JSON.stringify(copy))
}
export function acknowledgeConflictHistory(key: string) {
  const book = pending.get(key)
  localStorage.removeItem(key)
  if (book) acknowledged.add(contentKey(book))
  pending.delete(key)
}
export function resetConflictHistoryForTest() { pending.clear(); acknowledged.clear() }
