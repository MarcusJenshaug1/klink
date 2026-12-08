import {
  Beer, Box, Bus, Flame, Hand, Layers, LayoutList, Moon, PenLine, Pointer, Scale, Skull, Sparkles, Swords, Zap,
  type LucideIcon,
} from 'lucide-react'
import type { Pack } from '@/types/game'

const BY_IKON: Record<string, LucideIcon> = {
  beer: Beer, box: Box, bus: Bus, flame: Flame, hand: Hand, layers: Layers, 'layout-list': LayoutList,
  moon: Moon, pencil: PenLine, pointer: Pointer, scale: Scale, skull: Skull, sparkles: Sparkles,
  swords: Swords, zap: Zap,
}

const BY_NAME: [RegExp, LucideIcon][] = [
  [/pek/i, Pointer],
  [/snus/i, Box],
  [/kategori/i, LayoutList],
  [/regel/i, Scale],
  [/aldri/i, Beer],
  [/drøy|droy/i, Skull],
  [/buss/i, Bus],
  [/duell/i, Swords],
  [/fem fingre/i, Hand],
  [/vorspiel|utfordring/i, Flame],
  [/egne/i, PenLine],
  [/natt|tolv/i, Moon],
]

export function packIcon(pack: Pick<Pack, 'ikon' | 'navn'>): LucideIcon {
  const byIkon = BY_IKON[pack.ikon?.toLowerCase() ?? '']
  if (byIkon) return byIkon
  return BY_NAME.find(([re]) => re.test(pack.navn))?.[1] ?? Sparkles
}
