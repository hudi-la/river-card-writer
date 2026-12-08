import { useState } from 'react'
import catalog from './catalog.json'

const GROUPS: Record<string, string> = {
  'Smileys & Emotion': '表情与心情', 'People & Body': '人物与手势',
  'Animals & Nature': '动物与植物', 'Food & Drink': '食物与饮品',
  'Travel & Places': '旅行与风景', Activities: '运动与活动',
  Objects: '物品', Symbols: '符号', Flags: '旗帜',
}
const COMMON = '🌿 🌊 🌙 ☀️ ⭐ ✨ 🌸 🌻 🌷 🌹 🍀 🍃 🍂 🌲 🌵 🍄 🦋 🐈 🐕 🐇 🐦 🐟 🐚 🍋 🍊 🍓 🍒 🍎 ☕ 🍵 📚 📖 ✏️ 🎨 🎵 🎬 📷 💡 🧩 🪐 🌈 ☁️ ❄️ 🔥 ❤️ 💙 💚 💜'.split(' ')
const KEYWORDS: Record<string, string> = {
  '🌿': '叶子 植物 草 香草', '🌊': '海浪 大海 水', '🌙': '月亮 夜晚', '☀️': '太阳 阳光',
  '🌸': '樱花 花朵', '🌻': '向日葵 花朵', '🌷': '郁金香 花朵', '🌹': '玫瑰 花朵',
  '🍀': '四叶草 幸运', '🍃': '叶子 风', '🍂': '落叶 秋天', '🌲': '树 松树 森林',
  '🦋': '蝴蝶', '🐈': '猫', '🐕': '狗', '🐇': '兔子', '🐦': '鸟', '🐟': '鱼',
  '🍋': '柠檬 水果', '🍓': '草莓 水果', '🍎': '苹果 水果', '☕': '咖啡',
  '📚': '书 书籍 阅读', '📖': '书 阅读', '🎨': '绘画 艺术 调色盘', '🎵': '音乐 音符',
  '✨': '闪光 星星', '⭐': '星星', '❤️': '心 爱 红心', '🌈': '彩虹',
}

export default function EmojiCatalog({ selected, onPick }: { selected?: string[]; onPick: (emoji: string) => void }) {
  const [category, setCategory] = useState('common')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(120)
  const q = query.trim().toLowerCase()
  const items = catalog.filter(([emoji, name, group, subgroup]) => {
    if (q) return `${emoji} ${name} ${subgroup} ${GROUPS[group]} ${KEYWORDS[emoji] ?? ''}`.toLowerCase().includes(q)
    return category === 'common' ? COMMON.includes(emoji) : group === category
  })
  return <div className="emoji-catalog">
    <input className="emoji-search" type="search" aria-label="搜索 emoji" placeholder="搜索，例如：花、猫、heart…" value={query} onChange={e => { setQuery(e.target.value); setLimit(120) }} />
    <div className="emoji-categories" role="group" aria-label="emoji 分类">
      {Object.entries({ common: '常用', ...GROUPS }).map(([key, name]) => <button type="button" key={key} aria-pressed={!q && category === key} onClick={() => { setCategory(key); setQuery(''); setLimit(120) }}>{name}</button>)}
    </div>
    <div className="emoji-catalog-grid" role="group" aria-label="可选 emoji">
      {items.slice(0, limit).map(([emoji, name]) => <button type="button" key={emoji} title={`${emoji} ${KEYWORDS[emoji] ?? name}`} aria-label={`${emoji} ${name}`} aria-pressed={selected?.includes(emoji) ?? false} disabled={(selected?.length ?? 0) >= 3 && !selected?.includes(emoji)} onClick={() => onPick(emoji)}>{emoji}</button>)}
    </div>
    {!items.length && <p role="status">没有找到，试试分类浏览或其他关键词。</p>}
    {items.length > limit && <button type="button" className="emoji-more" onClick={() => setLimit(v => v + 120)}>显示更多（还有 {items.length - limit} 个）</button>}
  </div>
}
