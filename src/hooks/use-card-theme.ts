'use client'

import { useMemo, type CSSProperties } from 'react'
import { useAthina } from '@/context/athina-context'
import {
  darkenForWhiteText,
  hexToRgb,
  readableChipColors,
  readableGlass,
  rgbToCss,
  shade,
} from '@/lib/contrast'

/**
 * Felles «lesbarhets-tema» for alle spillkort.
 *
 * Kortene ligger oppå pakkefargen, som admin kan sette til hva som helst –
 * inkludert lyse farger som lime og oransje. Hvit tekst på en lys, lys flate
 * ble nesten uleselig, så her regnes flatene ut fra faktisk WCAG-kontrast:
 * glasset mørknes akkurat nok (i pakkefargens egen tone) til at teksten alltid
 * har god kontrast, uansett farge.
 */
export interface CardTheme {
  athina: boolean
  /** Hovedkortets glassflate. */
  surface: CSSProperties
  /** Aksentstripe øverst på kortet (dekor). */
  accentBar: string
  /** Svak glød under aksentstripen. */
  accentGlow: string
  /** Kategori-chip over kortet. */
  badge: CSSProperties
  /** Slurk-chip under kortet. */
  pill: CSSProperties
  /** Bokser inne i kortet (utfordring, resultat, nedtelling). */
  innerPanel: CSSProperties
  /** Markering av spillernavn i kortteksten. */
  playerMark: CSSProperties
  /** Klasser for selve spørsmålsteksten. */
  questionClass: string
  /** Skygge som løfter teksten fra flaten. */
  questionStyle: CSSProperties
  /** Primærknapp (CTA). */
  primaryActionClass: string
  /** Sekundærknapp. */
  secondaryActionClass: string
}

const ATHINA_ACCENT = '#FF1493'
const ATHINA_DEEP = '#B4005F'
/** Dyp bær-tone: mørk nok til at hvit tekst er lesbar også etter rosa-overlayet. */
const ATHINA_SURFACE = 'rgba(120, 6, 66, 0.86)'
const TEXT_SHADOW = '0 1px 3px rgba(0, 0, 0, 0.4)'

export function useCardTheme(packColor: string, accentColor?: string): CardTheme {
  const { isActive: athina } = useAthina()

  return useMemo(() => {
    const accent = athina ? ATHINA_ACCENT : accentColor || packColor

    if (athina) {
      return {
        athina: true,
        surface: {
          backgroundColor: ATHINA_SURFACE,
          borderColor: 'rgba(255, 255, 255, 0.38)',
          boxShadow: '0 0 0 2px rgba(255, 215, 0, 0.35), 0 24px 45px rgba(0, 0, 0, 0.28)',
        },
        accentBar: ATHINA_ACCENT,
        accentGlow: 'rgba(255, 20, 147, 0.22)',
        badge: {
          backgroundColor: 'rgba(142, 10, 80, 0.92)',
          borderColor: 'rgba(255, 255, 255, 0.4)',
          color: '#FFFFFF',
        },
        pill: {
          backgroundColor: 'rgba(120, 6, 66, 0.8)',
          color: '#FFFFFF',
        },
        innerPanel: {
          backgroundColor: 'rgba(0, 0, 0, 0.24)',
          borderColor: 'rgba(255, 255, 255, 0.28)',
        },
        playerMark: { backgroundColor: '#FFFFFF', color: ATHINA_DEEP },
        questionClass: 'game-question font-bold text-white',
        questionStyle: { textShadow: TEXT_SHADOW },
        primaryActionClass: 'game-action bg-white text-[#B4005F]',
        secondaryActionClass: 'game-action border border-white/50 bg-white/12 text-white',
      }
    }

    const packRgb = hexToRgb(packColor)
    const glass = readableGlass(packColor, { target: 7.5, minAlpha: 0.5 })

    return {
      athina: false,
      surface: {
        backgroundColor: glass,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        boxShadow: '0 24px 45px rgba(0, 0, 0, 0.28)',
      },
      accentBar: accent,
      accentGlow: 'rgba(255, 255, 255, 0.1)',
      badge: { ...readableChipColors(accent), borderColor: 'rgba(255, 255, 255, 0.35)' },
      pill: {
        backgroundColor: packRgb
          ? rgbToCss(shade(packRgb, 0.12), 0.72)
          : 'rgba(0, 0, 0, 0.55)',
        color: '#FFFFFF',
      },
      innerPanel: {
        backgroundColor: 'rgba(0, 0, 0, 0.26)',
        borderColor: 'rgba(255, 255, 255, 0.22)',
      },
      playerMark: { backgroundColor: '#FFFFFF', color: darkenForWhiteText(accent, 4.5) },
      questionClass: 'game-question font-bold text-white',
      questionStyle: { textShadow: TEXT_SHADOW },
      primaryActionClass: 'game-action bg-lime text-forest',
      secondaryActionClass: 'game-action border border-white/45 bg-white/10 text-white',
    }
  }, [athina, packColor, accentColor])
}
