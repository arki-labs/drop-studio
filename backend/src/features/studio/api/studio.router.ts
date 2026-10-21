import { isFailure } from '@arki/failure';
import { errorMap, orThrowRpc } from '@arki/failure/orpc';

import { AiGenerationFailed, AiProviderMissing } from '../../../ai/failures';
import { probeProvider } from '../../../ai/probe';
import { aiSettings } from '../../../ai/settings';
import { publicProcedure } from '../../../core/orpc';
import { CollectionAlreadyPublished, CollectionNotFound } from '../failures';
import { generateCollection, suggestForBrief } from '../generate';
import { briefInput, collectionIdInput, publishInput } from '../types';

const aiErrors = errorMap(AiProviderMissing, AiGenerationFailed);

export const studioRouter = {
  /**
   * Is a model provider ready? The studio shows the brief form when it is,
   * and the "set up a provider" screen when it is not. Never fails.
   */
  provider: publicProcedure.handler(async () => {
    const result = await probeProvider();
    if (isFailure(result)) return { ready: false as const, ...result.data };
    return { ready: true as const, ...result };
  }),

  /** Two or three ideas for the brief being typed. Runs on the server: the browser never calls a provider. */
  suggest: publicProcedure
    .errors(aiErrors)
    .input(briefInput)
    .handler(async ({ input, errors, signal }) => orThrowRpc(await suggestForBrief(input.brief, signal), errors)),

  /** Generate a draft collection from the brief and store it. */
  generate: publicProcedure
    .errors(aiErrors)
    .input(briefInput)
    .handler(async ({ context, input, errors, signal }) => {
      const generated = orThrowRpc(await generateCollection(input.brief, signal), errors);
      const draft = await context.repo.studio.createDraft({ brief: input.brief, generated, ...aiSettings() });
      return { collectionId: draft.id };
    }),

  /** A draft (or published) collection, for the editor. */
  collection: publicProcedure
    .errors(errorMap(CollectionNotFound))
    .input(collectionIdInput)
    .handler(async ({ context, input, errors }) =>
      orThrowRpc(await context.repo.studio.find(input.collectionId), errors),
    ),

  /** The latest collections, newest first. */
  collections: publicProcedure.handler(({ context }) => context.repo.studio.list()),

  /** Approve the edited products and put them on the shelf. */
  publish: publicProcedure
    .errors(errorMap(CollectionNotFound, CollectionAlreadyPublished))
    .input(publishInput)
    .handler(async ({ context, input, errors }) =>
      orThrowRpc(await context.repo.studio.publish(input.collectionId, input.products), errors),
    ),
};
