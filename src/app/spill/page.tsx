'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Ellipsis, Scale } from 'lucide-react'
import { GameCard, isTapToAdvance } from '@/components/game/game-card'
import { CardTypeIntro } from '@/components/game/card-type-intro'
import { DeckEmpty } from '@/components/game/deck-empty'
import { ExitSheet, FlagSheet, GameMenu, PlayersSheet, RulesSheet, TvSheet, type GameSheet } from '@/components/game/game-sheets'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Wordmark } from '@/components/ui/wordmark'
import { useGame } from '@/context/game-context'
import { useSwipe } from '@/hooks/use-swipe'
import { useThemeColor } from '@/hooks/use-theme-color'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { getCardTypeMeta } from '@/lib/game/card-types'
import { interpolateToSegments } from '@/lib/game/interpolate'
import { packColors, packStyle } from '@/lib/ui/pack-colors'
import { track } from '@/lib/analytics/events'
import { cn } from '@/lib/utils'
import type { Card, Korttype, Pack } from '@/types/game'

const BIG_SCREEN_KEY = 'klink-storskjerm'
const IDLE_MS = 3000
const ANIM_MS = 340

interface Leaving {
  card: Card
  pack: Pack
  index: number
  dir: 'forward' | 'back'
}

function CardLayer({
  card, pack, index, total, players, playerPool, korttyper, onNext, onTap, className,
}: {
  card: Card
  pack: Pack
  index: number
  total: number
  players: string[]
  playerPool?: string[]
  korttyper: Korttype[]
  onNext: () => void
  onTap?: (e: MouseEvent<HTMLDivElement>) => void
  className?: string
}) {
  const meta = getCardTypeMeta(card.type, korttyper)
  const Icon = meta.icon
  return (
    <div
      className={cn('k-pack absolute inset-0 overflow-hidden', className)}
      style={packStyle(pack.farge)}
      onClick={onTap}
    >
      <Icon
        aria-hidden
        className="pointer-events-none absolute -right-16 bottom-24 size-[min(80vw,22rem)] -rotate-[14deg] text-on opacity-[0.09] landscape:right-[18%] landscape:-bottom-20 landscape:size-[min(70vh,20rem)]"
      />
      <div
        className={cn(
          'relative flex h-full flex-col',
          'px-[22px] pt-[calc(max(0.75rem,env(safe-area-inset-top))+4.75rem)] pb-[calc(max(1.5rem,env(safe-area-inset-bottom))+5.25rem)]',
          'landscape:pt-[max(1rem,env(safe-area-inset-top))] landscape:pr-[calc(max(1rem,env(safe-area-inset-right))+8rem)] landscape:pb-[max(1rem,env(safe-area-inset-bottom))] landscape:pl-[calc(max(0.75rem,env(safe-area-inset-left))+4.75rem)]',
          'lg:landscape:pt-8 lg:landscape:pr-[max(10rem,calc((100vw-70rem)/2))] lg:landscape:pb-8 lg:landscape:pl-[max(8rem,calc((100vw-70rem)/2))]'
        )}
      >
        <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-4 flex h-11 items-center gap-2.5 landscape:static landscape:mb-2 landscape:h-auto">
          <span className="flex items-center gap-2 text-xs font-extrabold tracking-[0.12em] text-on uppercase">
            <span className="flex size-7 items-center justify-center rounded-[9px] bg-on/15 [&_svg]:size-[15px]">
              <Icon />
            </span>
            {card.tittel || meta.label}
          </span>
          <span className="hidden text-[12.5px] font-bold text-on landscape:inline">
            {index + 1} av {total}
          </span>
          <span className="ml-auto hidden items-baseline gap-1.5 text-on opacity-70 landscape:flex [@media(max-height:420px)]:landscape:hidden" aria-hidden>
            <Wordmark className="text-[19px]" />
            <span className="text-[11px] font-bold">klinkn.no</span>
          </span>
        </div>
        <GameCard card={card} pack={pack} players={players} playerPool={playerPool} korttyper={korttyper} onNext={onNext} />
      </div>
    </div>
  )
}

