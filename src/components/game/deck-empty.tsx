'use client'

import { useMemo, useState } from 'react'
import { Check, RotateCcw, Share2 } from 'lucide-react'
import { useGame } from '@/context/game-context'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/player-chip'
import { interpolateToSegments } from '@/lib/game/interpolate'
import { track } from '@/lib/analytics/events'

interface DeckEmptyProps {
  onReshuffle: () => void
  onNewPacks: () => void
  onReset: () => void
}

function formatDuration(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60000))
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}:${m.toString().padStart(2, '0')}` : `${m} min`
}

export function DeckEmpty({ onReshuffle, onNewPacks, onReset }: DeckEmptyProps) {
  const { state } = useGame()
  const [shared, setShared] = useState(false)

  // Hvem ble nevnt flest ganger på kortene, med samme navnefordeling som under spillet.
  const star = useMemo(() => {
    const counts = new Map<string, number>()
    state.deck.forEach((card, i) => {
      const seed = state.deckPlayerSeeds?.[i]
      for (const text of [card.innhold, card.utfordring]) {
        if (!text) continue
        for (const seg of interpolateToSegments(text, state.players, seed)) {
          if (seg.type === 'player') counts.set(seg.name, (counts.get(seg.name) ?? 0) + 1)
        }
      }
    })
    let best: { name: string; count: number } | null = null
    for (const [name, count] of counts) {
      if (state.players.includes(name) && (!best || count > best.count)) best = { name, count }
    }
    return best
  }, [state.deck, state.deckPlayerSeeds, state.players])

  const share = async () => {
    track('share_clicked', { source: 'deck_empty' })
    const data = { title: 'Klink', text: 'Prøv Klink, drikkespillet for hele gjengen. Gratis i nettleseren.', url: 'https://www.klinkn.no/' }
    try {
      if (navigator.share && navigator.canShare?.(data)) {
        await navigator.share(data)
      } else {
        await navigator.clipboard.writeText(data.url)
        setShared(true)
        setTimeout(() => setShared(false), 2000)
      }
    } catch { /* avbrutt */ }
  }

  const duration = state.startedAt && state.endedAt ? formatDuration(state.endedAt - state.startedAt) : null
  const starIndex = star ? state.players.indexOf(star.name) : 0

  return (
    <main className="bg-page flex min-h-dvh flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-fg max-lg:landscape:flex-row max-lg:landscape:items-center max-lg:landscape:gap-8 max-lg:landscape:px-[max(2rem,env(safe-area-inset-left))] lg:flex-row lg:items-center lg:justify-center lg:gap-20 lg:px-10">
      <div className="mx-auto w-full max-w-md animate-scale-in pt-10 max-lg:landscape:mx-0 max-lg:landscape:flex-1 max-lg:landscape:pt-0 lg:mx-0 lg:max-w-lg lg:pt-0">
        <p className="text-[11px] font-extrabold tracking-[0.12em] uppercase">Kortstokken er tom</p>
        <h1 className="mt-2 text-[clamp(3rem,13vw,4.5rem)] leading-[0.95] font-extrabold tracking-[-0.045em]">
          Det var<br />siste kort!
        </h1>

        <div className="mt-6 grid grid-cols-2 gap-2">
          <div className="k-glass rounded-[20px] bg-surface p-3.5">
            <p className="text-[11px] font-extrabold tracking-[0.12em] uppercase">Kort</p>
            <p className="mt-1 text-[38px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">{state.deck.length}</p>
          </div>
          <div className="k-glass rounded-[20px] bg-surface p-3.5">
            <p className="text-[11px] font-extrabold tracking-[0.12em] uppercase">Tid</p>
            <p className="mt-1 text-[38px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">{duration ?? '–'}</p>
          </div>
          {star && star.count > 1 && (
            <div className="k-glass col-span-2 flex items-center gap-3 rounded-[20px] bg-surface p-3.5">
              <Avatar name={star.name} index={starIndex} className="size-12 text-xl" />
              <div>
                <p className="text-[11px] font-extrabold tracking-[0.12em] uppercase">Kveldens hovedperson</p>
                <p className="mt-0.5 text-[17px] font-extrabold tracking-[-0.01em]">{star.name} ble nevnt {star.count} ganger</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto mt-auto flex w-full max-w-md flex-col gap-2 pt-8 max-lg:landscape:mx-0 max-lg:landscape:mt-0 max-lg:landscape:w-[min(22rem,42%)] max-lg:landscape:pt-0 lg:mx-0 lg:mt-0 lg:w-[22rem] lg:pt-0">
        <Button block onClick={onReshuffle}>
          <RotateCcw />
          Stokk om og spill videre
        </Button>
        <div className="flex gap-2">
          <Button variant="ghost" size="md" className="flex-1" onClick={onNewPacks}>Nye pakker</Button>
          <Button variant="ghost" size="md" className="flex-1" onClick={onReset}>Ny gjeng</Button>
        </div>
        <button type="button" onClick={share} className="mt-1 inline-flex min-h-11 items-center justify-center gap-1.5 text-sm font-bold [&_svg]:size-4">
          {shared ? <Check /> : <Share2 />}
          {shared ? 'Lenken er kopiert' : 'Del Klink med noen'}
        </button>
      </div>
    </main>
  )
}
