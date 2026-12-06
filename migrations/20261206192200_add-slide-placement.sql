-- Support multiple showcase placements (homepage 'hero' offers and bottom 'story' food showcase) on hero_slides.

ALTER TABLE public.hero_slides
  ADD COLUMN IF NOT EXISTS placement text NOT NULL DEFAULT 'hero';

ALTER TABLE public.hero_slides
  DROP CONSTRAINT IF EXISTS hero_slides_placement_check,
  ADD CONSTRAINT hero_slides_placement_check CHECK (placement IN ('hero', 'story'));

CREATE INDEX IF NOT EXISTS hero_slides_placement_active_order_idx
  ON public.hero_slides (placement, is_active, display_order, created_at);
