-- Starter film catalog. Products checked on 2026-12-19 against kodak.com, kodakprofessional.com,
-- ilfordphoto.com, fujifilm.com, cinestillfilm.com and foma.cz.
-- IDs are permanent. A later correction is a new migration, so administrator edits survive.
-- A public stock with the same brand and one of the names, archived or not, wins over the seed.
-- Case, spacing and punctuation are ignored, "+" reads as "plus", and a brand may be split
-- between the two columns. Personal stocks are never matched.
INSERT INTO "film_stocks" (
  "id", "scope", "brand", "name", "manufacturer", "film_type", "box_iso_min", "box_iso_max",
  "box_iso_label", "formats", "process_recommendations", "color_balance", "production_status"
)
SELECT "seed"."id", 'public', "seed"."brand", "seed"."name", "seed"."manufacturer",
  "seed"."film_type", "seed"."iso", "seed"."iso", "seed"."iso"::text, "seed"."formats",
  "seed"."recommendations", "seed"."color_balance", 'inProduction'
FROM (VALUES
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a01'::uuid, 'Kodak', 'Portra 160 (Ektacolor Pro 160)', ARRAY['portra 160 (ektacolor pro 160)', 'portra 160', 'ektacolor pro 160']::text[], NULL, 'colorNegative', 160, ARRAY['135', '120', 'sheet']::text[], '[{"process": "C-41", "recommendedShootingIso": 160}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a02'::uuid, 'Kodak', 'Portra 400 (Ektacolor Pro 400)', ARRAY['portra 400 (ektacolor pro 400)', 'portra 400', 'ektacolor pro 400']::text[], NULL, 'colorNegative', 400, ARRAY['135', '120', 'sheet']::text[], '[{"process": "C-41", "recommendedShootingIso": 400}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a03'::uuid, 'Kodak', 'Portra 800 (Ektacolor Pro 800)', ARRAY['portra 800 (ektacolor pro 800)', 'portra 800', 'ektacolor pro 800']::text[], NULL, 'colorNegative', 800, ARRAY['135', '120']::text[], '[{"process": "C-41", "recommendedShootingIso": 800}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a04'::uuid, 'Kodak', 'Ektar 100', ARRAY['ektar 100']::text[], NULL, 'colorNegative', 100, ARRAY['135', '120', 'sheet']::text[], '[{"process": "C-41", "recommendedShootingIso": 100}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a05'::uuid, 'Kodak', 'Gold 200', ARRAY['gold 200']::text[], NULL, 'colorNegative', 200, ARRAY['135', '120']::text[], '[{"process": "C-41", "recommendedShootingIso": 200}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a06'::uuid, 'Kodak', 'UltraMax 400', ARRAY['ultramax 400']::text[], NULL, 'colorNegative', 400, ARRAY['135']::text[], '[{"process": "C-41", "recommendedShootingIso": 400}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a07'::uuid, 'Kodak', 'ColorPlus 200', ARRAY['colorplus 200']::text[], NULL, 'colorNegative', 200, ARRAY['135']::text[], '[{"process": "C-41", "recommendedShootingIso": 200}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a08'::uuid, 'Kodak', 'Kodacolor 100', ARRAY['kodacolor 100']::text[], NULL, 'colorNegative', 100, ARRAY['135']::text[], '[{"process": "C-41", "recommendedShootingIso": 100}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a09'::uuid, 'Kodak', 'Kodacolor 200', ARRAY['kodacolor 200']::text[], NULL, 'colorNegative', 200, ARRAY['135']::text[], '[{"process": "C-41", "recommendedShootingIso": 200}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a10'::uuid, 'Kodak', 'Ektachrome E100', ARRAY['ektachrome e100']::text[], NULL, 'colorReversal', 100, ARRAY['135', '120', 'sheet']::text[], '[{"process": "E-6", "recommendedShootingIso": 100}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a11'::uuid, 'Kodak', 'Tri-X 400', ARRAY['tri-x 400']::text[], NULL, 'blackAndWhiteNegative', 400, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 400}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a12'::uuid, 'Kodak', 'T-Max 100 (Ektapan 100)', ARRAY['t-max 100 (ektapan 100)', 't-max 100', 'ektapan 100']::text[], NULL, 'blackAndWhiteNegative', 100, ARRAY['135', '120', 'sheet']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 100}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a13'::uuid, 'Kodak', 'T-Max 400 (Ektapan 400)', ARRAY['t-max 400 (ektapan 400)', 't-max 400', 'ektapan 400']::text[], NULL, 'blackAndWhiteNegative', 400, ARRAY['135', '120', 'sheet']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 400}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a14'::uuid, 'Ilford', 'HP5 Plus', ARRAY['hp5 plus']::text[], 'Harman Technology', 'blackAndWhiteNegative', 400, ARRAY['135', '120', 'sheet']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 400}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a15'::uuid, 'Ilford', 'FP4 Plus', ARRAY['fp4 plus']::text[], 'Harman Technology', 'blackAndWhiteNegative', 125, ARRAY['135', '120', 'sheet']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 125}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a16'::uuid, 'Ilford', 'Pan F Plus', ARRAY['pan f plus']::text[], 'Harman Technology', 'blackAndWhiteNegative', 50, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 50}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a17'::uuid, 'Ilford', 'Delta 100', ARRAY['delta 100']::text[], 'Harman Technology', 'blackAndWhiteNegative', 100, ARRAY['135', '120', 'sheet']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 100}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a18'::uuid, 'Ilford', 'Delta 400', ARRAY['delta 400']::text[], 'Harman Technology', 'blackAndWhiteNegative', 400, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 400}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a19'::uuid, 'Ilford', 'Delta 3200', ARRAY['delta 3200']::text[], 'Harman Technology', 'blackAndWhiteNegative', 3200, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 3200}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a20'::uuid, 'Ilford', 'XP2 Super', ARRAY['xp2 super']::text[], 'Harman Technology', 'blackAndWhiteNegative', 400, ARRAY['135', '120']::text[], '[{"process": "C-41", "recommendedShootingIso": 400}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a21'::uuid, 'Ilford', 'SFX 200', ARRAY['sfx 200']::text[], 'Harman Technology', 'blackAndWhiteNegative', 200, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 200}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a22'::uuid, 'Kentmere', 'Pan 100', ARRAY['pan 100', '100', 'kentmere 100', 'kentmere pan 100']::text[], 'Harman Technology', 'blackAndWhiteNegative', 100, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 100}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a23'::uuid, 'Kentmere', 'Pan 200', ARRAY['pan 200', '200', 'kentmere 200', 'kentmere pan 200']::text[], 'Harman Technology', 'blackAndWhiteNegative', 200, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 200}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a24'::uuid, 'Kentmere', 'Pan 400', ARRAY['pan 400', '400', 'kentmere 400', 'kentmere pan 400']::text[], 'Harman Technology', 'blackAndWhiteNegative', 400, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 400}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a25'::uuid, 'Foma', 'Fomapan 100', ARRAY['fomapan 100', '100']::text[], 'Foma Bohemia', 'blackAndWhiteNegative', 100, ARRAY['135', '120', 'sheet']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 100}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a26'::uuid, 'Foma', 'Fomapan 200', ARRAY['fomapan 200', '200']::text[], 'Foma Bohemia', 'blackAndWhiteNegative', 200, ARRAY['135', '120', 'sheet']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 200}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a27'::uuid, 'Foma', 'Fomapan 400', ARRAY['fomapan 400', '400']::text[], 'Foma Bohemia', 'blackAndWhiteNegative', 400, ARRAY['135', '120', 'sheet']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 400}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a28'::uuid, 'Fujifilm', '200', ARRAY['200']::text[], NULL, 'colorNegative', 200, ARRAY['135']::text[], '[{"process": "C-41", "recommendedShootingIso": 200}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a29'::uuid, 'Fujifilm', '400', ARRAY['400']::text[], NULL, 'colorNegative', 400, ARRAY['135']::text[], '[{"process": "C-41", "recommendedShootingIso": 400}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a30'::uuid, 'Fujifilm', 'Provia 100F', ARRAY['provia 100f']::text[], NULL, 'colorReversal', 100, ARRAY['135', '120', 'sheet']::text[], '[{"process": "E-6", "recommendedShootingIso": 100}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a31'::uuid, 'Fujifilm', 'Velvia 50', ARRAY['velvia 50']::text[], NULL, 'colorReversal', 50, ARRAY['135', '120']::text[], '[{"process": "E-6", "recommendedShootingIso": 50}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a32'::uuid, 'Fujifilm', 'Neopan 100 Acros II', ARRAY['neopan 100 acros ii']::text[], NULL, 'blackAndWhiteNegative', 100, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 100}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a33'::uuid, 'CineStill', '50D', ARRAY['50d']::text[], NULL, 'colorNegative', 50, ARRAY['135', '120']::text[], '[{"process": "C-41", "recommendedShootingIso": 50}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a34'::uuid, 'CineStill', '400D', ARRAY['400d']::text[], NULL, 'colorNegative', 400, ARRAY['135', '120', 'sheet']::text[], '[{"process": "C-41", "recommendedShootingIso": 400}]'::jsonb, 'daylight'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a35'::uuid, 'CineStill', '800T', ARRAY['800t']::text[], NULL, 'colorNegative', 800, ARRAY['135', '120']::text[], '[{"process": "C-41", "recommendedShootingIso": 800}]'::jsonb, 'tungsten'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a36'::uuid, 'CineStill', 'BwXX', ARRAY['bwxx']::text[], NULL, 'blackAndWhiteNegative', 250, ARRAY['135', '120']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 250}]'::jsonb, 'unspecified'),
  ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a37'::uuid, 'Kodak', 'T-Max P3200 (Ektapan P3200)', ARRAY['t-max p3200 (ektapan p3200)', 't-max p3200', 'ektapan p3200']::text[], NULL, 'blackAndWhiteNegative', 3200, ARRAY['135']::text[], '[{"process": "blackAndWhite", "recommendedShootingIso": 3200}]'::jsonb, 'unspecified')
) AS "seed" (
  "id", "brand", "name", "known_names", "manufacturer", "film_type", "iso", "formats",
  "recommendations", "color_balance"
)
WHERE NOT EXISTS (
  SELECT 1
  FROM "film_stocks" AS "existing",
    unnest("seed"."known_names") AS "known" ("name"),
    (VALUES ("seed"."brand"), (CASE "seed"."brand"
      WHEN 'Kentmere' THEN 'Harman'
      WHEN 'Fujifilm' THEN 'Fuji'
      WHEN 'Foma' THEN 'Fomapan'
    END)) AS "alias" ("brand")
  WHERE "existing"."scope" = 'public'
    AND regexp_replace(replace(lower("existing"."brand" || "existing"."name"), '+', 'plus'), '[^a-z0-9]', '', 'g')
      = regexp_replace(lower("alias"."brand" || "known"."name"), '[^a-z0-9]', '', 'g')
)
ON CONFLICT ("id") DO NOTHING;
