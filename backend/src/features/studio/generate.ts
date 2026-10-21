import type { AiGenerationFailed, AiProviderMissing } from '../../ai/failures';
import type { GeneratedCollection, Suggestions } from './types';
import { generateStructured } from '../../ai/generate';
import { PRODUCT_CATEGORIES } from '../catalog/types';
import { generatedCollectionSchema, suggestionsSchema } from './types';

const COLLECTION_SYSTEM = [
  'You are the merchandiser of a small maker brand.',
  'From the brand brief, draft a small product collection the brand could launch.',
  `Each product has one category out of: ${PRODUCT_CATEGORIES.join(', ')}.`,
  'Prices are integers in euro cents (a 32 euro mug is 3200). Never use decimals.',
  'Write in plain, concrete English. No exclamation marks.',
  'Answer with JSON only.',
].join('\n');

const SUGGEST_SYSTEM = [
  'You help a merchant write a brand brief.',
  'Read the draft brief and offer two or three short ideas: a tagline, or a product the brand could make.',
  'Each idea is one line, under 120 characters.',
  'Answer with JSON only.',
].join('\n');

/** Draft a 3–5 product collection from the merchant's brief. */
export function generateCollection(
  brief: string,
  signal?: AbortSignal,
): Promise<GeneratedCollection | AiProviderMissing | AiGenerationFailed> {
  return generateStructured({
    step: 'collection.generate',
    system: COLLECTION_SYSTEM,
    prompt: `Brand brief:\n${brief}\n\nDraft 3 to 5 products and a short collection title.`,
    schema: generatedCollectionSchema,
    ...(signal ? { signal } : {}),
  });
}

/** Two or three ideas for the brief the merchant is still typing. */
export function suggestForBrief(
  brief: string,
  signal?: AbortSignal,
): Promise<Suggestions | AiProviderMissing | AiGenerationFailed> {
  return generateStructured({
    step: 'brief.suggest',
    system: SUGGEST_SYSTEM,
    prompt: `Draft brief:\n${brief}`,
    schema: suggestionsSchema,
    ...(signal ? { signal } : {}),
  });
}
