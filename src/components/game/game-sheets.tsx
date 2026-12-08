'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Markdown from 'react-markdown'
import QRCode from 'react-qr-code'
import {
  Airplay, BookOpen, Flag, Layers, LogOut, Play, QrCode, RotateCw, Tv, UserPlus, Wifi, WifiOff,
} from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { PlayerForm } from '@/components/landing/player-form'
import { useHostRoom } from '@/hooks/use-join-room'
import { createClient } from '@/lib/supabase/client'
import { track } from '@/lib/analytics/events'
import { getCardTypeMeta } from '@/lib/game/card-types'
import { cn } from '@/lib/utils'
import type { Korttype, Pack } from '@/types/game'

export type GameSheet = 'menu' | 'players' | 'rules' | 'flag' | 'tv' | 'exit' | null

function Tile({ icon, title, sub, onClick, danger }: { icon: ReactNode; title: string; sub: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex min-h-[88px] flex-col items-start gap-1 rounded-[18px] bg-tint p-3 text-left transition-transform active:scale-[0.97] landscape:min-h-[72px] landscape:p-2.5 [&_svg]:mb-0.5 [&_svg]:size-[21px]',
        danger && 'text-danger'
      )}
    >
      {icon}
      <span className="text-sm leading-[1.1] font-extrabold tracking-[-0.01em]">{title}</span>
      <span className="text-xs leading-[1.2] font-semibold">{sub}</span>
    </button>
  )
}

interface MenuProps {
  open: boolean
  onClose: () => void
  onOpen: (sheet: Exclude<GameSheet, 'menu' | null>) => void
  progress: { current: number; total: number }
  playerCount: number
  packCount: number
  typeLabel: string
  canReport: boolean
}

export function GameMenu({ open, onClose, onOpen, progress, playerCount, packCount, typeLabel, canReport }: MenuProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Pause" aside={`Kort ${progress.current} av ${progress.total}`}>
      <div className="grid grid-cols-3 gap-2 landscape:gap-1.5">
        <Tile icon={<UserPlus />} title="Spillere" sub={`${playerCount} med`} onClick={() => onOpen('players')} />
        <Tile icon={<Airplay />} title="Vis på TV" sub="AirPlay" onClick={() => onOpen('tv')} />
        <Tile icon={<BookOpen />} title="Regler" sub={typeLabel} onClick={() => onOpen('rules')} />
        {canReport && <Tile icon={<Flag />} title="Rapporter" sub="Dette kortet" onClick={() => onOpen('flag')} />}
        <Tile icon={<Layers />} title="Bytt pakker" sub={`${packCount} valgt`} onClick={() => onOpen('exit')} />
        <Tile icon={<LogOut />} title="Avslutt" sub="Til start" onClick={() => onOpen('exit')} danger />
      </div>
      <Button className="mt-3.5 shrink-0" block onClick={onClose}>
        <Play />
        Fortsett
      </Button>
    </Sheet>
  )
}

function QrScanPanel({ existingPlayers, onAddPlayer }: { existingPlayers: string[]; onAddPlayer: (name: string) => void }) {
  const { code, players: joined, connected } = useHostRoom()
  const [joinUrl, setJoinUrl] = useState('')
  const forwarded = useRef<Set<string>>(new Set())

  useEffect(() => {
    setJoinUrl(`${window.location.origin}/join/${code}`)
  }, [code])

  useEffect(() => {
    for (const name of joined) {
      if (forwarded.current.has(name)) continue
      forwarded.current.add(name)
      if (!existingPlayers.includes(name)) onAddPlayer(name)
    }
  }, [joined, existingPlayers, onAddPlayer])

  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <div className="rounded-[18px] bg-white p-3">
        {joinUrl ? <QRCode value={joinUrl} size={140} /> : <div className="size-[140px] animate-pulse rounded-xl bg-tint" />}
      </div>
      <p className="text-3xl font-extrabold tracking-[0.14em]">{code}</p>
      <p className="inline-flex items-center gap-1.5 text-[13px] font-bold" role="status">
        {connected ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
        {connected ? 'Nye spillere dukker opp i lista' : 'Kobler til …'}
      </p>
    </div>
  )
}

