import "dotenv/config";

import { disconnectDemoSeed, printSeedSummary, runDemoSeed } from "./demo-seed";
import { isDryRunRequested } from "./seed-safety";

// Development entry point: `prisma db seed` / `npm run dev`
runDemoSeed({
  dryRun:
    isDryRunRequested(process.env.SEED_DRY_RUN) ||
    process.argv.includes("--dry-run"),
})
  .then(printSeedSummary)
  .catch((error) => {
    console.error("Failed to seed MedOrch demo data:", error);
    process.exitCode = 1;
  })
  .finally(disconnectDemoSeed);
