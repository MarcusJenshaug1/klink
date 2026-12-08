'use client'

import { useEffect, useRef, useState } from 'react'
import { Plus, Undo2 } from 'lucide-react'
import { PlayerChip } from '@/components/ui/player-chip'

interface PlayerFormProps {
  players: string[]
  onUpdate: (players: string[]) => void
  autoFocus?: boolean
  /** Fjern-knappen skjules når listen er nede i dette antallet */
  minPlayers?: number
}

const MAX_LEN = 24

interface Removed {
  name: string
  index: number
}

export function PlayerForm({ players, onUpdate, autoFocus = false, minPlayers = 0 }: PlayerFormProps) {
  const [draft, setDraft] = useState('')
  const [removed, setRemoved] = useState<Removed | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!removed) return
    const t = setTimeout(() => setRemoved(null), 4000)
    return () => clearTimeout(t)
  }, [removed])

  const add = () => {
    const name = draft.trim()
    if (!name) return
    if (players.some((p) => p.toLowerCase() === name.toLowerCase())) {
      setError(`${name} er allerede med`)
      return
    }
    onUpdate([...players, name])
    setDraft('')
    setError(null)
    inputRef.current?.focus()
  }

  const remove = (index: number) => {
    setRemoved({ name: players[index], index })
    onUpdate(players.filter((_, i) => i !== index))
  }

  const undo = () => {
    if (!removed) return
    const next = [...players]
    next.splice(Math.min(removed.index, next.length), 0, removed.name)
    onUpdate(next)
    setRemoved(null)
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <label className="sr-only" htmlFor="ny-spiller">Navn på spiller</label>
        <input
          id="ny-spiller"
          ref={inputRef}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            if (error) setError(null)
          }}
          placeholder="Skriv et navn"
          autoFocus={autoFocus}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          maxLength={MAX_LEN}
          className="h-[52px] min-w-0 flex-1 rounded-2xl bg-field px-4 text-base font-semibold text-fg shadow-[inset_0_0_0_2px_var(--k-field-line)] outline-none placeholder:text-fg-soft focus-visible:shadow-[inset_0_0_0_3px_var(--k-field-line)] max-lg:landscape:h-12"
        />
        <button
          type="submit"
          aria-label="Legg til spiller"
          disabled={!draft.trim()}
          className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-btn text-btn-fg transition-transform active:scale-95 disabled:opacity-50 max-lg:landscape:size-12"
        >
          <Plus className="size-[22px]" strokeWidth={2.6} />
        </button>
      </form>

      {error && <p className="text-sm font-bold text-danger" role="alert">{error}</p>}

      {players.length > 0 && (
        <ul className="flex flex-wrap gap-[7px]" aria-label="Spillere">
          {players.map((name, i) => (
            <li key={`${name}-${i}`} className="max-w-full">
              <PlayerChip name={name} index={i} onRemove={players.length > minPlayers ? () => remove(i) : undefined} />
            </li>
          ))}
        </ul>
      )}

      {removed && (
        <div className="flex animate-fade-in items-center justify-between gap-3 rounded-2xl bg-btn px-4 py-2 text-btn-fg" role="status">
          <span className="truncate text-sm font-semibold">
            Fjernet <span className="font-extrabold">{removed.name}</span>
          </span>
          <button type="button" onClick={undo} className="inline-flex min-h-9 items-center gap-1 rounded-xl px-3 text-sm font-extrabold underline-offset-2 hover:underline">
            <Undo2 className="size-4" />
            Angre
          </button>
        </div>
      )}
    </div>
  )
}
