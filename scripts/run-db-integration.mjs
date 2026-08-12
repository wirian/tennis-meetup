import { spawnSync } from 'node:child_process';

const localTestDatabaseUrl =
  'postgresql://tennis_meetup_test:local-test-only@127.0.0.1:5433/tennis_meetup_test';

const result = spawnSync('pnpm', ['--filter', '@tennis-meetup/api', 'test:integration'], {
  env: {
    ...process.env,
    NODE_ENV: 'test',
    TEST_DATABASE_URL: process.env.TEST_DATABASE_URL ?? localTestDatabaseUrl,
  },
  shell: process.platform === 'win32',
  stdio: 'inherit',
});

if (result.error) {
  console.error(`Could not start database integration tests: ${result.error.message}`);
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
}
