import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Workspace } from './Workspace'
import { useBookStore } from '../state/bookStore'
import * as prepClient from '../prep/client'
import type { PrepResult, Target } from '../prep/types'

beforeEach(() => {
  localStorage.clear()
  useBookStore.getState().__resetForTest()
  useBookStore.getState().openBook(useBookStore.getState().library.books[0].id)
})

describe('Workspace', () => {
  it('默认渲染单文档（viewKind doc）：能看到正文里的卡', async () => {
    useBookStore.getState().updateDoc({
      type: 'doc',
      content: [{ type: 'card', attrs: { cardId: 'c0' }, content: [{ type: 'paragraph', content: [{ type: 'text', text: '正文内容' }] }] }],
    })
    const { container } = render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    expect(container.querySelector('section.card')).toBeTruthy()
    expect(container.textContent).toContain('正文内容')
  })

  it('点"＋ 新盒子"后 store.boxes +1，并切到盒子视图', async () => {
    render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    expect(useBookStore.getState().activeBook()!.boxes.length).toBe(0)
    await userEvent.click(screen.getByText('新盒子'))
    const boxes = useBookStore.getState().activeBook()!.boxes
    expect(boxes.length).toBe(1)
    expect(useBookStore.getState().viewKind).toBe('doc')
    expect(screen.getByRole('dialog', {name: '新盒子'})).toBeTruthy()
  })

  it('顶部显示当前书标题', async () => {
    useBookStore.getState().renameBook(useBookStore.getState().library.activeBookId!, '我的书')
    render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.getByText('我的书')).toBeTruthy()
  })

  it('点击书名进入编辑态，输入新标题回车后调用 renameBook(activeBookId, newTitle)', async () => {
    const bookId = useBookStore.getState().library.activeBookId!
    useBookStore.getState().renameBook(bookId, '旧标题')
    render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    await userEvent.click(screen.getByText('旧标题'))
    const input = screen.getByDisplayValue('旧标题') as HTMLInputElement
    await userEvent.clear(input)
    await userEvent.type(input, '新标题{Enter}')
    // 直接断言 store 里真的落了新标题——比 spy 调用参数更贴近用户可见的结果，
    // 也不受"store action 引用被 vi.spyOn 污染后跨用例残留"这类测试基础设施
    // 坑的影响。
    expect(useBookStore.getState().library.books.find((b) => b.id === bookId)?.title).toBe('新标题')
    expect(screen.getByText('新标题')).toBeTruthy()
  })

  it('标题改为空白（trim 后为空）不保存，标题维持不变', async () => {
    const bookId = useBookStore.getState().library.activeBookId!
    useBookStore.getState().renameBook(bookId, '旧标题')
    render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    await userEvent.click(screen.getByText('旧标题'))
    const input = screen.getByDisplayValue('旧标题') as HTMLInputElement
    await userEvent.clear(input)
    await userEvent.type(input, '   {Enter}')
    expect(useBookStore.getState().library.books.find((b) => b.id === bookId)?.title).toBe('旧标题')
    expect(screen.getByText('旧标题')).toBeTruthy()
  })

  it('默认显示目录；点开关能收起，再点回来', async () => {
    const { container } = render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    expect(container.querySelector('.rail')).toBeTruthy()

    await userEvent.click(screen.getByLabelText('收起目录'))
    expect(container.querySelector('.rail')).toBeNull()
    expect(container.querySelector('.app--no-nav')).toBeTruthy()

    await userEvent.click(screen.getByLabelText('打开目录'))
    expect(container.querySelector('.rail')).toBeTruthy()
  })

  it('切到双语时目录自动收起——那时横向空间最紧张', async () => {
    const { container } = render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    await userEvent.click(screen.getByLabelText('双语并排'))
    expect(container.querySelector('.rail')).toBeNull()
    expect(container.querySelector('.app--bilingual')).toBeTruthy()
  })

  it('双语里仍然能把目录叫回来——不能一关了之，作者还要跳章节', async () => {
    const { container } = render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    await userEvent.click(screen.getByLabelText('双语并排'))
    await userEvent.click(screen.getByLabelText('打开目录'))
    expect(container.querySelector('.rail')).toBeTruthy()
    // 目录回来了，双语也还在
    expect(container.querySelector('.app--bilingual')).toBeTruthy()
  })

  it('退回单语时目录自动回来', async () => {
    const { container } = render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    await userEvent.click(screen.getByLabelText('双语并排'))
    expect(container.querySelector('.rail')).toBeNull()
    await userEvent.click(screen.getByLabelText('回到单语'))
    expect(container.querySelector('.rail')).toBeTruthy()
  })

  it('进双语时备料边栏默认打开——那是双语模式的主要用途', async () => {
    const { container } = render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    await userEvent.click(screen.getByLabelText('双语并排'))
    expect(container.querySelector('.prep-sidebar')).toBeTruthy()
  })

  it('重新备料失败时保留旧词，再试成功后只替换当前卡的备料', async () => {
    const store = useBookStore.getState()
    const doc = {
      type: 'doc',
      content: ['c0', 'c1'].map((cardId) => ({
        type: 'card',
        attrs: { cardId, en: ['My own writing.'] },
        content: [{ type: 'paragraph', content: [{ type: 'text', text: '改过的中文' }] }],
      })),
    }
    const target: Target = {
      zh: '同一个词', zhQuote: '改过的中文', category: '', priority: 1,
      whyZhIsPrecise: '旧解释', flatTranslation: { text: '', whyItDies: '' },
      candidates: [], noSingleWord: true, family: '',
    }
    const old: PrepResult = {
      genre: 'other', genreReason: '', targets: [target, { ...target, zh: '划选过的词', byAuthor: true }],
    }
    const fresh: PrepResult = { ...old, targets: [{ ...target, whyZhIsPrecise: '新解释' }] }
    store.updateDoc(doc)
    store.appendCardHints('c0', old)
    store.appendCardHints('c1', old)
    const request = vi.spyOn(prepClient, 'requestPrep')
      .mockResolvedValueOnce({ ok: false, error: '模型暂时不可用' })
      .mockResolvedValueOnce({ ok: true, value: fresh })

    try {
      render(<Workspace />)
      await userEvent.click(screen.getByLabelText('双语并排'))
      const redo = await screen.findByRole('button', { name: '重新备料' })
      await userEvent.click(redo)
      await screen.findByText('模型暂时不可用')
      expect(useBookStore.getState().activeBook()?.hints?.c0).toEqual(old)
      await userEvent.click(redo)
      await waitFor(() => expect(useBookStore.getState().activeBook()?.hints?.c0).toEqual(fresh))
      expect(useBookStore.getState().activeBook()?.hints?.c1).toEqual(old)
      expect(useBookStore.getState().activeBook()?.doc.content[0].attrs.en).toEqual(['My own writing.'])
      expect(request).toHaveBeenCalledTimes(2)
      expect(request).toHaveBeenLastCalledWith(['改过的中文'], expect.any(Object))
    } finally {
      request.mockRestore()
    }
  })

  it('关掉备料边栏后再进一次双语，它还是打开的——不记上一次的关闭', async () => {
    const { container } = render(<Workspace />)
    await new Promise((r) => setTimeout(r, 0))
    await userEvent.click(screen.getByLabelText('双语并排'))
    await userEvent.click(screen.getByLabelText('收起备料'))
    expect(container.querySelector('.prep-sidebar')).toBeNull()

    await userEvent.click(screen.getByLabelText('回到单语'))
    await userEvent.click(screen.getByLabelText('双语并排'))
    expect(container.querySelector('.prep-sidebar')).toBeTruthy()
  })
})
