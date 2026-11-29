import { useEffect, useState, type MouseEvent } from 'react'
import { BubbleMenu } from '@tiptap/react/menus'
import { useEditorState, type Editor } from '@tiptap/react'
import { CARD_PALETTE } from './schema'
import { ALL_STYLES, FormatButton, ParagraphFormatControls } from './FormatControls'
import { usePrepBridge } from '../state/prepBridge'

// 工具栏上的每个按钮都是它自己的「样本」：段落样式画成小图（见 toolbarIcons），
// 行内标记直接拿一个「字」加上真实效果（着重号 / 「」/ 删除线）。名字只留在
// title + aria-label 里——鼠标停一下才出现，不占视觉。

// mousedown 上 preventDefault，别让浏览器在点按钮前先把选区收起来——
// 否则轮到 click 触发时选区已经没了，setParagraphStyle/toggleEmphasis 等
// 找不到目标段落/没有选中范围可用。
function keepSelection(e: MouseEvent) {
  e.preventDefault()
}

export function SelectionToolbar({ editor }: { editor: Editor }) {
  // The native English selection does not dispatch a ProseMirror transaction.
  // Hide the previous Chinese bubble immediately when the DOM selection moves there.
  const [englishSelected, setEnglishSelected] = useState(false)
  useEffect(() => {
    const update = () => {
      const anchor = window.getSelection()?.anchorNode
      const element = anchor instanceof Element ? anchor : anchor?.parentElement
      setEnglishSelected(!!element?.closest('.card-en'))
    }
    document.addEventListener('selectionchange', update)
    update()
    return () => document.removeEventListener('selectionchange', update)
  }, [])
  // 用 useEditorState 订阅编辑器事务，选区/mark 变了这里才会重渲染，
  // 按钮的高亮态才能跟手。
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      style: ALL_STYLES.find(({ style }) => editor.isActive('paragraph', { style }))?.style ?? null,
      emphasis: editor.isActive('emphasis'),
      refer: editor.isActive('refer'),
      strike: editor.isActive('strike'),
    }),
  })

  // 加词：工具条最后一格。跟备料是两个功能——备料是"这段里哪些地方值得下
  // 功夫"（模型挑），加词是"这个词用哪个英文好"（作者指）。
  const prepPhrase = usePrepBridge((st) => st.prepPhrase)

  return (
    <BubbleMenu
      editor={editor}
      className={`selection-toolbar${englishSelected ? ' selection-toolbar--inactive' : ''}`}
      shouldShow={({ state }) => {
        const { selection, doc } = state
        const anchor = window.getSelection()?.anchorNode
        const element = anchor instanceof Element ? anchor : anchor?.parentElement
        if (element?.closest('.card-en')) return false
        if (selection.empty) return false
        return doc.textBetween(selection.from, selection.to, ' ').length > 0
      }}
    >
      <ParagraphFormatControls active={active.style}
        setStyle={style => editor.chain().focus().setParagraphStyle(style).run()}
        toggleStyle={style => editor.chain().focus().toggleParagraphStyle(style).run()} />
      <div className="sel-group">
        <FormatButton label="强调" className="sel-mark" active={active.emphasis} run={() => editor.chain().focus().toggleEmphasis().run()}><span className="spec-em" aria-hidden="true">文</span></FormatButton>
        <FormatButton label="refer" className="sel-mark" active={active.refer} run={() => editor.chain().focus().toggleRefer().run()}><span className="spec-refer" aria-hidden="true">文</span></FormatButton>
        <FormatButton label="删除" className="sel-mark" active={active.strike} run={() => editor.chain().focus().toggleStrike().run()}><span className="spec-strike" aria-hidden="true">文</span></FormatButton>
      </div>
      <div className="sel-group sel-colors">
        {CARD_PALETTE.map((hex) => (
          <button
            key={hex}
            type="button"
            className="swatch"
            style={{ background: hex }}
            title={`卡片底色 ${hex}`}
            aria-label={`色块 ${hex}`}
            onMouseDown={(e) => {
              keepSelection(e)
              editor.chain().focus().setCardColor(hex).run()
            }}
          />
        ))}
        <button
          type="button"
          className="swatch clear"
          title="恢复自动配色"
          aria-label="自动/清除"
          onMouseDown={(e) => {
            keepSelection(e)
            editor.chain().focus().setCardColor(null).run()
          }}
        />
      </div>
      {prepPhrase ? (
        <div className="sel-group">
          <button
            type="button"
            className="sel-prep"
            title="问这个词该用哪个英文，加到右边栏"
            aria-label="问这个词该用哪个英文"
            onMouseDown={(e) => {
              keepSelection(e)
              const { from, to } = editor.state.selection
              const phrase = editor.state.doc.textBetween(from, to, ' ').trim()
              if (phrase) prepPhrase(phrase)
            }}
          >
            加词
          </button>
        </div>
      ) : null}
    </BubbleMenu>
  )
}
