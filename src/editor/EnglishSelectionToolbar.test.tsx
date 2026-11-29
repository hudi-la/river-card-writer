import { it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react'
import { useRef } from 'react'
import { EnglishSelectionToolbar } from './EnglishSelectionToolbar'
function Harness({command = vi.fn()}) {
 const field = useRef<HTMLDivElement>(null), toolbar=useRef<HTMLDivElement>(null)
 return <><div ref={field} contentEditable data-style="body" role="textbox" aria-label="English" suppressContentEditableWarning><p>English selection</p></div><EnglishSelectionToolbar field={field} toolbar={toolbar} command={command} onColor={()=>{}}/><div data-testid="outside">Chinese outside</div></>
}
afterEach(()=>{cleanup();vi.restoreAllMocks();window.getSelection()?.removeAllRanges()})
function select(node: Node, from: number, to: number) {
 act(()=>{const r=document.createRange();r.setStart(node,from);r.setEnd(node,to);const s=window.getSelection()!;s.removeAllRanges();s.addRange(r);document.dispatchEvent(new Event('selectionchange'))})
}
function setup(command=vi.fn()) {
 vi.spyOn(HTMLElement.prototype,'getClientRects').mockReturnValue([{top:200,bottom:220,left:500,width:150,height:20,right:650}] as any)
 vi.spyOn(Range.prototype,'getClientRects').mockReturnValue([{top:200,bottom:220,left:500,width:150,height:20,right:650}] as any)
 render(<Harness command={command}/>); return screen.getByRole('textbox',{name:'English'})
}
it('appears only for selected English text, uses shared icons, and hides on collapse/outside selection',()=>{
 const field=setup();fireEvent.focus(field)
 expect(screen.queryByRole('toolbar')).toBeNull()
 const text=field.firstChild!.firstChild!
 select(text,0,7)
 const menu=screen.getByRole('toolbar',{name:'英文格式'})
 expect(menu.classList.contains('selection-toolbar')).toBe(true)
 expect(menu.querySelector('[aria-label="章"] svg')).not.toBeNull()
 expect(menu.style.position).toBe('fixed')
 select(text,3,3);expect(screen.queryByRole('toolbar')).toBeNull()
 select(text,0,7);select(screen.getByTestId('outside').firstChild!,0,7)
 expect(screen.queryByRole('toolbar')).toBeNull()
})
it('format activation preserves the native selection and routes only to English commands',()=>{
 const command=vi.fn(),field=setup(command)
 select(field.firstChild!.firstChild!,0,7)
 fireEvent.mouseDown(screen.getByRole('button',{name:/^章$/}))
 expect(command).toHaveBeenCalledWith('formatBlock','h1')
 expect(window.getSelection()?.toString()).toBe('English')
 expect(screen.getByTestId('outside').textContent).toBe('Chinese outside')
})
it('tracks viewport movement and hides when the selected text leaves the viewport',()=>{
 const field=setup();select(field.firstChild!.firstChild!,0,7)
 expect(screen.getByRole('toolbar')).toBeTruthy()
 vi.mocked(Range.prototype.getClientRects).mockReturnValue([{top:-100,bottom:-80,left:500,width:150,height:20,right:650}] as any)
 fireEvent.scroll(window)
 expect(screen.queryByRole('toolbar')).toBeNull()
 vi.mocked(Range.prototype.getClientRects).mockReturnValue([{top:300,bottom:320,left:500,width:150,height:20,right:650}] as any)
 fireEvent.scroll(window)
 expect(screen.getByRole('toolbar')).toBeTruthy()
})
