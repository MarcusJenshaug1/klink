/**
 * Kontrast-hjelpere (WCAG 2.1 relativ luminans).
 *
 * Brukes til å garantere at tekst på kortene er lesbar uansett hvilken farge
 * en spillpakke eller korttype har — også når admin legger inn en lys farge.
 */

export type Rgb = [number, number, number]

export const WHITE: Rgb = [255, 255, 255]

/** Mørk «blekk»-farge (forest) for tekst på lyse flater. */
export const INK = '#122612'
const INK_RGB: Rgb = [18, 38, 18]

const HEX3 = /^[0-9a-f]{3}$/i
const HEX6 = /^[0-9a-f]{6}$/i

export function hexToRgb(color: string | undefined | null): Rgb | null {
  if (!color) return null
  const raw = color.trim().replace(/^#/, '')
  const hex = HEX3.test(raw) ? raw.split('').map((ch) => `${ch}${ch}`).join('') : raw
  if (!HEX6.test(hex)) return null
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ]
}

export function rgbToCss([r, g, b]: Rgb, alpha?: number): string {
  const round = (n: number) => Math.round(Math.min(255, Math.max(0, n)))
  return alpha == null
    ? `rgb(${round(r)}, ${round(g)}, ${round(b)})`
    : `rgba(${round(r)}, ${round(g)}, ${round(b)}, ${Number(alpha.toFixed(3))})`
}

/** WCAG relativ luminans (0 = svart, 1 = hvit). */
export function relativeLuminance([r, g, b]: Rgb): number {
  const channel = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** WCAG kontrastforhold mellom to farger (1–21). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/** Kontrast mot hvit tekst. */
export function contrastWithWhite(rgb: Rgb): number {
  return contrastRatio(rgb, WHITE)
}

/** Alpha-blanding slik nettleseren gjør det (i sRGB). */
export function composite(fg: Rgb, bg: Rgb, alpha: number): Rgb {
  const a = Math.min(1, Math.max(0, alpha))
  return [
    fg[0] * a + bg[0] * (1 - a),
    fg[1] * a + bg[1] * (1 - a),
    fg[2] * a + bg[2] * (1 - a),
  ]
}

/** Multipliser mot svart — beholder fargetonen, senker lysheten. */
export function shade(rgb: Rgb, factor: number): Rgb {
  const k = Math.min(1, Math.max(0, factor))
  return [rgb[0] * k, rgb[1] * k, rgb[2] * k]
}

/** true når fargen er så lys at hvit tekst blir vanskelig å lese. */
export function isLightColor(color: string, threshold = 4.5): boolean {
  const rgb = hexToRgb(color)
  if (!rgb) return false
  return contrastWithWhite(rgb) < threshold
}

/**
 * Velger hvit eller mørk tekstfarge — den som gir best kontrast mot bakgrunnen.
 */
export function readableInk(color: string, fallback = '#FFFFFF'): string {
  const rgb = hexToRgb(color)
  if (!rgb) return fallback
  return contrastWithWhite(rgb) >= contrastRatio(rgb, INK_RGB) ? '#FFFFFF' : INK
}

/**
 * Mørkner fargen til hvit tekst oppå den når minst `target` i kontrast.
 * Fargetonen beholdes (ren multiplikasjon), så merkevarefølelsen er intakt.
 */
export function darkenForWhiteText(color: string, target = 4.5, fallback = '#1A3A1A'): string {
  const rgb = hexToRgb(color)
  if (!rgb) return fallback
  if (contrastWithWhite(rgb) >= target) return rgbToCss(rgb)

  for (let k = 0.98; k >= 0.02; k -= 0.02) {
    const candidate = shade(rgb, k)
    if (contrastWithWhite(candidate) >= target) return rgbToCss(candidate)
  }
  return rgbToCss(shade(rgb, 0.02))
}

/**
 * Solid «chip» (badge, etikett) som beholder fargen når kontrasten holder,
 * og først mørkner den når verken hvit eller mørk tekst når `target`.
 */
export function readableChipColors(
  color: string,
  target = 4.5
): { backgroundColor: string; color: string } {
  const rgb = hexToRgb(color)
  if (!rgb) return { backgroundColor: color, color: '#FFFFFF' }

  if (contrastWithWhite(rgb) >= target) {
    return { backgroundColor: rgbToCss(rgb), color: '#FFFFFF' }
  }
  if (contrastRatio(rgb, INK_RGB) >= target) {
    return { backgroundColor: rgbToCss(rgb), color: INK }
  }
  return { backgroundColor: darkenForWhiteText(color, target), color: '#FFFFFF' }
}

/**
 * Finner en gjennomsiktig «glass»-flate i pakkefargens tone som er mørk nok
 * til at hvit tekst når `target` i kontrast — oppå bakgrunnsfargen `behind`.
 *
 * Returnerer rgba-strengen som skal brukes som background-color.
 */
export function readableGlass(
  behind: string,
  {
    target = 7,
    minAlpha = 0.5,
    maxAlpha = 0.94,
    tints = [0.22, 0.14, 0.07, 0],
  }: { target?: number; minAlpha?: number; maxAlpha?: number; tints?: number[] } = {}
): string {
  const bg = hexToRgb(behind)
  if (!bg) return `rgba(14, 20, 14, ${minAlpha + 0.2})`

  for (const tint of tints) {
    const veil = shade(bg, tint)
    for (let alpha = minAlpha; alpha <= maxAlpha + 1e-9; alpha += 0.02) {
      if (contrastWithWhite(composite(veil, bg, alpha)) >= target) {
        return rgbToCss(veil, alpha)
      }
    }
  }
  return rgbToCss(shade(bg, 0), maxAlpha)
}
