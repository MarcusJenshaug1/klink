'use client'

import { useMemo, type ReactNode } from 'react'
import { Droplet } from 'lucide-react'
import { interpolateToSegments, type Segment } from '@/lib/game/interpolate'
import { isChugging, replaceSips } from '@/lib/game/sips'
import { cn } from '@/lib/utils'

/** Navn i teksten: invertert (tekstfargen som bakgrunn, pakkefargen som tekst). */
export function PlayerName({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn('inline-block max-w-full rounded-[0.22em] bg-on px-[0.2em] align-baseline leading-[1.08] text-pc [overflow-wrap:anywhere]', className)}>
      {name}
    </span>
  )
}

export function Segments({ segments }: { segments: Segment[] }) {
  return (
    <>
      {segments.map((seg, i) =>
        seg.type === 'player' ? <PlayerName key={i} name={seg.name} /> : <span key={i}>{seg.text}</span>
      )}
    </>
  )
}

export function useCardSegments(text: string | null | undefined, players: string[], sips: number, playerPool?: string[]) {
  return useMemo(() => {
    if (!text) return null
    return interpolateToSegments(text, players, playerPool).map((seg) =>
      seg.type === 'text' ? { ...seg, text: replaceSips(seg.text, sips) } : seg
    )
  }, [text, players, sips, playerPool])
}

function textLength(segments: Segment[]): number {
  return segments.reduce((n, s) => n + (s.type === 'text' ? s.text.length : s.name.length), 0)
}

/** Størrelse etter tekstlengde. Liggende skaleres etter høyden, så TV-en får stor tekst. */
export function cardTextSize(length: number): string {
  if (length < 70) return 'text-[clamp(1.9rem,8.6vw,3.6rem)] landscape:text-[clamp(1.75rem,8.2vh,4.4rem)]'
  if (length < 120) return 'text-[clamp(1.65rem,7.4vw,3rem)] landscape:text-[clamp(1.5rem,6.8vh,3.7rem)]'
  if (length < 180) return 'text-[clamp(1.4rem,6.3vw,2.5rem)] landscape:text-[clamp(1.3rem,5.7vh,3.1rem)]'
  return 'text-[clamp(1.2rem,5.3vw,2.1rem)] landscape:text-[clamp(1.1rem,4.8vh,2.6rem)]'
}

export function CardText({ segments, className, size }: { segments: Segment[]; className?: string; size?: string }) {
  return (
    <p
      className={cn(
        'leading-[1.06] font-extrabold tracking-[-0.025em] text-pretty break-words text-on [overflow-wrap:anywhere]',
        size ?? cardTextSize(textLength(segments)),
        className
      )}
    >
      <Segments segments={segments} />
    </p>
  )
}

export function SipsPill({ sips, className }: { sips: number; className?: string }) {
  const chug = isChugging(sips)
  return (
    <span
      className={cn(
        'inline-flex h-12 shrink-0 items-center gap-[7px] rounded-full bg-on/15 pr-[15px] pl-[13px] text-[15px] font-extrabold whitespace-nowrap text-on landscape:h-11',
        className
      )}
    >
      <span aria-hidden className="flex gap-px">
        {Array.from({ length: chug ? 1 : Math.min(Math.max(sips, 1), 4) }, (_, i) => (
          <Droplet key={i} className="size-[15px]" strokeWidth={2.6} />
        ))}
      </span>
      {chug ? 'Chug!' : `${sips} ${sips === 1 ? 'slurk' : 'slurker'}`}
    </span>
  )
}

/** Kort linje under teksten, for eksempel hvem som drikker. */
export function CardHint({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <p className="flex items-start gap-[7px] text-[15px] leading-[1.3] font-bold text-on landscape:text-[clamp(0.85rem,3.6vh,1.15rem)] [&_svg]:mt-[1px] [&_svg]:size-4 [&_svg]:shrink-0">
      {icon}
      <span>{children}</span>
    </p>
  )
}

/** Valgfri utfordring på kortet. */
export function ChallengeBox({ segments }: { segments: Segment[] }) {
  return (
    <div className="rounded-[18px] bg-on/12 px-4 py-3 text-[15px] leading-snug font-bold text-on landscape:text-[clamp(0.85rem,3.6vh,1.15rem)]">
      <Segments segments={segments} />
    </div>
  )
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-[11px] font-extrabold tracking-[0.12em] text-on uppercase', className)}>{children}</p>
}

/**
 * Innholdet i et kort. Stående: én kolonne. Liggende: tekst til venstre og handling til høyre
 * når `action` er satt, så TV-en viser begge deler.
 */
export function CardLayout({
  children,
  action,
  footer,
  className,
}: {
  children: ReactNode
  action?: ReactNode
  footer?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col gap-4 landscape:flex-row landscape:items-center landscape:gap-6', className)}>
      <div className="flex min-h-0 flex-col justify-center gap-4 landscape:flex-1 landscape:gap-3 portrait:flex-1">{children}</div>
      {action && (
        <div className="flex shrink-0 flex-col items-stretch justify-center gap-3 landscape:w-[min(16rem,34%)]">{action}</div>
      )}
      {footer}
    </div>
  )
}
