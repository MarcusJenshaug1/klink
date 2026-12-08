'use client'

import { useState, useEffect } from 'react'
import { ArrowRight, Hand, HandFist, RotateCcw, Scissors, Smartphone, type LucideIcon } from 'lucide-react'
import { getCardSips } from '@/lib/game/sips'
import { Button } from '@/components/ui/button'
import { CardHint, CardLayout, Eyebrow, PlayerName, SipsPill } from './card-parts'
import type { GameCardProps } from './game-card'

type SSP = 'stein' | 'saks' | 'papir'
type Phase = 'p1' | 'handoff' | 'p2' | 'result'

const SSP_OPTIONS: { value: SSP; icon: LucideIcon; label: string }[] = [
  { value: 'stein', icon: HandFist, label: 'Stein' },
  { value: 'saks',  icon: Scissors, label: 'Saks' },
  { value: 'papir', icon: Hand, label: 'Papir' },
]

function sspResult(a: SSP, b: SSP): 'a' | 'b' | 'draw' {
  if (a === b) return 'draw'
  if (
    (a === 'stein' && b === 'saks') ||
    (a === 'saks' && b === 'papir') ||
    (a === 'papir' && b === 'stein')
  ) return 'a'
  return 'b'
}

function seedTwo(id: string, len: number): [number, number] {
  const h1 = id.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  const h2 = (id + 'x').split('').reduce((acc, c) => (acc * 37 + c.charCodeAt(0)) | 0, 0)
  const i1 = Math.abs(h1) % len
  let i2 = Math.abs(h2) % len
  if (i2 === i1) i2 = (i1 + 1) % len
  return [i1, i2]
}

function Matchup({ a, b }: { a: string; b: string }) {
  return (
    <p className="text-[clamp(2rem,9vw,3.25rem)] leading-[1.18] font-extrabold tracking-[-0.04em] break-words [overflow-wrap:anywhere] landscape:text-[clamp(1.75rem,9vh,3.5rem)]">
      <PlayerName name={a} />
      <span className="mx-[0.3em] text-[0.55em] font-bold tracking-normal">mot</span>
      <PlayerName name={b} />
    </p>
  )
}

function ChoiceButtons({ onPick }: { onPick: (value: SSP) => void }) {
  return (
    <div className="grid grid-cols-3 gap-3 landscape:grid-cols-1 landscape:gap-2">
      {SSP_OPTIONS.map(({ value, icon: Icon, label }) => (
        <Button
          key={value}
          variant="on-soft"
          onClick={() => onPick(value)}
          className="h-auto min-h-28 flex-col gap-2 px-2 py-4 [&_svg]:size-10 landscape:min-h-14 landscape:flex-row landscape:justify-start landscape:gap-3 landscape:px-4 landscape:py-2 landscape:[&_svg]:size-7"
        >
          <Icon strokeWidth={2.2} />
          {label}
        </Button>
      ))}
    </div>
  )
}

