'use client'

import { useState } from 'react'
import { Check, Info, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { readableChipColors } from '@/lib/contrast'
import { useAthina } from '@/context/athina-context'
import { DROYHET_META } from '@/lib/game/droyhet'
import { PackInfoModal } from './pack-info-modal'
import type { Droyhet, Pack } from '@/types/game'

interface PackCardProps {
  pack: Pack
  selected: boolean
  onToggle: () => void
  cardCount?: number
  blocked?: boolean
  selectedDroyhet?: Droyhet
  playerCount?: number
}

export function PackCard({ pack, selected, onToggle, cardCount, blocked, playerCount }: PackCardProps) {
  const { isActive: athina } = useAthina()
  const [infoOpen, setInfoOpen] = useState(false)
  const requiredLabel = blocked && pack.droyhet ? DROYHET_META[pack.droyhet].label : null

  // Pakkefargene kan være lyse (lime, oransje, gul). Hvit tekst forsvant på dem,
  // så blekket velges ut fra faktisk kontrast — fargen på flisen beholdes.
  const { backgroundColor, color: ink } = athina
    ? { backgroundColor: '#8E0A50', color: '#FFFFFF' }
    : readableChipColors(pack.farge, 4.5)

  return (
    <>
      <div
        className={cn(
          'relative w-full rounded-2xl p-4 text-left transition-all duration-200 overflow-hidden',
          'min-h-[118px] flex flex-col justify-between',
          blocked
            ? 'opacity-55 grayscale-[40%]'
            : selected
              ? 'shadow-xl scale-[1.02]'
              : 'shadow-md opacity-90 hover:opacity-100',
        )}
        style={{
          backgroundColor,
          color: ink,
          // Kantlinje så flisen skiller seg fra bakgrunnen når fargene ligner
          boxShadow: selected
            ? `inset 0 0 0 3px ${ink}`
            : `inset 0 0 0 1.5px ${ink === '#FFFFFF' ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.22)'}`,
        }}
      >
        {/* Full-card tap to toggle */}
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={selected}
          aria-label={
            blocked
              ? `${pack.navn} — krever ${requiredLabel} drøyhet, trykk for å aktivere`
              : `${selected ? 'Fjern' : 'Velg'} ${pack.navn}`
          }
          className="absolute inset-0 rounded-2xl active:scale-[0.98] transition-transform"
        />
        {athina && <div className="absolute inset-0 bg-[#FF1493]/30 pointer-events-none" />}

        <div className="relative z-10 pointer-events-none flex min-h-[86px] flex-col justify-between">

          {/* Top row: name + selection indicator */}
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-black text-base sm:text-lg leading-tight flex-1">{pack.navn}</h3>
            {blocked ? (
              <div
                className="mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'currentColor', opacity: 0.25 }}
                aria-hidden
              >
                <Lock className="w-3 h-3" style={{ color: backgroundColor }} />
              </div>
            ) : (
              <div
                className={cn(
                  'mt-0.5 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 shrink-0',
                  selected ? 'shadow-sm scale-100' : 'border-2 scale-90',
                )}
                style={selected ? { backgroundColor: ink } : { borderColor: ink, opacity: 0.55 }}
              >
                <Check
                  className={cn('w-3.5 h-3.5 transition-opacity duration-150', selected ? 'opacity-100' : 'opacity-0')}
                  style={{ color: backgroundColor }}
                  strokeWidth={3}
                />
              </div>
            )}
          </div>

          {/* Bottom row: description + info button + card count */}
          <div className="flex items-end justify-between gap-2 mt-2">
            {blocked && requiredLabel ? (
              <p className="text-xs sm:text-sm leading-snug flex-1 font-semibold opacity-95">
                Krever «{requiredLabel}»
              </p>
            ) : pack.beskrivelse ? (
              <p className="text-xs sm:text-sm leading-snug line-clamp-2 flex-1 font-medium opacity-90">
                {pack.beskrivelse}
              </p>
            ) : (
              <span className="flex-1" />
            )}

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                aria-label={`Info om ${pack.navn}`}
                className="pointer-events-auto -mb-1 -mr-1 w-10 h-10 flex items-center justify-center rounded-full transition hover:bg-black/10 active:bg-black/15"
              >
                <Info className="w-4 h-4 opacity-85" />
              </button>
              {cardCount !== undefined && (
                <span className="text-xs font-bold tabular-nums opacity-90">
                  {cardCount} kort
                </span>
              )}
            </div>
          </div>

        </div>
      </div>

      {infoOpen && (
        <PackInfoModal
          pack={pack}
          cardCount={cardCount}
          playerCount={playerCount}
          onClose={() => setInfoOpen(false)}
        />
      )}
    </>
  )
}
