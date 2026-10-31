import { isFailure } from '@arki/failure';
import { errorMap, orThrowRpc } from '@arki/failure/orpc';

import { aiCallLimiter } from '../../../ai/call-limit';
import { AiCallLimitReached, AiGenerationFailed, AiProviderMissing, AiStudioBusy } from '../../../ai/failures';
import { probeProvider } from '../../../ai/probe';
import { aiSettings } from '../../../ai/settings';
import { authedProcedure } from '../../../core/orpc';
import { CollectionAlreadyPublished, CollectionNotFound } from '../failures';
import { generateCollection, suggestForBrief } from '../generate';
import { briefInput, collectionIdInput, publishInput } from '../types';

const aiErrors = errorMap(AiProviderMissing, AiGenerationFailed, AiCallLimitReached, AiStudioBusy);

/**
 * The merchant's studio. Every procedure needs a signed-in merchant, and each
 * one sees only that merchant's collections. The model calls (`suggest`,
 * `generate`) also spend from a per-account and a studio-wide budget before
 * they run.
 */
export const studioRouter = {
  /**
   * Is a model provider ready? The studio shows the brief form when it is,
   * and the "set up a provider" screen when it is not. Never fails.
   */
  provider: authedProcedure.handler(async () => {
    const result = await probeProvider();
    if (isFailure(result)) return { ready: false as const, ...result.data };
    return { ready: true as const, ...result };
  }),

  /** Two or three ideas for the brief being typed. Runs on the server: the browser never calls a provider. */
  suggest: authedProcedure
    .errors(aiErrors)
    .input(briefInput)
    .handler(async ({ context, input, errors, signal }) => {
      orThrowRpc(aiCallLimiter.take('suggest', context.principal.user.id), errors);
      return orThrowRpc(await suggestForBrief(input.brief, signal), errors);
    }),

  /** Generate a draft collection from the brief and store it as the caller's. */
  generate: authedProcedure
    .errors(aiErrors)
    .input(briefInput)
    .handler(async ({ context, input, errors, signal }) => {
      const ownerId = context.principal.user.id;
      orThrowRpc(aiCallLimiter.take('generate', ownerId), errors);
      const generated = orThrowRpc(await generateCollection(input.brief, signal), errors);
      const draft = await context.repo.studio.createDraft({ ownerId, brief: input.brief, generated, ...aiSettings() });
      return { collectionId: draft.id };
    }),

  /** One of the caller's collections, draft or published, for the editor. */
  collection: authedProcedure
    .errors(errorMap(CollectionNotFound))
    .input(collectionIdInput)
    .handler(async ({ context, input, errors }) =>
      orThrowRpc(await context.repo.studio.find(input.collectionId, context.principal.user.id), errors),
    ),

  /** The caller's latest collections, newest first. */
  collections: authedProcedure.handler(({ context }) => context.repo.studio.list(context.principal.user.id)),

  /** Approve the edited products of one of the caller's collections and put them on the shelf. */
  publish: authedProcedure
    .errors(errorMap(CollectionNotFound, CollectionAlreadyPublished))
    .input(publishInput)
    .handler(async ({ context, input, errors }) =>
      orThrowRpc(
        await context.repo.studio.publish(input.collectionId, context.principal.user.id, input.products),
        errors,
      ),
    ),
};
