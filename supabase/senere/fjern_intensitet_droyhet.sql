-- Kjøres FØRST når koden uten intensitet/drøyhet er i produksjon, og etter en ventetid
-- (minst en uke): appen er en PWA, og klienter med gammel bundle spør fortsatt etter
-- droyhet og slurker_* til service workeren har oppdatert seg. Før det må kort merket
-- droyhet='droy' i vanlige pakker vurderes (flyttes til Drøye eller deaktiveres), for
-- kolonnen er eneste spor av dem. scripts/fetch-*.js og scripts/gen-backfill.js må også
-- oppdateres.
-- Flytt da fila til supabase/migrations/ med neste ledige nummer.
-- Sletter dataene i kolonnene for godt: slurker_lett/borst og drøyhet på kort og pakker.

DROP INDEX IF EXISTS idx_kort_droyhet;
DROP INDEX IF EXISTS idx_spillpakker_droyhet;

ALTER TABLE kort
  DROP COLUMN IF EXISTS slurker_lett,
  DROP COLUMN IF EXISTS slurker_medium,
  DROP COLUMN IF EXISTS slurker_borst,
  DROP COLUMN IF EXISTS droyhet;

ALTER TABLE spillpakker
  DROP COLUMN IF EXISTS droyhet;
