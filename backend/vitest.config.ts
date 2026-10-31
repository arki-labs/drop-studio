import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Each studio test file serves its own fake Ollama on the same port, so files run one at a time.
    fileParallelism: false,
    // The studio test serves a fake Ollama on this port (src/ai/fake-ollama.ts).
    env: {
      NODE_ENV: 'test',
      LLM_PROVIDER: 'ollama',
      LLM_MODEL: 'fake-drop:1b',
      OLLAMA_BASE_URL: 'http://127.0.0.1:3479',
    },
  },
});
