'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Timer, Sparkles, PenLine } from 'lucide-react'
import JSConfetti from 'js-confetti'
import { getCardSips } from '@/lib/game/sips'
import { playTimerDing } from '@/lib/game/timer-sound'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { Button } from '@/components/ui/button'
import { CardLayout, CardText, CardHint, ChallengeBox, Eyebrow, SipsPill, useCardSegments } from './card-parts'
import { FemFingreCard } from './fem-fingre-card'
import { SnusboksCard } from './snusboks-card'
import { BombaCard } from './bomba-card'
import { DuellCard } from './duell-card'
import { ReaksjonsCard } from './reaksjon-card'
import { TrekkingCard } from './trekning-card'
import { KategoriCard } from './kategori-card'
import { RouletteCard } from './roulette-card'
import { BussenCard } from './bussen-card'
import { OppdragCard } from './oppdrag-card'
import { PekelekCard } from './pekelek-card'
import { JegHarAldriCard } from './jeg-har-aldri-card'
import type { Card, Pack, Korttype } from '@/types/game'

export interface GameCardProps {
  card: Card
  pack: Pack
  players: string[]
  korttyper: Korttype[]
  onNext: () => void
  /** Fast spillerrekkefølge for kortet, så navnene ikke byttes ved ny rendering */
  playerPool?: string[]
}

type TimerPhase = 'idle' | 'delay' | 'running' | 'result'

const TAP_TYPES = new Set(['pekelek', 'snusboks', 'alle_drikker', 'utfordring', 'regel', 'kaos', 'egenkort'])

/** Kort uten egne knapper kan blas med trykk på skjermen (høyre = neste, venstre = forrige). */
export function isTapToAdvance(type: string): boolean {
  return TAP_TYPES.has(type) || !SPECIAL_TYPES.has(type)
}

const SPECIAL_TYPES = new Set(['femfingre', 'snusboks', 'kategori', 'bomba', 'duell', 'reaksjon', 'trekning', 'roulette', 'bussen', 'oppdrag', 'pekelek', 'alle_drikker'])

export function GameCard(props: GameCardProps) {
  if (props.card.type === 'femfingre') {
    return (
      <FemFingreCard
        card={props.card}
        pack={props.pack}
        korttyper={props.korttyper}
        onNext={props.onNext}
      />
    )
  }
  if (props.card.type === 'snusboks') {
    return <SnusboksCard {...props} />
  }
  if (props.card.type === 'kategori') {
    return <KategoriCard {...props} />
  }
  if (props.card.type === 'bomba') {
    return <BombaCard {...props} />
  }
  if (props.card.type === 'duell') {
    return <DuellCard {...props} />
  }
  if (props.card.type === 'reaksjon') {
    return <ReaksjonsCard {...props} />
  }
  if (props.card.type === 'trekning') {
    return <TrekkingCard {...props} />
  }
  if (props.card.type === 'roulette') {
    return <RouletteCard {...props} />
  }
  if (props.card.type === 'bussen') {
    return <BussenCard {...props} />
  }
  if (props.card.type === 'oppdrag') {
    return <OppdragCard {...props} />
  }
  if (props.card.type === 'pekelek') {
    return <PekelekCard {...props} />
  }
  if (props.card.type === 'alle_drikker') {
    return <JegHarAldriCard {...props} />
  }
  return <StandardGameCard {...props} />
}

