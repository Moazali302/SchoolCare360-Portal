import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The first grid of a file takes a few seconds on a busy machine such as a CI runner.
  test: { testTimeout: 20_000 },
});
