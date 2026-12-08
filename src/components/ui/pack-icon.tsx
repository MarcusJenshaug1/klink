import { createElement } from 'react'
import type { LucideProps } from 'lucide-react'
import { packIcon } from '@/lib/ui/pack-icons'
import type { Pack } from '@/types/game'

export function PackIcon({ pack, ...props }: LucideProps & { pack: Pick<Pack, 'ikon' | 'navn'> }) {
  return createElement(packIcon(pack), props)
}
