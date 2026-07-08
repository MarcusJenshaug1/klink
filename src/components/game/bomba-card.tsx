'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { Droplets, ArrowRight } from 'lucide-react'
import { colorWithAlpha, getCardTypeMeta } from '@/lib/game/card-types'
import { interpolateToSegments } from '@/lib/game/interpolate'
import { getSips, formatSips, replaceSips } from '@/lib/game/sips'
import { useAthina } from '@/context/athina-context'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'
import type { Card, Pack, Intensitet, Korttype } from '@/types/game'

interface BombaCardProps {
  card: Card
  pack: Pack
  players: string[]
  intensitet: Intensitet
  korttyper: Korttype[]
  onNext: () => void
}

function seedIndex(id: string, len: number): number {
  const hash = id.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  return Math.abs(hash) % len
}

export function BombaCard({ card, pack, players, intensitet, korttyper, onNext }: BombaCardProps) {
  const { isActive: athina } = useAthina()
  const reducedMotion = useReducedMotion()
  const meta = getCardTypeMeta(card.type, korttyper)

  const sips = useMemo(() => {
    const override =
      intensitet === 'lett' ? card.slurker_lett
      : intensitet === 'medium' ? card.slurker_medium
      : card.slurker_borst
    if (override != null) return override
    return getSips(intensitet)
  }, [card.slurker_borst, card.slurker_lett, card.slurker_medium, intensitet])

  const segments = useMemo(() => {
    const raw = interpolateToSegments(card.innhold, players)
    return raw.map(seg =>
      seg.type === 'text' ? { ...seg, text: replaceSips(seg.text, sips) } : seg
    )
  }, [card.innhold, players, sips])

  const hasPlayers = players.length > 0
  const startIdx = hasPlayers ? seedIndex(card.id, players.length) : 0

  type Phase = 'ready' | 'counting' | 'exploded'
  const [phase, setPhase] = useState<Phase>('ready')
  const [holderIdx, setHolderIdx] = useState(startIdx)

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rafRef = useRef<number | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const startTimeRef = useRef(0)
  const delayRef = useRef(0)
  const bombRef = useRef<HTMLDivElement | null>(null)
  const glowRef = useRef<HTMLDivElement | null>(null)

  // --- Lyd (Web Audio, ingen fil nødvendig) ---
  const ensureAudio = (): AudioContext | null => {
    try {
      if (!audioCtxRef.current) {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Ctx) return null
        audioCtxRef.current = new Ctx()
      }
      if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume().catch(() => {})
      return audioCtxRef.current
    } catch {
      return null
    }
  }

  const playTick = (tension: number) => {
    const ctx = audioCtxRef.current
    if (!ctx || ctx.state !== 'running') return
    try {
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(720 + tension * 620, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.12 + tension * 0.1, now + 0.005)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.06)
    } catch {}
  }

  const playBoom = () => {
    const ctx = ensureAudio()
    if (!ctx) return
    try {
      const now = ctx.currentTime
      // Støy-smell
      const dur = 0.7
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2)
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 1100
      const ng = ctx.createGain()
      ng.gain.value = 0.45
      noise.connect(lp)
      lp.connect(ng)
      ng.connect(ctx.destination)
      // Dyp «thump»
      const osc = ctx.createOscillator()
      const og = ctx.createGain()
      osc.frequency.setValueAtTime(140, now)
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.5)
      og.gain.setValueAtTime(0.55, now)
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.6)
      osc.connect(og)
      og.connect(ctx.destination)
      noise.start(now)
      osc.start(now)
      osc.stop(now + 0.6)
    } catch {}
  }

  const vibrate = (pattern: number | number[]) => {
    if (reducedMotion) return
    try { if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(pattern) } catch {}
  }

  const stopLoops = () => {
    if (rafRef.current != null) { cancelAnimationFrame(rafRef.current); rafRef.current = null }
    if (tickTimeoutRef.current) { clearTimeout(tickTimeoutRef.current); tickTimeoutRef.current = null }
  }

  // Reset når kortet endres + rydd opp ved unmount
  useEffect(() => {
    setPhase('ready')
    setHolderIdx(hasPlayers ? seedIndex(card.id, players.length) : 0)
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      stopLoops()
    }
  }, [card.id, hasPlayers, players.length])

  const tension = () => Math.min(1, (performance.now() - startTimeRef.current) / delayRef.current)

  // rAF gir en høyoppløselig tidsstempel (samme tidsakse som performance.now())
  const animate = (now: number) => {
    const t = Math.min(1, (now - startTimeRef.current) / delayRef.current)
    if (bombRef.current) {
      const freq = 1.6 + t * 10          // Hz – raskere mot slutten
      const ph = (now / 1000) * freq * Math.PI * 2
      const scale = 1 + (0.03 + t * 0.12) * (0.5 + 0.5 * Math.sin(ph))
      const rot = (1 + t * 9) * Math.sin(ph * 1.25)
      bombRef.current.style.transform = `scale(${scale.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`
    }
    if (glowRef.current) {
      const ph = (now / 1000) * (2 + t * 10) * Math.PI * 2
      glowRef.current.style.opacity = (0.1 + t * 0.5 * (0.5 + 0.5 * Math.sin(ph))).toFixed(3)
    }
    rafRef.current = requestAnimationFrame(animate)
  }

  const scheduleTick = () => {
    const t = tension()
    playTick(t)
    const interval = Math.max(110, 640 - t * 520) // 640ms → 120ms
    tickTimeoutRef.current = setTimeout(scheduleTick, interval)
  }

  const explode = () => {
    stopLoops()
    if (bombRef.current) bombRef.current.style.transform = ''
    playBoom()
    vibrate([140, 70, 260])
    setPhase('exploded')
  }

  const startBomb = () => {
    if (!hasPlayers) return
    const delay = Math.floor(Math.random() * 30_000) + 15_000 // skjult: 15–45 sek
    delayRef.current = delay
    startTimeRef.current = performance.now()
    ensureAudio()
    vibrate(30)
    setPhase('counting')
    timeoutRef.current = setTimeout(explode, delay)
    scheduleTick()
    if (!reducedMotion) rafRef.current = requestAnimationFrame(animate)
  }

  const pass = () => {
    if (!hasPlayers || phase !== 'counting') return
    vibrate(22)
    playTick(tension())
    setHolderIdx(i => (i + 1) % players.length)
  }

  const exploded = phase === 'exploded'

  const holder = hasPlayers ? players[holderIdx] : null
  const nextRecipient = hasPlayers ? players[(holderIdx + 1) % players.length] : null
  const startName = hasPlayers ? players[startIdx] : null
  const accent = athina ? '#FF1493' : meta.farge ?? pack.farge
  const primaryActionClass = cn(
    'w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 font-black text-base shadow-lg transition-all hover:opacity-95 active:scale-[0.98] landscape:py-2.5 landscape:text-sm',
    athina ? 'bg-white/30 text-white' : 'bg-forest text-lime'
  )

  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center px-4 pt-[calc(env(safe-area-inset-top)_+_4.25rem)] pb-[calc(env(safe-area-inset-bottom)_+_6.75rem)] transition-colors duration-700 sm:px-5 landscape:px-10 landscape:pt-10 landscape:pb-14"
      style={{ backgroundColor: athina ? 'transparent' : pack.farge }}
    >
      <div className="flex min-h-0 w-full max-w-sm flex-col items-center gap-3 md:max-w-xl md:gap-5 lg:max-w-2xl xl:max-w-3xl landscape:max-w-3xl landscape:gap-2 lg:landscape:max-w-4xl">

        {/* Category badge */}
        <div className="flex justify-center">
          <div
            className={cn(
              'inline-flex max-w-[calc(100vw_-_2rem)] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-black uppercase tracking-widest text-white shadow-sm backdrop-blur-sm sm:max-w-sm',
              athina ? 'border-white/30 bg-white/18' : 'border-white/20'
            )}
            style={athina ? undefined : { backgroundColor: accent }}
          >
            <meta.icon className="w-3.5 h-3.5" />
            <span className="truncate">{card.tittel || meta.label}</span>
          </div>
        </div>

        {/* Main card */}
        <div
          className={cn(
            'relative flex max-h-[calc(100dvh-13.5rem)] w-full flex-col gap-5 overflow-hidden rounded-3xl border p-6 shadow-2xl backdrop-blur-md sm:p-7 md:gap-7 md:p-10 landscape:max-h-[calc(100dvh-6rem)] landscape:gap-3 landscape:rounded-2xl landscape:p-4',
            athina ? 'border-white/30 bg-white/18' : 'border-white/25 bg-white/18'
          )}
          style={{
            boxShadow: exploded
              ? '0 0 0 3px rgba(220,38,38,0.7), 0 24px 45px rgba(0,0,0,0.24)'
              : athina
                ? '0 0 0 2px rgba(255,215,0,0.35), 0 24px 45px rgba(0,0,0,0.16)'
                : '0 24px 45px rgba(0,0,0,0.16)',
          }}
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5" style={{ backgroundColor: exploded ? '#dc2626' : accent }} />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-28"
            style={{ background: `linear-gradient(180deg, ${colorWithAlpha(exploded ? '#dc2626' : accent, 0.24, 'rgba(255,255,255,0.14)')}, transparent)` }}
          />
          {/* Rød puls-glød mens bomba tikker (akselererer mot smell) */}
          {phase === 'counting' && (
            <div ref={glowRef} className="pointer-events-none absolute inset-0 bg-[#dc2626]" style={{ opacity: 0.1 }} />
          )}
          {athina && <div className="pointer-events-none absolute inset-0 bg-[#FF1493]/30" />}

          {/* I landscape: 2-kolonne grid (emoji venstre, info+CTA høyre). I portrait: stacked. */}
          <div className="relative z-10 flex flex-col items-center gap-5 md:gap-7 landscape:flex-row landscape:items-center landscape:gap-5">

            {phase === 'ready' ? (
              <>
                {/* Venstre i landscape: bomb */}
                <div className="flex flex-col items-center gap-3 landscape:shrink-0 landscape:basis-1/3">
                  <div className="text-7xl landscape:text-6xl select-none">
                    💣
                  </div>
                </div>

                {/* Høyre i landscape: instruks + start-CTA */}
                <div className="flex w-full flex-col items-center gap-3 landscape:flex-1 landscape:items-stretch landscape:gap-2 landscape:min-w-0">
                  <p className="text-center text-xl font-black text-white landscape:text-left landscape:text-lg">
                    Bomba starter hos:
                  </p>
                  {startName && (
                    <span
                      className={cn(
                        'rounded-full px-6 py-2 text-2xl font-black landscape:text-xl landscape:py-1.5',
                        athina ? 'bg-white text-[#FF1493]' : 'bg-white text-forest'
                      )}
                    >
                      {startName}
                    </span>
                  )}
                  <p className="text-center text-sm text-white/80 leading-snug landscape:text-xs landscape:text-left">
                    Gi mobilen til {startName ?? 'første spiller'} og trykk Start. Skjermen viser hvem hen skal gi bomba videre til. Den som holder mobilen når det smeller, drikker {formatSips(sips)}.
                  </p>
                  {card.innhold && (
                    <p className="break-words text-center text-sm font-semibold leading-snug text-white/85 [overflow-wrap:anywhere] landscape:text-left">
                      {segments.map((seg, i) =>
                        seg.type === 'player' ? (
                          <mark key={i} className={cn(
                            'mx-0.5 inline-block rounded-full px-2 py-0.5 align-baseline font-black not-italic',
                            athina ? 'bg-white text-[#FF1493]' : 'bg-white/30 text-white'
                          )}>
                            {seg.name}
                          </mark>
                        ) : <span key={i}>{seg.text}</span>
                      )}
                    </p>
                  )}
                  <button
                    onClick={startBomb}
                    disabled={!hasPlayers}
                    className={cn(
                      'w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-black shadow-lg transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-50 landscape:py-2.5',
                      athina ? 'bg-white/30 text-white' : 'bg-forest text-lime'
                    )}
                  >
                    Start bomba 💣
                  </button>
                </div>
              </>
            ) : phase === 'counting' ? (
              <>
                {/* Venstre kolonne i landscape: emoji + status */}
                <div className="flex flex-col items-center gap-3 landscape:shrink-0 landscape:basis-1/3">
                  <div ref={bombRef} className="text-7xl landscape:text-6xl select-none will-change-transform">
                    💣
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-red-500/30 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-300 animate-pulse" />
                    Bombe aktiv
                  </span>
                </div>

                {/* Høyre kolonne i landscape: gi-til + CTA */}
                <div className="flex w-full flex-col items-center gap-4 landscape:flex-1 landscape:items-stretch landscape:gap-2 landscape:min-w-0">
                  <div className="flex flex-col items-center gap-2 landscape:items-start">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white/70">
                      <ArrowRight className="h-3.5 w-3.5" />
                      Gi bomba videre til
                    </p>
                    {nextRecipient && (
                      <span
                        className="rounded-full px-6 py-2.5 text-3xl font-black text-white landscape:text-2xl landscape:py-1.5"
                        style={{ backgroundColor: colorWithAlpha(accent, 0.4, 'rgba(255,255,255,0.22)') }}
                      >
                        {nextRecipient}
                      </span>
                    )}
                  </div>

                  <p className="text-center text-sm text-white/80 leading-snug landscape:text-left landscape:text-xs">
                    {nextRecipient} tar imot bomba og trykker <span className="font-black text-white">Neste</span> for å se hvem hen skal gi videre til.
                  </p>

                  {card.innhold && (
                    <p className="break-words text-center text-sm font-semibold leading-snug text-white/85 [overflow-wrap:anywhere] landscape:text-sm landscape:text-left">
                      {segments.map((seg, i) =>
                        seg.type === 'player' ? (
                          <mark key={i} className={cn(
                            'mx-0.5 inline-block rounded-full px-2.5 py-0.5 align-baseline font-black not-italic',
                            athina ? 'bg-white text-[#FF1493]' : 'bg-white/30 text-white'
                          )}>
                            {seg.name}
                          </mark>
                        ) : <span key={i}>{seg.text}</span>
                      )}
                    </p>
                  )}

                  <button
                    onClick={pass}
                    className={cn(
                      'w-full flex items-center justify-center gap-2 rounded-2xl py-4 text-lg font-black shadow-lg transition-all hover:opacity-95 active:scale-[0.98] landscape:py-2.5 landscape:text-base',
                      athina ? 'bg-white/30 text-white' : 'bg-forest text-lime'
                    )}
                  >
                    Neste <ArrowRight className="h-5 w-5" />
                  </button>
                </div>
              </>
            ) : (
              /* Exploded */
              <>
                <div className="flex flex-col items-center gap-3 landscape:flex-row landscape:gap-5 landscape:w-full">
                  <div className="text-7xl landscape:text-6xl select-none">💥</div>
                  <div className="flex flex-col items-center gap-2 landscape:items-start landscape:flex-1">
                    <p className="text-center text-2xl font-black text-white landscape:text-left">BOOM!</p>
                    {holder && (
                      <>
                        <span className={cn(
                          'rounded-full px-6 py-2.5 text-2xl font-black landscape:text-xl landscape:py-1.5',
                          athina ? 'bg-white text-[#FF1493]' : 'bg-white text-forest'
                        )}>
                          {holder}
                        </span>
                        <p className="text-center text-sm font-semibold text-white/80 landscape:text-left">
                          satt med bomba da den smalt
                        </p>
                        <p className="flex items-center gap-2 text-xl font-black text-white">
                          <Droplets className="h-5 w-5" />
                          {formatSips(sips)}
                        </p>
                      </>
                    )}
                    <button onClick={onNext} className={cn(primaryActionClass, 'landscape:w-auto landscape:px-6')}>
                      Neste kort →
                    </button>
                  </div>
                </div>
              </>
            )}

          </div>
        </div>

        {!exploded && (
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-black/20 px-4 py-1.5 text-sm font-bold text-white/75 shadow-sm backdrop-blur-sm">
            <Droplets className="h-4 w-4 shrink-0" />
            {formatSips(sips)}
          </span>
        )}
      </div>
    </div>
  )
}
