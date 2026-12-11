import { expect, test } from '@playwright/test';

test('a visitor can try the app as a guest and save a title to My List', async ({ page }) => {
  await page.goto('/');

  // The home page loads a featured title and the content rows.
  await expect(
    page.getByRole('region', { name: 'Featured title' }).getByRole('heading', { level: 1 }),
  ).toBeVisible();
  const trending = page.getByRole('region', { name: 'Trending Now' });
  await expect(trending.getByRole('link').first()).toBeVisible();

  // Continue as a guest, with no sign-up.
  await page.getByRole('link', { name: 'Sign in' }).click();
  await page.getByRole('button', { name: 'Continue as guest' }).click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();

  // Open a title: a real browser dialog, which unit tests cannot exercise.
  const card = trending.getByRole('link').first();
  const title = (await card.getAttribute('aria-label'))!;
  await card.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: title })).toBeVisible();

  // Save it. The button flips and a confirmation appears above the dialog.
  const save = dialog.getByRole('button', { name: 'My List' });
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(`Added ${title} to My List.`)).toBeVisible();

  // Escape closes the dialog and focus goes back to the card that opened it.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(card).toBeFocused();

  // The title is on the My List page.
  await page.getByRole('link', { name: 'My List' }).click();
  await expect(page.getByRole('heading', { name: 'My List', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: title })).toBeVisible();

  // Signing out ends the session, and the list is no longer shown.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Sign in' }).first()).toBeVisible();
  await expect(page.getByText('Sign in to save titles and see them here.')).toBeVisible();
});
