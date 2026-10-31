import { expect, test } from '@playwright/test';

import { signUp } from './studio';

/** J3: no provider answers. The studio says so and never shows a draft. */
test('with Ollama unreachable the studio shows the setup screen, and the shop still works', async ({ page }) => {
  await signUp(page);
  await page.goto('/studio');
  await expect(page.getByText('Set up a provider')).toBeVisible();
  await expect(page.getByText('Ollama is not answering')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Generate collection' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByText('Set up a provider')).toBeVisible();

  await page.goto('/shop');
  await expect(page.getByRole('heading', { name: 'The autumn drop' })).toBeVisible();
});
