import { useSaveStatus } from '../state/saveStatus'
import { useBookStore } from '../state/bookStore'
import { exportLibrary } from '../state/backup'
import { downloadTextFile, todayStamp } from './download'
export function SaveStatus() {
  const { cloud, cloudError, localError, retry } = useSaveStatus()
  if (cloud === 'idle' && !localError) return null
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
    {error && <button onClick={() => downloadTextFile(`River-备份-${todayStamp()}.json`, exportLibrary(useBookStore.getState().library))}>导出备份</button>}
  </aside>
}
