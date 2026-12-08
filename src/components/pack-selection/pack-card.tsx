'use client'

import { useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { packStyle } from '@/lib/ui/pack-colors'
import { PackIcon } from '@/components/ui/pack-icon'
import { PackInfoSheet } from './pack-info-modal'
import type { Pack } from '@/types/game'

const LONG_PRESS_MS = 450

interface PackCardProps {
  pack: Pack
  selected: boolean
  onToggle: () => void
  cardCount?: number
  playerCount?: number
}

export function PackCard({ pack, selected, onToggle, cardCount, playerCount }: PackCardProps) {
  const [infoOpen, setInfoOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressed = useRef(false)

  const startPress = () => {
    longPressed.current = false
    timer.current = setTimeout(() => {
      longPressed.current = true
      try { navigator.vibrate?.(15) } catch {}
      setInfoOpen(true)
    }, LONG_PRESS_MS)
  }
  const endPress = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }

  return (
    <>
      <div className="deck relative h-[118px] max-lg:landscape:h-24 lg:h-[150px]" style={packStyle(pack.farge)}>
        <span aria-hidden className="absolute inset-x-2 -bottom-[5px] h-[30px] rounded-2xl bg-pc brightness-[0.72] athina-deck-layer" />
        <span aria-hidden className="absolute inset-x-4 -bottom-2.5 h-[30px] rounded-2xl bg-pc brightness-50 athina-deck-layer" />
        <button
          type="button"
          aria-pressed={selected}
          onClick={() => {
            if (longPressed.current) {
              longPressed.current = false
              return
            }
            onToggle()
          }}
          onPointerDown={startPress}
          onPointerUp={endPress}
          onPointerLeave={endPress}
          onPointerCancel={endPress}
          onContextMenu={(e) => {
            e.preventDefault()
            setInfoOpen(true)
          }}
          className={cn(
            'deck-face absolute inset-0 z-[1] flex flex-col justify-between overflow-hidden rounded-[18px] bg-pc p-3 text-left text-on transition-transform duration-200 select-none',
            selected && '-translate-y-1.5 -rotate-[1.6deg] shadow-[0_14px_22px_-12px_rgba(0,0,0,0.55)]'
          )}
        >
          <PackIcon pack={pack} aria-hidden className="pointer-events-none absolute -right-4 -bottom-5 size-[84px] -rotate-12 opacity-[0.13]" />
          <span className="deck-icon flex size-[34px] items-center justify-center rounded-[11px] bg-on/15 max-lg:landscape:hidden">
            <PackIcon pack={pack} className="size-[18px]" />
          </span>
          <span
            aria-hidden
            className={cn(
              'absolute top-3 right-3 flex size-[26px] items-center justify-center rounded-full',
              selected ? 'bg-on text-pc' : 'shadow-[inset_0_0_0_2px_var(--on)]'
            )}
          >
            {selected && <Check className="size-[15px]" strokeWidth={3} />}
          </span>
          <span className="relative">
            <span className="block pr-7 text-[16.5px] leading-[1.05] font-extrabold tracking-[-0.02em] lg:text-xl">{pack.navn}</span>
            {cardCount !== undefined && <span className="text-xs font-bold">{cardCount} kort</span>}
          </span>
        </button>
      </div>

      {infoOpen && (
        <PackInfoSheet pack={pack} cardCount={cardCount} playerCount={playerCount} onClose={() => setInfoOpen(false)} />
      )}
    </>
  )
}
