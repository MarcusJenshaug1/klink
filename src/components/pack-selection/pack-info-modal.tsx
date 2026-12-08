'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { interpolatePreview } from '@/lib/game/interpolate'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import type { Pack } from '@/types/game'

interface PackInfoSheetProps {
  pack: Pack
  cardCount?: number
  playerCount?: number
  onClose: () => void
}

const IS_CUSTOM = (id: string) => id === '__custom__'

export function PackInfoSheet({ pack, cardCount, onClose }: PackInfoSheetProps) {
  const [examples, setExamples] = useState<string[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (IS_CUSTOM(pack.id)) {
      setExamples([])
      return
    }
    let cancelled = false
    createClient()
      .from('kort')
      .select('innhold')
      .eq('spillpakke_id', pack.id)
      .eq('aktiv', true)
      .limit(50)
      .then(({ data, error }) => {
        if (cancelled) return
        if (error || !data) {
          setFailed(true)
          return
        }
        const picks = [...data]
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map((c: { innhold: string }) => interpolatePreview(c.innhold))
          .filter((t) => t.trim() !== '')
        setExamples(picks)
      })
    return () => { cancelled = true }
  }, [pack.id])

  return (
    <Sheet open onClose={onClose} title={pack.navn} aside={cardCount !== undefined ? `${cardCount} kort` : undefined}>
      {pack.beskrivelse && <p className="text-[15px] leading-snug font-medium">{pack.beskrivelse}</p>}

      {IS_CUSTOM(pack.id) && (
        <p className="mt-3 rounded-2xl bg-tint p-4 text-sm leading-snug font-medium">
          Kortene ble sendt inn av spillerne som skannet QR-koden før spillet startet.
        </p>
      )}

      {!IS_CUSTOM(pack.id) && (
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-extrabold tracking-[0.12em] uppercase">Eksempler</p>
          {examples === null && !failed && (
            <div className="space-y-2" aria-label="Laster eksempler">
              {[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-2xl bg-tint" />)}
            </div>
          )}
          {failed && <p className="text-sm font-semibold">Klarte ikke hente eksempler akkurat nå.</p>}
          {examples && examples.length > 0 && (
            <ul className="space-y-2">
              {examples.map((text, i) => (
                <li key={i} className="rounded-2xl bg-tint px-4 py-3 text-[15px] leading-snug font-semibold">«{text}»</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {pack.regler && (
        <div className="mt-4">
          <p className="mb-1.5 text-[11px] font-extrabold tracking-[0.12em] uppercase">Regler</p>
          <p className="text-sm leading-relaxed font-medium whitespace-pre-line">{pack.regler}</p>
        </div>
      )}

      <Button className="mt-5 shrink-0" block onClick={onClose}>Lukk</Button>
    </Sheet>
  )
}
