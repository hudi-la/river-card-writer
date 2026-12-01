import { useState } from 'react'
import { useBookStore, type Book } from '../state/bookStore'
import { archiveCopy } from '../versions/archiveCopy'
import { Modal } from './Modal'
export function ArchiveCopy({ book }: { book: Book }) {
  const books = useBookStore(s => s.library.books)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const base = book.title.replace(/ · (另一窗口保留|未合并编辑).*$/, '')
  const [target, setTarget] = useState(books.find(b => b.id !== book.id && b.title === base && !b.archivedInto)?.id ?? '')
  return <>
    <button className="book-menu-item" onClick={() => setOpen(true)}>归入主稿版本历史</button>
    <Modal open={open} onClose={() => !busy && setOpen(false)} title="归入主稿版本历史">
      <p>保留完整正文、英文、备料和盒子。此副本归档后不再出现在正在写的书中，仍可恢复。</p>
      <label>日常打开的主稿<select aria-label="日常打开的主稿" value={target} onChange={e => setTarget(e.target.value)}>
        <option value="">请选择主稿</option>
        {books.filter(b => b.id !== book.id && !b.archivedInto).map(b => <option key={b.id} value={b.id}>{b.title}</option>)}
      </select></label>
      <p role="status">{message}</p>
      <button disabled={busy || !target} onClick={async () => {
        setBusy(true); setMessage('正在保存并读回核对版本…')
        try { await archiveCopy(book.id, target); setOpen(false) }
        catch (e) { setMessage(e instanceof Error ? e.message : String(e)) }
        finally { setBusy(false) }
      }}>{busy ? '正在核对…' : '保留历史并归档副本'}</button>
    </Modal>
  </>
}
