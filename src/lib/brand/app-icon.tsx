import { ImageResponse } from 'next/og'
import { BRAND_COLORS, MONOGRAM } from './logo'

export type IconShape = 'rounded' | 'square' | 'maskable'

export type AppIconOptions = {
  size: number
  athina?: boolean
  shape?: IconShape
}

// Maskable-ikoner beskjæres til en sirkel med radius 40 %, så merket må ligge innenfor den.
const CAP_HEIGHT: Record<IconShape, number> = { rounded: 0.54, square: 0.54, maskable: 0.44 }

// Flekkene ligger langs kanten så de ikke kolliderer med merket.
const ROSETTES: [number, number, number][] = [
  [0.1, 0.1, -20],
  [0.52, 0.05, 25],
  [0.92, 0.14, -35],
  [0.05, 0.52, 40],
  [0.95, 0.56, 15],
  [0.12, 0.94, -30],
  [0.52, 0.97, 10],
  [0.92, 0.95, 30],
]

function rosette(x: number, y: number, angle: number, scale: number) {
  const petals = [0, 60, 120, 180, 240, 300]
    .map((a) => `<ellipse cx="0" cy="-21" rx="8.5" ry="5.5" transform="rotate(${a})"/>`)
    .join('')
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" fill="${BRAND_COLORS.athinaSpot}" opacity="0.6">${petals}</g>`
}

function appIconSvg({ size, athina = false, shape = 'rounded' }: AppIconOptions) {
  const fg = athina ? '#FFFFFF' : BRAND_COLORS.forest
  const radius = shape === 'rounded' ? size * 0.225 : 0
  const { box, d, dot } = MONOGRAM
  const scale = (CAP_HEIGHT[shape] * size) / box.h
  const tx = (size - box.w * scale) / 2 - box.x * scale
  const ty = (size + box.h * scale) / 2

  const background = athina
    ? `<radialGradient id="glow" cx="0.15" cy="0" r="1"><stop offset="0" stop-color="${BRAND_COLORS.athinaGlow}"/><stop offset="0.6" stop-color="${BRAND_COLORS.athina}"/></radialGradient>`
    : ''
  const spots =
    athina && size >= 96 ? ROSETTES.map(([x, y, a]) => rosette(x * size, y * size, a, size / 220)).join('') : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><clipPath id="shape"><rect width="${size}" height="${size}" rx="${radius}"/></clipPath>${background}</defs><g clip-path="url(#shape)"><rect width="${size}" height="${size}" fill="${athina ? 'url(#glow)' : BRAND_COLORS.lime}"/>${spots}<g transform="translate(${tx} ${ty}) scale(${scale})" fill="${fg}"><path d="${d}"/><circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}"/></g></g></svg>`
}

export function appIconResponse(options: AppIconOptions) {
  const { size } = options
  const src = `data:image/svg+xml;base64,${btoa(appIconSvg(options))}`
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: 'flex' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori rendrer bare <img> */}
        <img src={src} width={size} height={size} alt="" />
      </div>
    ),
    { width: size, height: size },
  )
}
