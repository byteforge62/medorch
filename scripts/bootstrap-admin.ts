
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, UserRole, UserStatus } from "../src/generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const expectedHost = process.env.SEED_EXPECTED_HOST;
const confirmed = process.env.SEED_CONFIRM_PRODUCTION === "true";

async function main() {
  if (!confirmed || !databaseUrl || !email || !expectedHost) {
    throw new Error(
      "Require DATABASE_URL, ADMIN_EMAIL, SEED_EXPECTED_HOST and SEED_CONFIRM_PRODUCTION=true.",
    );
  }

  const url = new URL(databaseUrl);

  if (url.hostname !== expectedHost || url.hostname.includes("localhost")) {
    throw new Error("Database host does not match the expected production host.");
  }

  const adapter = new PrismaPg({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      throw new Error("No existing account found for ADMIN_EMAIL. Register first.");
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        approvedAt: user.approvedAt ?? new Date(),
      },
      select: { email: true, role: true, status: true },
    });

    console.log("Administrator provisioned:", updated);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Admin bootstrap failed:", error);
  process.exitCode = 1;
});
