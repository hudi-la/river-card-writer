// Card identity is separate from manuscript content. Repair by copying associations,
// never by guessing which of two cards originally owned the shared vocabulary.
export type CardRekey = { from: string; to: string }
export const CARD_REKEYS = 'river:card-rekeys'

export function copyCardAssociations<T extends { hints?: Record<string, any>; translationLanguages?: Record<string, any>; translations?: Record<string, any> }>(book: T, changes: CardRekey[]): T {
  let next = book
  for (const field of ['hints', 'translations', 'translationLanguages'] as const) {
    let values = book[field]
    for (const { from, to } of changes) {
      if (values && Object.prototype.hasOwnProperty.call(values, from) && !Object.prototype.hasOwnProperty.call(values, to)) {
        values = { ...values, [to]: structuredClone(values[from]) }
      }
    }
    if (values !== book[field]) next = { ...next, [field]: values }
  }
  return next
}

export function repairBookCardIds<T extends { doc?: any; hints?: Record<string, any>; translationLanguages?: Record<string, any>; translations?: Record<string, any> }>(book: T): T {
  const cards = book.doc?.content
  if (!Array.isArray(cards)) return book
  // Reserve even later IDs and orphaned associations. The same legacy snapshot
  // produces the same repair on different devices; repeat repairs are no-ops.
  const reserved = new Set<string>([
    ...cards.map(c => c?.attrs?.cardId).filter(Boolean),
    ...Object.keys(book.hints ?? {}), ...Object.keys(book.translations ?? {}),
  ])
  const seen = new Set<string>()
  const changes: CardRekey[] = []
  const content = cards.map((card, index) => {
    const id = card?.attrs?.cardId
    if (card?.type !== 'card' || !id) return card
    if (!seen.has(id)) { seen.add(id); return card }
    let suffix = index + 1
    let to = `${id}:duplicate:${suffix}`
    while (reserved.has(to)) to = `${id}:duplicate:${++suffix}`
    reserved.add(to)
    changes.push({ from: id, to })
    return { ...card, attrs: { ...card.attrs, cardId: to } }
  })
  if (!changes.length) return book
  return copyCardAssociations({ ...book, doc: { ...book.doc, content } }, changes)
}
