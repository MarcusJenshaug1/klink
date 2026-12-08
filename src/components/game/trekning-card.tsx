'use client'

import { useState, useEffect, useRef } from 'react'
import { Dices, RotateCcw } from 'lucide-react'
import { getCardSips } from '@/lib/game/sips'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { Button } from '@/components/ui/button'
import { CardLayout, CardText, PlayerName, SipsPill, useCardSegments } from './card-parts'
import type { GameCardProps } from './game-card'

function seedIndex(id: string, len: number): number {
  const hash = id.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  return Math.abs(hash) % len
}

const SPIN_DURATION_MS = 4200
const MIN_NAMES_PASSED = 24

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)

export function TrekkingCard({ card, players, playerPool }: GameCardProps) {
  const reducedMotion = useReducedMotion()
  const sips = getCardSips(card)
  const segments = useCardSegments(card.innhold, players, sips, playerPool) ?? []

  const n = players.length
  const [winnerIdx, setWinnerIdx] = useState(() => (n > 0 ? seedIndex(card.id, n) : 0))
  const winner = players[winnerIdx] ?? null

  const [phase, setPhase] = useState<'ready' | 'spinning' | 'done'>('ready')
  const [pos, setPos] = useState(0)
  const posRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const stop = () => {
    if (rafRef.current != null) { cancelAnimationFrame(rafRef.current); rafRef.current = null }
    if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null }
  }

  useEffect(() => {
    stop()
    setPhase('ready')
    setWinnerIdx(n > 0 ? seedIndex(card.id, n) : 0)
    setPos(0)
    posRef.current = 0
    return stop
  }, [card.id, n])

  const spinTo = (target: number) => {
    if (n === 0) return
    stop()
    const from = posRef.current
    const current = ((Math.round(from) % n) + n) % n
    const offset = (target - current + n) % n
    const to = Math.round(from) + Math.ceil(MIN_NAMES_PASSED / n) * n + offset
    setWinnerIdx(target)
    setPhase('spinning')

    if (reducedMotion) {
      posRef.current = to
      setPos(to)
      timeoutRef.current = setTimeout(() => setPhase('done'), 200)
      return
    }

    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / SPIN_DURATION_MS)
      const p = from + (to - from) * easeOut(t)
      posRef.current = p
      setPos(p)
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        rafRef.current = null
        setPhase('done')
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  const startSpin = () => {
    if (phase !== 'ready') return
    spinTo(winnerIdx)
  }

  const drawAgain = () => {
    if (phase !== 'done' || n === 0) return
    const next = n > 1 ? (winnerIdx + 1 + Math.floor(Math.random() * (n - 1))) % n : winnerIdx
    spinTo(next)
  }

  return (
    <CardLayout
      action={
        <div className="flex flex-col items-stretch gap-3">
          <Reel players={players} pos={pos} highlight={phase === 'done' ? winner : null} />
          {phase === 'done' ? (
            <Button variant="on-soft" block onClick={drawAgain}>
              <RotateCcw />
              Trekk igjen
            </Button>
          ) : (
            <Button variant="on" block onClick={startSpin} disabled={phase === 'spinning' || n === 0}>
              <Dices />
              {phase === 'spinning' ? 'Trekker …' : 'Trekk et navn'}
            </Button>
          )}
        </div>
      }
    >
      <CardText segments={segments} size="text-[clamp(1.5rem,6.8vw,2.4rem)] landscape:text-[clamp(1.5rem,7.4vh,2.8rem)]" />
      <div><SipsPill sips={sips} /></div>
    </CardLayout>
  )
}

/** Avstand fra midten i rader: nærmeste nabo får full radhøyde, de ytterste står tettere. */
function rowOffset(d: number): number {
  const a = Math.abs(d)
  const y = a <= 1 ? a : 1 + (a - 1) * 0.62
  return Math.sign(d) * y
}

function rowScale(d: number): number {
  const a = Math.abs(d)
  return a <= 1 ? 1 - 0.5 * a : Math.max(0.3, 0.5 - 0.11 * (a - 1))
}

function Reel({ players, pos, highlight }: { players: string[]; pos: number; highlight: string | null }) {
  const n = players.length
  const rows: number[] = []
  if (n > 0) for (let i = Math.ceil(pos - 3); i <= Math.floor(pos + 3); i++) rows.push(i)

  return (
    <div
      aria-live="polite"
      className="relative h-[calc(var(--row)*4.6)] overflow-hidden [--row:3.1rem] landscape:[--row:clamp(1.7rem,9.5vh,3rem)]"
    >
      {rows.map((i) => {
        const d = i - pos
        const name = players[((i % n) + n) % n]
        const centre = highlight !== null && Math.abs(d) < 0.01
        return (
          <div
            key={i}
            aria-hidden={!centre}
            className="absolute inset-x-0 top-1/2 flex justify-center text-[clamp(2.4rem,12vw,3.5rem)] leading-[1.1] font-extrabold tracking-[-0.04em] whitespace-nowrap landscape:text-[clamp(1.7rem,11vh,3rem)]"
            style={{ transform: `translateY(calc(-50% + ${rowOffset(d)} * var(--row) * 1.25)) scale(${rowScale(d)})` }}
          >
            {centre ? (
              <PlayerName name={name} className="block max-w-full truncate rounded-[0.32em] px-[0.36em]" />
            ) : (
              <span className="block max-w-full truncate">{name}</span>
            )}
          </div>
        )
      })}
    </div>
  )
}