export default function GamePage() {
  const router = useRouter()
  const { state, dispatch, currentCard, currentPack, progress, hydrated } = useGame()
  const reducedMotion = useReducedMotion()
  const [sheet, setSheet] = useState<GameSheet>(null)
  const [ruleOpen, setRuleOpen] = useState(false)
  const [leaving, setLeaving] = useState<Leaving | null>(null)
  const [bigScreen, setBigScreen] = useState(false)
  const [idle, setIdle] = useState(false)
  const [safariHint, setSafariHint] = useState(false)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const paused = sheet !== null || ruleOpen

  useThemeColor(currentPack ? packColors(currentPack.farge).pc : null)

  useEffect(() => {
    if (hydrated && state.phase !== 'playing' && state.phase !== 'deck-empty') router.push('/')
  }, [hydrated, state.phase, router])

  useEffect(() => {
    try { setBigScreen(localStorage.getItem(BIG_SCREEN_KEY) === '1') } catch { /* ignore */ }
  }, [])

  const updateBigScreen = (v: boolean) => {
    setBigScreen(v)
    try { localStorage.setItem(BIG_SCREEN_KEY, v ? '1' : '0') } catch { /* ignore */ }
  }

  // Storskjermmodus: kontrollene tones ned etter litt uten berøring.
  useEffect(() => {
    if (!bigScreen) {
      setIdle(false)
      return
    }
    const wake = () => {
      setIdle(false)
      if (idleTimer.current) clearTimeout(idleTimer.current)
      idleTimer.current = setTimeout(() => setIdle(true), IDLE_MS)
    }
    wake()
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    return () => {
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      if (idleTimer.current) clearTimeout(idleTimer.current)
    }
  }, [bigScreen])

  // Hint i Safari (ikke installert app): sveip opp for å skjule verktøylinjene.
  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as { standalone?: boolean }).standalone === true
    if (standalone || !/iPhone|iPad|iPod/.test(navigator.userAgent)) return
    try {
      if (sessionStorage.getItem('klink-safari-hint')) return
      sessionStorage.setItem('klink-safari-hint', '1')
    } catch { /* ignore */ }
    setSafariHint(true)
    const hide = () => setSafariHint(false)
    const t = setTimeout(hide, 6000)
    window.addEventListener('scroll', hide, { once: true, passive: true })
    return () => {
      clearTimeout(t)
      window.removeEventListener('scroll', hide)
    }
  }, [])

  const activeRule = useMemo(() => {
    for (let i = state.currentCardIndex - 1; i >= 0; i--) {
      const card = state.deck[i]
      if (card?.type === 'regel') {
        return interpolateToSegments(card.innhold, state.players, state.deckPlayerSeeds?.[i])
          .map((s) => (s.type === 'text' ? s.text : s.name))
          .join('')
      }
    }
    return null
  }, [state.deck, state.currentCardIndex, state.players, state.deckPlayerSeeds])

  const packFor = useCallback(
    (card: Card) => state.selectedPacks.find((p) => p.id === card.spillpakke_id) ?? currentPack,
    [state.selectedPacks, currentPack]
  )

  const go = useCallback(
    (dir: 'forward' | 'back') => {
      if (paused || leaving || !currentCard || !currentPack) return
      if (dir === 'back' && state.currentCardIndex <= 0) return
      if (dir === 'forward' && !reducedMotion) {
        try { navigator.vibrate?.(10) } catch { /* ignore */ }
      }
      const snapshot: Leaving = { card: currentCard, pack: currentPack, index: state.currentCardIndex, dir }
      dispatch({ type: dir === 'forward' ? 'NEXT_CARD' : 'PREV_CARD' })
      if (reducedMotion) return
      setLeaving(snapshot)
      setTimeout(() => setLeaving(null), ANIM_MS)
    },
    [paused, leaving, currentCard, currentPack, state.currentCardIndex, reducedMotion, dispatch]
  )

  const next = useCallback(() => go('forward'), [go])
  const prev = useCallback(() => go('back'), [go])

  const swipe = useSwipe({ onSwipeLeft: next, onSwipeRight: prev })

  useEffect(() => {
    if (state.phase !== 'playing') return
    const onKey = (e: KeyboardEvent) => {
      if (paused) return
      if (e.key === 'Escape') {
        setSheet('menu')
        return
      }
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state.phase, paused, next, prev])

  useEffect(() => {
    if (state.phase === 'deck-empty') {
      track('deck_completed', { cards: state.deck.length, players: state.players.length })
    }
  }, [state.phase, state.deck.length, state.players.length])

  const onTap = (e: MouseEvent<HTMLDivElement>) => {
    if (!currentCard || !isTapToAdvance(currentCard.type)) return
    if ((e.target as HTMLElement).closest('button, a, input, textarea, [role="button"], [data-no-tap]')) return
    const rect = e.currentTarget.getBoundingClientRect()
    if (e.clientX - rect.left > rect.width * 0.4) next()
    else prev()
  }

  const goNewPacks = () => {
    setSheet(null)
    router.push('/velg-pakke')
  }

  const reset = () => {
    setSheet(null)
    dispatch({ type: 'RESET' })
    router.push('/')
  }

  if (state.phase === 'deck-empty') {
    return <DeckEmpty onReshuffle={() => dispatch({ type: 'RESHUFFLE' })} onNewPacks={goNewPacks} onReset={reset} />
  }

  if (!currentCard || !currentPack) return null

  const meta = getCardTypeMeta(currentCard.type, state.korttyper)
  const canGoBack = state.currentCardIndex > 0
  const pct = (progress.current / Math.max(progress.total, 1)) * 100
  const ctl = cn('transition-opacity duration-500', idle && 'opacity-[0.12]')

  const layerProps = {
    total: progress.total,
    players: state.players,
    korttyper: state.korttyper,
    onNext: next,
  }

  const current = (
    <CardLayer
      key={`card-${state.currentCardIndex}`}
      card={currentCard}
      pack={currentPack}
      index={state.currentCardIndex}
      playerPool={state.deckPlayerSeeds?.[state.currentCardIndex]}
      onTap={onTap}
      className={cn(
        leaving?.dir === 'forward' && 'animate-card-under',
        leaving?.dir === 'back' && 'animate-card-return'
      )}
      {...layerProps}
    />
  )
  const old = leaving && (
    <CardLayer
      key={`card-${leaving.index}`}
      card={leaving.card}
      pack={packFor(leaving.card) ?? leaving.pack}
      index={leaving.index}
      playerPool={state.deckPlayerSeeds?.[leaving.index]}
      className={cn('pointer-events-none', leaving.dir === 'forward' && 'animate-card-leave')}
      {...layerProps}
    />
  )

  return (
    <>
    {/* Gjør siden litt rullbar, så et sveip opp skjuler Safari sine verktøylinjer. */}
    <div aria-hidden className="pointer-events-none h-[calc(100lvh+3rem)] w-px" />
    <div
      className="fixed inset-0 overflow-hidden select-none overscroll-none"
      style={packStyle(currentPack.farge)}
      {...swipe}
    >
      {leaving?.dir === 'forward' ? <>{current}{old}</> : <>{old}{current}</>}

      {/* Faste kontroller */}
      <div className="k-pack pointer-events-none absolute inset-0 bg-transparent! text-on">
        {/* Stående topp: regel + meny + fremdrift */}
        <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-4 flex h-11 items-center gap-2 landscape:hidden">
          {activeRule && (
            <button
              type="button"
              onClick={() => setRuleOpen(true)}
              className="pointer-events-auto flex h-[30px] items-center gap-1.5 rounded-full bg-on/15 px-2.5 text-[12.5px] font-extrabold [&_svg]:size-3.5"
            >
              <Scale />
              1 regel
            </button>
          )}
          <button
            type="button"
            aria-label="Meny"
            onClick={() => setSheet('menu')}
            className={cn('pointer-events-auto flex size-11 items-center justify-center rounded-full bg-on/15', ctl)}
          >
            <Ellipsis className="size-5" />
          </button>
        </div>
        <div
          className="absolute inset-x-4 top-[calc(max(0.75rem,env(safe-area-inset-top))+3.5rem)] h-1 rounded-full bg-on/20 landscape:hidden"
          role="progressbar"
          aria-label="Fremdrift"
          aria-valuenow={progress.current}
          aria-valuemin={1}
          aria-valuemax={progress.total}
        >
          <div className="h-full rounded-full bg-on transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>

        {/* Stående bunn: tilbake + neste */}
        <div className="absolute inset-x-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex items-center justify-between landscape:hidden">
          <button
            type="button"
            aria-label="Forrige kort"
            onClick={prev}
            disabled={!canGoBack}
            className={cn('pointer-events-auto flex size-12 items-center justify-center rounded-full bg-on/15 disabled:opacity-40', ctl)}
          >
            <ChevronLeft className="size-[22px]" />
          </button>
          <button
            type="button"
            onClick={next}
            className={cn('pointer-events-auto flex h-[60px] items-center gap-1 rounded-full bg-on pr-6 pl-[30px] text-lg font-extrabold tracking-[-0.01em] text-pc shadow-[0_10px_24px_-8px_rgba(0,0,0,0.4)] active:scale-[0.97]', ctl)}
          >
            Neste
            <ChevronRight className="size-5" />
          </button>
        </div>

        {/* Liggende: venstre kant (meny, tilbake), høyre kant (neste) */}
        <div className="absolute inset-y-0 left-[max(0.75rem,env(safe-area-inset-left))] hidden w-12 flex-col items-center justify-between py-[max(1rem,env(safe-area-inset-top))] landscape:flex">
          <button type="button" aria-label="Meny" onClick={() => setSheet('menu')} className={cn('pointer-events-auto flex size-11 items-center justify-center rounded-full bg-on/15', ctl)}>
            <Ellipsis className="size-5" />
          </button>
          <button type="button" aria-label="Forrige kort" onClick={prev} disabled={!canGoBack} className={cn('pointer-events-auto flex size-12 items-center justify-center rounded-full bg-on/15 disabled:opacity-40', ctl)}>
            <ChevronLeft className="size-[22px]" />
          </button>
          {activeRule ? (
            <button type="button" aria-label="Aktiv regel" onClick={() => setRuleOpen(true)} className={cn('pointer-events-auto flex size-11 items-center justify-center rounded-full bg-on/15', ctl)}>
              <Scale className="size-5" />
            </button>
          ) : <span className="size-11" />}
        </div>
        <div className="absolute inset-y-0 right-[max(1rem,env(safe-area-inset-right))] hidden items-center landscape:flex">
          <button
            type="button"
            onClick={next}
            className={cn('pointer-events-auto flex h-[min(11rem,62vh)] w-24 flex-col items-center justify-center gap-1 rounded-[32px] bg-on text-base font-extrabold text-pc shadow-[0_10px_24px_-8px_rgba(0,0,0,0.4)] active:scale-[0.97]', ctl)}
          >
            <ChevronRight className="size-8" />
            Neste
          </button>
        </div>
      </div>

      {safariHint && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(1.5rem,env(safe-area-inset-bottom))+5rem)] z-40 flex animate-fade-in justify-center landscape:bottom-4">
          <span className="rounded-full bg-[rgba(8,12,8,0.78)] px-4 py-2 text-[13px] font-bold text-white shadow-lg">
            Sveip opp for å skjule Safari-linjene
          </span>
        </div>
      )}

      <CardTypeIntro type={currentCard.type} korttyper={state.korttyper} farge={currentPack.farge} />

      <GameMenu
        open={sheet === 'menu'}
        onClose={() => setSheet(null)}
        onOpen={(s) => setSheet(s)}
        progress={progress}
        playerCount={state.players.length}
        packCount={state.selectedPacks.length}
        typeLabel={meta.label}
        canReport={currentCard.spillpakke_id !== '__custom__'}
      />
      <PlayersSheet
        open={sheet === 'players'}
        onClose={() => setSheet(null)}
        players={state.players}
        onChange={(players) => dispatch({ type: 'SET_PLAYERS', players })}
        onAdd={(name) => dispatch({ type: 'ADD_PLAYER', name })}
      />
      <RulesSheet open={sheet === 'rules'} onClose={() => setSheet(null)} packs={state.selectedPacks} currentType={currentCard.type} korttyper={state.korttyper} />
      <FlagSheet open={sheet === 'flag'} onClose={() => setSheet(null)} cardId={currentCard.id} />
      <TvSheet open={sheet === 'tv'} onClose={() => setSheet(null)} bigScreen={bigScreen} onBigScreen={updateBigScreen} />
      <ExitSheet open={sheet === 'exit'} onClose={() => setSheet(null)} onNewPacks={goNewPacks} onReset={reset} />

      <Sheet open={ruleOpen} onClose={() => setRuleOpen(false)} title="Aktiv regel">
        {activeRule && <p className="text-xl leading-snug font-extrabold">{activeRule}</p>}
        <p className="mt-2 text-sm font-semibold">Gjelder til neste regelkort.</p>
        <Button className="mt-5 shrink-0" block onClick={() => setRuleOpen(false)}>Lukk</Button>
      </Sheet>
    </div>
    </>
  )
}
