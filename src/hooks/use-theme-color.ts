'use client'

import { useEffect } from 'react'
import { useAthina } from '@/context/athina-context'

export const LIME = '#A8E63D'
export const ATHINA_BG = '#C2185B'

/**
 * Lar en side styre fargen Safari og iOS viser rundt innholdet (bak verktøylinjene,
 * ved overscroll og i statuslinjen). Setter --page-bg på <html> og theme-color.
 * AthinaProvider overskriver ikke dette så lenge en side har satt en farge.
 */
export function useThemeColor(color: string | null | undefined) {
  const { isActive: athina } = useAthina()

  useEffect(() => {
    const html = document.documentElement
    const meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null
    if (!color) return
    html.style.setProperty('--page-bg', color)
    meta?.setAttribute('content', athina ? ATHINA_BG : color)
    return () => {
      html.style.removeProperty('--page-bg')
      meta?.setAttribute('content', athina ? ATHINA_BG : LIME)
    }
  }, [color, athina])
}
