'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAthina } from '@/context/athina-context'
import { useAdminRole } from '@/hooks/use-admin-role'
import { cn } from '@/lib/utils'

const LONG_PRESS_MS = 1500

export function Logo({ className, size = 'lg' }: { className?: string; size?: 'sm' | 'lg' }) {
  const [mounted, setMounted] = useState(false)
  const { tap, toast } = useAthina()
  const { rolle } = useAdminRole()
  const router = useRouter()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const firedRef = useRef(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const onPointerDown = () => {
    firedRef.current = false
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      firedRef.current = true
      try { if (navigator.vibrate) navigator.vibrate(25) } catch {}
      router.push(rolle ? '/admin' : '/admin/logg-inn')
    }, LONG_PRESS_MS)
  }

  const cancelLongPress = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const handleClick = () => {
    // Ikke tell tap mot Athina når long-press nettopp fyrte
    if (firedRef.current) {
      firedRef.current = false
      return
    }
    tap()
  }

  return (
    <div className={className}>
      <button
        type="button"
        aria-label="Klink"
        onClick={handleClick}
        onPointerDown={onPointerDown}
        onPointerUp={cancelLongPress}
        onPointerLeave={cancelLongPress}
        onPointerCancel={cancelLongPress}
        className="touch-manipulation select-none border-0 bg-transparent p-0"
      >
        <h1
          className={cn(
            'font-display font-black leading-[0.88] tracking-[-0.04em] text-fg',
            size === 'lg' ? 'text-[clamp(5rem,26vw,7.5rem)] max-lg:landscape:text-[clamp(4rem,10vw,6.5rem)] lg:text-[clamp(7rem,11vw,10rem)]' : 'text-[40px]'
          )}
        >
          Kl
          <span className="relative inline-block">
            {'ı'}
            <span
              className="absolute rounded-full bg-current"
              style={{
                width: '0.135em',
                height: '0.135em',
                top: '0.08em',
                left: '50%',
                animation: mounted ? 'dot-drop 0.7s cubic-bezier(0.34,1.56,0.64,1) 0.25s both' : 'none',
                opacity: mounted ? undefined : 0,
              }}
            />
          </span>
          nk
        </h1>
      </button>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex animate-bounce-in justify-center" role="status">
          <div className="rounded-2xl bg-btn px-6 py-3 text-sm font-extrabold text-btn-fg shadow-xl">{toast}</div>
        </div>
      )}
    </div>
  )
}
