import { randomUUID } from 'node:crypto';

import { setRole } from '../auth/auth-actions';
import { expect, test } from '../auth/auth-fixtures';
import { signInTo } from '../gear/lens-actions';

test('LB6: only the photographer sees their star and private notes', async ({
  page,
  registeredUser,
  otherRegisteredUser,
}) => {
  // An administrator adds a public lab.
  setRole(otherRegisteredUser.email, 'admin');
  await signInTo(page, otherRegisteredUser);
  const name = `E2E catalog lab ${randomUUID()}`;
  const response = await page.request.post('/api/admin/labs', {
    headers: { Origin: new URL(page.url()).origin },
    data: { id: randomUUID(), name, city: 'Valencia' },
  });
  expect(response.status()).toBe(201);
  const { id } = (await response.json()) as { id: string };
  await page.context().clearCookies();

  // The photographer stars it from the list and writes private notes.
  await signInTo(page, registeredUser);
  await page.goto(`/film/labs?search=${encodeURIComponent(name)}`);
  const star = page.getByRole('button', { name: `Favorite, ${name}` });
  await star.click();
  await expect(page.getByText(`${name} added to favorites.`)).toBeVisible();
  await expect(star).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/film/labs?favorites=1&sort=favorites');
  await expect(
    page.getByRole('button', { name: 'Favorites only' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', { name })).toBeVisible();

  await page.goto(`/film/labs/${id}`);
  await expect(
    page.getByRole('heading', { name: 'Your notes, only you can see them' })
  ).toBeVisible();
  const notes = page.getByRole('textbox', { name: 'Notes' });
  await notes.focus();
  await notes.pressSequentially('Ask for Marta at the counter.');
  await page.getByRole('button', { name: 'Save notes' }).click();
  await expect(page.getByText('Your notes saved.')).toBeVisible();
  await page.reload();
  await expect(notes).toContainText('Ask for Marta at the counter.');
  await expect(
    page.getByRole('button', { name: `Favorite, ${name}` })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Valencia')).toBeVisible();
  await page.context().clearCookies();

  // The administrator, another account, sees neither.
  await signInTo(page, otherRegisteredUser);
  await page.goto(`/film/labs/${id}`);
  await expect(
    page.getByRole('button', { name: `Favorite, ${name}` })
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('textbox', { name: 'Notes' })).not.toContainText(
    'Marta'
  );
});
