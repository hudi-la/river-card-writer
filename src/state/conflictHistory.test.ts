import { beforeEach, expect, it, vi } from 'vitest'
import { retainConflictHistory, pendingConflictHistory, acknowledgeConflictHistory, resetConflictHistoryForTest } from './conflictHistory'
import { useBookStore } from './bookStore'
beforeEach(() => { localStorage.clear(); useBookStore.getState().__resetForTest(); resetConflictHistoryForTest() })
it('deduplicates the same revision and persists it across module memory resets', () => {
  const b = useBookStore.getState().addBook('A')
  retainConflictHistory(b); retainConflictHistory({ ...b, updatedAt: '2030-01-01' })
  expect(pendingConflictHistory()).toHaveLength(1)
  resetConflictHistoryForTest()
  expect(pendingConflictHistory()[0][1]).toEqual({ ...b, updatedAt: '2030-01-01' })
  acknowledgeConflictHistory(pendingConflictHistory()[0][0])
  retainConflictHistory(b)
  expect(pendingConflictHistory()).toHaveLength(0)
})
it('preserves the in-memory historical revision when disk is full without claiming persistence', () => {
  const b = useBookStore.getState().addBook('A')
  const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('quota', 'QuotaExceededError') })
  try { expect(() => retainConflictHistory(b)).toThrow(); expect(pendingConflictHistory()[0][1]).toEqual(b) } finally { spy.mockRestore() }
})
