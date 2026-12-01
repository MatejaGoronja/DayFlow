import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const roleNames = ["user", "pro", "admin"];
  for (const name of roleNames) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const passwordHash = await bcrypt.hash("Test1234", 10);
  const users = [
    { name: "Test User", email: "user@test.com", role: "user" },
    { name: "Test Pro", email: "pro@test.com", role: "pro" },
    { name: "Test Admin", email: "admin@test.com", role: "admin" },
  ];

  for (const u of users) {
    const role = await prisma.role.findUniqueOrThrow({ where: { name: u.role }});
    await prisma.user.upsert({
        where: { email: u.email },
        update: {},
        create: {
            name: u.name,
            email: u.email,
            passwordHash,
            roleId: role.id,
            settings: { create: {} },
        },
    });
  }

  console.log("Seed finished.");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());
