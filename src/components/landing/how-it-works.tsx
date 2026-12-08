'use client'

import { useState } from 'react'
import { CircleHelp, Users, Layers, Play } from 'lucide-react'
import { IconButton } from '@/components/ui/icon-button'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'

const STEPS = [
  { icon: Users, title: 'Legg til spillere', body: 'Skriv navnene på alle som spiller, minst to. Eller la dem skanne seg inn.' },
  { icon: Layers, title: 'Velg pakker', body: 'Ta Klassisk miks, eller velg pakkene dere har lyst på.' },
  { icon: Play, title: 'Spill kortene', body: 'Les kortet høyt og trykk Neste. Kortet forteller hvem som drikker.' },
] as const

export function HowItWorks() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <IconButton label="Hvordan funker det?" onClick={() => setOpen(true)}>
        <CircleHelp />
      </IconButton>

      <Sheet open={open} onClose={() => setOpen(false)} title="Slik spiller du">
        <ol className="flex flex-col gap-2">
          {STEPS.map((step, i) => {
            const Icon = step.icon
            return (
              <li key={step.title} className="flex items-start gap-3 rounded-[18px] bg-tint p-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[13px] bg-btn text-btn-fg">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block text-[15px] font-extrabold">{i + 1}. {step.title}</span>
                  <span className="mt-0.5 block text-sm font-medium leading-snug">{step.body}</span>
                </span>
              </li>
            )
          })}
        </ol>
        <p className="mt-4 text-center text-[13px] font-semibold">Drikk ansvarlig. 18+.</p>
        <Button className="mt-4 shrink-0" block onClick={() => setOpen(false)}>
          Skjønner
        </Button>
      </Sheet>
    </>
  )
}
