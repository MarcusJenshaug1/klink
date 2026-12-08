import { appIconResponse } from '@/lib/brand/app-icon'

export const size = { width: 32, height: 32 }
export const contentType = 'image/png'

export default function Icon() {
  return appIconResponse({ size: 32, shape: 'rounded' })
}
