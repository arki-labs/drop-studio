import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export const BRIEF =
  'Fathom Goods makes calm, useful things for a kitchen that faces the sea. This autumn: harbour lights, warm wool, slow mornings.';

/** Write the brief, generate, and land on the draft editor. */
export async function generateDraft(page: Page, brief: string, timeout = 60_000): Promise<void> {
  await page.goto('/studio');
  await page.getByRole('textbox', { name: 'Brand brief' }).fill(brief);
  await page.getByRole('button', { name: 'Generate collection' }).click();
  await expect(page).toHaveURL(/\/studio\/col/, { timeout });
}

/** Rename the first product, publish, and return the new name. */
export async function editAndPublish(page: Page): Promise<string> {
  const name = `Beacon Mug ${Date.now().toString(36)}`;
  await page.getByLabel('Name').first().fill(name);
  await page.getByRole('button', { name: 'Publish to the shop' }).click();
  await expect(page.getByText('On the shelf.')).toBeVisible();
  return name;
}
