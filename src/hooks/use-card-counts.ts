'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'

interface CardMeta {
  spillpakke_id: string
  min_spillere: number | null
  innhold: string | null
  utfordring: string | null
}

function maxNumberedSlot(text: string | null): number {
  if (!text) return 0
  let max = 0
  const re = /\{spiller(\d+)\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    const n = parseInt(m[1])
    if (n > max) max = n
  }
  return max
}

export function useCardCounts(playerCount?: number) {
  const [cardMeta, setCardMeta] = useState<CardMeta[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    let cancelled = false

    async function loadAll() {
      const pageSize = 1000
      let from = 0
      const all: CardMeta[] = []

      while (!cancelled) {
        const { data, error } = await supabase
          .from('kort')
          .select('spillpakke_id, min_spillere, innhold, utfordring')
          .eq('aktiv', true)
          .range(from, from + pageSize - 1)

        if (error || !data) break
        all.push(...data)
        if (data.length < pageSize) break
        from += pageSize
      }

      if (!cancelled) {
        setCardMeta(all)
        setLoaded(true)
      }
    }

    loadAll()
    return () => { cancelled = true }
  }, [])

  const counts = useMemo(() => {
    const result: Record<string, number> = {}
    for (const card of cardMeta) {
      if (playerCount !== undefined) {
        const minReq = card.min_spillere ?? 2
        if (minReq > playerCount) continue
        const slotMax = Math.max(
          maxNumberedSlot(card.innhold),
          maxNumberedSlot(card.utfordring)
        )
        if (slotMax > playerCount) continue
      }
      result[card.spillpakke_id] = (result[card.spillpakke_id] ?? 0) + 1
    }
    return result
  }, [cardMeta, playerCount])

  return { counts, loaded }
}
