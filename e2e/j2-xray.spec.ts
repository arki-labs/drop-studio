import { expect, test } from '@playwright/test';

import { BRIEF, signUp } from './studio';

/** J2: every AI call shows in the X-ray with its provider, model, tokens and cost. */
test('a suggestion runs on the server and the X-ray shows the AI call with its cost', async ({ page }) => {
  await signUp(page);
  await page.goto('/studio');
  await page.getByRole('textbox', { name: 'Brand brief' }).fill(BRIEF);
  await page.getByRole('button', { name: 'Suggest ideas' }).click();
  await expect(page.getByRole('list', { name: 'Suggestions' }).getByRole('listitem')).toHaveCount(2);

  const call = page.getByRole('complementary', { name: 'X-ray' }).locator('[data-xray-event="ai.call"]').first();
  await expect(call).toContainText('ai.call ollama/fake-drop:1b');
  await expect(call).toContainText('120 in · 80 out tokens');
  await expect(call).toContainText('$0.00 (local)');
  await expect(call).toContainText('arki/ai');
});
