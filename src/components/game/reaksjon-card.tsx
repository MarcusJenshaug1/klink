'use client'

import { useState, useEffect, useRef } from 'react'
import { ArrowRight, Check, Hourglass, Pointer, Trophy, Zap } from 'lucide-react'
import { getCardSips } from '@/lib/game/sips'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CardHint, CardLayout, Eyebrow, PlayerName, SipsPill } from './card-parts'
import type { GameCardProps } from './game-card'

type Phase = 'intro' | 'arming' | 'waiting' | 'go' | 'result'

const FALSE_START = 99_999

function seedTwo(id: string, len: number): [number, number] {
  const h1 = id.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  const h2 = (id + 'x').split('').reduce((acc, c) => (acc * 37 + c.charCodeAt(0)) | 0, 0)
  const i1 = Math.abs(h1) % len
  let i2 = Math.abs(h2) % len
  if (i2 === i1) i2 = (i1 + 1) % len
  return [i1, i2]
}

function formatMs(ms: number | null): string {
  if (ms === null || ms >= FALSE_START) return 'Tyvstart'
  return `${(ms / 1000).toFixed(3).replace('.', ',')} s`
}

/** Reaksjonstest på delt skjerm: hver spiller har sin halvdel, og den som trykker sist etter signalet drikker. */
export function ReaksjonsCard({ card, players, onNext }: GameCardProps) {
  const sips = getCardSips(card)

  const [p1idx, p2idx] = players.length >= 2 ? seedTwo(card.id, players.length) : [0, 1]
  const p1 = players[p1idx] ?? 'Spiller 1'
  const p2 = players[p2idx] ?? 'Spiller 2'

  const [phase, setPhase] = useState<Phase>('intro')
  const [p1Ready, setP1Ready] = useState(false)
  const [p2Ready, setP2Ready] = useState(false)
  const [p1TapMs, setP1TapMs] = useState<number | null>(null)
  const [p2TapMs, setP2TapMs] = useState<number | null>(null)
  const goTimeRef = useRef<number>(0)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setPhase('intro')
    setP1Ready(false)
    setP2Ready(false)
    setP1TapMs(null)
    setP2TapMs(null)
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current) }
  }, [card.id])

  useEffect(() => {
    if (phase === 'arming' && p1Ready && p2Ready) {
      setPhase('waiting')
      const delay = Math.floor(Math.random() * 3000) + 1500
      timeoutRef.current = setTimeout(() => {
        goTimeRef.current = Date.now()
        setPhase('go')
      }, delay)
    }
  }, [phase, p1Ready, p2Ready])

  useEffect(() => {
    if (p1TapMs !== null && p2TapMs !== null) {
      setPhase('result')
    }
  }, [p1TapMs, p2TapMs])

  const armUp = () => {
    setPhase('arming')
  }

  const handleTap = (side: 'p1' | 'p2') => {
    if (phase === 'arming') {
      if (side === 'p1') setP1Ready(true)
      if (side === 'p2') setP2Ready(true)
      return
    }
    if (phase === 'go') {
      const ms = Date.now() - goTimeRef.current
      if (side === 'p1' && p1TapMs === null) setP1TapMs(ms)
      if (side === 'p2' && p2TapMs === null) setP2TapMs(ms)
      return
    }
    // Tyvstart før signalet teller som automatisk tap.
    if (phase === 'waiting') {
      if (side === 'p1' && p1TapMs === null) setP1TapMs(FALSE_START)
      if (side === 'p2' && p2TapMs === null) setP2TapMs(FALSE_START)
    }
  }

  const winnerName = p1TapMs !== null && p2TapMs !== null
    ? (p1TapMs <= p2TapMs ? p1 : p2)
    : null
  const loserName = winnerName === p1 ? p2 : p1

  if (phase === 'arming' || phase === 'waiting' || phase === 'go') {
    return (
      <CardLayout className="landscape:items-stretch">
        <p className="text-center text-[15px] leading-[1.3] font-extrabold landscape:text-[clamp(0.85rem,3.6vh,1.15rem)]" aria-live="polite">
          {phase === 'arming' && 'Trykk på feltet ditt når du er klar.'}
          {phase === 'waiting' && 'Vent på signalet. Tyvstart taper.'}
          {phase === 'go' && 'Trykk!'}
        </p>
        <div className="flex min-h-0 flex-1 gap-3 landscape:gap-4">
          <ReaksjonsSide phase={phase} name={p1} ready={p1Ready} tapMs={p1TapMs} onTap={() => handleTap('p1')} />
          <ReaksjonsSide phase={phase} name={p2} ready={p2Ready} tapMs={p2TapMs} onTap={() => handleTap('p2')} />
        </div>
      </CardLayout>
    )
  }

  if (phase === 'result' && winnerName) {
    return (
      <CardLayout
        action={
          <Button variant="on" block onClick={onNext}>
            Neste kort
            <ArrowRight />
          </Button>
        }
      >
        <div className="flex flex-col gap-2" role="status">
          <Eyebrow>Senest</Eyebrow>
          <p className="text-[clamp(2.75rem,13vw,4.5rem)] leading-[1.1] font-extrabold tracking-[-0.04em] break-words [overflow-wrap:anywhere] landscape:text-[clamp(2.25rem,13vh,4.75rem)]">
            <PlayerName name={loserName} />
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-[clamp(1.4rem,6.4vw,2.1rem)] leading-[1.15] font-extrabold tracking-[-0.03em] landscape:text-[clamp(1.25rem,6vh,2.1rem)]">
            drikker
          </p>
          <SipsPill sips={sips} />
        </div>
        <div className="flex flex-col gap-1.5 text-[15px] font-bold tabular-nums landscape:text-[clamp(0.85rem,3.6vh,1.15rem)]">
          <p className="flex items-center gap-2 [&_svg]:size-4"><Trophy />{winnerName} {formatMs(winnerName === p1 ? p1TapMs : p2TapMs)}</p>
          <p className="flex items-center gap-2 [&_svg]:size-4"><Hourglass />{loserName} {formatMs(loserName === p1 ? p1TapMs : p2TapMs)}</p>
        </div>
      </CardLayout>
    )
  }

  return (
    <CardLayout
      action={
        <Button variant="on" block onClick={armUp}>
          Gjør klar
          <ArrowRight />
        </Button>
      }
    >
      <Eyebrow>Reaksjonstest</Eyebrow>
      <p className="text-[clamp(2rem,9vw,3.25rem)] leading-[1.18] font-extrabold tracking-[-0.04em] break-words [overflow-wrap:anywhere] landscape:text-[clamp(1.75rem,9vh,3.5rem)]">
        <PlayerName name={p1} />
        <span className="mx-[0.3em] text-[0.55em] font-bold tracking-normal">mot</span>
        <PlayerName name={p2} />
      </p>
      <CardHint icon={<Zap />}>Skjermen deles i to. Trykk på feltet ditt så fort det fylles. Senest drikker.</CardHint>
      <div><SipsPill sips={sips} /></div>
    </CardLayout>
  )
}

