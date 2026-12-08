import type { CSSProperties } from 'react'

const WHITE = '#FFFFFF'
const INK = '#141A12'
const AA = 4.5
const MAX_DARKEN = 0.18

type Rgb = [number, number, number]

function parseHex(hex: string): Rgb | null {
  const raw = hex.trim().replace('#', '')
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb
}

function toHex(rgb: Rgb): string {
  return '#' + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase()
}

function luminance([r, g, b]: Rgb): number {
  const lin = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function contrastRatio(a: string, b: string): number {
  const ra = parseHex(a)
  const rb = parseHex(b)
  if (!ra || !rb) return 1
  const la = luminance(ra)
  const lb = luminance(rb)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

function darken(rgb: Rgb, amount: number): Rgb {
  return rgb.map((v) => v * (1 - amount)) as Rgb
}

export interface PackColors {
  /** Bakgrunnsfarge, eventuelt litt mørknet */
  pc: string
  /** Tekstfarge som består WCAG AA mot pc */
  on: string
}

const cache = new Map<string, PackColors>()

/**
 * Velger tekstfarge for en pakkefarge så teksten består AA (4,5:1):
 * hvit hvis den holder, ellers mørknes fargen med opptil 18 %, ellers mørk tekst.
 */
export function packColors(hex: string | null | undefined): PackColors {
  const key = hex ?? ''
  const hit = cache.get(key)
  if (hit) return hit

  const rgb = parseHex(key)
  let result: PackColors
  if (!rgb) {
    result = { pc: '#1A3A1A', on: WHITE }
  } else if (contrastRatio(WHITE, toHex(rgb)) >= AA) {
    result = { pc: toHex(rgb), on: WHITE }
  } else {
    result = { pc: toHex(rgb), on: INK }
    let found = false
    for (let step = 0.01; step <= MAX_DARKEN + 1e-9; step += 0.01) {
      const d = toHex(darken(rgb, step))
      if (contrastRatio(WHITE, d) >= AA) {
        result = { pc: d, on: WHITE }
        found = true
        break
      }
    }
    if (!found && contrastRatio(INK, toHex(rgb)) < AA) {
      for (let step = MAX_DARKEN; step <= 0.6; step += 0.01) {
        const d = toHex(darken(rgb, step))
        if (contrastRatio(WHITE, d) >= AA) {
          result = { pc: d, on: WHITE }
          break
        }
      }
    }
  }
  cache.set(key, result)
  return result
}

export function packStyle(hex: string | null | undefined): CSSProperties {
  const { pc, on } = packColors(hex)
  return { '--pc': pc, '--on': on } as CSSProperties
}

const PLAYER_COLORS = ['#C2410C', '#BE185D', '#4338CA', '#0F766E', '#7E22CE', '#B45309', '#1D4ED8', '#15803D']

export function playerColor(index: number): string {
  return PLAYER_COLORS[((index % PLAYER_COLORS.length) + PLAYER_COLORS.length) % PLAYER_COLORS.length]
}
