import { appIconResponse } from '@/lib/brand/app-icon'

export const dynamic = 'force-static'

export function GET() {
  return appIconResponse({ size: 180, athina: true, shape: 'square' })
}
