import Link from 'next/link'
import { GlassWater } from 'lucide-react'

import { PublicPageShell } from '@/components/public/public-page-shell'
export default function NotFound() {
  return (
    <PublicPageShell className="flex flex-col items-center justify-center p-6 text-center">
      <GlassWater className="w-20 h-20 mb-4 text-fg" aria-hidden />
      <h1 className="text-5xl font-extrabold tracking-[-0.04em] mb-3 text-fg">Siden finnes ikke</h1>
      <p className="text-fg font-medium mb-8 max-w-md">
        Denne siden har enten drukket seg i svime, eller den har aldri eksistert.
        Uansett — la oss få deg tilbake til festen.
      </p>
      <Link
        href="/"
        className="bg-btn text-btn-fg font-extrabold px-6 min-h-14 inline-flex items-center rounded-[18px] active:scale-95 transition"
      >
        Tilbake til Klink
      </Link>
    </PublicPageShell>
  )
}
