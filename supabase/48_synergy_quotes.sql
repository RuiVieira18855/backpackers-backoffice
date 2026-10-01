-- ============================================================================
-- Synergy Quote Wizard — lead capture table
-- ============================================================================
-- Public form at /synergy/quote on the marketing site. Anon users may INSERT
-- (via the public anon key); only internal backoffice roles may read.
--
-- The row holds:
--   - the wizard answers (objective, pax, duration, when, preference, budget)
--   - the formats the matcher recommended (so we can audit the match logic)
--   - the contact fields (name/email/phone/company/notes)
--   - the originating locale and user agent (for debugging + segmentation)
--   - a status column driven by backoffice follow-up
--
-- Idempotent.
-- ============================================================================

DO $$ BEGIN
  CREATE TYPE public.synergy_quote_status AS ENUM (
    'new',          -- just submitted, no one has looked yet
    'reviewing',    -- Rui opened + is drafting proposal
    'proposed',     -- proposal sent to lead
    'won',          -- lead converted into a booked event
    'lost',         -- lead declined or ghosted
    'spam'          -- flagged as bot / junk after human review
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.synergy_quotes (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at              timestamptz NOT NULL DEFAULT now(),

  -- Wizard answers
  locale                  text NOT NULL DEFAULT 'pt',
  objective               text NOT NULL,
  pax                     integer NOT NULL,
  duration                text NOT NULL,
  when_window             text NOT NULL,
  preference              text NOT NULL,
  budget                  text NOT NULL,

  -- What the matcher suggested at submission time
  recommended_formats     text[] NOT NULL DEFAULT '{}',
  estimated_total_min     integer,
  estimated_total_max     integer,

  -- Contact
  name                    text NOT NULL,
  email                   text NOT NULL,
  phone                   text,
  company                 text,
  notes                   text,

  -- Follow-up
  status                  public.synergy_quote_status NOT NULL DEFAULT 'new',
  reviewed_at             timestamptz,
  reviewer_notes          text,

  -- Debug
  user_agent              text,
  referer                 text
);

CREATE INDEX IF NOT EXISTS synergy_quotes_status_idx
  ON public.synergy_quotes (status, created_at DESC);
CREATE INDEX IF NOT EXISTS synergy_quotes_created_idx
  ON public.synergy_quotes (created_at DESC);

ALTER TABLE public.synergy_quotes ENABLE ROW LEVEL SECURITY;

-- Anon may insert leads (write-only; cannot read back their own row). The
-- cost of letting bots fill the table is accepted because the API route
-- applies honeypot + consonant-cluster heuristics before this insert runs.
DROP POLICY IF EXISTS synergy_quotes_anon_insert ON public.synergy_quotes;
CREATE POLICY synergy_quotes_anon_insert
  ON public.synergy_quotes
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Only internal backoffice users (kind='internal') can read. We cannot use
-- USING(true) because the Supabase project is shared with Cairn (whose
-- customers authenticate here with kind='customer'); that would leak B2B
-- leads cross-tenant. See 46_restrict_internal_reads.sql for the pattern.
-- Writes (updates to status, reviewer_notes) are done backoffice-side via
-- service_role, which bypasses RLS entirely.
DROP POLICY IF EXISTS synergy_quotes_internal_read ON public.synergy_quotes;
CREATE POLICY synergy_quotes_internal_read
  ON public.synergy_quotes
  FOR SELECT
  TO authenticated
  USING (public.is_internal(auth.uid()));
