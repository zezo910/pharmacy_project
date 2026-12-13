import { execSync } from 'node:child_process';
import { testDatabaseUrl } from './test-database-url.js';

// Runs once before all e2e tests: creates the tables in the test database.
export default function setup() {
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
  });
}
