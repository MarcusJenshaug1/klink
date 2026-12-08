'use client'

import type { Pack } from '@/types/game'
import { PackCard } from './pack-card'

interface PackGridProps {
  packs: Pack[]
  selectedIds: Set<string>
  onToggle: (packId: string) => void
  cardCounts?: Record<string, number>
  playerCount?: number
}

export function PackGrid({ packs, selectedIds, onToggle, cardCounts, playerCount }: PackGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 sm:grid-cols-3 landscape:grid-cols-3 lg:grid-cols-4" aria-label="Pakker">
      {packs.map((pack) => (
        <li key={pack.id}>
          <PackCard
            pack={pack}
            selected={selectedIds.has(pack.id)}
            onToggle={() => onToggle(pack.id)}
            cardCount={cardCounts?.[pack.id]}
            playerCount={playerCount}
          />
        </li>
      ))}
    </ul>
  )
}
