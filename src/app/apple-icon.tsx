import { appIconResponse } from '@/lib/brand/app-icon'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

// iOS runder hjørnene selv, så ikonet må fylle hele flaten.
export default function AppleIcon() {
  return appIconResponse({ size: 180, shape: 'square' })
}
