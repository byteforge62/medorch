import "dotenv/config";

import { disconnectDemoSeed, runDemoSeed } from "./demo-seed";

// Development entry point: `prisma db seed` / `npm run dev`
runDemoSeed()
  .catch((error) => {
    console.error("Failed to seed MedOrch demo data:", error);
    process.exitCode = 1;
  })
  .finally(disconnectDemoSeed);
