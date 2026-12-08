'use client'

import { useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Card, Korttype } from '@/types/game'

export function useCards() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchCards = useCallback(async (packIds: string[]): Promise<Card[]> => {
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const pageSize = 1000
    const all: Card[] = []
    for (let from = 0; ; from += pageSize) {
      const { data, error: err } = await supabase
        .from('kort')
        .select('id, spillpakke_id, type, tittel, innhold, utfordring, timer_sekunder, timer_synlig, timer_auto_start, timer_forsinkelse, aktiv, min_spillere, slurker, kjonn, vekt, paastander')
        .in('spillpakke_id', packIds)
        .eq('aktiv', true)
        .order('id')
        .range(from, from + pageSize - 1)

      if (err) {
        setLoading(false)
        setError(err.message)
        throw err
      }
      all.push(...(data ?? []))
      if (!data || data.length < pageSize) break
    }

    setLoading(false)
    return all
  }, [])

  const fetchKorttyper = useCallback(async (): Promise<Korttype[]> => {
    const supabase = createClient()
    const { data, error: err } = await supabase
      .from('korttyper')
      .select('id, label, icon_name, farge, beskrivelse')
      .order('opprettet_at', { ascending: true })
    if (err) {
      setError(err.message)
      throw err
    }
    return (data as Korttype[]) ?? []
  }, [])

  return { fetchCards, fetchKorttyper, loading, error }
}
