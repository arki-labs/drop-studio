import { context, trace } from '@opentelemetry/api';

import { composeRepos } from '@arki/dot/feature';
import { orThrow } from '@arki/failure';
import { once } from '@arki/ts';

import type { Database } from '../db';
import type { ProductRepository } from '../features/catalog/repository';
import type { StudioRepository } from '../features/studio/repository';
import { app } from '../app';
import { features } from '../features';
import { SYSTEM_VISITOR } from '../xray/types';
import { withVisitor } from '../xray/visitor';

/**
 * Boot the DOT app on the first request and share it with every request after.
 * The X-ray tracer provider must already be registered (see `xray/register.ts`
 * and `web/src/entry-server.ts`), otherwise the boot spans are lost.
 *
ok * Boot runs as the `system` visitor with the triggering request's span removed
 * from context: it is its own trace, not part of whichever request came first,
 * and every visitor may see it. (Replacing the whole context with
 * `ROOT_CONTEXT` instead stalls boot under vitest — unexplained, noted in
 * docs/plan/phase-1.md.)
 */
export const getBootedApp = once(() =>
  withVisitor(SYSTEM_VISITOR, () => orThrow(app.boot()), trace.deleteSpan(context.active())),
);

/**
 * Declared, not inferred from `features`: procedures reference this type, and
 * features reference procedures, so inferring it would be circular.
 */
export type Repositories = {
  readonly catalog: ProductRepository;
  readonly studio: StudioRepository;
};

export type RpcContext = {
  readonly db: Database;
  readonly repo: Repositories;
  /** Anonymous visitor id from the `ds_visitor` cookie; Phase 2 turns it into a sandbox key. */
  readonly visitorId: string;
  readonly headers: Headers;
};

export type CreateRpcContextInput = Pick<RpcContext, 'headers' | 'visitorId'>;

const getRepositories = once(async (): Promise<Repositories> => {
  const booted = await getBootedApp();
  return composeRepos(features, booted.services.db);
});

/** Per-request oRPC context. Cheap: the expensive parts are memoized above. */
export async function createRpcContext(input: CreateRpcContextInput): Promise<RpcContext> {
  const [booted, repo] = await Promise.all([getBootedApp(), getRepositories()]);
  return { db: booted.services.db, repo, visitorId: input.visitorId, headers: input.headers };
}
