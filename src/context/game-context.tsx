'use client'

import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Card, Pack, GamePhase, GameState, Korttype } from '@/types/game'
import { shuffle } from '@/lib/game/shuffle'
import { shuffled } from '@/lib/game/interpolate'

import { VEKT_MULTIPLIER } from '@/lib/game/vekt'

type GameAction =
  | { type: 'SET_PLAYERS'; players: string[] }
  | { type: 'ADD_PLAYER'; name: string }
  | { type: 'REMOVE_PLAYER'; index: number }
  | { type: 'SELECT_PACKS'; packs: Pack[] }
  | { type: 'START_GAME'; cards: Card[] }
  | { type: 'NEXT_CARD' }
  | { type: 'PREV_CARD' }
  | { type: 'RESHUFFLE' }
  | { type: 'SET_PHASE'; phase: GamePhase }
  | { type: 'SET_KORTTYPER'; korttyper: Korttype[] }
  | { type: 'SET_CUSTOM_CARDS'; cards: Card[] }
  | { type: 'RESET' }
  | { type: 'RESTORE_STATE'; state: GameState }

const initialState: GameState = {
  cards: [],
  players: [],
  selectedPacks: [],
  deck: [],
  currentCardIndex: 0,
  phase: 'landing',
  korttyper: [],
  customCards: [],
  deckPlayerSeeds: [],
}

function buildWeightedDeck(cards: Card[]): Card[] {
  const replicated: Card[] = []
  for (const c of cards) {
    const copies = VEKT_MULTIPLIER[c.vekt ?? 'vanlig']
    for (let i = 0; i < copies; i++) replicated.push(c)
  }
  const shuffled = shuffle(replicated)
  for (let i = 1; i < shuffled.length; i++) {
    if (shuffled[i].id === shuffled[i - 1].id) {
      for (let j = i + 1; j < shuffled.length; j++) {
        if (shuffled[j].id !== shuffled[i - 1].id) {
          ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
          break
        }
      }
    }
  }
  return shuffled
}

/** Nye spillerlister må slå ut på kortene som gjenstår, så de får ny rekkefølge fra nåværende kort. */
function withPlayers(state: GameState, players: string[], keepCurrent = false): GameState {
  if (state.deck.length === 0) return { ...state, players }
  const keepUntil = keepCurrent ? state.currentCardIndex + 1 : state.currentCardIndex
  const deckPlayerSeeds = state.deck.map((_, i) =>
    i < keepUntil ? state.deckPlayerSeeds?.[i] ?? shuffled(players) : shuffled(players)
  )
  return { ...state, players, deckPlayerSeeds }
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SET_PLAYERS':
      return withPlayers(state, action.players)

    case 'ADD_PLAYER':
      if (state.players.includes(action.name)) return state
      return withPlayers(state, [...state.players, action.name], true)

    case 'REMOVE_PLAYER':
      return {
        ...withPlayers(state, state.players.filter((_, i) => i !== action.index)),
      }

    case 'SELECT_PACKS':
      return { ...state, selectedPacks: action.packs }

    case 'START_GAME': {
      const deck = buildWeightedDeck(action.cards)
      const players = state.players
      const deckPlayerSeeds = deck.map(() => shuffled(players))
      return {
        ...state,
        cards: action.cards,
        deck,
        deckPlayerSeeds,
        currentCardIndex: 0,
        phase: deck.length === 0 ? 'deck-empty' : 'playing',
        startedAt: Date.now(),
      }
    }

    case 'NEXT_CARD': {
      const nextIndex = state.currentCardIndex + 1
      if (nextIndex >= state.deck.length) {
        return { ...state, currentCardIndex: nextIndex, phase: 'deck-empty', endedAt: Date.now() }
      }
      return { ...state, currentCardIndex: nextIndex }
    }

    case 'PREV_CARD': {
      const prevIndex = state.currentCardIndex - 1
      if (prevIndex < 0) return state
      return { ...state, currentCardIndex: prevIndex, phase: 'playing' }
    }

    case 'RESHUFFLE': {
      const deck = buildWeightedDeck(state.cards)
      const deckPlayerSeeds = deck.map(() => shuffled(state.players))
      return {
        ...state,
        deck,
        deckPlayerSeeds,
        currentCardIndex: 0,
        phase: deck.length === 0 ? 'deck-empty' : 'playing',
        startedAt: Date.now(),
      }
    }

    case 'SET_PHASE':
      return { ...state, phase: action.phase }

    case 'SET_KORTTYPER':
      return { ...state, korttyper: action.korttyper }

    case 'SET_CUSTOM_CARDS':
      return { ...state, customCards: action.cards }

    case 'RESET':
      return initialState

    case 'RESTORE_STATE':
      return { ...initialState, ...action.state }

    default:
      return state
  }
}

