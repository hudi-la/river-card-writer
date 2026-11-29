// Synthetic local-only fixture; never accesses production manuscripts.
import React from 'react'
import { createRoot } from 'react-dom/client'
import { useEditor, EditorContent } from '@tiptap/react'
import { SelectionToolbar } from '../src/editor/SelectionToolbar'
import { baseExtensions } from '../src/editor/schema'
import { buildItems } from '../src/ui/TypesetView'
import '../src/styles.css'
const key = 'river-en-format-qa'
const initial = {type:'doc',content:[{type:'card',attrs:{cardId:'synthetic',en:['Independent English title','English body stays intact.']},content:[{type:'paragraph',attrs:{style:'body'},content:[{type:'text',text:'中文正文保持原来的格式与文字。'}]}]}]}
function Fixture() {
 const [saved, setSaved] = React.useState(JSON.parse(localStorage.getItem(key) || JSON.stringify(initial)))
 const editor = useEditor({extensions:baseExtensions,content:saved,onUpdate:({editor})=>{ const doc=editor.getJSON();localStorage.setItem(key,JSON.stringify(doc));setSaved(doc)}})
 return <main style={{padding:32,maxWidth:1100,margin:'auto'}}><h1>英文独立格式 · 模拟稿件</h1><p>选中英文或中文，比较选区旁的浮动格式栏；点“检查保存”后刷新。</p><button>检查保存</button><button onClick={()=>{const doc=structuredClone(initial);doc.content[0].attrs.en=Array.from({length:30},(_,i)=>`Paragraph ${i+1}: English formatting follows this selected passage, even when the top of this card has scrolled away.`);editor?.commands.setContent(doc);const next=editor?.getJSON();localStorage.setItem(key,JSON.stringify(next));setSaved(next)}}>载入长卡片示例</button><div className="river river--bilingual"><EditorContent editor={editor}/>{editor && <SelectionToolbar editor={editor}/>}</div><h2>保存后的英文段落</h2>{buildItems(saved,'en').map((p,i)=><p key={i}>{p.type}: {p.text} {p.runs.some(r=>r.em)?'（加粗）':''}</p>)}</main>
}
createRoot(document.getElementById('root')!).render(<Fixture/> )
