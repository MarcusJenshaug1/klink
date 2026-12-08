'use client'

import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useDialogA11y } from '@/hooks/use-dialog-a11y'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  /** Vis tittelen visuelt. Uten den brukes title bare for skjermlesere. */
  showTitle?: boolean
  aside?: ReactNode
  children: ReactNode
  className?: string
}

/** Ark nederst i stående modus, sidepanel fra høyre i liggende. */
export function Sheet({ open, onClose, title, showTitle = true, aside, children, className }: SheetProps) {
  const titleId = useId()
  const ref = useDialogA11y(open, onClose)
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-fade-in bg-[rgba(8,12,8,0.6)] landscape:bg-[rgba(8,12,8,0.4)]" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'k-sheet absolute flex flex-col overflow-y-auto outline-none',
          'inset-x-0 bottom-0 max-h-[88dvh] animate-slide-up rounded-t-[30px] px-[18px] pt-2.5 pb-[max(1.75rem,env(safe-area-inset-bottom))]',
          'landscape:inset-y-0 landscape:right-0 landscape:left-auto landscape:max-h-none landscape:w-[min(380px,60vw)] landscape:rounded-l-[30px] landscape:rounded-tr-none landscape:pt-4 landscape:pr-[max(1.25rem,env(safe-area-inset-right))]',
          className
        )}
      >
        <div aria-hidden className="mx-auto mb-4 h-[5px] w-10 shrink-0 rounded-full bg-current opacity-30 landscape:hidden" />
        <div className={cn('mb-3 flex items-baseline justify-between gap-3', !showTitle && 'sr-only')}>
          <h2 id={titleId} className="text-[30px] font-extrabold leading-none tracking-[-0.03em] landscape:text-[24px]">
            {title}
          </h2>
          {aside && <div className="text-[13.5px] font-bold">{aside}</div>}
        </div>
        {children}
      </div>
    </div>
  )
}
