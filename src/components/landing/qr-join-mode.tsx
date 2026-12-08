'use client'

import { useEffect, useRef, useState } from 'react'
import QRCode from 'react-qr-code'
import { Plus, Wifi, WifiOff } from 'lucide-react'
import { useHostRoom } from '@/hooks/use-join-room'
import { PlayerChip } from '@/components/ui/player-chip'
import type { Card } from '@/types/game'

interface QrJoinModeProps {
  initialPlayers: string[]
  onUpdate: (players: string[], customCards: Card[]) => void
}

export function QrJoinMode({ initialPlayers, onUpdate }: QrJoinModeProps) {
  const { code, players, customCards, connected, removePlayer, addPlayer } = useHostRoom()
  const [joinUrl, setJoinUrl] = useState('')
  const [manualName, setManualName] = useState('')
  const seeded = useRef(false)
  const [known, setKnown] = useState<string[]>(initialPlayers)

  useEffect(() => {
    setJoinUrl(`${window.location.origin}/join/${code}`)
  }, [code])

  useEffect(() => {
    if (seeded.current) return
    seeded.current = true
    initialPlayers.forEach((p) => addPlayer(p))
  }, [initialPlayers, addPlayer])

  useEffect(() => {
    onUpdate(players, customCards)
  }, [players, customCards, onUpdate])

  const submitManual = () => {
    const name = manualName.trim()
    if (!name) return
    setKnown((prev) => [...prev, name])
    addPlayer(name)
    setManualName('')
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-[18px] bg-white p-3 shadow-sm">
        {joinUrl ? (
          <QRCode value={joinUrl} size={156} aria-label={`QR-kode til ${joinUrl}`} />
        ) : (
          <div className="size-[156px] animate-pulse rounded-xl bg-tint" />
        )}
      </div>

      <div className="text-center">
        <p className="text-sm font-semibold">Eller gå til klinkn.no/join med koden</p>
        <p className="mt-1 text-[42px] leading-none font-extrabold tracking-[0.14em]">{code}</p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-bold" role="status">
          {connected ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
          {connected ? 'Klar for spillere' : 'Kobler til …'}
        </p>
      </div>

      <div className="w-full">
        <p className="mb-2 text-[11px] font-extrabold tracking-[0.12em] uppercase">Har blitt med · {players.length}</p>
        {players.length > 0 ? (
          <ul className="flex flex-wrap gap-[7px]">
            {players.map((name, i) => (
              <li key={name}>
                <PlayerChip
                  name={name}
                  index={i}
                  onRemove={() => removePlayer(name)}
                  badge={!known.includes(name) ? <span aria-label="ny" className="size-2 rounded-full bg-[#C2410C] shadow-[0_0_0_2px_#fff]" /> : null}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm font-semibold">De som skanner koden dukker opp her.</p>
        )}
      </div>

      <form
        className="flex w-full gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          submitManual()
        }}
      >
        <label className="sr-only" htmlFor="qr-manuell">Legg til spiller manuelt</label>
        <input
          id="qr-manuell"
          value={manualName}
          onChange={(e) => setManualName(e.target.value)}
          placeholder="Legg til selv"
          maxLength={24}
          autoComplete="off"
          className="h-12 min-w-0 flex-1 rounded-2xl bg-field px-4 text-base font-semibold text-fg shadow-[inset_0_0_0_2px_var(--k-field-line)] outline-none placeholder:text-fg-soft"
        />
        <button
          type="submit"
          aria-label="Legg til spiller"
          disabled={!manualName.trim()}
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-btn text-btn-fg active:scale-95 disabled:opacity-50"
        >
          <Plus className="size-5" strokeWidth={2.6} />
        </button>
      </form>

      {customCards.length > 0 && (
        <p className="text-sm font-bold">{customCards.length} {customCards.length === 1 ? 'eget kort' : 'egne kort'} sendt inn</p>
      )}
    </div>
  )
}
