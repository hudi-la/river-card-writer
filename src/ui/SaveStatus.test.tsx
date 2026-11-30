import { afterEach, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { SaveStatus } from './SaveStatus'
import { useSaveStatus } from '../state/saveStatus'
afterEach(() => { cleanup(); useSaveStatus.setState({ cloud: 'idle', localError: '', cloudError: '', retry: null }) })
it('keeps a cloud failure visible with retry and backup controls', () => {
  const retry = vi.fn().mockResolvedValue({ ok: true })
  useSaveStatus.setState({ cloud: 'error', cloudError: 'offline', retry })
  render(<SaveStatus />)
  expect(screen.getByRole('alert').textContent).toContain('尚未同步')
  fireEvent.click(screen.getByRole('button', { name: '重试云端保存' }))
  expect(retry).toHaveBeenCalledOnce()
  expect(screen.getByRole('button', { name: '导出备份' })).toBeTruthy()
})
it('does not hide local disk failure behind cloud success', () => {
  useSaveStatus.setState({ cloud: 'saved', localError: '浏览器未能保存稿件' })
  render(<SaveStatus />)
  expect(screen.getByRole('alert').textContent).toContain('浏览器本地副本未保存')
  expect(screen.getByText('已同步到云端')).toBeTruthy()
  expect(screen.queryByRole('button', { name: '重试云端保存' })).toBeNull()
})

it('does not claim cloud success while a local failure and cloud upload are pending', () => {
  useSaveStatus.setState({ cloud: 'saving', localError: 'quota' })
  render(<SaveStatus />)
  expect(screen.getByRole('alert').textContent).toContain('正在同步到云端')
  expect(screen.queryByText('已同步到云端')).toBeNull()
})
it('shows both failures without masking the database error', () => {
  useSaveStatus.setState({ cloud: 'error', cloudError: 'database unavailable', localError: 'quota' })
  render(<SaveStatus />)
  expect(screen.getByRole('alert').textContent).toContain('尚未同步到云端')
  expect(screen.getByText('database unavailable')).toBeTruthy()
})
