import { expect, test } from '@playwright/test';
import { z } from 'zod';

import { BRIEF, editAndPublish, generateDraft, signUp } from './studio';

const OLLAMA = process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11434';
const MODEL = process.env.LLM_MODEL ?? 'gemma4:latest';

const tagsSchema = z.object({ models: z.array(z.object({ name: z.string() })) });

async function modelInstalled(): Promise<boolean> {
  try {
    const response = await fetch(`${OLLAMA}/api/tags`, { signal: AbortSignal.timeout(2000) });
    const tags = tagsSchema.safeParse(await response.json());
    return tags.success && tags.data.models.some(model => model.name === MODEL);
  } catch {
    return false;
  }
}

/** J1 against the real local model. Slow; run with E2E_LIVE_LLM=1. */
test('J1 on the real local model', async ({ page }) => {
  await signUp(page);
  test.skip(!(await modelInstalled()), `needs Ollama at ${OLLAMA} with ${MODEL} installed (ollama pull ${MODEL})`);
  test.setTimeout(300_000);

  await generateDraft(page, BRIEF, 240_000);
  const name = await editAndPublish(page);
  await page.getByRole('link', { name: 'Open the shop' }).click();
  await expect(page.getByText(name)).toBeVisible();
});
