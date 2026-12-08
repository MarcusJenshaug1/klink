'use client'

import { Box } from 'lucide-react'
import { getCardSips } from '@/lib/game/sips'
import { CardHint, CardLayout, CardText, ChallengeBox, Eyebrow, PlayerName, SipsPill, useCardSegments } from './card-parts'
import type { GameCardProps } from './game-card'

function seedIndex(id: string, len: number): number {
  const hash = id.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  return Math.abs(hash) % len
}

/** Den som holder snusboksen leser høyt og sender den til den det passer best på. */
export function SnusboksCard({ card, players, playerPool }: GameCardProps) {
  const sips = getCardSips(card)
  const segments = useCardSegments(card.innhold, players, sips, playerPool) ?? []
  const challenge = useCardSegments(card.utfordring, players, sips, playerPool)
  const holder = players.length > 0 ? players[seedIndex(card.id, players.length)] : null

  return (
    <CardLayout
      action={holder ? (
        <div className="flex flex-col gap-1 landscape:items-center landscape:text-center">
          <Eyebrow>Boksen starter hos</Eyebrow>
          <p className="text-[clamp(2rem,9vw,3rem)] leading-none font-extrabold tracking-[-0.04em] landscape:text-[clamp(2rem,10vh,3.5rem)]">
            <PlayerName name={holder} />
          </p>
        </div>
      ) : undefined}
    >
      <CardText segments={segments} />
      {challenge && <ChallengeBox segments={challenge} />}
      <CardHint icon={<Box />}>Send boksen til den det passer best på. Den som får den, drikker.</CardHint>
      <div><SipsPill sips={sips} /></div>
    </CardLayout>
  )
}
