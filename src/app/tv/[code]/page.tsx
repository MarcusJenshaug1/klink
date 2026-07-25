'use client'

import { use, type CSSProperties } from 'react'
import { useTvReceive } from '@/hooks/use-tv-cast'
import { Trophy } from 'lucide-react'
import { useAthina } from '@/context/athina-context'
import { useCardTheme } from '@/hooks/use-card-theme'
import { cn } from '@/lib/utils'
import type { TvCardPayload } from '@/hooks/use-tv-cast'
import type { Segment } from '@/lib/game/interpolate'

function SegmentText({ segments, markStyle }: { segments: Segment[]; markStyle: CSSProperties }) {
  return (
    <>
      {segments.map((seg, i) =>
        seg.type === 'player' ? (
          <mark
            key={i}
            className="inline-block not-italic font-black px-3 py-0.5 rounded-full mx-1 text-[0.9em]"
            style={markStyle}
          >
            {seg.name}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </>
  )
}

function WaitingScreen({ code, connected, athina }: { code: string; connected: boolean; athina: boolean }) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-8 text-center transition-colors duration-700" style={{ backgroundColor: athina ? 'transparent' : '#A8E63D' }}>
      <p className={cn('font-display text-8xl font-black tracking-tight leading-none', athina ? 'text-white' : 'text-forest')}>
        Klink
      </p>
      <p className={cn('font-bold text-2xl mt-3', athina ? 'text-white/70' : 'text-forest/80')}>TV-modus</p>

      <div className={cn('mt-10 px-8 py-5 rounded-3xl', athina ? 'bg-white/18' : 'bg-forest/10')}>
        <p className={cn('text-sm font-bold uppercase tracking-widest mb-2', athina ? 'text-white/55' : 'text-forest/70')}>Kode</p>
        <p className={cn('font-black text-5xl tracking-[0.2em]', athina ? 'text-white' : 'text-forest')}>{code}</p>
      </div>

      <p className={cn('font-semibold mt-8 text-xl', athina ? 'text-white/70' : 'text-forest/80')}>
        {connected ? 'Venter på at spillet starter…' : 'Kobler til…'}
      </p>
    </div>
  )
}

function PlayingScreen({ payload, athina }: { payload: TvCardPayload; athina: boolean }) {
  const theme = useCardTheme(payload.packFarge)

  return (
    <div
      className="min-h-dvh flex flex-col p-8 lg:p-14 transition-colors duration-500"
      style={{ backgroundColor: athina ? 'transparent' : payload.packFarge }}
    >
      {/* Top bar */}
      <div className="flex justify-between items-center gap-4">
        <span
          className="rounded-full px-5 py-2 font-black text-xl uppercase tracking-widest"
          style={theme.pill}
        >
          {payload.packNavn}
        </span>
        <span
          className="rounded-full px-5 py-2 font-bold text-lg tabular-nums"
          style={theme.pill}
        >
          {payload.cardIndex} / {payload.total}
        </span>
      </div>

      {/* Card content — vertically centered */}
      <div className="flex-1 flex flex-col items-center justify-center py-10 max-w-5xl mx-auto w-full">
        <div
          className="w-full rounded-[2.5rem] border px-10 py-12 lg:px-14 lg:py-16 shadow-2xl backdrop-blur-md flex flex-col items-center gap-8 text-center"
          style={theme.surface}
        >
          <p
            className={cn(
              'text-4xl sm:text-5xl lg:text-6xl xl:text-7xl leading-tight',
              theme.questionClass
            )}
            style={theme.questionStyle}
          >
            <SegmentText segments={payload.segments} markStyle={theme.playerMark} />
          </p>

          {payload.utfordringSegments && (
            <div
              className="w-full max-w-3xl rounded-3xl border px-8 py-6 flex items-start gap-5"
              style={theme.innerPanel}
            >
              <Trophy className="w-7 h-7 text-white/90 shrink-0 mt-1" />
              <p className="text-white text-2xl lg:text-3xl font-semibold leading-snug text-left">
                <SegmentText segments={payload.utfordringSegments} markStyle={theme.playerMark} />
              </p>
            </div>
          )}

          {payload.custom_author && (
            <p className="text-white/85 text-lg font-medium">— {payload.custom_author}</p>
          )}
        </div>
      </div>

      {/* Bottom: player chips */}
      <div className="flex flex-wrap justify-center gap-3">
        {payload.players.map((p) => (
          <span
            key={p}
            className="px-5 py-2 rounded-full font-semibold text-lg"
            style={theme.pill}
          >
            {p}
          </span>
        ))}
      </div>
    </div>
  )
}

export default function TvPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params)
  const { payload, connected } = useTvReceive(code.toUpperCase())
  const { isActive: athina } = useAthina()

  if (!payload) {
    return <WaitingScreen code={code.toUpperCase()} connected={connected} athina={athina} />
  }

  return <PlayingScreen payload={payload} athina={athina} />
}
