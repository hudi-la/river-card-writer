import { retainConflictHistory } from '../state/conflictHistory'
import { reportLocalSave } from '../state/localDrafts'
import { copyCardAssociations, type CardRekey } from '../state/cardIdentity'
import { useBookStore } from '../state/bookStore'
import { useToastStore } from '../state/toastStore'

// Every editor transaction belongs to the book AND document it was based on.
// A delayed transaction must never overwrite a different book or remote revision.
export function commitEditorDocument(bookId: string | undefined, base: unknown, doc: any, rekeys: CardRekey[] = []): boolean {
  const state = useBookStore.getState()
  const current = state.activeBook()
  if (!bookId || current?.id !== bookId) return false
  if (current.doc !== base && JSON.stringify(current.doc) !== JSON.stringify(base)) {
    if (JSON.stringify(doc) !== JSON.stringify(current.doc)) {
      const copy = { ...copyCardAssociations(current, rekeys), doc, updatedAt: new Date().toISOString() }
      try { retainConflictHistory(copy) } catch (error) { reportLocalSave(error) }
      // Notify sync without replacing the current document.
      useBookStore.setState({ library: { ...state.library } })
      useToastStore.getState().show({ text: '正文已有新版本，当前主稿未被覆盖。刚才的编辑已保留，联网后可在版本历史中核对。', kind: 'info', durationMs: 10000 })
    }
    return false
  }
  state.updateDoc(doc, rekeys)
  return true
}
