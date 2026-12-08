'use client'

import { useState, useEffect, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Check, ChevronsLeftRight, ChevronsRightLeft, Club, Diamond, Droplet, Heart, Spade, X } from 'lucide-react'
import { getCardSips, formatSips } from '@/lib/game/sips'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CardHint, CardLayout, Eyebrow, PlayerName, SipsPill } from './card-parts'
import type { GameCardProps } from './game-card'

type Suit = '♠' | '♣' | '♥' | '♦'
type CardVal = { value: number; suit: Suit }

const RED_SUITS: Suit[] = ['♥', '♦']
const ALL_SUITS: Suit[] = ['♠', '♣', '♥', '♦']

const SUIT_ICON: Record<Suit, typeof Spade> = { '♠': Spade, '♣': Club, '♥': Heart, '♦': Diamond }
const SUIT_NAME: Record<Suit, string> = { '♠': 'Spar', '♣': 'Kløver', '♥': 'Hjerter', '♦': 'Ruter' }

function valueLabel(v: number): string {
  if (v === 1) return 'A'
  if (v === 11) return 'J'
  if (v === 12) return 'Q'
  if (v === 13) return 'K'
  return String(v)
}

function isRed(suit: Suit) { return RED_SUITS.includes(suit) }

function dealCards(count: number): CardVal[] {
  return Array.from({ length: count }, () => ({
    value: Math.floor(Math.random() * 13) + 1,
    suit: ALL_SUITS[Math.floor(Math.random() * 4)],
  }))
}

const STEP_LABELS = ['Rød eller sort?', 'Høyere eller lavere?', 'Innenfor eller utenfor?', 'Hvilken farge?']

/** Ekte spillkort: hvitt med rød eller sort farge, uavhengig av pakkefargen. */
function PlayingCard({ card: c, faceDown = false, small = false }: { card: CardVal; faceDown?: boolean; small?: boolean }) {
  const size = small
    ? 'h-16 w-11 rounded-lg landscape:h-12 landscape:w-8'
    : 'h-32 w-[5.5rem] rounded-2xl landscape:h-[clamp(4.5rem,24vh,7rem)] landscape:w-[clamp(3.1rem,16.5vh,4.8rem)]'

  if (faceDown) {
    return (
      <div
        aria-label="Skjult kort"
        className={cn('flex shrink-0 items-center justify-center bg-on p-1.5 shadow-[0_10px_24px_-8px_rgba(0,0,0,0.4)] select-none', size)}
      >
        <div className="flex size-full items-center justify-center rounded-[inherit] border-2 border-pc/40 text-4xl font-extrabold text-pc landscape:text-3xl">
          ?
        </div>
      </div>
    )
  }

  const SuitIcon = SUIT_ICON[c.suit]
  return (
    <div
      aria-label={`${SUIT_NAME[c.suit]} ${valueLabel(c.value)}`}
      className={cn(
        'flex shrink-0 flex-col bg-white shadow-[0_10px_24px_-8px_rgba(0,0,0,0.4)] select-none',
        size,
        small ? 'p-1' : 'p-2',
        isRed(c.suit) ? 'text-red-700' : 'text-neutral-900'
      )}
    >
      <span className={cn('self-start leading-none font-extrabold', small ? 'text-sm landscape:text-xs' : 'text-xl landscape:text-base')}>
        {valueLabel(c.value)}
      </span>
      <span className="flex flex-1 items-center justify-center">
        <SuitIcon
          fill="currentColor"
          strokeWidth={1.5}
          className={small ? 'size-5 landscape:size-4' : 'size-10 landscape:size-[clamp(1.5rem,9vh,2.5rem)]'}
        />
      </span>
    </div>
  )
}

function Choice({ onClick, icon, children, className }: { onClick: () => void; icon: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Button variant="on-soft" block onClick={onClick} className={cn('min-h-16 text-lg landscape:min-h-14 landscape:text-base', className)}>
      {icon}
      {children}
    </Button>
  )
}

function seedPlayerIdx(id: string, len: number): number {
  const h = id.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0)
  return Math.abs(h) % len
}

