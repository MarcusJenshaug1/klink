'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Card } from '@/types/game'

function generateCode(): string {
  // Unambiguous uppercase letters + digits (no 0/O, 1/I)
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

const MAX_NAME = 24
const MAX_PLAYERS = 30
const MAX_CARD_TEXT = 280
const MAX_CUSTOM_CARDS = 100

export function useHostRoom() {
  const [code] = useState<string>(() => generateCode())
  const [players, setPlayers] = useState<string[]>([])
  const [customCards, setCustomCards] = useState<Card[]>([])
  const [connected, setConnected] = useState(false)
  const channelRef = useRef<RealtimeChannel | null>(null)

  useEffect(() => {
    const supabase = createClient()
    const channel: RealtimeChannel = supabase
      .channel(`klink-${code}`)
      .on('broadcast', { event: 'join' }, ({ payload }: { payload: { name?: unknown } }) => {
        const name = typeof payload?.name === 'string' ? payload.name.trim().slice(0, MAX_NAME) : ''
        if (!name) return
        setPlayers((prev) => (prev.includes(name) || prev.length >= MAX_PLAYERS ? prev : [...prev, name]))
      })
      .on('broadcast', { event: 'card-submit' }, ({ payload }: { payload: Record<string, unknown> }) => {
        const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
        const id = str(payload?.id, 80)
        const innhold = str(payload?.innhold, MAX_CARD_TEXT)
        const tittel = str(payload?.tittel, 60)
        const author = str(payload?.author, MAX_NAME)
        if (!innhold || !id) return
        const card: Card = {
          id,
          spillpakke_id: '__custom__',
          type: 'egenkort',
          tittel: tittel || `${author || 'Anonym'}s kort`,
          innhold,
          custom_author: author || 'Anonym',
          min_spillere: 1,
          aktiv: true,
        }
        setCustomCards((prev) => prev.some((c) => c.id === id) || prev.length >= MAX_CUSTOM_CARDS ? prev : [...prev, card])
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ role: 'host' })
          setConnected(true)
        }
      })

    channelRef.current = channel
    return () => { supabase.removeChannel(channel) }
  }, [code])

  const removePlayer = useCallback((name: string) => {
    setPlayers((prev) => prev.filter((p) => p !== name))
  }, [])

  const addPlayer = useCallback((name: string) => {
    const trimmed = name.trim().slice(0, MAX_NAME)
    if (!trimmed) return
    setPlayers((prev) => (prev.includes(trimmed) || prev.length >= MAX_PLAYERS ? prev : [...prev, trimmed]))
  }, [])

  return { code, players, customCards, connected, removePlayer, addPlayer }
}

export function usePlayerJoin(code: string) {
  const [connected, setConnected] = useState(false)
  const [sent, setSent] = useState(false)
  const [hostFound, setHostFound] = useState(false)
  const [invalidCode, setInvalidCode] = useState(false)
  const channelRef = useRef<RealtimeChannel | null>(null)

  useEffect(() => {
    if (!code) return
    const supabase = createClient()
    const channel: RealtimeChannel = supabase
      .channel(`klink-${code}`)
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<{ role?: string }>()
        const hasHost = Object.values(state).flat().some((p) => p.role === 'host')
        if (hasHost) setHostFound(true)
      })
      .on('presence', { event: 'join' }, ({ newPresences }: { newPresences: { role?: string }[] }) => {
        if (newPresences.some((p) => p.role === 'host')) setHostFound(true)
      })
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED')
      })
    channelRef.current = channel
    return () => { supabase.removeChannel(channel) }
  }, [code])

  useEffect(() => {
    if (!connected || hostFound) return
    const timer = setTimeout(() => setInvalidCode(true), 2000)
    return () => clearTimeout(timer)
  }, [connected, hostFound])

  useEffect(() => {
    if (hostFound) setInvalidCode(false)
  }, [hostFound])

  const sendJoin = useCallback(async (name: string): Promise<boolean> => {
    const ch = channelRef.current
    if (!ch) return false
    const result = await ch.send({
      type: 'broadcast',
      event: 'join',
      payload: { name },
    })
    if (result === 'ok') setSent(true)
    return result === 'ok'
  }, [])

  const sendCard = useCallback(async (innhold: string, tittel: string, author: string): Promise<boolean> => {
    const ch = channelRef.current
    if (!ch) return false
    const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const result = await ch.send({
      type: 'broadcast',
      event: 'card-submit',
      payload: { id, innhold, tittel, author },
    })
    return result === 'ok'
  }, [])

  return { connected, sent, sendJoin, sendCard, hostFound, invalidCode }
}
