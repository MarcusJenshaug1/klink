'use client'

import { Megaphone } from 'lucide-react'
import { getCardSips } from '@/lib/game/sips'
import { CardHint, CardLayout, CardText, SipsPill, useCardSegments } from './card-parts'
import type { GameCardProps } from './game-card'

/** Pekelek uten nedtelling: den som leser teller høyt, så peker alle samtidig. */
export function PekelekCard({ card, players, playerPool }: GameCardProps) {
  const sips = getCardSips(card)
  const segments = useCardSegments(card.innhold, players, sips, playerPool) ?? []

  return (
    <CardLayout>
      <CardText segments={segments} />
      <CardHint icon={<Megaphone />}>Tell til tre høyt. Flest pek drikker.</CardHint>
      <div><SipsPill sips={sips} /></div>
    </CardLayout>
  )
}
