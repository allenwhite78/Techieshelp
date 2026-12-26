import { defineConfig } from 'vitest/config'

// Unit tests for pure tool logic (APP_PRINCIPLES 5.3): src/apps/**/*.logic.test.ts
export default defineConfig({
  test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'packages/*/*.test.ts', 'video/*.test.ts'], environment: 'node' },
})
