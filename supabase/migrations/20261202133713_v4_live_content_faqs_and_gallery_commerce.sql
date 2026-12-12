-- 1. Live editable content blocks in site_settings
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS content_blocks jsonb NOT NULL DEFAULT '{}'::jsonb;

-- 2. Live FAQ Knowledge Base
CREATE TABLE IF NOT EXISTS public.faq_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('booking', 'prepleating', 'draping')),
  question text NOT NULL,
  answer text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.faq_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "faq_items_public_read" ON public.faq_items;
CREATE POLICY "faq_items_public_read"
  ON public.faq_items
  FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "faq_items_admin_all" ON public.faq_items;
CREATE POLICY "faq_items_admin_all"
  ON public.faq_items
  FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.faq_items;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Seed 7 initial FAQs once when table is empty
INSERT INTO public.faq_items (category, question, answer, sort_order, is_published)
SELECT v.category, v.question, v.answer, v.sort_order, true
FROM (VALUES
  ('booking', 'Does submitting a form confirm my booking automatically?', 'No. Submitting a Pre-Pleating or Bridal & Event Draping form creates a booking request with status "New". Mrs. Poonguzhali reviews date, timing, and venue availability manually and contacts you directly to confirm.', 1),
  ('booking', 'How will I know my booking reference?', 'Immediately after submitting your request, you will see a confirmation screen with your reference ID (format: LSD-YYYY-XXXX) and a button to share your summary via WhatsApp.', 2),
  ('prepleating', 'How are sarees handed over for pre-pleating?', 'You can select either customer drop-off and collection at Lakshy Saree Draping Studio, Madurantakam, Chengalpattu or customer-arranged Porter / courier once readiness is confirmed.', 3),
  ('prepleating', 'Can I include different saree fabrics in one pre-pleating request?', 'Yes. Step 2 of the Pre-Pleating form lets you enter your total saree quantity and add separate fabric and handling notes for Kanjeevaram, organza, tissue, or designer sarees.', 4),
  ('draping', 'Can I book draping for multiple wedding functions (Muhurtham + Reception)?', 'Yes. In the Bridal & Event Draping form, you can add multiple event sessions—each with its own date, preferred time, and venue instructions.', 5),
  ('draping', 'Are early-morning Muhurtham timings supported?', 'Yes, early-morning bridal Muhurtham appointments are available by arrangement outside regular hours (9:00 AM – 6:00 PM IST), subject to manual schedule confirmation.', 6),
  ('booking', 'How are payments handled?', 'No online payment is collected on the website. Any quote or advance arrangement is discussed directly with you upon booking confirmation and tracked offline (UPI or cash).', 7)
) AS v(category, question, answer, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.faq_items);

-- 3. Gallery commerce columns + seed 22 verified local looks without duplicates
ALTER TABLE public.gallery_items
  ADD COLUMN IF NOT EXISTS price_inr integer,
  ADD COLUMN IF NOT EXISTS fit_specs jsonb NOT NULL DEFAULT '[]'::jsonb;

INSERT INTO public.gallery_items (
  title, category, fabric, caption, image_url, service_route, aspect, is_published, is_featured, sort_order, price_inr, fit_specs
)
SELECT
  v.title, v.category, v.fabric, v.caption, v.image_url, v.service_route, 'portrait', true, v.is_featured, v.sort_order, v.price_inr, v.fit_specs::jsonb
