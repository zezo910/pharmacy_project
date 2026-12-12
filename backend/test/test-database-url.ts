// The e2e tests use their own database so they never touch real data.
// CI sets TEST_DATABASE_URL; locally the default below is used.
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/pharmalink_test?schema=public';
