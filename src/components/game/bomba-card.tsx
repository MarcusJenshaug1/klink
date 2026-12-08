'use client'

import { useState, useEffect, useRef } from 'react'
import { ArrowRight, Bomb, Flame } from 'lucide-react'
import { getCardSips, formatSips } from '@/lib/game/sips'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { CardHint, CardLayout, CardText, Eyebrow, PlayerName, SipsPill, useCardSegments } from './card-parts'
import type { GameCardProps } from './game-card'

function seedIndex(id: string, len: number): number {
  const hash = id.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)
  return Math.abs(hash) % len
}

const bigName = 'text-[clamp(2.4rem,12vw,3.4rem)] leading-none font-extrabold tracking-[-0.04em] landscape:text-[clamp(1.9rem,11vh,3rem)]'

export function BombaCard({ card, players, playerPool, onNext }: GameCardProps) {
  const reducedMotion = useReducedMotion()
  const sips = getCardSips(card)
  const segments = useCardSegments(card.innhold, players, sips, playerPool) ?? []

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

  const action = exploded ? (
    <div className="flex flex-col items-center gap-1 text-center" role="status">
      <span className="mb-3 flex size-[clamp(5rem,26vw,7.25rem)] items-center justify-center rounded-full bg-on text-pc landscape:mb-2 landscape:size-[clamp(3.5rem,18vh,5rem)] [&_svg]:size-[46%]">
        <Flame />
      </span>
      <Eyebrow>Bomba smalt hos</Eyebrow>
      {holder && <p className={bigName}><PlayerName name={holder} /></p>}
      <SipsPill sips={sips} className="mt-3 landscape:mt-2" />
      <Button variant="on" block onClick={onNext} className="mt-4 landscape:mt-3">Neste kort</Button>
    </div>
  ) : (
    <div className="flex flex-col items-center gap-1 text-center">
      <div className="relative mb-4 landscape:mb-2">
        {phase === 'counting' ? (
          <div ref={glowRef} aria-hidden className="absolute -inset-3.5 rounded-full bg-on/40 landscape:-inset-2" style={{ opacity: 0.1 }} />
        ) : (
          <div aria-hidden className="absolute -inset-3.5 rounded-full bg-on/7 landscape:-inset-2" />
        )}
        <div
          ref={bombRef}
          className={cn(
            'relative flex size-[clamp(5rem,26vw,7.25rem)] items-center justify-center rounded-full bg-on/14 landscape:size-[clamp(3.5rem,18vh,5rem)] [&_svg]:size-[46%]',
            phase === 'counting' && 'will-change-transform'
          )}
        >
          <Bomb aria-hidden />
        </div>
      </div>
      <Eyebrow>{phase === 'ready' ? 'Bomba starter hos' : 'Bomba er hos'}</Eyebrow>
      {holder && <p className={cn(bigName, 'max-w-full break-words')}>{holder}</p>}
      {phase === 'ready' ? (
        <Button variant="on" block onClick={startBomb} disabled={!hasPlayers} className="mt-4 landscape:mt-3">
          <Bomb />
          Start bomba
        </Button>
      ) : (
        <Button variant="on" block onClick={pass} className="mt-4 landscape:mt-3">
          <span className="truncate">Gi til {nextRecipient}</span>
          <ArrowRight />
        </Button>
      )}
    </div>
  )

  return (
    <CardLayout action={action}>
      {card.innhold && <CardText segments={segments} size="text-[clamp(1.4rem,6.2vw,2.1rem)] landscape:text-[clamp(1.4rem,7vh,2.6rem)]" />}
      {!exploded && (
        <CardHint icon={<Bomb />}>Bomba smeller når som helst. Den som holder den da, drikker {formatSips(sips)}.</CardHint>
      )}
    </CardLayout>
  )
}
