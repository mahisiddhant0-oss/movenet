import "dotenv/config";

import { prisma } from "../src/integrations/prisma/client.js";

const inputEmail = process.argv[2]?.trim().toLowerCase();

if (!inputEmail || !/^\S+@\S+\.\S+$/.test(inputEmail)) {
  console.error("Usage: npm run admin:promote -- user@example.com");
  process.exitCode = 1;
} else {
  try {
    const user = await prisma.user.findUnique({
      where: { email: inputEmail },
      select: { id: true, email: true, role: true }
    });

    if (!user) {
      console.error("No user exists with that email address. Register the account first.");
      process.exitCode = 1;
    } else if (user.role === "ADMIN") {
      console.info("The account is already an administrator.");
    } else {
      await prisma.$transaction(async (transaction) => {
        await transaction.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
        await transaction.auditLog.create({
          data: {
            action: "ADMIN_BOOTSTRAPPED",
            entityType: "USER",
            entityId: user.id,
            metadata: { email: user.email, previousRole: user.role }
          }
        });
      });
      console.info("Administrator role granted. Sign in again to obtain a fresh access token.");
    }
  } finally {
    await prisma.$disconnect();
  }
}
