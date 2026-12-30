import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  test: {
    environment: 'node',
    // 失败示范独立运行，不能让日常检查靠跳过或反转断言通过。
    include:
      mode === 'failure'
        ? ['tests/failure/**/*.test.ts']
        : ['packages/*/tests/**/*.test.ts', 'tests/scenarios/**/*.test.ts'],
    allowOnly: false,
    passWithNoTests: false,
    reporters: ['verbose'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      // 运行编译后的公开入口，按 TypeScript source map 回溯行号。
      include: ['packages/*/dist/lib/**/*.js'],
      exclude: ['**/raw-config.js'],
    },
  },
}));
