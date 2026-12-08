import type { Card } from '@/types/game'
import { shuffle } from './shuffle'

export const CLASSIC_MIX_SIZE = 60

/** Plukker et utvalg fra alle pakkene med jevn spredning: én og én pakke etter tur. */
export function pickClassicMix(cards: Card[], size = CLASSIC_MIX_SIZE): Card[] {
  const byPack = new Map<string, Card[]>()
  for (const card of shuffle(cards)) {
    const list = byPack.get(card.spillpakke_id)
    if (list) list.push(card)
    else byPack.set(card.spillpakke_id, [card])
  }
  const queues = shuffle([...byPack.values()])
  const picked: Card[] = []
  while (picked.length < size && queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      const next = q.shift()
      if (next) picked.push(next)
      if (picked.length >= size) break
    }
  }
  return picked
}
