'use client'

import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'ghost' | 'on' | 'on-soft'
type Size = 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  block?: boolean
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-btn text-btn-fg',
  ghost: 'bg-tint text-fg',
  on: 'bg-on text-pc shadow-[0_10px_24px_-8px_rgba(0,0,0,0.4)]',
  'on-soft': 'bg-on/15 text-on',
}

const SIZES: Record<Size, string> = {
  md: 'min-h-12 px-5 text-base rounded-2xl gap-2',
  lg: 'min-h-14 px-6 text-[17px] rounded-[18px] gap-2',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'lg', block = false, className, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex select-none items-center justify-center font-extrabold tracking-[-0.01em] transition-transform active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className
      )}
      {...props}
    />
  )
})
