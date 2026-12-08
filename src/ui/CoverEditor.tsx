import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import { useBookStore, type Book, type Cover } from '../state/bookStore'
import { Modal } from './Modal'
const EmojiCatalog = lazy(() => import('./emoji/EmojiCatalog'))

export const isEmojiCover = (cover?: Cover) => cover?.mode === 'emoji' || (!cover?.mode && !!cover?.emoji)
const coverEmojis = (cover?: Cover) => cover?.emojis ?? (cover?.emoji ? [cover.emoji] : [])

// 标准 HSL -> hex 转换：presets 和随机封面都要喂给原生 <input type=color>（只吃
// #rrggbb），统一走这一个转换，不各自造轮子。
function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100
  const lNorm = l / 100
  const k = (n: number) => (n + h / 30) % 12
  const a = sNorm * Math.min(lNorm, 1 - lNorm)
  const f = (n: number) => lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const toHex = (x: number) => Math.round(255 * x).toString(16).padStart(2, '0')
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`
}

// 一组"三色渐变+纹理"审美的预设——低饱和、柔色三元组，呼应书柜自动封面
// （coverGradient）同一种手感，只是每个预设固定住一组好看的颜色+角度，不需要
// 用户自己调也能一键拿到耐看的结果。纯色值，不含任何具象插画/emoji。
export const COVER_PRESETS: { name: string; cover: Cover }[] = [
  { name: '晨雾', cover: { colors: ['#eee2d3', '#c9b8a8', '#8fa6a3'], angle: 135, texture: true } },
  { name: '暮色', cover: { colors: ['#4a3b5c', '#8c5b7a', '#d98b7a'], angle: 160, texture: true } },
  { name: '深海', cover: { colors: ['#1b3a4b', '#3d6e78', '#a7c4bc'], angle: 120, texture: true } },
  { name: '陶土', cover: { colors: ['#d8b46a', '#c97b56', '#7a4b3a'], angle: 145, texture: true } },
  { name: '薄荷', cover: { colors: ['#dff1ea', '#8fc0b0', '#4a7c74'], angle: 110, texture: true } },
  { name: '紫罗兰', cover: { colors: ['#a98cc4', '#7fa3c4', '#c9b8e0'], angle: 150, texture: true } },
]

// Curated neighboring-color gradients avoid muddy complementary-color midpoints.
const GRADIENT_PALETTES: [string, string, string][] = [
  ['#f6ca68', '#ef9566', '#df6e83'], ['#f3b6b0', '#dd83ac', '#a46eb4'],
  ['#9bd4c3', '#4cafa8', '#298894'], ['#9ec8ed', '#7198d4', '#6c72bb'],
  ['#d2c4eb', '#a695d3', '#797abd'], ['#e4d080', '#b9c67c', '#77ad8e'],
  ['#3d9b9d', '#287480', '#24516c'], ['#a56898', '#76558d', '#4e4d7c'],
  ['#e0a46d', '#c6785d', '#a45160'], ['#79c6d2', '#569fc5', '#527bb4'],
]
export function randomCover(): Cover {
  return { colors: [...GRADIENT_PALETTES[Math.floor(Math.random() * GRADIENT_PALETTES.length)]], angle: Math.floor(Math.random() * 360), texture: true }
}

// Palette pairs balance the emoji's color with clean supporting colors.
// Pixel distance is measured in OKLab so brightness and chroma are comparable.
function oklab(r: number, g: number, b: number): number[] {
  const linear = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
  r = linear(r); g = linear(g); b = linear(b)
  const l = Math.cbrt(.4122214708*r + .5363325363*g + .0514459929*b)
  const m = Math.cbrt(.2119034982*r + .6806995451*g + .1073969566*b)
  const s = Math.cbrt(.0883024619*r + .2817188376*g + .6299787005*b)
  return [.2104542553*l + .793617785*m - .0040720468*s, 1.9779984951*l - 2.428592205*m + .4505937099*s, .0259040371*l + .7827717662*m - .808675766*s]
}
const FALLBACK_COLORS = ['#a9cfc0', '#edc778', '#9bbbd9', '#d9b1c4']
const emojiPaletteCache = new Map<string, string[]>()
export function emojiPalette(cover: Cover): string[] {
  const emojis = coverEmojis(cover)
  const key = emojis.join('|')
  const cached = emojiPaletteCache.get(key)
  if (cached) return cached
  if (!emojis.length || typeof document === 'undefined' || typeof CanvasRenderingContext2D === 'undefined') return FALLBACK_COLORS
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 48
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return FALLBACK_COLORS
    const hues = new Array<number>(24).fill(0)
    const samples: { lab: number[]; weight: number }[][] = []
    ctx.font = '36px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    for (const emoji of emojis) {
      ctx.clearRect(0, 0, 48, 48); ctx.fillText(emoji, 24, 24)
      const pixels = ctx.getImageData(0, 0, 48, 48).data
      const group: { lab: number[]; weight: number }[] = []
      const localHues = new Array<number>(24).fill(0)
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] < 192) continue
        const r = pixels[i]/255, g = pixels[i+1]/255, b = pixels[i+2]/255
        const max = Math.max(r,g,b), min = Math.min(r,g,b), chroma = max-min
        const weight = Math.max(.08, chroma)
        group.push({lab: oklab(r,g,b), weight})
        if (chroma < .15 || max < .25) continue
        const hue = ((max === r ? (g-b)/chroma : max === g ? (b-r)/chroma+2 : (r-g)/chroma+4)*60+360)%360
        localHues[Math.round(hue/15)%24] += chroma
      }
      const total = localHues.reduce((a,b) => a+b, 0)
      localHues.forEach((v,i) => { hues[i] += total ? v/total : 0 })
      if (group.length) samples.push(group)
    }
    // Smooth adjacent hue bins so small rendering differences don't change the pairing.
    const smooth = hues.map((v,i) => v + .5*(hues[(i+23)%24]+hues[(i+1)%24]))
    const hue = smooth.indexOf(Math.max(...smooth))*15
    const candidates = Math.max(...smooth) === 0 ? FALLBACK_COLORS :
      hue < 45 || hue >= 345 ? ['#91c9bd','#a0bfdf','#efc982','#dfafc1'] :
      hue < 90 ? ['#91b6dc','#b2a1d4','#91c9bd','#e6b091'] :
      hue < 170 ? ['#efd083','#e8b099','#a5bddb','#c3b1da'] :
      hue < 260 ? ['#efbf8d','#eed38d','#e4afbf','#b2cfb1'] :
      ['#92cbb8','#efd083','#a1c7dd','#e9b59b']
    const scored = candidates.map((color, index) => {
      const lab = oklab(parseInt(color.slice(1,3),16)/255, parseInt(color.slice(3,5),16)/255, parseInt(color.slice(5,7),16)/255)
      const distances = samples.map(group => group.reduce((sum,p) => sum + Math.hypot(...p.lab.map((v,i) => v-lab[i]))*p.weight, 0) / group.reduce((sum,p) => sum+p.weight, 0))
      // Favor separation for the least-visible selected emoji, with a small palette-order preference.
      return {color, score: (distances.length ? Math.min(...distances) : 0) - index*.015}
    }).sort((a,b) => b.score-a.score)
    const result = scored.map(x => x.color)
    if (emojiPaletteCache.size > 256) emojiPaletteCache.clear()
    emojiPaletteCache.set(key,result)
    return result
  } catch { return FALLBACK_COLORS }
}
export function emojiBackground(cover: Cover): string { return emojiPalette(cover)[0] }

export function coverToCss(cover: Cover): string {
  if (isEmojiCover(cover)) return cover.background ?? emojiBackground(cover)
  const [c1, c2, c3] = cover.colors
  const angle = cover.angle ?? 135
  return `linear-gradient(${angle}deg, ${c1}, ${c2}, ${c3})`
}

// 书柜自动封面（Bookshelf.coverGradient(id)）对应的 Cover。没设过自定义封面的书，
// 打开编辑器时以"它此刻显示的那个自动渐变"为起点微调，而不是跳到某个预设。
// 用同一套哈希公式（h*31 + charCode），保证起点颜色跟书柜上看到的一致。
export function autoCover(id: string): Cover {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return { colors: [...GRADIENT_PALETTES[h % GRADIENT_PALETTES.length]], angle: 135, texture: true }
}

export function CoverPattern({ cover }: { cover?: Cover }) {
  const ref = useRef<HTMLDivElement>(null)
  const [extent, setExtent] = useState(240)
  const size = cover?.patternSize ?? 48
  const emojis = coverEmojis(cover)
  const visible = isEmojiCover(cover) && emojis.length > 0
  const arrangement = cover?.arrangement ?? 'diagonal'
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setExtent(Math.hypot(el.clientWidth, el.clientHeight) / 2)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [visible])
  if (!visible) return null
  // An origin at the exact center stays fixed when spacing or cover dimensions change.
  // Extend the rotated lattice past every corner, then clip at the cover boundary.
  const radius = Math.ceil(extent / size) + 1
  const points = Array.from({length: radius * 2 + 1}, (_, i) => i - radius)
  return <div ref={ref} className="cover-pattern" aria-hidden="true">
    <div className="cover-pattern-plane" style={{fontSize: size * .55, transform: arrangement === 'diagonal' ? 'rotate(-25deg)' : 'none'}}>
      {points.flatMap(y => points.map(x => <span key={`${x}:${y}`} style={{left: (x + (arrangement === 'staggered' && Math.abs(y % 2) === 1 ? .5 : 0)) * size, top: y * size, width: size, height: size}}>{emojis[((x + y) % emojis.length + emojis.length) % emojis.length]}</span>))}
    </div>
  </div>
}

export function CoverEditorModal({ book, open, onClose }: { book: Book; open: boolean; onClose: () => void }) {
  const tabsId = useId()
  const [pickerOpen, setPickerOpen] = useState(false)
  const setBookCover = useBookStore((s) => s.setBookCover)
  const clearBookCover = useBookStore((s) => s.clearBookCover)
  // 草稿状态：打开时以"这本书当前的封面"为起点，没有的话拿第一个预设当起点，
  // 方便一开门就有个好看的预览可以直接改，而不是空白。取消/关闭不落盘，只有
  // 点"保存"才会调用 setBookCover。
  const [draft, setDraft] = useState<Cover>(() => book.cover ?? autoCover(book.id))

  // open 从 false→true 时重新以当前 book.cover 为起点——避免上次编辑另一本书
  // （或这本书上次取消编辑）时留下的草稿串场。
  const [lastOpen, setLastOpen] = useState(open)
  if (open !== lastOpen) {
    setLastOpen(open)
    setPickerOpen(false)
    if (open) setDraft(book.cover ?? autoCover(book.id))
  }

  const emojiMode = isEmojiCover(draft)
  const emojis = coverEmojis(draft)

  const setColor = (i: 0 | 1 | 2, value: string) => {
    const colors = [...draft.colors] as [string, string, string]
    colors[i] = value
    setDraft({ ...draft, colors })
  }

  const handleSave = () => {
    setBookCover(book.id, draft)
    onClose()
  }

  const handleReset = () => {
    clearBookCover(book.id)
    onClose()
  }

  return (
    <Modal open={open} title={`封面 · ${book.title}`} onClose={onClose} className="modal-backdrop--cover">
      <div className="cover-editor">
        <div className="cover-editor-preview" style={{ background: coverToCss(draft) }} data-texture={!emojiMode && draft.texture !== false}><CoverPattern cover={draft} /></div>
        <div className="cover-editor-controls">
        <div className="cover-type-tabs" role="tablist" aria-label="封面类型" onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
          event.preventDefault()
          const nextEmoji = event.key === 'Home' || (event.key !== 'End' && !emojiMode)
          setDraft({...draft, mode: nextEmoji ? 'emoji' : 'gradient', emojis: nextEmoji && !emojis.length ? ['🌿'] : emojis})
          event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextEmoji ? 0 : 1]?.focus()
        }}>
          <button type="button" role="tab" id={`${tabsId}-emoji`} aria-controls={`${tabsId}-emoji-panel`} aria-selected={emojiMode} tabIndex={emojiMode ? 0 : -1} onClick={() => setDraft({...draft, mode: 'emoji', emojis: emojis.length ? emojis : ['🌿']})}>emoji</button>
          <button type="button" role="tab" id={`${tabsId}-gradient`} aria-controls={`${tabsId}-gradient-panel`} aria-selected={!emojiMode} tabIndex={emojiMode ? -1 : 0} onClick={() => setDraft({...draft, mode: 'gradient'})}>渐变</button>
        </div>
        {emojiMode && <div className="cover-tab-panel" role="tabpanel" id={`${tabsId}-emoji-panel`} aria-labelledby={`${tabsId}-emoji`}>
          <div className="cover-editor-row">
            <span className="cover-editor-label">平铺图案</span>
            <button type="button" className="cover-emoji-select" onClick={() => setPickerOpen(true)}><span aria-hidden="true">{emojis.join(' ') || '☺'}</span> 选择 emoji</button>
          </div>
          <div className="cover-selected-emojis">{emojis.map(emoji => <button type="button" key={emoji} aria-label={`移除 ${emoji}`} onClick={() => setDraft({...draft, mode: 'emoji', emojis: emojis.filter(e => e !== emoji), emoji: undefined})}>{emoji} ×</button>)}</div>
          <div className="cover-editor-row"><span className="cover-editor-label">背景颜色</span><input type="color" aria-label="背景颜色" value={draft.background ?? emojiBackground(draft)} onInput={e => setDraft({...draft, background: e.currentTarget.value})} onChange={e => setDraft({...draft, background: e.target.value})} /><button type="button" className="cover-auto-button" aria-pressed={!draft.background} onClick={() => setDraft({...draft, background: undefined})}>自动配色</button></div>
          <div className="cover-editor-row"><span className="cover-editor-label">推荐底色</span><div className="cover-color-options">{emojiPalette(draft).map((color, i) => <button type="button" key={color} aria-label={`推荐底色 ${i+1}`} aria-pressed={(draft.background ?? emojiBackground(draft)) === color} style={{background: color}} onClick={() => setDraft({...draft, background: color})} />)}</div></div>
          <div className="cover-modes" role="group" aria-label="图案排列">
            {([['diagonal', '斜向'], ['grid', '整齐'], ['staggered', '交错']] as const).map(([key, label]) => <button type="button" key={key} aria-pressed={(draft.arrangement ?? 'diagonal') === key} onClick={() => setDraft({...draft, arrangement: key})}>{label}</button>)}
          </div>
          <label className="cover-editor-row"><span className="cover-editor-label">图案大小</span> <input aria-label="图案大小" type="range" min="24" max="96" value={draft.patternSize ?? 48} onChange={e => setDraft({...draft, patternSize: Number(e.target.value)})} /></label>
          <Modal open={pickerOpen} title="挑选 emoji" onClose={() => setPickerOpen(false)} className="modal-backdrop--emoji">
            <p>最多选择 3 个，点击已选 emoji 可取消（{emojis.length}/3）</p>
            {pickerOpen && <Suspense fallback={<p>正在打开 emoji 列表…</p>}><EmojiCatalog selected={emojis} onPick={emoji => setDraft({...draft, mode: 'emoji', emoji: undefined, emojis: emojis.includes(emoji) ? emojis.filter(e => e !== emoji) : emojis.length < 3 ? [...emojis, emoji] : emojis})} /></Suspense>}
            <button type="button" className="cover-editor-save" onClick={() => setPickerOpen(false)}>完成选择</button>
          </Modal>
        </div>}
        {!emojiMode && <div className="cover-tab-panel" role="tabpanel" id={`${tabsId}-gradient-panel`} aria-labelledby={`${tabsId}-gradient`}>
        <div className="cover-editor-row">
          <span className="cover-editor-label">三个颜色</span>
          <div className="cover-editor-swatches">
            {draft.colors.map((c, i) => (
              <input
                key={i}
                type="color"
                aria-label={`封面颜色 ${i + 1}`}
                value={c}
                onChange={(e) => setColor(i as 0 | 1 | 2, e.target.value)}
              />
            ))}
          </div>
        </div>

        <div className="cover-editor-row">
          <span className="cover-editor-label">角度</span>
          <input
            type="range"
            min={0}
            max={360}
            value={draft.angle ?? 135}
            aria-label="渐变角度"
            onChange={(e) => setDraft({ ...draft, angle: Number(e.target.value) })}
          />
          <span className="cover-editor-angle-value">{draft.angle ?? 135}°</span>
        </div>

        <div className="cover-editor-row">
          <label className="cover-editor-texture-toggle">
            <input
              type="checkbox"
              checked={draft.texture !== false}
              onChange={(e) => setDraft({ ...draft, texture: e.target.checked })}
            />
            纹理
          </label>
          <button type="button" className="cover-editor-shuffle" onClick={() => setDraft({ ...draft, ...randomCover(), mode: 'gradient' })}>
            🎲 随机
          </button>
        </div>

        <div className="cover-editor-row cover-editor-presets">
          {COVER_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              className="cover-editor-preset"
              title={p.name}
              style={{ backgroundImage: coverToCss(p.cover) }}
              onClick={() => setDraft({ ...draft, ...p.cover, mode: 'gradient' })}
            >
              <span className="cover-editor-preset-name">{p.name}</span>
            </button>
          ))}
        </div>

        </div>}
        </div>
        <div className="cover-editor-actions">
          <button type="button" className="cover-editor-restore" onClick={handleReset}>
            恢复默认
          </button>
          <button type="button" className="cover-editor-save" onClick={handleSave}>
            保存
          </button>
        </div>
      </div>
    </Modal>
  )
}
