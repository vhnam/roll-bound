import { randomUUID } from 'node:crypto';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera, mountNamed } from '../gear/camera-actions';
import { addLens, signInTo } from '../gear/lens-actions';

test('MT7: loads a same-mount lens from another brand, and keeps a chosen lens', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const origin = new URL(page.url()).origin;
  const post = async (path: string, data: object) => {
    const response = await page.request.post(path, {
      data,
      headers: { Origin: origin },
    });
    expect(response.ok()).toBe(true);
  };
  const stock = randomUUID();
  const roll = randomUUID();
  await post('/api/film-stocks', {
    id: stock,
    brand: 'Ilford',
    name: 'HP5',
    formats: ['135'],
  });
  await post('/api/film-rolls', {
    ids: [roll],
    filmStockId: stock,
    format: '135',
  });
  await addCamera(page);
  await addLens(page, { brand: 'Canon', model: 'FD 50' });
  const sameMount = randomUUID();
  await post('/api/gear/lenses', {
    id: sameMount,
    brand: 'Zeiss',
    model: 'Sonnar',
    nickname: null,
    mountId: (await mountNamed(page, 'S')).id,
    focalMinMm: 50,
    focalMaxMm: 50,
    maxApertureWide: 1.5,
    maxApertureTele: null,
  });

  await page.goto(`/film/rolls/${roll}`);
  await page.getByRole('button', { name: 'Load roll' }).click();
  await page.getByLabel('Camera').click();
  await page.getByRole('option', { name: 'Nikon S2' }).click();
  const lens = page.getByLabel('Lens (optional)');
  await lens.click();
  await expect(
    page.getByRole('option', { name: 'Zeiss Sonnar — Same mount' })
  ).toBeVisible();
  await expect(page.getByRole('option', { name: /Canon/ })).toHaveCount(0);
  await page.keyboard.press('Escape');

  const others = page.getByLabel('Show lenses with other mounts');
  await others.check();
  await lens.click();
  await page.getByRole('option', { name: 'Canon FD 50' }).click();
  await others.uncheck();
  await expect(lens).toContainText('Canon FD 50');

  await lens.click();
  await page.getByRole('option', { name: 'Zeiss Sonnar — Same mount' }).click();
  await expect(lens).toContainText('Zeiss Sonnar');
  await page.getByRole('button', { name: 'Save loading' }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get(`/api/film-rolls/${roll}`)).json())
          .loading?.lensId
    )
    .toBe(sameMount);
});

test('picking a different camera clears the lens, back confirmation and other-mount toggle', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const origin = new URL(page.url()).origin;
  const post = async (path: string, data: object) => {
    const response = await page.request.post(path, {
      data,
      headers: { Origin: origin },
    });
    expect(response.ok()).toBe(true);
  };
  const stock = randomUUID();
  const roll = randomUUID();
  await post('/api/film-stocks', {
    id: stock,
    brand: 'Ilford',
    name: 'HP5',
    formats: ['135'],
  });
  await post('/api/film-rolls', {
    ids: [roll],
    filmStockId: stock,
    format: '135',
  });
  await addCamera(page, { format: 'perBack' });
  await addCamera(page, { model: 'S3', format: 'perBack' });
  await addLens(page, { brand: 'Canon', model: 'FD 50' });
  await post('/api/gear/lenses', {
    id: randomUUID(),
    brand: 'Zeiss',
    model: 'Sonnar',
    nickname: null,
    mountId: (await mountNamed(page, 'S')).id,
    focalMinMm: 50,
    focalMaxMm: 50,
    maxApertureWide: 1.5,
    maxApertureTele: null,
  });

  await page.goto(`/film/rolls/${roll}`);
  await page.getByRole('button', { name: 'Load roll' }).click();
  await page.getByRole('combobox', { name: 'Camera' }).click();
  await page.getByRole('option', { name: 'Nikon S2' }).click();
  const others = page.getByLabel('Show lenses with other mounts');
  await others.check();
  const lens = page.getByLabel('Lens (optional)');
  await lens.click();
  await page.getByRole('option', { name: 'Canon FD 50' }).click();
  const back = page.getByRole('checkbox', { name: /back/i });
  await back.check();
  await expect(lens).toContainText('Canon FD 50');
  await expect(back).toBeChecked();
  await expect(others).toBeChecked();

  await page.getByRole('combobox', { name: 'Camera' }).click();
  await page.getByRole('option', { name: 'Nikon S3' }).click();
  await expect(lens).not.toContainText('Canon FD 50');
  await expect(others).not.toBeChecked();
  await expect(back).not.toBeChecked();
});