interface GameContextValue {
  state: GameState
  dispatch: React.Dispatch<GameAction>
  currentCard: Card | null
  currentPack: Pack | null
  progress: { current: number; total: number }
  /** true når lagret tilstand er lest inn fra localStorage */
  hydrated: boolean
}

const GameContext = createContext<GameContextValue | null>(null)

const STATE_KEY = 'klink-game-state'
const LAST_GANG_KEY = 'klink-players'
const STATE_TTL_MS = 24 * 60 * 60 * 1000

interface PersistedState {
  state: GameState
  at: number
}

function loadInitialState(): GameState {
  try {
    // 1. Full state — overlever tab-lukking, men utløper etter 24t.
    const raw = localStorage.getItem(STATE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState
      if (parsed.at && Date.now() - parsed.at < STATE_TTL_MS && parsed.state) {
        return { ...initialState, ...parsed.state }
      }
      // Utløpt — rydd opp.
      localStorage.removeItem(STATE_KEY)
    }
  } catch { /* ignore */ }

  return initialState
}

export function GameProvider({ children }: { children: ReactNode }) {
  // Always start with initialState (same on server and client) to avoid hydration mismatch.
  // Load persisted state client-side after mount.
  const [state, dispatch] = useReducer(gameReducer, initialState)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const loaded = loadInitialState()
    if (loaded !== initialState) {
      dispatch({ type: 'RESTORE_STATE', state: loaded })
    }
    setHydrated(true)
  }, [])

  // Sync full state to localStorage (med tidsstempel) + spillere alene.
  useEffect(() => {
    try {
      const payload: PersistedState = { state, at: Date.now() }
      localStorage.setItem(STATE_KEY, JSON.stringify(payload))
    } catch { /* ignore */ }
  }, [state])

  // Husk gjengen når et spill starter, så forsiden kan foreslå den neste gang.
  useEffect(() => {
    if (state.phase !== 'playing' || state.players.length < 2) return
    try {
      localStorage.setItem(LAST_GANG_KEY, JSON.stringify(state.players))
    } catch { /* ignore */ }
  }, [state.phase, state.players])

  const currentCard =
    state.phase === 'playing' && state.currentCardIndex < state.deck.length
      ? state.deck[state.currentCardIndex]
      : null

  const currentPack = currentCard
    ? state.selectedPacks.find((p) => p.id === currentCard.spillpakke_id) ?? null
    : null

  const progress = {
    current: Math.min(state.currentCardIndex + 1, state.deck.length),
    total: state.deck.length,
  }

  return (
    <GameContext.Provider
      value={{ state, dispatch, currentCard, currentPack, progress, hydrated }}
    >
      {children}
    </GameContext.Provider>
  )
}

export function readLastGang(): string[] {
  try {
    const raw = localStorage.getItem(LAST_GANG_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : null
    return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === 'string' && p.trim() !== '') : []
  } catch {
    return []
  }
}

export function useGame() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used within GameProvider')
  return ctx
}
