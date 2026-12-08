'use client'

import { useState, useEffect } from 'react'
import { ArrowRight, Check, Crosshair, Flame } from 'lucide-react'
import { getCardSips } from '@/lib/game/sips'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CardHint, CardLayout, Eyebrow, PlayerName, SipsPill } from './card-parts'
import type { GameCardProps } from './game-card'

const CHAMBERS = 6

function seedNum(id: string, max: number): number {
  const hash = id.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  return Math.abs(hash) % max
}

/** Seks kamre, ett er ladd. Spillerne velger ett kammer hver etter tur, og den som treffer kula drikker. */
export function RouletteCard({ card, players, onNext }: GameCardProps) {
  const sips = getCardSips(card)

  const loadedIdx = seedNum(card.id, CHAMBERS)
  const hasPlayers = players.length > 0
  const startPlayerIdx = hasPlayers ? seedNum(card.id + 'p', players.length) : 0

  const [tapped, setTapped] = useState<number[]>([])
  const [bang, setBang] = useState<number | null>(null)
  const [currentPlayerIdx, setCurrentPlayerIdx] = useState(startPlayerIdx)

  useEffect(() => {
    setTapped([])
    setBang(null)
    setCurrentPlayerIdx(hasPlayers ? seedNum(card.id + 'p', players.length) : 0)
  }, [card.id, hasPlayers, players.length])

  const currentPlayer = hasPlayers ? players[currentPlayerIdx] : null

  const handleTap = (idx: number) => {
    if (tapped.includes(idx) || bang !== null) return
    if (idx === loadedIdx) {
      setBang(idx)
      setTapped(t => [...t, idx])
    } else {
      setTapped(t => [...t, idx])
      if (hasPlayers) setCurrentPlayerIdx(i => (i + 1) % players.length)
    }
  }

  const remaining = CHAMBERS - tapped.length

  const chambers = (
    <div className="mx-auto grid w-full max-w-[20rem] grid-cols-3 gap-3 landscape:max-w-none landscape:gap-2.5">
      {Array.from({ length: CHAMBERS }, (_, i) => {
        const isBang = bang === i
        const isEmpty = tapped.includes(i) && !isBang
        return (
          <button
            key={i}
            type="button"
            onClick={() => handleTap(i)}
            disabled={isEmpty || bang !== null}
            aria-label={isBang ? `Kammer ${i + 1}, kula` : isEmpty ? `Kammer ${i + 1}, tomt` : `Kammer ${i + 1}`}
            className={cn(
              'flex aspect-square items-center justify-center rounded-full text-[clamp(1.5rem,7vw,2.25rem)] font-extrabold tabular-nums transition-transform select-none landscape:text-[clamp(1.1rem,6vh,1.75rem)] [&_svg]:size-[45%]',
              isBang
                ? 'bg-on text-pc'
                : isEmpty
                  ? 'border-[3px] border-dashed border-on text-on'
                  : bang !== null
                    ? 'bg-on/12 text-on'
                    : 'bg-on/15 text-on active:scale-95'
            )}
          >
            {isBang ? <Flame strokeWidth={2.4} /> : isEmpty ? <Check strokeWidth={3} /> : i + 1}
          </button>
        )
      })}
    </div>
  )

  if (bang !== null) {
    return (
      <CardLayout
        action={
          <>
            {chambers}
            <Button variant="on" block onClick={onNext}>
              Neste kort
              <ArrowRight />
            </Button>
          </>
        }
      >
        <p className="text-[clamp(4rem,22vw,6.5rem)] leading-[0.95] font-extrabold tracking-[-0.05em] landscape:text-[clamp(3rem,18vh,6.5rem)]" role="status">
          Pang!
        </p>
        {currentPlayer ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[clamp(1.75rem,8vw,2.75rem)] leading-[1.15] font-extrabold tracking-[-0.04em] break-words [overflow-wrap:anywhere] landscape:text-[clamp(1.5rem,8vh,2.75rem)]">
              <PlayerName name={currentPlayer} /> drikker
            </p>
            <SipsPill sips={sips} />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <CardHint icon={<Crosshair />}>Den som trykket, drikker.</CardHint>
            <SipsPill sips={sips} />
          </div>
        )}
      </CardLayout>
    )
  }

  return (
    <CardLayout action={chambers}>
      {currentPlayer && (
        <div className="flex flex-col gap-1">
          <Eyebrow>Velger kammer</Eyebrow>
          <p className="text-[clamp(2.5rem,12vw,4rem)] leading-[1.12] font-extrabold tracking-[-0.04em] break-words [overflow-wrap:anywhere] landscape:text-[clamp(2rem,12vh,4.25rem)]">
            <PlayerName name={currentPlayer} />
          </p>
        </div>
      )}
      <CardHint icon={<Crosshair />}>
        {remaining} {remaining === 1 ? 'kammer' : 'kamre'} igjen. Ett er ladd, sjansen er 1 av {remaining}.
      </CardHint>
      <div><SipsPill sips={sips} /></div>
    </CardLayout>
  )
}
