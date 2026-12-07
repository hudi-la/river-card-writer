import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MoreHorizontal, Pencil, Palette, Download, Trash2 } from 'lucide-react'
import { useBookStore, type Book } from '../state/bookStore'
import { exportBook, sanitizeFilename } from '../state/backup'
import { downloadTextFile, todayStamp } from './download'
import { CoverEditorModal } from './CoverEditor'
import { ArticleShare } from './ArticleShare'
import { ArticleExport } from './ArticleExport'
import { ArchiveCopy } from './ArchiveCopy'
import { Modal } from './Modal'

export function BookActions({ book, shelf = false }: { book: Book; shelf?: boolean }) {
  const renameBook = useBookStore((s) => s.renameBook)
  const deleteBook = useBookStore((s) => s.deleteBook)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(book.title)
  const [coverEditorOpen, setCoverEditorOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const anchorRef = useRef<HTMLButtonElement>(null)
  const [position, setPosition] = useState<React.CSSProperties>({})
  const menuRef = useRef<HTMLDivElement>(null)
  // 有自定义封面、且没被明确关掉纹理时才叠加那层细纹理；自动渐变封面维持老样子
  // （一直都带纹理），不需要额外判断。


  useEffect(() => {
    if (!menuOpen) return
    const place = () => {
      const r = anchorRef.current?.getBoundingClientRect(); if (!r) return
      const height = Math.min(360, window.innerHeight - 24)
      setPosition({position: 'fixed', left: Math.max(12, Math.min(r.right - 220, window.innerWidth - 232)), top: Math.max(12, Math.min(r.bottom + 6, window.innerHeight - height - 12)), maxHeight: height, width: 220})
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    const onDown = (e: MouseEvent) => {
      if ((e.target as Element)?.closest?.('.modal-backdrop')) return
      if (anchorRef.current?.contains(e.target as Node)) return
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])
  const commitRename = () => {
    const title = draft.trim()
    if (title && title !== book.title) renameBook(book.id, title)
    setEditing(false)
  }
  const doExport = () => downloadTextFile(`card-writer-${sanitizeFilename(book.title)}-${todayStamp()}.json`, exportBook(book, new Date().toISOString()))
  return <>
    <button ref={anchorRef} className={shelf ? 'book-menu-btn' : 'icon-toggle'} aria-label={`《${book.title}》的更多操作`} aria-expanded={menuOpen} title="更多" onClick={e => { e.stopPropagation(); setMenuOpen(v => !v) }}><MoreHorizontal size={16} /></button>
        {menuOpen && createPortal(
          <div style={position} className="book-menu book-menu--floating" ref={menuRef} onClick={(e) => e.stopPropagation()}>
            <button
              className="book-menu-item"
              onClick={() => {
                setMenuOpen(false)
                setDraft(book.title)
                setEditing(true)
              }}
            >
              <Pencil size={14} strokeWidth={1.75} aria-hidden="true" /> 重命名
            </button>
            <button
              className="book-menu-item"
              onClick={() => {
                setMenuOpen(false)
                setCoverEditorOpen(true)
              }}
            >
              <Palette size={14} strokeWidth={1.75} aria-hidden="true" /> 自定义封面
            </button>
            <button
              className="book-menu-item"
              onClick={() => {
                setMenuOpen(false)
                doExport()
              }}
            >
              <Download size={14} strokeWidth={1.75} aria-hidden="true" /> 导出备份
            </button>
            <ArchiveCopy book={book} />
            <ArticleShare book={book} menu />
            <ArticleExport book={book} menu />
            <button
              className="book-menu-item book-menu-danger"
              onClick={() => {
                setMenuOpen(false)
                if (window.confirm(`删除《${book.title}》？此操作不可撤销。`)) deleteBook(book.id)
              }}
            >
              <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" /> 删除
            </button>
          </div>
        , document.body)}
    <CoverEditorModal book={book} open={coverEditorOpen} onClose={() => setCoverEditorOpen(false)} />
    <Modal open={editing} title="重命名" onClose={() => setEditing(false)}>
      <form onSubmit={e => { e.preventDefault(); commitRename() }}><input aria-label="书名" value={draft} onChange={e => setDraft(e.target.value)} autoFocus /><button type="submit">保存</button></form>
    </Modal>
  </>
}
