'use client'

import { useEffect, useState } from 'react'
import { Hand } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CardHint, CardLayout } from './card-parts'
import type { GameCardProps } from './game-card'

type FemFingreCardProps = Pick<GameCardProps, 'card' | 'pack' | 'korttyper' | 'onNext'>

/** Påstandene vises én og én. Alle bøyer en finger for hver som stemmer på dem. */
export function FemFingreCard({ card, onNext }: FemFingreCardProps) {
  const paastander = card.paastander ?? []
  const [revealed, setRevealed] = useState(0)

  useEffect(() => {
    setRevealed(0)
  }, [card.id])

  const total = paastander.length
  const allRevealed = revealed >= total
  const canReveal = !allRevealed && total > 0

  const handleReveal = () => {
    if (canReveal) setRevealed((n) => Math.min(n + 1, total))
  }

  return (
    <CardLayout
      action={
        !allRevealed ? (
          <Button variant="on" block onClick={handleReveal}>
            Vis påstand {revealed + 1} av {total}
          </Button>
        ) : (
          <Button variant="on" block onClick={onNext}>Neste kort</Button>
        )
      }
    >
      <CardHint icon={<Hand />}>Bøy en finger for hver påstand som stemmer.</CardHint>
      <ol className="flex min-h-0 flex-col gap-2 overflow-y-auto landscape:gap-1.5">
        {paastander.map((text, i) => {
          const isRevealed = i < revealed
          return (
            <li
              key={i}
              className="flex shrink-0 items-start gap-3 rounded-2xl bg-on/12 px-4 py-3 landscape:gap-2.5 landscape:rounded-xl landscape:px-3 landscape:py-[clamp(0.25rem,1.6vh,0.6rem)]"
            >
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold tabular-nums landscape:size-6 landscape:text-xs',
                  isRevealed ? 'bg-on text-pc' : 'bg-on/15 text-on'
                )}
              >
                {i + 1}
              </span>
              {isRevealed ? (
                <p className="min-w-0 flex-1 pt-0.5 text-[17px] leading-snug font-bold break-words text-on [overflow-wrap:anywhere] landscape:pt-px landscape:text-[clamp(0.8rem,3.6vh,1.1rem)]">
                  {text}
                </p>
              ) : (
                <>
                  <span className="sr-only">Skjult påstand</span>
                  <span aria-hidden className="mt-2 h-3 w-2/3 rounded-full bg-on/15 landscape:mt-1.5 landscape:h-2.5" />
                </>
              )}
            </li>
          )
        })}
      </ol>
    </CardLayout>
  )
}
