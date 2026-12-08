'use client'

import { Beer } from 'lucide-react'
import { getCardSips } from '@/lib/game/sips'
import { CardHint, CardLayout, CardText, SipsPill, useCardSegments } from './card-parts'
import type { GameCardProps } from './game-card'

export function JegHarAldriCard({ card, players, playerPool }: GameCardProps) {
  const sips = getCardSips(card)
  const segments = useCardSegments(card.innhold, players, sips, playerPool) ?? []

  return (
    <CardLayout>
      <CardText segments={segments} />
      <CardHint icon={<Beer />}>De som har gjort det, drikker.</CardHint>
      <div><SipsPill sips={sips} /></div>
    </CardLayout>
  )
}