function StandardGameCard({ card, players, playerPool, onNext }: GameCardProps) {
  const reducedMotion = useReducedMotion()
  const sips = getCardSips(card)
  const segments = useCardSegments(card.innhold, players, sips, playerPool) ?? []
  const utfordringSegments = useCardSegments(card.utfordring, players, sips, playerPool)

  const hasTimer = !!card.timer_sekunder
  const timerSynlig = !!card.timer_synlig
  const timerAutoStart = !!card.timer_auto_start

  const startRef = useRef<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const delayIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const jsConfettiRef = useRef<JSConfetti | null>(null)
  const [timerPhase, setTimerPhase] = useState<TimerPhase>('idle')
  const [diffSec, setDiffSec] = useState(0)
  const [resultSips, setResultSips] = useState(0)
  const [countdown, setCountdown] = useState(card.timer_sekunder ?? 0)
  const [delayCountdown, setDelayCountdown] = useState(0)

  useEffect(() => {
    jsConfettiRef.current = new JSConfetti()
    return () => { jsConfettiRef.current = null }
  }, [])

  const handleStart = useCallback(() => {
    startRef.current = Date.now()
    setTimerPhase('running')
    if (timerSynlig && card.timer_sekunder) {
      setCountdown(card.timer_sekunder)
      intervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startRef.current!) / 1000
        const remaining = Math.max(0, card.timer_sekunder! - elapsed)
        setCountdown(remaining)
        if (remaining <= 0) {
          clearInterval(intervalRef.current!)
          intervalRef.current = null
          setResultSips(sips)
          setTimerPhase('result')
          playTimerDing()
          if (!reducedMotion) jsConfettiRef.current?.addConfetti({ confettiNumber: 200 })
        }
      }, 100)
    }
  }, [card.timer_sekunder, timerSynlig, sips, reducedMotion])

  useEffect(() => {
    setTimerPhase('idle')
    setCountdown(card.timer_sekunder ?? 0)
    startRef.current = null
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (delayIntervalRef.current) {
      clearInterval(delayIntervalRef.current)
      delayIntervalRef.current = null
    }

    if (timerAutoStart && card.timer_sekunder && timerSynlig) {
      const delay = card.timer_forsinkelse ?? 0
      if (delay > 0) {
        setDelayCountdown(delay)
        setTimerPhase('delay')
        let remaining = delay
        delayIntervalRef.current = setInterval(() => {
          remaining -= 1
          setDelayCountdown(remaining)
          if (remaining <= 0) {
            clearInterval(delayIntervalRef.current!)
            delayIntervalRef.current = null
            handleStart()
          }
        }, 1000)
      } else {
        handleStart()
      }
    }
  }, [card.id, card.timer_sekunder]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (delayIntervalRef.current) clearInterval(delayIntervalRef.current)
    }
  }, [])

  const handleStop = () => {
    if (!startRef.current || !card.timer_sekunder) return
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
    const elapsed = (Date.now() - startRef.current) / 1000
    const diff = Math.abs(elapsed - card.timer_sekunder)
    setDiffSec(Math.round(diff))
    setResultSips(Math.floor(diff / 5) * sips)
    setTimerPhase('result')
  }

  const countdownDisplay = (() => {
    const total = Math.ceil(countdown)
    const m = Math.floor(total / 60)
    const s = total % 60
    return m > 0 ? `${m}:${s.toString().padStart(2, '0')}` : `${s}`
  })()

  const showSips = timerPhase !== 'result' || timerSynlig

  return (
    <CardLayout
      action={hasTimer ? (
        <div className="flex flex-col items-center gap-3">
          {timerPhase === 'idle' && !timerAutoStart && (
            <Button variant="on" block onClick={handleStart}>
              <Timer />
              Start timer
            </Button>
          )}
          {timerPhase === 'delay' && (
            <div className="flex w-full flex-col items-center gap-1 rounded-[22px] bg-on/12 px-5 py-4" role="timer">
              <Eyebrow>Gjør deg klar</Eyebrow>
              <p className="text-6xl leading-none font-extrabold tabular-nums">{delayCountdown}</p>
            </div>
          )}
          {timerPhase === 'running' && timerSynlig && (
            <div className="flex flex-col items-center gap-1" role="timer" aria-live="off">
              <Eyebrow>Nedtelling</Eyebrow>
              <p className="text-[5rem] leading-none font-extrabold tracking-[-0.04em] tabular-nums landscape:text-[clamp(3.5rem,18vh,7rem)]">{countdownDisplay}</p>
            </div>
          )}
          {timerPhase === 'running' && !timerSynlig && (
            <Button variant="on" block onClick={handleStop} className="animate-pulse">
              <Timer />
              Stopp!
            </Button>
          )}
          {timerPhase === 'result' && (
            <div className="flex w-full flex-col items-center gap-3 rounded-[22px] bg-on/12 px-5 py-4 text-center" role="status">
              {timerSynlig ? (
                <p className="flex items-center gap-2 text-2xl font-extrabold">
                  Tiden er ute <Sparkles className="size-6" />
                </p>
              ) : (
                <>
                  <p className="text-[15px] font-bold">Du bommet med {diffSec} sek</p>
                  <SipsPill sips={resultSips} />
                </>
              )}
              <Button variant="on" size="md" onClick={onNext}>Neste kort</Button>
            </div>
          )}
        </div>
      ) : undefined}
    >
      <CardText segments={segments} />
      {utfordringSegments && <ChallengeBox segments={utfordringSegments} />}
      {card.custom_author && <CardHint icon={<PenLine />}>Laget av {card.custom_author}</CardHint>}
      {showSips && <div><SipsPill sips={sips} /></div>}
    </CardLayout>
  )
}
