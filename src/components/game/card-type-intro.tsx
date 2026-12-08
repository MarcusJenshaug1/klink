'use client'

import { useEffect, useRef, useState } from 'react'
import { getCardTypeMeta } from '@/lib/game/card-types'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { packStyle } from '@/lib/ui/pack-colors'
import type { Korttype } from '@/types/game'

interface CardTypeIntroProps {
  type: string | undefined
  korttyper: Korttype[]
  farge: string
}

const SEEN_KEY = 'klink-seen-card-types'
const SHOW_MS = 1600

function loadSeen(): Set<string> {
  try {
    const raw = sessionStorage.getItem(SEEN_KEY)
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set()
  } catch { return new Set() }
}
function saveSeen(set: Set<string>) {
  try { sessionStorage.setItem(SEEN_KEY, JSON.stringify([...set])) } catch { /* ignore */ }
}

/** Fullskjerm-intro første gang en korttype dukker opp i spillet. */
export function CardTypeIntro({ type, korttyper, farge }: CardTypeIntroProps) {
  const reducedMotion = useReducedMotion()
  const prevTypeRef = useRef<string | undefined>(type)
  const seenRef = useRef<Set<string> | null>(null)
  const [showing, setShowing] = useState<string | null>(null)

  useEffect(() => {
    if (!seenRef.current) seenRef.current = loadSeen()
    if (!type || prevTypeRef.current === type) return
    const isFirstCard = prevTypeRef.current === undefined
    prevTypeRef.current = type
    const seen = seenRef.current
    const firstTime = !seen.has(type)
    seen.add(type)
    saveSeen(seen)
    if (isFirstCard || !firstTime) return
    setShowing(type)
    if (!reducedMotion) {
      try { navigator.vibrate?.(25) } catch {}
    }
    const t = setTimeout(() => setShowing(null), SHOW_MS)
    return () => clearTimeout(t)
  }, [type, reducedMotion])

  if (!showing) return null
  const meta = getCardTypeMeta(showing, korttyper)
  const Icon = meta.icon

  return (
    <button
      type="button"
      onClick={() => setShowing(null)}
      className="k-pack fixed inset-0 z-[55] flex animate-fade-in flex-col items-center justify-center gap-3 px-8 text-center"
      style={packStyle(farge)}
      aria-live="polite"
    >
      <Icon aria-hidden className="pointer-events-none absolute -right-16 bottom-24 size-[min(80vw,22rem)] -rotate-[14deg] opacity-[0.09]" />
      <span className="flex size-[132px] -rotate-[7deg] items-center justify-center rounded-[42px] bg-on text-pc shadow-[0_20px_40px_-14px_rgba(0,0,0,0.45)] landscape:size-24 landscape:rounded-[32px]">
        <Icon className="size-16 landscape:size-12" />
      </span>
      <span className="mt-4 text-[11px] font-extrabold tracking-[0.12em] uppercase">Ny korttype</span>
      <span className="text-[clamp(3rem,15vw,5rem)] leading-[0.95] font-extrabold tracking-[-0.05em]">{meta.label}</span>
      {meta.beskrivelse && <span className="max-w-md text-[17px] leading-snug font-semibold">{meta.beskrivelse}</span>}
      <span aria-hidden className="absolute inset-x-11 bottom-[max(2.75rem,env(safe-area-inset-bottom))] h-[5px] overflow-hidden rounded-full bg-on/25">
        <span className="block h-full w-full origin-left animate-[intro-bar_1.6s_linear_forwards] rounded-full bg-on" />
      </span>
    </button>
  )
}
