'use client'

import { useState, useEffect, useRef } from 'react'
import { Check, Timer } from 'lucide-react'
import { getCardSips, formatSips } from '@/lib/game/sips'
import { Button } from '@/components/ui/button'
import { CardHint, CardLayout, CardText, Eyebrow, PlayerName, SipsPill, useCardSegments } from './card-parts'
import type { GameCardProps } from './game-card'

const TURN_MS = 5000
const RING_R = 62
const RING_C = 2 * Math.PI * RING_R

function seedIndex(id: string, len: number): number {
  const hash = id.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  return Math.abs(hash) % len
}

function headingSize(length: number): string {
  if (length < 24) return 'text-[clamp(2.4rem,12vw,3.4rem)] leading-[1] tracking-[-0.045em] landscape:text-[clamp(2rem,12vh,3.8rem)]'
  if (length < 60) return 'text-[clamp(1.8rem,8.4vw,2.6rem)] landscape:text-[clamp(1.6rem,8.5vh,3rem)]'
  return 'text-[clamp(1.4rem,6.3vw,2.1rem)] landscape:text-[clamp(1.3rem,6vh,2.4rem)]'
}

export function KategoriCard({ card, players, playerPool, onNext }: GameCardProps) {
  const sips = getCardSips(card)
  const segments = useCardSegments(card.innhold, players, sips, playerPool) ?? []

  const hasPlayers = players.length > 0
  const startIdx = hasPlayers ? seedIndex(card.id, players.length) : 0

  const [currentIdx, setCurrentIdx] = useState(startIdx)
  const [loser, setLoser] = useState<string | null>(null)
  const [timerRunning, setTimerRunning] = useState(false)
  const [remaining, setRemaining] = useState(TURN_MS)
  const turnStartRef = useRef<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const stopTimer = () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    intervalRef.current = null
    setTimerRunning(false)
  }

  const startTimerFor = (idx: number) => {
    stopTimer()
    if (!hasPlayers) return
    turnStartRef.current = Date.now()
    setRemaining(TURN_MS)
    setTimerRunning(true)
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - (turnStartRef.current ?? Date.now())
      const left = Math.max(0, TURN_MS - elapsed)
      setRemaining(left)
      if (left <= 0) {
        stopTimer()
        setLoser(players[idx])
      }
    }, 50)
  }

  useEffect(() => {
    setCurrentIdx(hasPlayers ? seedIndex(card.id, players.length) : 0)
    setLoser(null)
    setRemaining(TURN_MS)
    return () => stopTimer()
  }, [card.id, hasPlayers, players.length])

  const currentPlayer = hasPlayers ? players[currentIdx] : null

  const handleStart = () => {
    startTimerFor(currentIdx)
  }

  const nextPlayer = () => {
    if (!hasPlayers) return
    const nextIdx = (currentIdx + 1) % players.length
    setCurrentIdx(nextIdx)
    startTimerFor(nextIdx)
  }

  const handleFail = () => {
    stopTimer()
    if (currentPlayer) setLoser(currentPlayer)
  }

  const remainingSec = Math.ceil(remaining / 1000)
  const progress = remaining / TURN_MS

  const action = loser === null ? (
    <div className="flex flex-col items-center gap-3 landscape:gap-2">
      <div className="relative size-[8.75rem] landscape:size-[clamp(5rem,30vh,8.75rem)]" role="timer" aria-label={`${remainingSec} sekunder igjen`}>
        <svg viewBox="0 0 140 140" className="size-full -rotate-90" aria-hidden>
          <circle cx="70" cy="70" r={RING_R} fill="none" strokeWidth="10" className="stroke-on/22" />
          <circle
            cx="70"
            cy="70"
            r={RING_R}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={RING_C}
            strokeDashoffset={RING_C * (1 - progress)}
            className="stroke-on"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[3.75rem] leading-none font-extrabold tracking-[-0.04em] tabular-nums landscape:text-[clamp(2.2rem,13vh,3.75rem)]">
          {remainingSec}
        </span>
      </div>
      {currentPlayer && (
        <p className="max-w-full text-center text-[19px] leading-tight font-extrabold landscape:text-[clamp(1rem,4.6vh,1.2rem)]">
          <PlayerName name={currentPlayer} /> sin tur
        </p>
      )}
      <div className="mt-1 flex w-full gap-2">
        {!timerRunning ? (
          <Button variant="on" block onClick={handleStart} disabled={!hasPlayers}>
            <Timer />
            Start
          </Button>
        ) : (
          <>
            <Button variant="on-soft" onClick={handleFail} className="flex-1 px-3 whitespace-nowrap landscape:text-base">
              Sprakk
            </Button>
            {hasPlayers && players.length > 1 && (
              <Button variant="on" onClick={nextPlayer} className="flex-[1.5] px-3 whitespace-nowrap landscape:gap-1.5 landscape:text-base">
                <Check />
                Klarte det
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  ) : (
    <div className="flex flex-col items-center gap-1 text-center" role="status">
      <Eyebrow>Sprakk</Eyebrow>
      <p className="text-[clamp(2.4rem,12vw,3.4rem)] leading-none font-extrabold tracking-[-0.04em] landscape:text-[clamp(1.9rem,11vh,3rem)]">
        <PlayerName name={loser} />
      </p>
      <SipsPill sips={sips} className="mt-3 landscape:mt-2" />
      <Button variant="on" block onClick={onNext} className="mt-4 landscape:mt-3">Neste kort</Button>
    </div>
  )

  return (
    <CardLayout action={action}>
      <div className="flex flex-col gap-1.5">
        <Eyebrow>Si en ting i kategorien</Eyebrow>
        <CardText segments={segments} size={headingSize(card.innhold?.length ?? 0)} />
      </div>
      {loser === null && (
        <CardHint icon={<Timer />}>Fem sekunder hver. Står du fast, drikker du {formatSips(sips)}.</CardHint>
      )}
    </CardLayout>
  )
}