export function PlayersSheet({
  open, onClose, players, onChange, onAdd,
}: { open: boolean; onClose: () => void; players: string[]; onChange: (players: string[]) => void; onAdd: (name: string) => void }) {
  const [qr, setQr] = useState(false)
  return (
    <Sheet open={open} onClose={onClose} title="Spillere" aside={`${players.length} med`}>
      <div className="mb-3 flex gap-0.5 rounded-[14px] bg-tint p-[3px]">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={qr === v}
            onClick={() => setQr(v)}
            className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-[11px] py-2 text-[13.5px] font-bold [&_svg]:size-4', qr === v && 'bg-btn font-extrabold text-btn-fg')}
          >
            {v ? <QrCode /> : <UserPlus />}
            {v ? 'Skann inn' : 'Skriv navn'}
          </button>
        ))}
      </div>
      {qr ? (
        <QrScanPanel existingPlayers={players} onAddPlayer={onAdd} />
      ) : (
        <PlayerForm players={players} onUpdate={onChange} minPlayers={2} />
      )}
      <Button className="mt-4 shrink-0" block onClick={onClose}>Ferdig</Button>
    </Sheet>
  )
}

export function RulesSheet({
  open, onClose, packs, currentType, korttyper,
}: { open: boolean; onClose: () => void; packs: Pack[]; currentType: string; korttyper: Korttype[] }) {
  const meta = getCardTypeMeta(currentType, korttyper)
  const packsWithRules = packs.filter((p) => p.regler)
  return (
    <Sheet open={open} onClose={onClose} title="Regler">
      <div className="rounded-[18px] bg-tint p-4">
        <p className="flex items-center gap-2 text-base font-extrabold [&_svg]:size-5">
          <meta.icon />
          {meta.label}
        </p>
        <p className="mt-1.5 text-[15px] leading-snug font-medium">{meta.beskrivelse ?? 'Følg det som står på kortet.'}</p>
      </div>
      {packsWithRules.map((pack) => (
        <div key={pack.id} className="mt-4">
          <p className="mb-1 text-[11px] font-extrabold tracking-[0.12em] uppercase">{pack.navn}</p>
          <div className="text-sm leading-relaxed font-medium [&_li]:ml-4 [&_li]:list-disc [&_p]:mb-2 [&_strong]:font-extrabold">
            <Markdown>{pack.regler}</Markdown>
          </div>
        </div>
      ))}
      <Button className="mt-5 shrink-0" block onClick={onClose}>Lukk</Button>
    </Sheet>
  )
}

const REASONS = [
  { key: 'darlig_skrevet', label: 'Dårlig skrevet eller uklart' },
  { key: 'for_krenkende', label: 'For krenkende' },
  { key: 'ikke_morsomt', label: 'Ikke morsomt' },
  { key: 'feil_kategori', label: 'Feil kategori' },
  { key: 'annet', label: 'Annet' },
]

export function FlagSheet({ open, onClose, cardId }: { open: boolean; onClose: () => void; cardId: string | null }) {
  const [reason, setReason] = useState<string | null>(null)
  const [kommentar, setKommentar] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (doneTimer.current) clearTimeout(doneTimer.current)
  }, [])

  const close = () => {
    if (doneTimer.current) clearTimeout(doneTimer.current)
    doneTimer.current = null
    onClose()
    setReason(null)
    setKommentar('')
    setSent(false)
    setError('')
  }

  const submit = async () => {
    if (!reason || !cardId) return
    setSending(true)
    setError('')
    const { error: err } = await createClient().from('kort_rapporter').insert({
      kort_id: cardId,
      grunn: reason,
      kommentar: kommentar.trim() || null,
    })
    setSending(false)
    if (err) {
      setError('Klarte ikke sende rapporten. Prøv igjen.')
      return
    }
    track('card_flagged', { card_id: cardId, reason })
    setSent(true)
    doneTimer.current = setTimeout(close, 1200)
  }

  return (
    <Sheet open={open && !!cardId} onClose={close} title="Rapporter kort">
      {sent ? (
        <p className="py-6 text-center text-lg font-extrabold" role="status">Takk! Vi ser på det.</p>
      ) : (
        <>
          <p className="mb-3 text-[15px] font-semibold">Hva er galt med dette kortet?</p>
          <div className="flex flex-col gap-1.5">
            {REASONS.map((r) => (
              <button
                key={r.key}
                type="button"
                aria-pressed={reason === r.key}
                onClick={() => setReason(r.key)}
                className={cn('min-h-12 rounded-2xl px-4 text-left text-[15px] font-bold', reason === r.key ? 'bg-btn text-btn-fg' : 'bg-tint')}
              >
                {r.label}
              </button>
            ))}
          </div>
          {reason === 'annet' && (
            <textarea
              value={kommentar}
              onChange={(e) => setKommentar(e.target.value)}
              placeholder="Beskriv problemet (valgfritt)"
              aria-label="Kommentar"
              rows={2}
              className="mt-3 w-full resize-none rounded-2xl bg-field px-4 py-3 text-[15px] font-semibold text-fg shadow-[inset_0_0_0_2px_var(--k-field-line)] outline-none placeholder:text-fg-soft"
            />
          )}
          {error && <p className="mt-3 text-sm font-bold text-danger" role="alert">{error}</p>}
          <Button className="mt-4 shrink-0" block disabled={!reason || sending} onClick={submit}>
            {sending ? 'Sender …' : 'Send rapport'}
          </Button>
        </>
      )}
    </Sheet>
  )
}

