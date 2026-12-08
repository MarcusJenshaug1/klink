'use client'

import { useState, useEffect, useRef } from 'react'
import { Eye, EyeOff, Search } from 'lucide-react'
import { getCardSips } from '@/lib/game/sips'
import { Button } from '@/components/ui/button'
import { CardHint, CardLayout, CardText, Eyebrow, PlayerName, useCardSegments } from './card-parts'
import type { GameCardProps } from './game-card'

type Phase = 'intro' | 'peek' | 'done'

function seedIndex(id: string, len: number): number {
  const hash = id.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  return Math.abs(hash) % len
}

const PEEK_SECONDS = 8

function pickMission(innhold: string): string {
  try {
    const parsed = JSON.parse(innhold)
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed[Math.floor(Math.random() * parsed.length)]
    }
  } catch {}
  return innhold
}

const HEADLINE = 'text-[clamp(1.9rem,8.6vw,3.2rem)] leading-[1.06] font-extrabold tracking-[-0.025em] text-pretty landscape:text-[clamp(1.6rem,9vh,3.2rem)]'

/** Én spiller ser oppdraget i noen sekunder. Resten av bordet skal prøve å avsløre det. */
export function OppdragCard({ card, players, playerPool, onNext }: GameCardProps) {
  const sips = getCardSips(card)

  const [selectedMission, setSelectedMission] = useState(() => pickMission(card.innhold))
  const segments = useCardSegments(selectedMission, players, sips, playerPool) ?? []

  const hasPlayers = players.length > 0
  const agentIdx = hasPlayers ? seedIndex(card.id, players.length) : 0
  const agent = hasPlayers ? players[agentIdx] : 'Spiller'

  const [phase, setPhase] = useState<Phase>('intro')
  const [peekCountdown, setPeekCountdown] = useState(PEEK_SECONDS)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    setSelectedMission(pickMission(card.innhold))
    setPhase('intro')
    setPeekCountdown(PEEK_SECONDS)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [card.id, card.innhold])

  const startPeek = () => {
    setPhase('peek')
    setPeekCountdown(PEEK_SECONDS)
    intervalRef.current = setInterval(() => {
      setPeekCountdown(n => {
        if (n <= 1) {
          clearInterval(intervalRef.current!)
          setPhase('done')
          return 0
        }
        return n - 1
      })
    }, 1000)
  }

  const hideMission = () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setPhase('done')
  }

  if (phase === 'peek') {
    return (
      <CardLayout
        action={
          <>
            <div className="flex flex-col gap-1 landscape:items-center" role="timer" aria-live="off">
              <Eyebrow>Skjules om</Eyebrow>
              <p className="text-[4.5rem] leading-none font-extrabold tracking-[-0.04em] tabular-nums landscape:text-[clamp(3rem,18vh,6rem)]">
                {peekCountdown}
              </p>
            </div>
            <Button variant="on-soft" block onClick={hideMission}>
              <EyeOff />
              Skjul nå
            </Button>
          </>
        }
      >
        <Eyebrow>Ditt hemmelige oppdrag</Eyebrow>
        <CardText segments={segments} />
      </CardLayout>
    )
  }

  if (phase === 'done') {
    return (
      <CardLayout action={<Button variant="on" block onClick={onNext}>Neste kort</Button>}>
        <p className={HEADLINE}>
          <PlayerName name={agent} /> har et hemmelig oppdrag
        </p>
        <CardHint icon={<Search />}>Oppdraget varer ut spillet. De andre prøver å avsløre det.</CardHint>
      </CardLayout>
    )
  }

  return (
    <CardLayout
      action={
        <Button variant="on" block onClick={startPeek} className="min-h-16 text-lg landscape:min-h-14">
          <Eye />
          Vis oppdraget
        </Button>
      }
    >
      <p className={HEADLINE}>
        Bare <PlayerName name={agent} /> skal se
      </p>
      <CardHint icon={<EyeOff />}>Alle andre ser bort. Oppdraget vises i {PEEK_SECONDS} sekunder.</CardHint>
    </CardLayout>
  )
}
