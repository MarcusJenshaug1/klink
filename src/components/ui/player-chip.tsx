import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { playerColor } from '@/lib/ui/pack-colors'

export function Avatar({ name, index, className }: { name: string; index: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold text-white', className)}
      style={{ backgroundColor: playerColor(index) }}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

interface PlayerChipProps {
  name: string
  index: number
  onRemove?: () => void
  badge?: ReactNode
}

export function PlayerChip({ name, index, onRemove, badge }: PlayerChipProps) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-chip py-1 pr-1 pl-1 text-[15px] font-bold text-fg">
      <Avatar name={name} index={index} />
      <span className={cn('truncate', !onRemove && 'pr-2.5')}>{name}</span>
      {badge}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Fjern ${name}`}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-tint active:scale-90"
        >
          <X className="size-3.5" strokeWidth={2.6} />
        </button>
      )}
    </span>
  )
}