/** Stein, saks, papir med pass-the-phone: den første velger, gir fra seg telefonen, så velger den andre. */
export function DuellCard({ card, players, onNext }: GameCardProps) {
  const sips = getCardSips(card)

  const [p1idx, p2idx] = players.length >= 2 ? seedTwo(card.id, players.length) : [0, 1]
  const p1 = players[p1idx] ?? 'Spiller 1'
  const p2 = players[p2idx] ?? 'Spiller 2'

  const [phase, setPhase] = useState<Phase>('p1')
  const [p1choice, setP1choice] = useState<SSP | null>(null)
  const [p2choice, setP2choice] = useState<SSP | null>(null)

  useEffect(() => {
    setPhase('p1')
    setP1choice(null)
    setP2choice(null)
  }, [card.id])

  const winner = p1choice && p2choice ? sspResult(p1choice, p2choice) : null
  const loser = winner === 'a' ? p2 : winner === 'b' ? p1 : null
  const winnerName = winner === 'a' ? p1 : winner === 'b' ? p2 : null

  if (phase === 'result' && p1choice && p2choice) {
    const c1 = SSP_OPTIONS.find(o => o.value === p1choice)!
    const c2 = SSP_OPTIONS.find(o => o.value === p2choice)!
    return (
      <CardLayout
        action={winner === 'draw' ? (
          <Button variant="on" block onClick={() => { setPhase('p1'); setP1choice(null); setP2choice(null) }}>
            <RotateCcw />
            Spill igjen
          </Button>
        ) : (
          <Button variant="on" block onClick={onNext}>
            Neste kort
            <ArrowRight />
          </Button>
        )}
      >
        <div className="flex flex-col gap-2" role="status">
          <Eyebrow>{winner === 'draw' ? 'Likt' : 'Vinner'}</Eyebrow>
          <p className="text-[clamp(2.75rem,13vw,4.5rem)] leading-[1.1] font-extrabold tracking-[-0.04em] break-words [overflow-wrap:anywhere] landscape:text-[clamp(2.25rem,13vh,4.75rem)]">
            {winnerName ? <PlayerName name={winnerName} /> : 'Uavgjort'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ name: p1, choice: c1 }, { name: p2, choice: c2 }].map(({ name, choice: { icon: Icon, label } }) => (
            <span key={name} className="inline-flex h-11 items-center gap-2 rounded-full bg-on/12 px-4 text-[15px] font-bold [&_svg]:size-5">
              <Icon strokeWidth={2.4} />
              {name}: {label}
            </span>
          ))}
        </div>
        {loser ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[clamp(1.4rem,6.4vw,2.1rem)] leading-[1.15] font-extrabold tracking-[-0.03em] landscape:text-[clamp(1.25rem,6vh,2.1rem)]">
              <PlayerName name={loser} /> drikker
            </p>
            <SipsPill sips={sips} />
          </div>
        ) : (
          <CardHint icon={<RotateCcw />}>Begge valgte det samme. Ta en runde til.</CardHint>
        )}
      </CardLayout>
    )
  }

  const action =
    phase === 'handoff' ? (
      <div className="flex flex-col gap-3 landscape:items-stretch">
        <div className="flex flex-col gap-1">
          <Eyebrow className="flex items-center gap-1.5 [&_svg]:size-3.5">
            <Smartphone />
            Gi telefonen til
          </Eyebrow>
          <p className="text-[clamp(2.25rem,11vw,3.5rem)] leading-[1.12] font-extrabold tracking-[-0.04em] break-words [overflow-wrap:anywhere] landscape:text-[clamp(1.9rem,11vh,3.25rem)]">
            <PlayerName name={p2} />
          </p>
        </div>
        <Button variant="on" block onClick={() => setPhase('p2')}>
          {p2} er klar
          <ArrowRight />
        </Button>
      </div>
    ) : (
      <div className="flex flex-col gap-2">
        <Eyebrow>{phase === 'p1' ? p1 : p2} velger</Eyebrow>
        <ChoiceButtons
          onPick={(value) => {
            if (phase === 'p1') { setP1choice(value); setPhase('handoff') }
            else { setP2choice(value); setPhase('result') }
          }}
        />
      </div>
    )

  return (
    <CardLayout action={action}>
      <Eyebrow>Stein, saks, papir</Eyebrow>
      <Matchup a={p1} b={p2} />
      <CardHint icon={phase === 'handoff' ? <Smartphone /> : <HandFist />}>
        {phase === 'p1' && <>{p1} velger først. Ikke la {p2} se.</>}
        {phase === 'handoff' && <>{p1} har valgt. Gi telefonen til {p2}.</>}
        {phase === 'p2' && <>{p2}, velg ditt trekk.</>}
      </CardHint>
      <div><SipsPill sips={sips} /></div>
    </CardLayout>
  )
}
