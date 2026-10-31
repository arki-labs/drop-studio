import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export const BRIEF =
  'Fathom Goods makes calm, useful things for a kitchen that faces the sea. This autumn: harbour lights, warm wool, slow mornings.';

/** A password long enough for the auth's minimum. */
export const PASSWORD = 'a long enough password';

/**
 * Open the studio as a guest, get sent to sign-in, create a fresh account, and
 * land back in the studio. Returns the new account's email.
 */
export async function signUp(page: Page): Promise<string> {
  const email = `merchant-${Date.now().toString(36)}@drop-studio.test`;
  await page.goto('/studio');
  await expect(page).toHaveURL(/\/sign-in\?redirect=/);
  await page.getByRole('link', { name: 'Create an account' }).click();
  await page.getByLabel('Name').fill('Merchant');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/studio\/?$/);
  return email;
}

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
