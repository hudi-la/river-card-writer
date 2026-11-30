import { useState } from 'react'
import { useAuthStore } from '../state/authStore'
import { supabase } from '../lib/supabase'
import { recoverLocalSpace, exportCleanupBackup } from '../state/localSpace'
import { useSaveStatus } from '../state/saveStatus'
import { useBookStore } from '../state/bookStore'
import { exportLibrary } from '../state/backup'
import { downloadTextFile, todayStamp } from './download'
export function SaveStatus() {
  const { cloud, cloudError, localError, retry } = useSaveStatus()
  const [cleaning, setCleaning] = useState(false)
  const [recovery, setRecovery] = useState('')
  async function cleanOldSnapshots() {
    const owner = useAuthStore.getState().session?.user.id
    if (!owner || !supabase || cleaning) return
    setCleaning(true); setRecovery('正在读回云端，核对全部正文、译文、备料和盒子…')
    try {
      // Download current manuscripts AND the exact historical snapshots before cleanup.
      downloadTextFile(`River-清理前完整备份-${todayStamp()}.json`, exportCleanupBackup(useBookStore.getState().library))
      const result = await recoverLocalSpace(useBookStore, supabase, owner, () => useAuthStore.getState().session?.user.id === owner)
      setRecovery(`已核对云端全部稿件；清理了 ${result.removed} 份旧快照，释放约 ${Math.max(0, Math.round((result.before.estimatedBytes - result.after.estimatedBytes) / 1024))} KB。${result.saved ? '本地保存已恢复。' : '空间仍不足，保留剩余快照与草稿。'}`)
    } catch (e) { setRecovery(e instanceof Error ? e.message : String(e)) }
    finally { setCleaning(false) }
  }
  if (cloud === 'idle'  && !localError) return null
  const error = !!localError || cloud === 'error'
  const cloudMessage = cloud === 'error' ? '尚未同步到云端，将自动重试。请保持本页打开。'
    : cloud === 'saving' ? '正在同步到云端，请保持本页打开。'
    : cloud === 'saved' ? '已同步到云端' : ''
  const localMessage = !localError ? '' : cloud === 'idle' ? localError
    : cloud === 'saved' ? '浏览器本地副本未保存；当前稿件已保存到云端，离线使用暂不可用。'
    : '浏览器本地副本未保存。云端保存完成前，请保持本页打开或导出备份。'
  return <aside className={`save-status${error ? ' save-status-error' : ''}`} role={error ? 'alert' : 'status'}>
    {cloudMessage && <span>{cloudMessage}</span>}
    {localMessage && <span className="save-status-detail">{localMessage}</span>}
    {cloud === 'error' && <span className="save-status-detail">{cloudError}</span>}
    {(cloud === 'error' || (localError && cloud === 'saving')) && retry && <button onClick={() => void retry()}>重试云端保存</button>}
    {localError && cloud === 'saved' && <button disabled={cleaning} onClick={() => void cleanOldSnapshots()}>{cleaning ? '正在核对…' : '核对云端并清理旧快照'}</button>}
    {recovery && <span className="save-status-detail">{recovery}</span>}
    {error && <button onClick={() => downloadTextFile(`River-备份-${todayStamp()}.json`, exportLibrary(useBookStore.getState().library))}>导出备份</button>}
  </aside>
}
