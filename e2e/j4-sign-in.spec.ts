import { expect, test } from '@playwright/test';

import { PASSWORD, signUp } from './studio';

/** J4: the studio is for signed-in merchants. A guest is sent to sign-in and comes back after it. */
test('a merchant signs up, signs out, is kept out of the studio, and signs back in', async ({ page }) => {
  const email = await signUp(page);

  await page.getByRole('link', { name: 'Sign out' }).click();
  await expect(page.getByText(`You are signed in as ${email}.`)).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('You are signed out')).toBeVisible();

  await page.goto('/studio');
  await expect(page).toHaveURL(/\/sign-in\?redirect=/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/studio\/?$/);
  await expect(page.getByRole('heading', { name: 'From a brief to a shelf' })).toBeVisible();
});