interface SideProps {
  phase: Phase
  name: string
  ready: boolean
  tapMs: number | null
  onTap: () => void
}

function ReaksjonsSide({ phase, name, ready, tapMs, onTap }: SideProps) {
  const disabled = phase === 'go' && tapMs !== null
  const active = phase === 'go' && tapMs === null
  const done = tapMs !== null || (phase === 'arming' && ready)

  const Icon = tapMs !== null ? (tapMs >= FALSE_START ? Hourglass : Check)
    : active ? Zap
    : phase === 'arming' ? (ready ? Check : Pointer)
    : Hourglass
  const label = tapMs !== null ? (tapMs >= FALSE_START ? 'Tyvstart' : 'Trykket')
    : active ? 'Trykk!'
    : phase === 'arming' ? (ready ? 'Klar' : 'Trykk når du er klar')
    : 'Vent'

  return (
    <button
      type="button"
      onClick={onTap}
      disabled={disabled}
      className={cn(
        'flex min-w-0 flex-1 touch-manipulation flex-col items-center justify-center gap-3 rounded-[28px] px-3 text-center transition-colors duration-150 select-none',
        active ? 'bg-on text-pc' : done ? 'bg-on/25 text-on' : 'bg-on/12 text-on'
      )}
    >
      <Icon className={cn('size-12 landscape:size-[clamp(2rem,11vh,3rem)]', active && 'animate-pulse')} strokeWidth={2.4} />
      <span className="max-w-full text-[clamp(1.75rem,8vw,3rem)] leading-[1.05] font-extrabold tracking-[-0.04em] break-words [overflow-wrap:anywhere] landscape:text-[clamp(1.5rem,9vh,3rem)]">
        {name}
      </span>
      <span className="text-base font-extrabold tracking-[0.04em] uppercase landscape:text-[clamp(0.8rem,3.6vh,1rem)]">
        {label}
      </span>
    </button>
  )
}
