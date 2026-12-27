import "dotenv/config";

import { disconnectDemoSeed, printSeedSummary, runDemoSeed } from "../prisma/demo-seed";
import {
  assertSeedDatabaseTarget,
  demoRefreshConfigWarning,
  isDryRunRequested,
  shouldRefreshDemoData,
} from "../prisma/seed-safety";

// Runs as `postbuild` on Vercel production builds and from the deploy script.
// Everywhere else (local builds, CI, preview deployments) it exits without
// touching any database.
async function main() {
  if (!shouldRefreshDemoData()) {
    console.log("[seed] Demo data refresh skipped: not a production deployment.");
    return;
  }

  const configWarning = demoRefreshConfigWarning(process.env);

  if (configWarning) {
    console.warn(
      `[seed] WARNING: Demo data refresh skipped: ${configWarning}. The production build continues without refreshing demo data.`,
    );
    return;
  }

  const target = assertSeedDatabaseTarget(process.env.DATABASE_URL, {
    mode: "production",
    expectedHost: process.env.SEED_EXPECTED_HOST,
  });

  console.log(`[seed] refreshing demo data on ${target.host}/${target.database}`);

  const summary = await runDemoSeed({
    mode: "production",
    refresh: true,
    userPassword: process.env.DEMO_SEED_PASSWORD,
    dryRun: isDryRunRequested(process.env.SEED_DRY_RUN),
  });

  printSeedSummary(summary);
}

main()
  .catch((error) => {
    console.error("Failed to refresh MedOrch demo data:", error);
    process.exitCode = 1;
  })
  .finally(disconnectDemoSeed);
