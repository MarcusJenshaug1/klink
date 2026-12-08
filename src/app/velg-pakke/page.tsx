'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Play, Zap } from 'lucide-react'
import { PackGrid } from '@/components/pack-selection/pack-grid'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { track } from '@/lib/analytics/events'
import { useGame } from '@/context/game-context'
import { usePacks } from '@/hooks/use-packs'
import { useCards } from '@/hooks/use-cards'
import { useCardCounts } from '@/hooks/use-card-counts'
import { pickClassicMix, CLASSIC_MIX_SIZE } from '@/lib/game/classic-mix'
import { cn } from '@/lib/utils'
import type { Card, Korttype, Pack } from '@/types/game'

const CUSTOM_PACK: Pack = {
  id: '__custom__',
  navn: 'Egne kort',
  beskrivelse: 'Kort laget av spillerne via QR-flyten',
  regler: null,
  farge: '#F59E0B',
  ikon: 'pencil',
  aktiv: true,
}

function minPlayersFor(card: Card): number {
  const text = `${card.innhold ?? ''} ${card.utfordring ?? ''}`
  const slots = [...text.matchAll(/\{spiller(\d+)\}/g)].map((m) => parseInt(m[1]))
  return Math.max(card.min_spillere ?? 2, slots.length > 0 ? Math.max(...slots) : 0)
}