export function TvSheet({
  open, onClose, bigScreen, onBigScreen,
}: { open: boolean; onClose: () => void; bigScreen: boolean; onBigScreen: (v: boolean) => void }) {
  const steps = [
    { icon: <RotateCw />, title: 'Snu telefonen sidelengs', sub: 'Da fyller kortet hele TV-en' },
    { icon: <Airplay />, title: 'Åpne Kontrollsenter', sub: 'Trykk på Skjermspeiling' },
    { icon: <Tv />, title: 'Velg Apple TV-en', sub: 'Ferdig, kortene vises på TV-en' },
  ]
  return (
    <Sheet open={open} onClose={onClose} title="Vis på TV">
      <p className="-mt-1 mb-3 text-[14.5px] leading-snug font-semibold">Speil telefonen til Apple TV. Klink tilpasser seg storskjermen.</p>
      <ol>
        {steps.map((s, i) => (
          <li key={s.title} className={cn('flex items-center gap-3 py-2.5', i > 0 && 'border-t border-current/12')}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[13px] bg-tint [&_svg]:size-[19px]">{s.icon}</span>
            <span>
              <span className="block text-[15px] font-extrabold">{s.title}</span>
              <span className="block text-[13px] font-semibold">{s.sub}</span>
            </span>
          </li>
        ))}
      </ol>
      <label className="mt-2.5 flex cursor-pointer items-center gap-3 rounded-2xl bg-tint px-3.5 py-3">
        <span className="flex-1">
          <span className="block text-[15px] font-extrabold">Storskjermmodus</span>
          <span className="block text-[12.5px] font-semibold">Knappene tones ned når ingen rører telefonen</span>
        </span>
        <input type="checkbox" className="peer sr-only" checked={bigScreen} onChange={(e) => onBigScreen(e.target.checked)} />
        <span aria-hidden className="relative h-[26px] w-11 shrink-0 rounded-full bg-current/30 transition-colors peer-checked:bg-btn peer-focus-visible:outline-3 after:absolute after:top-[3px] after:left-[3px] after:size-5 after:rounded-full after:bg-white after:shadow after:transition-all peer-checked:after:left-[21px] peer-checked:after:bg-btn-fg" />
      </label>
      <Button className="mt-4 shrink-0" block onClick={onClose}>Ferdig</Button>
    </Sheet>
  )
}

export function ExitSheet({
  open, onClose, onNewPacks, onReset,
}: { open: boolean; onClose: () => void; onNewPacks: () => void; onReset: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Avslutte?">
      <p className="mb-4 text-[15px] font-semibold">Spillerne blir med videre hvis du bare bytter pakker.</p>
      <div className="flex flex-col gap-2">
        <Button block onClick={onNewPacks}>
          <Layers />
          Bytt pakker
        </Button>
        <Button variant="ghost" block onClick={onReset} className="text-danger">
          <LogOut />
          Avslutt og start på nytt
        </Button>
        <Button variant="ghost" block onClick={onClose}>Fortsett spillet</Button>
      </div>
    </Sheet>
  )
}
