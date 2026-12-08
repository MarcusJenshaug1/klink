import type { Card } from '@/types/game'

const DEFAULT_SIPS = 2

export function getCardSips(card: Pick<Card, 'slurker'>): number {
  return card.slurker ?? DEFAULT_SIPS
}

export const CHUG_THRESHOLD = 16

/**
 * Format a sip count for display.
 * >= 16 sips → "CHUG!" (chug the drink)
 */
export function formatSips(n: number): string {
  if (n >= CHUG_THRESHOLD) return 'CHUG!'
  return `${n} ${n === 1 ? 'slurk' : 'slurker'}`
}

export function isChugging(n: number): boolean {
  return n >= CHUG_THRESHOLD
}

/**
 * Replace {sips} placeholder in card text.
 * Handles "{sips} slurker", "{sips} slurk" and bare "{sips}".
 * When chugging, strips the trailing sip word.
 */
export function replaceSips(text: string, sips: number): string {
  if (sips >= CHUG_THRESHOLD) {
    // Replace "{sips} slurker" / "{sips} slurk" → "CHUG!"
    return text
      .replace(/\{sips\}\s+slurker/g, 'CHUG!')
      .replace(/\{sips\}\s+slurk\b/g, 'CHUG!')
      .replace(/\{sips\}/g, 'CHUG!')
  }
  return text.replace(/\{sips\}/g, String(sips))
}
