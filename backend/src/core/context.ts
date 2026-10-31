import { context, trace } from '@opentelemetry/api';

import { orThrow } from '@arki/failure';
import { once } from '@arki/ts';

import type { Principal } from '../auth/unit';
import type { Database } from '../db';
import { app } from '../app';
import { createProductRepository } from '../features/catalog/repository';
import { createStudioRepository } from '../features/studio/repository';
import { SYSTEM_VISITOR } from '../xray/types';
import { withVisitor } from '../xray/visitor';

/**
 * Boot the DOT app on the first request and share it with every request after.
 * The X-ray tracer provider must already be registered (see `xray/register.ts`
 * and `web/src/entry-server.ts`), otherwise the boot spans are lost.
 *
 * Boot runs as the `system` visitor with the triggering request's span removed
 * from context: it is its own trace, not part of whichever request came first,
 * and every visitor may see it. (Replacing the whole context with
 * `ROOT_CONTEXT` instead stalls boot under vitest — unexplained, noted in
 * docs/plan/phase-1.md.)
 */
export const getBootedApp = once(() =>
  withVisitor(SYSTEM_VISITOR, () => orThrow(app.boot()), trace.deleteSpan(context.active())),
);

/** Every repository a procedure reads through `context.repo`, built once on the booted database. */
function createRepositories(db: Database) {
  return { catalog: createProductRepository(db), studio: createStudioRepository(db) } as const;
}

export type Repositories = ReturnType<typeof createRepositories>;

export type RpcContext = {
  readonly db: Database;
  readonly repo: Repositories;
  /** Anonymous visitor id from the `ds_visitor` cookie; Phase 2 turns it into a sandbox key. */
  readonly visitorId: string;
  readonly headers: Headers;
  /** Who is calling: the signed-in merchant, or `null` for a guest. Read once per request from the session cookie. */
  readonly principal: Principal | null;
};

export type CreateRpcContextInput = Pick<RpcContext, 'headers' | 'visitorId'>;

const getRepositories = once(async (): Promise<Repositories> => {
  const booted = await getBootedApp();
  return createRepositories(booted.services.db);
});

/** Per-request oRPC context: the memoized parts above, plus one session lookup for the principal. */
export async function createRpcContext(input: CreateRpcContextInput): Promise<RpcContext> {
  const [booted, repo] = await Promise.all([getBootedApp(), getRepositories()]);
  const principal = await booted.services.auth.principal(input.headers);
  return { db: booted.services.db, repo, visitorId: input.visitorId, headers: input.headers, principal };
}
