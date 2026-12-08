'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Play } from 'lucide-react'
import { PackGrid } from '@/components/pack-selection/pack-grid'
import { track } from '@/lib/analytics/events'
import { useGame } from '@/context/game-context'
import { useAthina } from '@/context/athina-context'
import { usePacks } from '@/hooks/use-packs'
import { useCards } from '@/hooks/use-cards'
import { useCardCounts } from '@/hooks/use-card-counts'
import { cn } from '@/lib/utils'
import type { Pack } from '@/types/game'

const CUSTOM_PACK: Pack = {
  id: '__custom__',
  navn: 'Egne kort',
  beskrivelse: 'Kort laget av spillerne via QR-flyten',
  regler: null,
  farge: '#F59E0B',
  ikon: 'pencil',
  aktiv: true,
}

export default function PackSelectionPage() {
  const router = useRouter()
  const { state, dispatch } = useGame()
  const { isActive: athina } = useAthina()
  const { packs, loading: packsLoading, error: packsError, refetch: refetchPacks } = usePacks()
  const { fetchCards, fetchKorttyper, loading: cardsLoading } = useCards()
  const { counts: cardCounts, loaded: countsLoaded } = useCardCounts(state.players.length)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => (state.customCards?.length ?? 0) > 0 ? new Set(['__custom__']) : new Set()
  )
  const [startError, setStartError] = useState<string | null>(null)

  const enrichedCounts = useMemo((): Record<string, number> => ({
    ...cardCounts,
    ...((state.customCards?.length ?? 0) > 0 ? { '__custom__': state.customCards.length } : {}),
  }), [cardCounts, state.customCards])

  // Skjul pakker som har 0 kort tilgjengelig
  // (f.eks. fordi spillerantall filtrerer bort alt).
  const allPacks = useMemo(() => {
    const base = packs.filter((p) => {
      if (countsLoaded && (enrichedCounts[p.id] ?? 0) === 0) return false
      return true
    })
    return (state.customCards?.length ?? 0) > 0 ? [CUSTOM_PACK, ...base] : base
  }, [packs, state.customCards, enrichedCounts, countsLoaded])

  // Rydd selectedIds når pakker forsvinner fra visning.
  useEffect(() => {
    if (!countsLoaded) return
    const visibleIds = new Set(allPacks.map((p) => p.id))
    setSelectedIds((prev) => {
      const next = new Set([...prev].filter((id) => visibleIds.has(id)))
      return next.size !== prev.size ? next : prev
    })
  }, [allPacks, countsLoaded])

  const togglePack = (id: string) => {
    setStartError(null)
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleStart = async () => {
    setStartError(null)
    const selected = allPacks.filter((p) => selectedIds.has(p.id))
    if (selected.length === 0) {
      setStartError('Velg minst én pakke.')
      return
    }
    dispatch({ type: 'SELECT_PACKS', packs: selected })
    const packIds = selected.map((p) => p.id).filter((id) => id !== '__custom__')
    let fetchedCards: import('@/types/game').Card[] = []
    let korttyper: import('@/types/game').Korttype[] = []
    try {
      ;[fetchedCards, korttyper] = await Promise.all([
        packIds.length > 0 ? fetchCards(packIds) : Promise.resolve([] as import('@/types/game').Card[]),
        fetchKorttyper(),
      ])
    } catch {
      setStartError('Klarte ikke hente kortene akkurat nå. Sjekk nett og prøv igjen.')
      return
    }
    const customSelected = selectedIds.has('__custom__') ? (state.customCards ?? []) : []
    const cards = [...fetchedCards, ...customSelected]
    dispatch({ type: 'SET_KORTTYPER', korttyper })

    const totalBeforeFilter = cards.length
    let removedByPlayers = 0
    let lowestMinRequired = Infinity
    const filtered = cards.filter((c) => {
      const allContent = (c.innhold ?? '') + ' ' + (c.utfordring ?? '')
      const slotNums = [...allContent.matchAll(/\{spiller(\d+)\}/g)].map(m => parseInt(m[1]))
      const minReq = Math.max(
        c.min_spillere ?? 2,
        slotNums.length > 0 ? Math.max(...slotNums) : 0
      )
      if (minReq > state.players.length) {
        removedByPlayers++
        if (minReq < lowestMinRequired) lowestMinRequired = minReq
        return false
      }
      return true
    })

    if (totalBeforeFilter === 0) {
      setStartError('De valgte pakkene har ingen kort. Velg en annen pakke.')
      return
    }
    if (filtered.length === 0) {
      if (removedByPlayers > 0) {
        const needed = Math.max(1, lowestMinRequired - state.players.length)
        const playerWord = needed === 1 ? 'spiller' : 'spillere'
        setStartError(
          state.players.length === 0
            ? `Du har ingen spillere ennå — gå tilbake og legg til minst ${Math.max(2, lowestMinRequired)}.`
            : `Pakkene krever minst ${lowestMinRequired} spillere — dere er ${state.players.length}. Legg til ${needed} ${playerWord} eller velg en annen pakke.`
        )
      } else {
        setStartError('Ingen kort passer valgene dine. Prøv en annen pakke eller legg til spillere.')
      }
      track('pack_selection_empty', {
        total_before: totalBeforeFilter,
        removed_by_players: removedByPlayers,
        lowest_min_required: lowestMinRequired === Infinity ? null : lowestMinRequired,
        players: state.players.length,
      })
      return
    }
    track('game_started', {
      players: state.players.length,
      packs: selected.length,
      pack_ids: selected.map((p) => p.id).join(','),
      cards_in_pool: filtered.length,
    })
    dispatch({ type: 'START_GAME', cards: filtered })
    router.push('/spill')
  }

  const handleBack = () => {
    dispatch({ type: 'SET_PHASE', phase: 'landing' })
    router.push('/')
  }

  const canStart = selectedIds.size > 0 && !cardsLoading

  const selectedCount = allPacks.filter((p) => selectedIds.has(p.id)).length

  return (
    <div className="min-h-dvh flex flex-col transition-colors duration-700 relative" style={{ backgroundColor: athina ? 'transparent' : '#A8E63D' }}>
      <div className="flex-1 flex flex-col p-6 gap-6 max-w-lg mx-auto w-full">

        {/* Header: back + players + steg-tittel */}
        <div
          className={cn('rounded-3xl transition-all duration-500', athina && 'p-4 -mx-1')}
          style={athina ? { backgroundColor: 'rgba(0,0,0,0.28)', backdropFilter: 'blur(10px)' } : {}}
        >
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleBack}
              aria-label="Tilbake"
              className={cn(
                'shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors active:scale-95',
                athina ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-forest/10 text-forest hover:bg-forest/20'
              )}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Player chips */}
            <div className="flex flex-wrap gap-1.5 min-w-0">
              {state.players.map((p, i) => (
                <span
                  key={i}
                  className={cn(
                    'px-3 py-1 rounded-full text-sm font-semibold',
                    athina ? 'bg-white/25 text-white' : 'bg-forest/10 text-forest'
                  )}
                >
                  {p}
                </span>
              ))}
            </div>
          </div>

          {/* Tittel */}
          <div className="mt-3">
            <h1
              className="font-display text-4xl font-black tracking-tight leading-none"
              style={{ color: athina ? '#ffffff' : '#1A3A1A' }}
            >
              Velg pakker
            </h1>
            <p style={{ color: athina ? 'rgba(255,255,255,0.75)' : 'rgba(26,58,26,0.5)' }} className="font-medium mt-1">
              Velg én eller flere spillpakker.
            </p>
          </div>
        </div>

        <>
            {/* Pack grid */}
            {packsLoading ? (
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3 sm:gap-4" aria-label="Laster pakker">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className={cn(
                      'min-h-[118px] rounded-2xl animate-pulse',
                      athina ? 'bg-white/18' : 'bg-white/45'
                    )}
                  />
                ))}
              </div>
            ) : packsError ? (
              <div
                className={cn(
                  'rounded-3xl px-6 py-10 text-center',
                  athina ? 'bg-white/18 text-white' : 'bg-white/60 text-forest'
                )}
              >
                <p className="font-black">Klarte ikke hente pakker</p>
                <p className={cn('text-sm mt-1', athina ? 'text-white/70' : 'text-forest/60')}>
                  Sjekk nettet og prøv igjen.
                </p>
                <button
                  type="button"
                  onClick={refetchPacks}
                  className={cn(
                    'mt-4 min-h-[44px] px-4 rounded-xl text-sm font-black transition-all active:scale-95',
                    athina ? 'bg-white/30 text-white hover:bg-white/40' : 'bg-forest text-lime hover:bg-forest-light'
                  )}
                >
                  Prøv igjen
                </button>
              </div>
            ) : allPacks.length === 0 ? (
              <div
                className={cn(
                  'rounded-3xl px-6 py-10 text-center',
                  athina ? 'bg-white/18 text-white' : 'bg-white/60 text-forest'
                )}
              >
                <p className="font-black">Ingen pakker tilgjengelig</p>
                <p className={cn('text-sm mt-1', athina ? 'text-white/70' : 'text-forest/60')}>
                  Sjekk nettet og prøv igjen, eller kontakt support hvis det vedvarer.
                </p>
                <button
                  type="button"
                  onClick={refetchPacks}
                  className={cn(
                    'mt-4 min-h-[44px] px-4 rounded-xl text-sm font-black transition-all active:scale-95',
                    athina ? 'bg-white/30 text-white hover:bg-white/40' : 'bg-forest text-lime hover:bg-forest-light'
                  )}
                >
                  Prøv igjen
                </button>
              </div>
            ) : (
              <>
                <PackGrid
                  packs={allPacks}
                  selectedIds={selectedIds}
                  onToggle={togglePack}
                  cardCounts={enrichedCounts}
                  playerCount={state.players.length}
                />
              </>
            )}
        </>

        {/* Spacer for sticky button */}
        <div className="h-4" />
      </div>

      {/* Sticky button */}
      <div className="sticky bottom-0 p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm transition-colors duration-700" style={{ backgroundColor: athina ? 'rgba(233,30,140,0.55)' : 'rgba(168,230,61,0.8)' }}>
        <div className="max-w-lg mx-auto">
          {startError && (
            <p
              className="mb-2 text-sm font-semibold text-center rounded-xl px-4 py-2"
              style={{
                backgroundColor: athina ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.75)',
                color: athina ? '#fff' : '#991b1b',
              }}
            >
              {startError}
            </p>
          )}
          <button
              onClick={handleStart}
              disabled={!canStart}
              className={cn(
                'w-full min-h-[56px] rounded-2xl font-black text-lg flex items-center justify-center gap-2 transition-all active:scale-95',
                canStart
                  ? athina ? 'bg-white/30 text-white shadow-lg hover:bg-white/40 backdrop-blur-sm' : 'bg-forest text-lime shadow-lg hover:bg-forest-light'
                  : athina ? 'bg-white/10 text-white/30 cursor-not-allowed' : 'bg-forest/20 text-forest/40 cursor-not-allowed'
              )}
            >
              {cardsLoading ? (
                <div className="w-5 h-5 border-2 border-lime/40 border-t-lime rounded-full animate-spin" />
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  {selectedCount === 0
                    ? 'Velg en pakke'
                    : `Start med ${selectedCount} pakke${selectedCount !== 1 ? 'r' : ''}`}
                </>
              )}
            </button>
        </div>
      </div>
    </div>
  )
}
