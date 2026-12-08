// Built-in card type values (stored as strings in DB)
export type KortType = string

export interface Korttype {
  id: string
  label: string
  icon_name: string
  farge: string
  beskrivelse?: string | null
}

export interface Pack {
  id: string
  navn: string
  beskrivelse: string | null
  regler: string | null
  farge: string
  ikon: string
  aktiv: boolean
}

export type Kjonn = 'alle' | 'mann' | 'kvinne'
export type Vekt = 'sjelden' | 'vanlig' | 'ofte'

export interface Card {
  id: string
  spillpakke_id: string
  type: KortType
  tittel: string
  innhold: string
  utfordring?: string | null
  timer_sekunder?: number | null
  timer_synlig?: boolean
  timer_auto_start?: boolean
  timer_forsinkelse?: number | null
  aktiv?: boolean
  min_spillere?: number
  slurker?: number | null
  notater?: string | null
  kjonn?: Kjonn
  vekt?: Vekt
  custom_author?: string
  paastander?: string[] | null
}

export type GamePhase = 'landing' | 'pack-selection' | 'playing' | 'deck-empty'

export interface GameState {
  players: string[]
  selectedPacks: Pack[]
  cards: Card[]   // original unweighted cards — used for reshuffle
  deck: Card[]
  currentCardIndex: number
  phase: GamePhase
  korttyper: Korttype[]
  customCards: Card[]
  deckPlayerSeeds: string[][]
  /** Tidspunkt (ms) da kortstokken ble startet */
  startedAt?: number
  /** Tidspunkt (ms) da kortstokken ble tom */
  endedAt?: number
}
