import { expect, test } from '@playwright/test';

import { BRIEF, editAndPublish, generateDraft, signUp } from './studio';

/**
 * J1 Brief to storefront, with the model stubbed at its HTTP boundary: the
 * real `@arki/ai` provider, schema check, database and X-ray run.
 */
test('a brief becomes a draft, the edited draft is published, and the shop lists it', async ({ page }) => {
  await signUp(page);
  await generateDraft(page, BRIEF);
  await expect(page.getByRole('heading', { name: 'Harbour Light' })).toBeVisible();
  await expect(page.getByLabel('Name')).toHaveCount(3);

  const name = await editAndPublish(page);
  // The publish step is its own span in the rail's latest receipt. Deep rows can be
  // truncated to nothing in a narrow rail, so this checks presence, not pixels.
  await expect(page.getByRole('complementary', { name: 'X-ray' }).locator('[title="studio.publish"]')).toBeAttached();

  await page.getByRole('link', { name: 'Open the shop' }).click();
  await expect(page.getByText(name)).toBeVisible();
});

test('a model answer in the wrong shape is a visible failure with a retry, and nothing is saved', async ({ page }) => {
  await signUp(page);
  await page.goto('/studio');
  await page.getByRole('textbox', { name: 'Brand brief' }).fill(`${BRIEF} INVALID`);
  await page.getByRole('button', { name: 'Generate collection' }).click();

  await expect(page.getByText('The draft did not come back in a usable shape')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page).toHaveURL(/\/studio\/?$/);
});
