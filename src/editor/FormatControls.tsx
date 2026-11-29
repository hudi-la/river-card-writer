import type { ReactNode } from 'react'
import type { ParagraphStyle } from './schema'
import { IconBody, IconBullet, IconChapter, IconH1, IconH2, IconNote, IconQuote } from './toolbarIcons'

export const HEADING_STYLES: Array<{ style: ParagraphStyle; label: string; icon: ReactNode }> = [
  { style: 'body', label: '正文', icon: <IconBody /> },
  { style: 'chapter', label: '章', icon: <IconChapter /> },
  { style: 'h1', label: '节', icon: <IconH1 /> },
  { style: 'h2', label: '二级', icon: <IconH2 /> },
]
export const BLOCK_STYLES: typeof HEADING_STYLES = [
  { style: 'bullet', label: '列表', icon: <IconBullet /> },
  { style: 'quote', label: '引用', icon: <IconQuote /> },
  { style: 'note', label: '注', icon: <IconNote /> },
]
export const ALL_STYLES = [...HEADING_STYLES, ...BLOCK_STYLES]

// Both language toolbars use exactly the same controls, icons and selection-safe activation.
export function FormatButton({ label, className, active, run, children }: {
  label: string; className: string; active: boolean; run: () => void; children: ReactNode
}) {
  return <button type="button" className={`${className}${active ? ' on' : ''}`} title={label}
    aria-label={label} aria-pressed={active}
    onMouseDown={e => { e.preventDefault(); run() }}
    onClick={e => { if (e.detail === 0) run() }}>{children}</button>
}
export function ParagraphFormatControls({ active, setStyle, toggleStyle }: {
  active: string | null; setStyle: (style: ParagraphStyle) => void; toggleStyle: (style: ParagraphStyle) => void
}) {
  return <>{[HEADING_STYLES, BLOCK_STYLES].map((group, i) => <div className="sel-group" key={i}>
    {group.map(({style,label,icon}) => <FormatButton key={style} label={label} className="sel-icon"
      active={active === style} run={() => (i ? toggleStyle : setStyle)(style)}>{icon}</FormatButton>)}
  </div>)}</>
}
