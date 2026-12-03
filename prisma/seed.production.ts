import "dotenv/config";

import { disconnectDemoSeed, runDemoSeed } from "./demo-seed";

async function main() {
  if (process.env.SEED_CONFIRM_PRODUCTION !== "1") {
    throw new Error(
      "Refusing to seed: run with SEED_CONFIRM_PRODUCTION=1 once you have confirmed DATABASE_URL points at the intended database.",
    );
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (
    databaseUrl === process.env.TEST_DATABASE_URL ||
    /_test(\?|$)/.test(databaseUrl)
  ) {
    throw new Error("Refusing to seed a test database.");
  }

  // RunDemoSeed rejects a missing or short DEMO_SEED_PASSWORD before writing
  await runDemoSeed({
    allowProduction: true,
    userPassword: process.env.DEMO_SEED_PASSWORD,
  });
}

main()
  .catch((error) => {
    console.error("Failed to seed MedOrch production demo data:", error);
    process.exitCode = 1;
  })
  .finally(disconnectDemoSeed);
