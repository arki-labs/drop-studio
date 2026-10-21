import { createServer } from 'node:http';
import type { Server } from 'node:http';

import { z } from '@arki/contracts';

/**
 * A stand-in for Ollama's HTTP API, for tests and e2e runs: the AI step is
 * stubbed at the provider boundary, so `@arki/ai`, the schema check, the
 * X-ray event and everything above them run for real.
 *
 * It answers `GET /api/tags` (one model, `FAKE_MODEL`) and `POST /api/chat`.
 * The answer is picked from the JSON schema the caller sends as `format`. A
 * prompt that contains `INVALID_MARKER` gets a collection whose prices are not
 * integer cents, so the schema rejects it.
 */
export const FAKE_MODEL = 'fake-drop:1b';
export const INVALID_MARKER = 'INVALID';

const chatRequestSchema = z.object({
  model: z.string(),
  messages: z.array(z.object({ role: z.string(), content: z.string() })),
  format: z.object({ properties: z.record(z.string(), z.unknown()) }).optional(),
});

const COLLECTION = {
  title: 'Harbour Light',
  products: [
    {
      name: 'Lighthouse Mug',
      tagline: 'A tall mug striped like the harbour light.',
      description: 'Wheel-thrown stoneware with a red and white band glaze. Holds 400 ml.',
      category: 'ceramics',
      priceCents: 3400,
      material: 'Stoneware',
      colorway: 'Signal red / chalk',
    },
    {
      name: 'Pilot Scarf',
      tagline: 'Merino, knitted for the wind off the pier.',
      description: 'A long scarf in undyed merino with a navy edge. Soft enough for every day.',
      category: 'textiles',
      priceCents: 6800,
      material: 'Merino wool',
      colorway: 'Undyed / navy',
    },
    {
      name: 'Night Chart Print',
      tagline: 'The harbour lights, printed in two inks.',
      description: 'A risograph print of the harbour at night on recycled A3 stock.',
      category: 'paper',
      priceCents: 2800,
      material: 'Risograph on recycled paper',
      colorway: 'Midnight / amber',
    },
  ],
} as const;

const SUGGESTIONS = {
  suggestions: [
    { kind: 'tagline', text: 'Made by the sea, for slow mornings.' },
    { kind: 'product', text: 'A salt-glazed butter dish with a wooden lid.' },
  ],
} as const;

function answerFor(raw: string): unknown {
  const request = chatRequestSchema.parse(JSON.parse(raw));
  const fields = Object.keys(request.format?.properties ?? {});
  if (fields.includes('suggestions')) return SUGGESTIONS;
  const prompt = request.messages.map(message => message.content).join('\n');
  if (prompt.includes(INVALID_MARKER)) {
    return { ...COLLECTION, products: COLLECTION.products.map(product => ({ ...product, priceCents: 34.5 })) };
  }
  return COLLECTION;
}

function chatResponse(model: string, content: unknown) {
  return {
    model,
    created_at: new Date().toISOString(),
    message: { role: 'assistant', content: JSON.stringify(content) },
    done: true,
    done_reason: 'stop',
    prompt_eval_count: 120,
    eval_count: 80,
    total_duration: 1,
  };
}

export type FakeOllama = { readonly url: string; close(): Promise<void> };

export function startFakeOllama(options: { port: number; host?: string }): Promise<FakeOllama> {
  const host = options.host ?? '127.0.0.1';
  const server: Server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      response.setHeader('content-type', 'application/json');
      if (request.method === 'GET' && request.url === '/api/tags') {
        response.end(JSON.stringify({ models: [{ name: FAKE_MODEL }] }));
        return;
      }
      if (request.method === 'POST' && request.url === '/api/chat') {
        const raw = Buffer.concat(chunks).toString('utf8');
        response.end(JSON.stringify(chatResponse(FAKE_MODEL, answerFor(raw))));
        return;
      }
      response.statusCode = 404;
      response.end(JSON.stringify({ error: 'not found' }));
    });
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(options.port, host, () => {
      resolve({
        url: `http://${host}:${options.port}`,
        close: () =>
          new Promise<void>(done => {
            server.close(() => {
              done();
            });
          }),
      });
    });
  });
}