export function BussenCard({ card, players, onNext }: GameCardProps) {
  const sips = getCardSips(card)

  const [draws, setDraws] = useState<CardVal[]>(() => dealCards(4))

  const hasPlayers = players.length > 0
  const playerIdx = hasPlayers ? seedPlayerIdx(card.id, players.length) : 0
  const passenger = hasPlayers ? players[playerIdx] : null

  const [step, setStep] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null)
  const [wrong, setWrong] = useState(0)
  const [done, setDone] = useState(false)

  useEffect(() => {
    setDraws(dealCards(4))
    setStep(0); setRevealed(false); setLastCorrect(null); setWrong(0); setDone(false)
  }, [card.id])

  const currentDraw = draws[step]

  const checkAnswer = (correct: boolean) => {
    if (!correct) setWrong(w => w + sips)
    setLastCorrect(correct)
    setRevealed(true)
  }

  const advance = () => {
    if (step >= 3) { setDone(true) } else { setStep(s => s + 1); setRevealed(false); setLastCorrect(null) }
  }

  const answerStep0 = (choice: 'rød' | 'sort') => {
    checkAnswer(isRed(currentDraw.suit) ? choice === 'rød' : choice === 'sort')
  }
  const answerStep1 = (choice: 'høyere' | 'lavere') => {
    const prev = draws[0].value
    checkAnswer(choice === 'høyere' ? currentDraw.value > prev : currentDraw.value < prev)
  }
  const answerStep2 = (choice: 'innenfor' | 'utenfor') => {
    const [lo, hi] = [draws[0].value, draws[1].value].sort((a, b) => a - b)
    const inRange = currentDraw.value > lo && currentDraw.value < hi
    checkAnswer(choice === 'innenfor' ? inRange : !inRange)
  }
  const answerStep3 = (suit: Suit) => {
    checkAnswer(suit === currentDraw.suit)
  }

  const passengerLine = passenger && (
    <div className="flex flex-col gap-1">
      <Eyebrow>Passasjer</Eyebrow>
      <p className="text-[clamp(1.6rem,7vw,2.4rem)] leading-none font-extrabold tracking-[-0.04em] landscape:text-[clamp(1.3rem,7vh,2.2rem)]">
        <PlayerName name={passenger} />
      </p>
    </div>
  )

  if (done) {
    return (
      <CardLayout action={<Button variant="on" block onClick={onNext}>Neste kort</Button>}>
        <div className="flex gap-2">
          {draws.map((c, i) => <PlayingCard key={i} card={c} small />)}
        </div>
        {wrong === 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-[clamp(2rem,9vw,3rem)] leading-none font-extrabold tracking-[-0.04em] landscape:text-[clamp(1.8rem,10vh,3rem)]">
              Perfekt runde!
            </p>
            <CardHint icon={<Check />}>Ingen slurker å drikke.</CardHint>
          </div>
        ) : (
          <div className="flex flex-col gap-3 landscape:gap-2">
            <p className="text-[clamp(1.9rem,8.6vw,3rem)] leading-[1.06] font-extrabold tracking-[-0.025em] landscape:text-[clamp(1.6rem,9vh,2.8rem)]">
              {passenger ? <PlayerName name={passenger} /> : 'Passasjeren'} drikker
            </p>
            <div><SipsPill sips={wrong} /></div>
          </div>
        )}
      </CardLayout>
    )
  }

  const answers = !revealed ? (
    step === 3 ? (
      <div className="grid grid-cols-2 gap-2">
        {ALL_SUITS.map(s => {
          const Icon = SUIT_ICON[s]
          return <Choice key={s} onClick={() => answerStep3(s)} icon={<Icon fill="currentColor" />} className="flex-col gap-1 py-2 text-base landscape:text-[15px]">{SUIT_NAME[s]}</Choice>
        })}
      </div>
    ) : (
      <div className="flex gap-2 landscape:flex-col">
        {step === 0 && (
          <>
            <Choice onClick={() => answerStep0('rød')} icon={<Heart fill="currentColor" />}>Rød</Choice>
            <Choice onClick={() => answerStep0('sort')} icon={<Spade fill="currentColor" />}>Sort</Choice>
          </>
        )}
        {step === 1 && (
          <>
            <Choice onClick={() => answerStep1('høyere')} icon={<ArrowUp />}>Høyere</Choice>
            <Choice onClick={() => answerStep1('lavere')} icon={<ArrowDown />}>Lavere</Choice>
          </>
        )}
        {step === 2 && (
          <>
            <Choice onClick={() => answerStep2('innenfor')} icon={<ChevronsRightLeft />}>Innenfor</Choice>
            <Choice onClick={() => answerStep2('utenfor')} icon={<ChevronsLeftRight />}>Utenfor</Choice>
          </>
        )}
      </div>
    )
  ) : (
    <div className="flex flex-col gap-3" role="status">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex items-center gap-2 text-2xl font-extrabold tracking-[-0.03em] [&_svg]:size-6">
          {lastCorrect ? <><Check strokeWidth={3} /> Riktig!</> : <><X strokeWidth={3} /> Feil!</>}
        </p>
        {!lastCorrect && <SipsPill sips={sips} />}
      </div>
      {!lastCorrect && wrong > sips && (
        <p className="text-[15px] font-bold">{formatSips(wrong)} totalt så langt</p>
      )}
      <Button variant="on" block onClick={advance}>
        {step < 3 ? 'Neste runde' : 'Se resultat'}
      </Button>
    </div>
  )

  return (
    <CardLayout action={answers}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Eyebrow>Runde {step + 1} av 4</Eyebrow>
          <div className="flex items-center gap-1.5" aria-hidden>
            {[0, 1, 2, 3].map(i => (
              <span
                key={i}
                className={cn('h-2 rounded-full transition-all duration-300', i === step ? 'w-6 bg-on' : i < step ? 'w-2 bg-on' : 'w-2 bg-on/25')}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDone(true)}
          className="h-9 rounded-full bg-on/15 px-3.5 text-[13px] font-extrabold text-on"
        >
          Hopp over
        </button>
      </div>
      {passengerLine}
      <p className="text-[clamp(1.9rem,8.6vw,3rem)] leading-[1.06] font-extrabold tracking-[-0.025em] landscape:text-[clamp(1.4rem,8vh,2.6rem)]">
        {STEP_LABELS[step]}
      </p>
      <div className="flex items-end gap-2">
        {draws.slice(0, step).map((c, i) => <PlayingCard key={i} card={c} small />)}
        <PlayingCard card={currentDraw} faceDown={!revealed} />
      </div>
      {!revealed && <CardHint icon={<Droplet />}>{formatSips(sips)} per feil.</CardHint>}
    </CardLayout>
  )
}
