import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { BRAND_COLORS, viewBox, WORDMARK } from '@/lib/brand/logo'

export const alt = 'Klink – Drikkespill'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const LOGO_HEIGHT = 230

function wordmarkSrc() {
  const { d, dot } = WORDMARK
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox(WORDMARK)}" fill="${BRAND_COLORS.forest}"><path d="${d}"/><circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}"/></svg>`
  return `data:image/svg+xml;base64,${btoa(svg)}`
}

export default async function OGImage() {
  const bricolage = await readFile(join(process.cwd(), 'src/assets/fonts/BricolageGrotesque-Bold.ttf'))
  const logoWidth = Math.round((LOGO_HEIGHT * WORDMARK.box.w) / WORDMARK.box.h)

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: BRAND_COLORS.lime,
          color: BRAND_COLORS.forest,
          fontFamily: 'Bricolage',
        }}
      >
        <img src={wordmarkSrc()} width={logoWidth} height={LOGO_HEIGHT} alt="" />
        <div style={{ fontSize: 50, fontWeight: 700, marginTop: 40 }}>Drikkespillet for hele gjengen</div>
        <div style={{ display: 'flex', gap: 24, fontSize: 28, fontWeight: 700, marginTop: 36, opacity: 0.8 }}>
          <span>Jeg har aldri</span>
          <span>·</span>
          <span>Pekeleken</span>
          <span>·</span>
          <span>Snusboksen</span>
          <span>·</span>
          <span>Drøye festspørsmål</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: 'Bricolage', data: bricolage, weight: 700, style: 'normal' }] },
  )
}
