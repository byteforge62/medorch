import "dotenv/config";

import { disconnectDemoSeed, printSeedSummary, runDemoSeed } from "./demo-seed";
import {
  assertSeedDatabaseTarget,
  isDryRunRequested,
  isProductionSeedConfirmed,
} from "./seed-safety";

async function main() {
  // Two explicit signals: one acknowledges production, one names the expected host
  if (!isProductionSeedConfirmed(process.env.SEED_CONFIRM_PRODUCTION)) {
    throw new Error(
      "Refusing to seed: set SEED_CONFIRM_PRODUCTION=true after checking the target database.",
    );
  }

  const target = assertSeedDatabaseTarget(process.env.DATABASE_URL, {
    mode: "production",
    expectedHost: process.env.SEED_EXPECTED_HOST,
  });

  // Host and database only; credentials never reach the log
  console.log(`[seed] production target: ${target.host}/${target.database}`);

  const summary = await runDemoSeed({
    mode: "production",
    dryRun:
      isDryRunRequested(process.env.SEED_DRY_RUN) ||
      process.argv.includes("--dry-run"),
    userPassword: process.env.DEMO_SEED_PASSWORD,
  });

  printSeedSummary(summary);
  console.log(
    "[seed] No existing row was deleted; existing rows were reused as they are.",
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed MedOrch production demo data:", error);
    process.exitCode = 1;
  })
  .finally(disconnectDemoSeed);
