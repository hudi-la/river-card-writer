import { useEffect, useLayoutEffect, useState, useRef, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { FormatButton, ParagraphFormatControls } from './FormatControls'
import { CARD_PALETTE, type ParagraphStyle } from './schema'
import { readEnFormat } from './enFormat'

type Anchor = { x: number; top: number; bottom: number; style: string | null; bold: boolean; italic: boolean; strike: boolean; underline: boolean }
const tags: Record<ParagraphStyle, string> = {body:'p',chapter:'h1',h1:'h2',h2:'h3',bullet:'li',quote:'blockquote',note:'pre'}

export function EnglishSelectionToolbar({ field, toolbar, command, onColor }: {
  field: RefObject<HTMLDivElement | null>; toolbar: RefObject<HTMLDivElement | null>
  command: (name: string, value?: string) => void; onColor: (color: string | null) => void
}) {
  const [anchor, setAnchor] = useState<Anchor | null>(null)
  const [position, setPosition] = useState({left:0,top:0})
  const saved = useRef<Range | null>(null)
  const refresh = useRef(() => {})
  useEffect(() => {
    const update = () => {
      const el = field.current, selection = window.getSelection()
      if (toolbar.current?.contains(document.activeElement)) return
      if (!el || !selection?.rangeCount || selection.isCollapsed || !selection.toString().trim()
        || !el.contains(selection.anchorNode) || !el.contains(selection.focusNode) || !el.getClientRects().length) {
        saved.current = null; setAnchor(null); return
      }
      const range = selection.getRangeAt(0)
      const rects = Array.from(range.getClientRects())
      const rect = rects.find(r => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight)
      if (!rect) { setAnchor(null); return }
      saved.current = range.cloneRange()
      const fragment = document.createElement('div')
      fragment.dataset.style = el.dataset.style
      // Use the selected block's semantic tag for the active paragraph button.
      const node = range.startContainer instanceof Element ? range.startContainer : range.startContainer.parentElement
      const block = node?.closest('p,h1,h2,h3,li,blockquote,pre,div')
      const style = block && block !== el ? (block.tagName === 'P' || block.tagName === 'DIV' ? (block.getAttribute('data-style') || el.dataset.style || 'body') : Object.entries(tags).find(([,tag]) => tag === block.tagName.toLowerCase())?.[0] ?? 'body') : el.dataset.style ?? 'body'
      fragment.append(range.cloneContents())
      const runs = readEnFormat(fragment).flatMap(p=>p.runs)
      const all = (mark: 'em'|'refer'|'strike'|'underline') => runs.length > 0 && runs.every(r=>r[mark])
      // queryCommandState also handles a selection wholly inside an existing mark.
      const state = (name: string) => typeof document.queryCommandState === 'function' && document.queryCommandState(name)
      setAnchor({x:rect.left+rect.width/2,top:rect.top,bottom:rect.bottom,style,
        bold:state('bold') || all('em'),italic:state('italic') || all('refer'),strike:state('strikeThrough') || all('strike'),underline:state('underline') || all('underline')})
    }
    refresh.current = update
    document.addEventListener('selectionchange',update)
    window.addEventListener('scroll',update,true)
    window.addEventListener('resize',update)
    field.current?.addEventListener('input',update)
    const el = field.current
    return () => { document.removeEventListener('selectionchange',update);window.removeEventListener('scroll',update,true);window.removeEventListener('resize',update);el?.removeEventListener('input',update) }
  },[field,toolbar])
  useLayoutEffect(() => {
    if (!anchor || !toolbar.current) return
    const box = toolbar.current.getBoundingClientRect()
    setPosition({left:Math.max(8,Math.min(anchor.x-box.width/2,window.innerWidth-box.width-8)),
      top:anchor.top-box.height-8 >= 8 ? anchor.top-box.height-8 : Math.min(anchor.bottom+8,window.innerHeight-box.height-8)})
  },[anchor,toolbar])
  if (!anchor) return null
  function run(name: string, value?: string) {
    if (!saved.current || !field.current) return
    const range = saved.current.cloneRange()
    field.current.focus()
    const selection = window.getSelection()
    selection?.removeAllRanges();selection?.addRange(range)
    command(name,value)
    refresh.current()
  }
  const setStyle = (style: ParagraphStyle) => {
    if (style === 'bullet') run('insertUnorderedList')
    else {
      if (anchor.style === 'bullet') run('insertUnorderedList')
      run('formatBlock',tags[style])
    }
  }
  return createPortal(<div ref={toolbar} className="selection-toolbar english-selection-toolbar" role="toolbar" aria-label="英文格式"
    style={{position:'fixed',...position}} onKeyDown={e=>{if(e.key === 'Escape') {e.preventDefault();field.current?.focus();window.getSelection()?.collapseToEnd();setAnchor(null)}}}>
    <ParagraphFormatControls active={anchor.style} setStyle={setStyle} toggleStyle={style=>setStyle(anchor.style === style ? 'body' : style)} />
    <div className="sel-group">
      <FormatButton label="强调" className="sel-mark" active={anchor.bold} run={()=>run('bold')}><span className="spec-em" aria-hidden="true">A</span></FormatButton>
      <FormatButton label="refer" className="sel-mark" active={anchor.italic} run={()=>run('italic')}><span className="spec-refer" aria-hidden="true">A</span></FormatButton>
      <FormatButton label="删除" className="sel-mark" active={anchor.strike} run={()=>run('strikeThrough')}><span className="spec-strike" aria-hidden="true">A</span></FormatButton>
      <FormatButton label="下划线" className="sel-mark" active={anchor.underline} run={()=>run('underline')}><span style={{textDecoration:'underline'}} aria-hidden="true">A</span></FormatButton>
    </div>
    <div className="sel-group sel-colors">
      {CARD_PALETTE.map(hex=><button key={hex} type="button" className="swatch" style={{background:hex}} title={`卡片底色 ${hex}`} aria-label={`色块 ${hex}`} onMouseDown={e=>{e.preventDefault();onColor(hex)}} />)}
      <button type="button" className="swatch clear" title="恢复自动配色" aria-label="自动/清除" onMouseDown={e=>{e.preventDefault();onColor(null)}} />
    </div>
  </div>,document.body)
}
