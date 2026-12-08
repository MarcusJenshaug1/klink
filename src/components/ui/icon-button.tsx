'use client'

import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  tone?: 'tint' | 'on'
  size?: 'md' | 'lg'
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, tone = 'tint', size = 'md', className, type = 'button', children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full transition-transform active:scale-90 disabled:pointer-events-none disabled:opacity-40',
        tone === 'tint' ? 'bg-tint text-fg' : 'bg-on/15 text-on',
        size === 'md' ? 'size-11 [&_svg]:size-5' : 'size-12 [&_svg]:size-[22px]',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
})
