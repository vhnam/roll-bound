// The catalog entries the end-to-end tests rely on. Only the e2e database gets them: a real
// environment starts with an empty catalog. Run through with-e2e-db.ts.
import pg from 'pg';

const mounts = [
  ['89a8a71f-db8c-4061-a596-c625a38a0822', 'M', 'Leica M'],
  ['e0439f46-aee3-4af6-996f-e059b2d0df0e', 'S', 'Nikon rangefinder'],
  ['662adac2-c53d-4815-b397-c42506871dda', 'M42', 'Screw mount'],
  ['6ebce65b-9bca-444c-ad0f-9aabed319113', 'LTM', 'Leica screw mount'],
  ['b97113a6-1bc6-4252-a3e0-3b930ac46c4d', 'Nikon F', null],
  [
    '7dd5b07a-2cba-42f1-8a3c-7f5f8c6b09d0',
    'Canon FD',
    'Canon manual-focus SLR, FD and FL',
  ],
  ['c4f46219-2f7a-4608-b85e-842ce3c50804', 'Canon EF', null],
  ['2859b9c5-461e-4b72-94f2-be7483cf9052', 'Pentax K', null],
  ['55b072aa-7059-4172-a83e-1429b76af5b7', 'Minolta SR', null],
  ['eae3b13d-a381-4dc9-9ba6-2866c21ee2e9', 'Olympus OM', null],
  ['cbf524c1-9484-4b2d-85eb-7e112c1c6203', 'Contax/Yashica', null],
  ['e582567e-ef78-473d-a107-8dabd893fff5', 'Leica R', null],
  ['7d87422e-669f-4e01-9a91-9969369b3ac6', 'Hasselblad V', null],
  ['c532499a-dfd8-4880-a2c5-2b4fc76b49de', 'Minolta A', 'Autofocus SLR'],
  ['4fee01fb-6b0c-4803-a472-126fb5e955ee', 'Konica AR', null],
  ['e1112db9-f342-41a9-b4bc-e11c9e9a1575', 'Exakta', null],
  ['4fe9a346-0b7e-464e-a829-8b4a3f460beb', 'Mamiya 645', null],
  ['b8b0cb98-3cb4-40e5-af71-7e7497d67607', 'Mamiya RB67', null],
  ['00481c3a-9283-472d-8ae8-370ce2d60f63', 'Pentax 645', null],
  ['c8c278f7-16e4-4903-b912-a442c3d4d40b', 'Pentax 67', null],
  ['34e15ab4-83ab-42ee-800c-f6bdad23575d', 'Bronica ETR', null],
  ['2f467b0b-4075-4e1a-8fcd-c2a295e22fa3', 'Bronica SQ', null],
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  for (const mount of mounts) {
    await client.query(
      'INSERT INTO mounts (id, name, description) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      mount
    );
  }
  // The first-roll journey picks a public stock by this name.
  await client.query(
    `INSERT INTO film_stocks (id, scope, brand, name, film_type, box_iso_min, box_iso_max, box_iso_label, formats, process_recommendations)
     VALUES ('6b0f3c1e-5d0a-4a57-9a43-0f2f8c1b7a02', 'public', 'Kodak', 'Portra 400', 'colorNegative', 400, 400, '400', ARRAY['135', '120'], '[{"process": "C-41", "recommendedShootingIso": 400}]')
     ON CONFLICT DO NOTHING`
  );
} finally {
  await client.end();
}