export default function PackSelectionPage() {
  const router = useRouter()
  const { state, dispatch } = useGame()
  const { packs, loading: packsLoading, error: packsError, refetch: refetchPacks } = usePacks()
  const { fetchCards, fetchKorttyper } = useCards()
  const { counts: cardCounts, loaded: countsLoaded } = useCardCounts(state.players.length)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => (state.customCards?.length ?? 0) > 0 ? new Set(['__custom__']) : new Set()
  )
  const [startError, setStartError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'mix' | 'packs' | null>(null)

  const enrichedCounts = useMemo((): Record<string, number> => ({
    ...cardCounts,
    ...((state.customCards?.length ?? 0) > 0 ? { __custom__: state.customCards.length } : {}),
  }), [cardCounts, state.customCards])

  // Skjul pakker uten spillbare kort for dette antallet spillere.
  const allPacks = useMemo(() => {
    const base = packs.filter((p) => !countsLoaded || (enrichedCounts[p.id] ?? 0) > 0)
    return (state.customCards?.length ?? 0) > 0 ? [CUSTOM_PACK, ...base] : base
  }, [packs, state.customCards, enrichedCounts, countsLoaded])

  useEffect(() => {
    if (!countsLoaded) return
    const visible = new Set(allPacks.map((p) => p.id))
    setSelectedIds((prev) => {
      const next = new Set([...prev].filter((id) => visible.has(id)))
      return next.size !== prev.size ? next : prev
    })
  }, [allPacks, countsLoaded])

  const selected = allPacks.filter((p) => selectedIds.has(p.id))
  const selectedCardCount = selected.reduce((sum, p) => sum + (enrichedCounts[p.id] ?? 0), 0)

  const togglePack = (id: string) => {
    setStartError(null)
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const loadPlayable = async (chosen: Pack[]): Promise<{ cards: Card[]; korttyper: Korttype[] } | null> => {
    const packIds = chosen.map((p) => p.id).filter((id) => id !== '__custom__')
    try {
      const [fetched, korttyper] = await Promise.all([
        packIds.length > 0 ? fetchCards(packIds) : Promise.resolve([] as Card[]),
        fetchKorttyper(),
      ])
      const custom = chosen.some((p) => p.id === '__custom__') ? (state.customCards ?? []) : []
      const cards = [...fetched, ...custom].filter((c) => minPlayersFor(c) <= state.players.length)
      return { cards, korttyper }
    } catch {
      setStartError('Klarte ikke hente kortene akkurat nå. Sjekk nettet og prøv igjen.')
      return null
    }
  }

  const begin = (chosen: Pack[], cards: Card[], korttyper: Korttype[], source: 'mix' | 'packs') => {
    dispatch({ type: 'SELECT_PACKS', packs: chosen })
    dispatch({ type: 'SET_KORTTYPER', korttyper })
    track('game_started', {
      players: state.players.length,
      packs: chosen.length,
      pack_ids: source === 'mix' ? 'klassisk-miks' : chosen.map((p) => p.id).join(','),
      cards_in_pool: cards.length,
    })
    dispatch({ type: 'START_GAME', cards })
    router.push('/spill')
  }

  const startClassicMix = async () => {
    setStartError(null)
    setBusy('mix')
    const chosen = allPacks.filter((p) => p.id !== '__custom__')
    const result = await loadPlayable(chosen)
    setBusy(null)
    if (!result) return
    if (result.cards.length === 0) {
      setStartError('Fant ingen kort som passer for så få spillere. Legg til flere spillere.')
      return
    }
    begin(chosen, pickClassicMix(result.cards), result.korttyper, 'mix')
  }

  const startSelected = async () => {
    setStartError(null)
    if (selected.length === 0) {
      setStartError('Velg minst én pakke.')
      return
    }
    setBusy('packs')
    const result = await loadPlayable(selected)
    setBusy(null)
    if (!result) return
    if (result.cards.length === 0) {
      setStartError('Ingen kort i disse pakkene passer for så få spillere. Legg til flere spillere eller velg en annen pakke.')
      track('pack_selection_empty', { players: state.players.length, packs: selected.length })
      return
    }
    begin(selected, result.cards, result.korttyper, 'packs')
  }

  const goBack = () => {
    dispatch({ type: 'SET_PHASE', phase: 'landing' })
    router.push('/')
  }

  const startLabel = selected.length === 0
    ? 'Velg en pakke'
    : `Spill ${selected.length} ${selected.length === 1 ? 'pakke' : 'pakker'}${countsLoaded ? ` · ${selectedCardCount} kort` : ''}`

  const spinner = <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />

  const startButton = (
    <Button block onClick={startSelected} disabled={selected.length === 0 || busy !== null}>
      {busy === 'packs' ? spinner : (
        <>
          <Play />
          <span className="max-lg:landscape:hidden">{startLabel}</span>
          <span className="hidden max-lg:landscape:inline">{selected.length === 0 ? 'Velg en pakke' : countsLoaded ? `Spill · ${selectedCardCount} kort` : 'Spill'}</span>
        </>
      )}
    </Button>
  )

  return (
    <main className="bg-page min-h-dvh text-fg max-lg:landscape:flex max-lg:landscape:h-dvh max-lg:landscape:overflow-hidden lg:mx-auto lg:flex lg:max-w-[1240px] lg:items-start lg:gap-12 lg:px-10 lg:py-12">
      <aside
        className={cn(
          'px-4 pt-[max(0.75rem,env(safe-area-inset-top))]',
          'max-lg:landscape:flex max-lg:landscape:w-[260px] max-lg:landscape:shrink-0 max-lg:landscape:flex-col max-lg:landscape:gap-3 max-lg:landscape:pb-5 max-lg:landscape:pl-[max(1rem,env(safe-area-inset-left))]',
          'lg:sticky lg:top-12 lg:flex lg:w-[340px] lg:shrink-0 lg:flex-col lg:gap-5 lg:p-0'
        )}
      >
        <div className="flex items-center gap-2.5">
          <IconButton label="Tilbake" onClick={goBack}>
            <ArrowLeft />
          </IconButton>
          <h1 className="text-[28px] font-extrabold tracking-[-0.03em] max-lg:landscape:text-[22px] lg:text-[40px] lg:leading-none">Hva spiller vi?</h1>
        </div>

        <button
          type="button"
          onClick={startClassicMix}
          disabled={busy !== null || packsLoading || allPacks.length === 0}
          className="quick mt-4 flex w-full items-center gap-3 rounded-[22px] p-3.5 text-left transition-transform active:scale-[0.98] disabled:opacity-60 max-lg:landscape:mt-1 max-lg:landscape:rounded-[18px] max-lg:landscape:p-2.5 lg:mt-0 lg:p-4"
        >
          <span className="quick-icon flex size-[46px] shrink-0 items-center justify-center rounded-[14px] max-lg:landscape:size-[38px]">
            {busy === 'mix' ? spinner : <Zap className="size-[22px]" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[16.5px] font-extrabold tracking-[-0.02em]">Klassisk miks</span>
            <span className="block text-[13px] font-semibold">Det beste fra alt · {CLASSIC_MIX_SIZE} kort</span>
          </span>
          <span aria-hidden className="quick-go flex size-10 shrink-0 items-center justify-center rounded-full max-lg:landscape:hidden">
            <Play className="size-[18px]" />
          </span>
        </button>

        <div className="k-glass mt-auto hidden flex-col gap-2 max-lg:landscape:flex lg:mt-0 lg:flex lg:gap-3 lg:rounded-[22px] lg:bg-surface lg:p-4">
          {startError && <p className="text-sm font-bold text-danger" role="alert">{startError}</p>}
          <p className="text-[13.5px] font-bold">{state.players.length} spillere · {selected.length} {selected.length === 1 ? 'pakke' : 'pakker'} valgt</p>
          {startButton}
        </div>
      </aside>

      <section className="px-4 pb-40 lg:flex-1 lg:p-0 max-lg:landscape:flex-1 max-lg:landscape:overflow-y-auto max-lg:landscape:pt-[max(1.25rem,env(safe-area-inset-top))] max-lg:landscape:pr-[max(1.5rem,env(safe-area-inset-right))] max-lg:landscape:pb-6 max-lg:landscape:pl-2">
        <h2 className="pt-5 pb-2.5 text-[11px] font-extrabold tracking-[0.12em] uppercase max-lg:landscape:hidden lg:pt-1 lg:pb-4">Eller velg pakker selv</h2>

        {packsLoading ? (
          <div className="grid grid-cols-2 gap-x-2.5 gap-y-3.5 sm:grid-cols-3 max-lg:landscape:grid-cols-3" aria-label="Laster pakker">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-[118px] animate-pulse rounded-[18px] bg-tint max-lg:landscape:h-24" />
            ))}
          </div>
        ) : packsError || allPacks.length === 0 ? (
          <div className="k-glass rounded-[22px] bg-surface px-6 py-10 text-center">
            <p className="font-extrabold">{packsError ? 'Klarte ikke hente pakker' : 'Ingen pakker tilgjengelig'}</p>
            <p className="mt-1 text-sm font-medium">Sjekk nettet og prøv igjen.</p>
            <Button size="md" className="mt-4" onClick={refetchPacks}>Prøv igjen</Button>
          </div>
        ) : (
          <PackGrid
            packs={allPacks}
            selectedIds={selectedIds}
            onToggle={togglePack}
            cardCounts={countsLoaded ? enrichedCounts : undefined}
            playerCount={state.players.length}
          />
        )}
      </section>

      <div className="page-fade fixed inset-x-0 bottom-0 z-10 px-4 pt-9 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-lg:landscape:hidden lg:hidden">
        <div className="mx-auto flex max-w-xl flex-col gap-2">
          {startError && <p className="k-glass rounded-xl bg-surface px-4 py-2 text-center text-sm font-bold" role="alert">{startError}</p>}
          {startButton}
        </div>
      </div>
    </main>
  )
}
