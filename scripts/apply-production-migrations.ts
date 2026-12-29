import 'dotenv/config';

import { spawnSync } from 'node:child_process';

// Runs as part of `postbuild` on Vercel production builds, before the demo
// refresh. Everywhere else (local builds, CI, preview deployments) it exits
// without touching any database.
function shouldApplyProductionMigrations(
  env: Record<string, string | undefined> = process.env,
) {
  return env.VERCEL === '1' && env.VERCEL_ENV === 'production';
}

function main() {
  if (!shouldApplyProductionMigrations()) {
    console.log(
      '[migrate] Production migrations skipped: not a Vercel production deployment.',
    );
    return;
  }

  if (!process.env.DATABASE_URL?.trim()) {
    console.error(
      '[migrate] DATABASE_URL is required to apply production migrations.',
    );
    process.exitCode = 1;
    return;
  }

  const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const result = spawnSync(command, ['prisma', 'migrate', 'deploy'], {
    stdio: 'inherit',
    env: process.env,
  });

  if (result.error) {
    console.error(
      '[migrate] Failed to start prisma migrate deploy:',
      result.error.message,
    );
    process.exitCode = 1;
    return;
  }

  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    return;
  }

  console.log('[migrate] Production migrations are up to date.');
}

main();
