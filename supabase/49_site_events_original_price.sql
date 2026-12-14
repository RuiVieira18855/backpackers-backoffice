-- ============================================================================
-- site_events: optional "original_price" so a promo/free edition can show the
-- normal price struck through next to the current price (zero or discounted).
-- ============================================================================
-- Used by /eventos/[slug] on the marketing site (e.g. the Natal edition of
-- PR4 Fórnea: price=0, original_price=25 displays "25€" struck + "Gratuito").
--
-- Idempotent.
-- ============================================================================

ALTER TABLE public.site_events
  ADD COLUMN IF NOT EXISTS original_price integer;

COMMENT ON COLUMN public.site_events.original_price IS
  'Normal (non-promo) price in EUR. When set together with a lower price '
  'the public page shows the original as a strike-through.';
