-- Intensitet fjernes: hvert kort får ett fast slurketall.
-- Verdien hentes fra slurker_medium, ellers 2. Backfillen kjører bare når kolonnen
-- opprettes, så en ny kjøring overskriver ikke slurker som er redigert i admin.
-- Kjør migrasjonen rett før deploy: endringer i slurker_medium etterpå kommer ikke med.
-- De gamle kolonnene slettes senere, se supabase/senere/fjern_intensitet_droyhet.sql.
--
-- Tilbakerulling:
--   ALTER TABLE kort DROP COLUMN IF EXISTS slurker;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'kort' AND column_name = 'slurker'
  ) THEN
    ALTER TABLE kort
      ADD COLUMN slurker INT NOT NULL DEFAULT 2 CHECK (slurker >= 0);

    UPDATE kort
    SET slurker = slurker_medium
    WHERE slurker_medium IS NOT NULL;
  END IF;
END $$;
