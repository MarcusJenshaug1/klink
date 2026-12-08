# Klink – Utviklingsinstrukser

## Design
Godkjent design: `design/klink-redesign/skisse-v2.html` (oversikt i `design/LERRETER.md`). Liggende spillskjerm er det TV-en viser ved AirPlay-speiling, så teksten er større der og knappene sitter på venstre og høyre kant (se «Spillet» i skissen).

- **Skrift:** Bricolage Grotesque (`font-sans`). Playfair Display (`font-display`) bare i logoen på nye og migrerte flater.
- **Farger:** bruk de semantiske tokenene fra `src/app/globals.css` (kilden), blant annet `text-fg`, `text-fg-soft`, `bg-surface`, `bg-tint`, `bg-btn text-btn-fg`, `bg-chip`, `bg-field`, `border-field-line`, `text-danger`, og klassene `bg-page`, `k-sheet`, `k-glass`.
- **Pakkefarger:** sett `style={packStyle(farge)}` og klassen `k-pack` på flaten. `packColors()` i `@/lib/ui/pack-colors` mørkner fargen opptil 18 % eller velger mørk tekst, så teksten består WCAG AA. `bg-pc`/`text-on` (og `bg-on/15` osv.) brukes på underelementer. Bruk aldri rå `pack.farge` som bakgrunn bak tekst, og hardkod aldri hvit tekst på en pakkefarge.
- **Tekst:** sekundær tekst bruker `text-fg-soft` eller mindre størrelse og vekt. Ikke `text-white/NN` eller `opacity-*` på tekst som skal leses. Sjekk kontrast med `contrastRatio()`.
- **Komponenter:** gjenbruk `src/components/ui/` (`Button`, `IconButton`, `Sheet`, `PlayerChip`/`Avatar`). Spillerfarger kommer fra `playerColor(index)`.

### Migrering
Appen redesignes flate for flate. Nye og berørte komponenter bruker tokenene over. `bg-forest`/`text-forest`-ternaries med `useAthina()` og `.athina-public`-overstyringene i `globals.css` er det gamle systemet og fjernes når en flate migreres. Ikke legg til nye farge-ternaries.

## Athina-modus (VIKTIG)
Athina er et skjult easter egg aktivert av 10 trykk på logoen. Appen blir rosa leopard (bringebær-base med mørke flekker) med hvit tekst, og skal bestå WCAG AA.

**Regel: Alle offentlige flater MÅ støtte Athina-modus.** Offentlig er alt spillerne ser i spillet og på nettsiden: forsiden, `velg-pakke`, `spill`, `src/components/game/*`, `src/components/landing/*`, innholdssidene. Unntak: `admin/*` og `join/[code]` (spillernes egen mobil).

- `AthinaProvider` setter `data-athina` på `<html>` til `'true'` eller `'false'`. Velg alltid med `html[data-athina='true']`, aldri bare `[data-athina]`.
- Tokenene får nye verdier i Athina (se `html[data-athina='true']` i `globals.css`), så en flate som bare bruker tokenene, støtter Athina av seg selv. `bg-page` blir gjennomsiktig og viser leoparden fra `AthinaProvider`, og `k-pack` bytter pakkefargen ut med bringebær.
- Foretrekk CSS-selektoren. Bruk `useAthina()` fra `@/context/athina-context` bare når markupen må være ulik.
- Alle Athina-bakgrunner skal være mørke nok til at hvit tekst får minst 4,5:1. Ingen hvit tekst på lys rosa.

## Database
- Migrasjoner ligger i `supabase/migrations/` og kjøres manuelt av Marcus med Supabase CLI mot prod, aldri automatisk.
- Endringer som sletter kolonner legges i `supabase/senere/` (expand and contract). Når koden som ikke bruker dem har vært ute en stund, flyttes fila til `migrations/` med neste nummer.
