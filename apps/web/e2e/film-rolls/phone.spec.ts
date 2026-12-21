import { devices } from '@playwright/test';

import type { FilmRoll } from '@roll-bound/contracts';

import { expect, test } from '../auth/auth-fixtures';
import { addCamera } from '../gear/camera-actions';
import { signInTo } from '../gear/lens-actions';
import { addRolls, addStock } from '../home/home-actions';
import { read } from '../support/api';

// Release check (MVP 14): phone emulation, not a real device.
test.use({ ...devices['Pixel 7'] });

test('a phone finds the loaded camera and records an unload', async ({
  page,
  registeredUser,
}) => {
  await signInTo(page, registeredUser);
  const camera = await addCamera(page);
  const [roll] = await addRolls(page, await addStock(page), 'loaded', 1, {
    loading: {
      cameraId: camera.id,
      loadedDate: null,
      unloadedDate: null,
      exposedFrames: null,
      shootingNotes: null,
    },
  });
  // Lookup: the camera list marks the loaded camera, and Home names the camera of the roll.
  await page.goto('/gear/cameras');
  await expect(
    page.getByRole('row').filter({ hasText: 'Nikon S2' })
  ).toContainText('Loaded');
  await page.goto('/');
  const group = page.getByRole('region', { name: 'Loaded' });
  await expect(group).toContainText('Nikon S2');

  // Update: open the roll, unload it and save.
  await group.getByRole('link').first().click();
  await expect(page).toHaveURL(`/film/rolls/${roll!.id}`);
  await page.getByRole('button', { name: 'Unload roll' }).click();
  await page.getByLabel('Exposed frames').fill('24');
  await page.getByRole('button', { name: 'Save unloading' }).click();
  await expect
    .poll(
      async () =>
        (await read<FilmRoll>(page, `/api/film-rolls/${roll!.id}`)).status
    )
    .toBe('exposed');
  await page.goto('/gear/cameras');
  await expect(
    page.getByRole('row').filter({ hasText: 'Nikon S2' })
  ).not.toContainText('Loaded');
});
