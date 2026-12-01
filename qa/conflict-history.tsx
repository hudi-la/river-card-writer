// Synthetic data only. No App, auth initialization or cloud synchronization.
import React from 'react'
import { createRoot } from 'react-dom/client'
import { Bookshelf } from '../src/ui/Bookshelf'
import { useBookStore } from '../src/state/bookStore'
import '../src/styles.css'
const doc = { type:'doc', content:[{type:'card',attrs:{cardId:'qa-card',en:['Complete English']},content:[{type:'paragraph',content:[{type:'text',text:'完整中文'}]}]}] }
useBookStore.setState({library:{books:[{id:'qa-main',title:'ECR 主稿',doc,boxes:[]},{id:'qa-old',title:'ECR 主稿 · 另一窗口保留',doc,boxes:[],archivedInto:'qa-main'}],activeBookId:null,universalBoxes:[]},shell:'shelf'})
createRoot(document.getElementById('root')!).render(<Bookshelf/> )
