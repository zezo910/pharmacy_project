import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './test/test-database-url.js';

// End-to-end tests: they start the real app and talk to a real PostgreSQL
// test database.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      DATABASE_URL: testDatabaseUrl,
      // Test-only signing key for pharmacist logins (not used anywhere real).
      JWT_SECRET: process.env.TEST_JWT_SECRET ?? 'e2e-only-secret-for-pharmalink-tests-0123456789',
    },
    globalSetup: ['./test/global-setup.ts'],
    fileParallelism: false, // the test files share one database
  },
});