FROM (VALUES
  ('Box-Folded Silk Sarees', 'Saree Pre-Pleating', 'Kanjeevaram Pure Zari', 'Crease-controlled travel preparation with acid-free tissue interleaving for effortless 3-minute wearing.', '/assets/images/pre-pleating-box-folded.webp', '/services/pre-pleating', true, 1, 400, '["Custom box-folded pleating","Zero-pin zari protection","Ready in 24–48 hrs (Express 12h available)"]'),
  ('Kanjeevaram Bridal Preparation', 'Bridal Draping', 'Kanjeevaram Pure Zari', 'Structured Muhurtham shoulder pallu and crisp waist pleats tailored for heirloom temple ceremonies.', '/assets/images/bridal-kanjeevaram-pallu.webp', '/services/bridal-draping', true, 2, 1000, '["Precision 6-pleat Muhurtham pallu","Concealed silk-safe micro pinning","On-site venue arrival included"]'),
  ('Wedding Silk Collection', 'Wedding Draping', 'Soft Silk Brocade', 'Coordinated saree draping support for family members, bridesmaids, and multi-session wedding celebrations.', '/assets/images/wedding-guest-silk-collection.webp', '/services/wedding-event-draping', false, 3, 500, '["Coordinated silhouette & pleat width","All-day movement comfort lock","Multi-saree family group timing"]'),
  ('Classic Temple Border Drape', 'Traditional Saree Styling', 'Kanjeevaram Pure Zari', 'Traditional South Indian silk saree styling with balanced vertical temple pleats and clean border alignment.', '/assets/images/traditional-temple-drape.webp', '/services/bridal-draping', false, 4, 750, '["Authentic heritage border alignment","Balanced waist-to-floor drape","Temple jewelry-ready shoulder frame"]'),
  ('Royal Crimson Kanjeevaram', 'Bridal Draping', 'Kanjeevaram Pure Zari', 'Signature bridal Muhurtham drape balancing heavy antique gold zari borders with graceful movement.', '/assets/images/hero-kanjeevaram-drape.webp', '/services/bridal-draping', true, 5, 1000, '["Precision 6-pleat Muhurtham pallu","Concealed silk-safe micro pinning","On-site venue arrival included"]'),
  ('Zari Pallu Pleat Precision', 'Bridal Draping', 'Kanjeevaram Pure Zari', 'Uniformly measured shoulder pleats micro-pinned invisibly from underneath so temple jewelry shines unobstructed.', '/assets/images/bridal-pallu-pleat-closeup.webp', '/services/bridal-draping', false, 6, 1000, '["Precision 6-pleat Muhurtham pallu","Concealed silk-safe micro pinning","On-site venue arrival included"]'),
  ('Banarasi & Silk Box Stack', 'Saree Pre-Pleating', 'Banarasi Katan Silk', 'Multi-saree trousseau pre-pleating interleaved with acid-free tissue for destination wedding travel.', '/assets/images/banarasi-box-folded-stack.webp', '/services/pre-pleating', false, 7, 400, '["Custom box-folded pleating","Zero-pin zari protection","Ready in 24–48 hrs (Express 12h available)"]'),
  ('9-Yard Madisar Ceremonial Drape', 'Traditional Saree Styling', '9-Yard Madisar', 'Authentic Iyer and Iyengar 9-yard Madisar styling tailored for comfort through long wedding rituals.', '/assets/images/madisar-traditional-drape.webp', '/services/bridal-draping', true, 8, 500, '["Authentic heritage border alignment","Balanced waist-to-floor drape","Temple jewelry-ready shoulder frame"]'),
  ('Blush Organza Floating Pallu', 'Bridal Draping', 'Pastel Tissue Organza', 'Softly sculpted floating pallu with concealed waist tucks for contemporary reception and sangeet evenings.', '/assets/images/pastel-organza-reception.webp', '/services/bridal-draping', false, 9, 750, '["Precision 6-pleat Muhurtham pallu","Concealed silk-safe micro pinning","On-site venue arrival included"]'),
  ('Bridesmaid Silk Coordination', 'Wedding Draping', 'Kanjeevaram Pure Zari', 'Synchronized pleat heights and pallu widths across sisters, bridesmaids, and close family.', '/assets/images/bridesmaid-silk-draping.webp', '/services/wedding-event-draping', false, 10, 500, '["Coordinated silhouette & pleat width","All-day movement comfort lock","Multi-saree family group timing"]'),
  ('Handloom Zari Border Pressing', 'Saree Pre-Pleating', 'Kanjeevaram Pure Zari', 'Zari-safe controlled steam pressing that preserves heirloom silk sheen without creasing metallic threads.', '/assets/images/about-silk-zari-folds.webp', '/services/pre-pleating', false, 11, 400, '["Custom box-folded pleating","Zero-pin zari protection","Ready in 24–48 hrs (Express 12h available)"]'),
  ('Atelier Pre-Pleat Finish Look I', 'Saree Pre-Pleating', 'Soft Silk / Zari Trim', 'Crisp boutique pre-pleating showcase featuring aligned border folds ready for quick pinning.', '/assets/images/Screenshot_20261030_120927.webp', '/services/pre-pleating', false, 12, 250, '["Custom box-folded pleating","Zero-pin zari protection","Ready in 24–48 hrs (Express 12h available)"]'),
  ('Bridal Zari Silhouette Look II', 'Bridal Draping', 'Banarasi Katan Silk', 'Real client styling showcase with balanced shoulder pallu fall and structured waist pleats.', '/assets/images/Screenshot_20261106_085658.webp', '/services/bridal-draping', false, 13, 750, '["Precision 6-pleat Muhurtham pallu","Concealed silk-safe micro pinning","On-site venue arrival included"]'),
  ('Ceremonial Guest Drape Look III', 'Wedding Draping', 'Mysore Silk', 'Lightweight ceremonial silk drape prepared for effortless all-day wedding comfort.', '/assets/images/Screenshot_20261106_142256.webp', '/services/wedding-event-draping', false, 14, 450, '["Coordinated silhouette & pleat width","All-day movement comfort lock","Multi-saree family group timing"]'),
  ('Heritage Silk Pleating Look IV', 'Traditional Saree Styling', 'Gadwal Cotton-Silk', 'Traditional heritage weave styled with neat lower pleats and pin-safe border anchoring.', '/assets/images/Screenshot_20261114_195911.webp', '/services/bridal-draping', false, 15, 750, '["Authentic heritage border alignment","Balanced waist-to-floor drape","Temple jewelry-ready shoulder frame"]'),
  ('Peacock-Blue Linen Table Pleat', 'Saree Pre-Pleating', 'Kanjeevaram Pure Zari', 'Peacock-blue pure silk pre-pleated on ivory linen with brass pins calibrated to shoulder width.', '/assets/images/peacock-blue-prepleated.webp', '/services/pre-pleating', false, 16, 400, '["Custom box-folded pleating","Zero-pin zari protection","Ready in 24–48 hrs (Express 12h available)"]'),
  ('Maroon Muhurtham Courtyard Bride', 'Bridal Draping', 'Kanjeevaram Pure Zari', 'Deep maroon bridal Kanjeevaram paired with temple jewelry and fresh jasmine gajra.', '/assets/images/maroon-bridal-kanjeevaram.webp', '/services/bridal-draping', true, 17, 1000, '["Precision 6-pleat Muhurtham pallu","Concealed silk-safe micro pinning","On-site venue arrival included"]'),
  ('Pastel Trousseau Box Trio', 'Saree Pre-Pleating', 'Pastel Tissue Organza', 'Mint, champagne gold, and rose pastel silks box-folded with tissue for destination weddings.', '/assets/images/pastel-trousseau-box-stack.webp', '/services/pre-pleating', false, 18, 400, '["Custom box-folded pleating","Zero-pin zari protection","Ready in 24–48 hrs (Express 12h available)"]'),
  ('Heirloom Bridal Silk Ensemble', 'Bridal Draping', 'Kanjeevaram Pure Zari', 'Grand bridal silk drape with sculpted pleats that frame waistbands (oddiyanam) cleanly.', '/assets/images/saree-editorial-12.webp', '/services/bridal-draping', false, 19, 1000, '["Precision 6-pleat Muhurtham pallu","Concealed silk-safe micro pinning","On-site venue arrival included"]'),
  ('Emerald & Maroon Zari Border', 'Traditional Saree Styling', 'Kanjeevaram Pure Zari', 'Dark emerald silk with maroon zari temple border styled in classic Nivi proportions.', '/assets/images/saree-editorial-13.webp', '/services/bridal-draping', false, 20, 750, '["Authentic heritage border alignment","Balanced waist-to-floor drape","Temple jewelry-ready shoulder frame"]'),
  ('Gold Tissue Bridal Pallu', 'Bridal Draping', 'Pastel Tissue Organza', 'Luminous gold tissue drape calibrated for reception spotlights and photography.', '/assets/images/saree-editorial-21.webp', '/services/bridal-draping', false, 21, 750, '["Precision 6-pleat Muhurtham pallu","Concealed silk-safe micro pinning","On-site venue arrival included"]'),
  ('Paithani Peacock Pallu Drape', 'Traditional Saree Styling', 'Paithani Handloom', 'Handwoven Paithani peacock pallu showcased with open-arm traditional pleating.', '/assets/images/saree-editorial-23.webp', '/services/bridal-draping', false, 22, 750, '["Authentic heritage border alignment","Balanced waist-to-floor drape","Temple jewelry-ready shoulder frame"]')
) AS v(title, category, fabric, caption, image_url, service_route, is_featured, sort_order, price_inr, fit_specs)
WHERE NOT EXISTS (
  SELECT 1 FROM public.gallery_items g WHERE g.image_url = v.image_url
);
