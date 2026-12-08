'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, LogIn, QrCode, RotateCcw } from 'lucide-react'
import type { Card } from '@/types/game'
import { Logo } from '@/components/landing/logo'
import { HowItWorks } from '@/components/landing/how-it-works'
import { PlayerForm } from '@/components/landing/player-form'
import { QrJoinMode } from '@/components/landing/qr-join-mode'
import { InstallCta } from '@/components/landing/install-cta'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { Avatar } from '@/components/ui/player-chip'
import { readLastGang, useGame } from '@/context/game-context'
import { cn } from '@/lib/utils'

type Mode = 'manual' | 'qr'

const pillCls =
  'inline-flex h-11 items-center gap-1.5 rounded-full bg-tint px-4 text-sm font-bold text-fg transition-transform active:scale-95 [&_svg]:size-4'

export default function LandingPage() {
  const router = useRouter()
  const { state, dispatch } = useGame()
  const [mode, setMode] = useState<Mode>('manual')
  const [qrPlayers, setQrPlayers] = useState<string[]>([])
  const [qrCustomCards, setQrCustomCards] = useState<Card[]>([])
  const [lastGang, setLastGang] = useState<string[]>([])

  const players = state.players.filter((n) => n.trim() !== '')

  useEffect(() => {
    setLastGang(readLastGang())
  }, [])

  const setPlayers = (next: string[]) => dispatch({ type: 'SET_PLAYERS', players: next })

  const activePlayers = mode === 'manual' ? players : qrPlayers
  const canStart = activePlayers.length >= 2
  const showLastGang = mode === 'manual' && players.length === 0 && lastGang.length >= 2
  const compact = mode === 'qr' || players.length > 0

  const handleStart = () => {
    if (!canStart) return
    dispatch({ type: 'SET_PLAYERS', players: activePlayers })
    if (mode === 'qr' && qrCustomCards.length > 0) dispatch({ type: 'SET_CUSTOM_CARDS', cards: qrCustomCards })
    dispatch({ type: 'SET_PHASE', phase: 'pack-selection' })
    router.push('/velg-pakke')
  }

  const backToManual = () => {
    if (qrPlayers.length > 0) setPlayers(qrPlayers)
    setMode('manual')
  }

  const handleQrUpdate = useCallback((p: string[], cards: Card[]) => {
    setQrPlayers(p)
    setQrCustomCards(cards)
  }, [])

  const startLabel = canStart
    ? 'Velg pakker'
    : activePlayers.length === 1
      ? 'Legg til én spiller til'
      : 'Legg til minst to spillere'

  return (
    <main className="bg-page flex min-h-dvh flex-col text-fg max-lg:landscape:h-dvh max-lg:landscape:flex-row max-lg:landscape:overflow-hidden lg:flex-row lg:items-center lg:justify-center lg:gap-[clamp(3rem,8vw,8rem)] lg:px-10 lg:py-10">
      <header
        className={cn(
          'relative px-4 pt-[max(0.75rem,env(safe-area-inset-top))]',
          'max-lg:landscape:flex max-lg:landscape:w-[42%] max-lg:landscape:flex-col max-lg:landscape:items-center max-lg:landscape:justify-center max-lg:landscape:pl-[max(1rem,env(safe-area-inset-left))]',
          'lg:flex lg:flex-col lg:items-center lg:p-0'
        )}
      >
        {mode === 'qr' ? (
          <div className="flex items-center gap-2.5 max-lg:landscape:hidden lg:hidden">
            <IconButton label="Tilbake" onClick={backToManual}>
              <ArrowLeft />
            </IconButton>
            <p className="text-[26px] font-extrabold tracking-[-0.03em]">Skann deg inn</p>
          </div>
        ) : (
          <div className={cn('flex items-center justify-between gap-2 max-lg:landscape:hidden lg:hidden', compact && 'hidden')}>
            <div className="flex gap-2">
              <HowItWorks />
              <InstallCta />
            </div>
            <Link href="/join" className={pillCls}>
              <LogIn />
              Bli med i spill
            </Link>
          </div>
        )}

        {compact && mode === 'manual' && (
          <div className="flex items-center justify-between gap-2 max-lg:landscape:hidden lg:hidden">
            <Logo size="sm" />
            <button type="button" onClick={() => setMode('qr')} className={pillCls}>
              <QrCode />
              Skann inn
            </button>
          </div>
        )}

        <div className={cn('mt-8 mb-9 text-center', compact && 'hidden', 'max-lg:landscape:my-0 max-lg:landscape:block lg:my-0 lg:block')}>
          <Logo />
          <p className="mt-3 text-base font-bold">Drikkespillet for hele gjengen</p>
        </div>

        <div className="mt-5 hidden justify-center gap-2 max-lg:landscape:flex lg:mt-8 lg:flex">
          {mode === 'qr' ? (
            <button type="button" onClick={backToManual} className={pillCls}>
              <ArrowLeft />
              Skriv navn i stedet
            </button>
          ) : (
            <>
              <HowItWorks />
              <InstallCta />
              <Link href="/join" className={pillCls}>
                <LogIn />
                Bli med
              </Link>
            </>
          )}
        </div>
      </header>

      <section
        className={cn(
          'k-glass mt-4 flex flex-1 flex-col gap-3.5 rounded-t-[32px] bg-surface px-4 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]',
          'max-lg:landscape:mt-0 max-lg:landscape:ml-auto max-lg:landscape:w-[min(440px,58%)] max-lg:landscape:overflow-y-auto max-lg:landscape:rounded-l-[32px] max-lg:landscape:rounded-tr-none max-lg:landscape:pt-[max(1.25rem,env(safe-area-inset-top))] max-lg:landscape:pr-[max(1.25rem,env(safe-area-inset-right))]',
          'mx-auto w-full max-w-xl',
          'lg:mx-0 lg:mt-0 lg:w-[440px] lg:max-w-none lg:flex-none lg:rounded-[32px] lg:p-7 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto lg:shadow-[0_40px_80px_-40px_rgba(26,58,26,0.55)]'
        )}
      >
        {mode === 'qr' ? (
          <QrJoinMode initialPlayers={players} onUpdate={handleQrUpdate} />
        ) : (
          <>
            {showLastGang && (
              <div className="flex flex-col gap-3 rounded-[22px] bg-tint p-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex">
                    {lastGang.slice(0, 4).map((name, i) => (
                      <Avatar
                        key={`${name}-${i}`}
                        name={name}
                        index={i}
                        className="-ml-2.5 size-[30px] border-[2.5px] border-[var(--k-sheet)] first:ml-0"
                      />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-extrabold tracking-[-0.01em]">Samme gjeng som sist?</p>
                    <p className="truncate text-[13px] font-semibold text-fg-soft">
                      {lastGang.slice(0, 3).join(', ')}
                      {lastGang.length > 3 && ` og ${lastGang.length - 3} til`}
                    </p>
                  </div>
                </div>
                <Button size="md" block onClick={() => setPlayers(lastGang)}>
                  <RotateCcw />
                  Bruk samme gjeng
                </Button>
              </div>
            )}

            <div className="flex items-baseline justify-between">
              <h2 className={cn('text-[30px] leading-none font-extrabold tracking-[-0.03em] max-lg:landscape:text-2xl', showLastGang && 'text-xl')}>
                {showLastGang ? 'Eller start på nytt' : 'Hvem er med?'}
              </h2>
              {players.length > 0 && <span className="text-[15px] font-extrabold">{players.length}</span>}
            </div>

            <PlayerForm players={players} onUpdate={setPlayers} />

            {players.length === 0 && (
              <button type="button" onClick={() => setMode('qr')} className={cn(pillCls, 'h-12 justify-center rounded-2xl max-lg:landscape:hidden')}>
                <QrCode />
                La spillerne skanne seg inn
              </button>
            )}
          </>
        )}

        <div className="mt-auto flex flex-col gap-2 pt-2 lg:pt-6">
          <Button block onClick={handleStart} disabled={!canStart}>
            {startLabel}
            {canStart && <ArrowRight />}
          </Button>
          <p className="text-center text-xs font-semibold">
            18+ · Drikk ansvarlig ·{' '}
            <Link href="/personvern" className="underline underline-offset-2">
              Personvern
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
