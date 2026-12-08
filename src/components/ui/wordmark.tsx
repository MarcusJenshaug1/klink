import { viewBox, WORDMARK } from '@/lib/brand/logo'
import { cn } from '@/lib/utils'

// Høyden følger font-size: 1em tilsvarer 1000 fontenheter, akkurat som når ordet settes med Playfair.
export function Wordmark({ className, animateDot = false }: { className?: string; animateDot?: boolean }) {
  const { d, dot, box } = WORDMARK
  return (
    <svg
      viewBox={viewBox(WORDMARK)}
      fill="currentColor"
      aria-hidden
      focusable="false"
      className={cn('inline-block w-auto shrink-0 overflow-visible', className)}
      style={{ height: `${box.h / 1000}em` }}
    >
      <path d={d} />
      <circle cx={dot.cx} cy={dot.cy} r={dot.r} className={animateDot ? 'wordmark-dot' : undefined} />
    </svg>
  )
}
