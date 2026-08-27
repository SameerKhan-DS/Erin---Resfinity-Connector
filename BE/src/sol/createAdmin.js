// Creates a real Admin account. Not a signup page — this is internal
// tooling for a small, trusted set of people (same reasoning as why
// Consumers are managed via the admin panel, not self-service), so a CLI
// script is the right amount of UI, not too little.
//
// Usage (from BE/): node src/sol/createAdmin.js --email=jane@company.com --name="Jane Doe" --password=...
// Args, not an interactive readline prompt — this project's other scripts
// (sol:ingest-stub, sol:loadtest) are already argument-driven, and an
// interactive prompt needs a real TTY that isn't guaranteed available
// everywhere this might run (same reason `prisma migrate dev` isn't used
// in this project's own migration workflow — see plan.md).
import "dotenv/config";
import { prisma } from "./db.js";
import { hashPassword } from "./adminAuth.js";

function parseArgs() {
  const args = {};
  for (const arg of process.argv.slice(2)) {
    const match = arg.match(/^--([^=]+)=(.*)$/);
    if (match) args[match[1]] = match[2];
  }
  return args;
}

async function main() {
  const { email, name, password } = parseArgs();

  if (!email || !name || !password) {
    console.error("Usage: node src/sol/createAdmin.js --email=you@company.com --name=\"Your Name\" --password=...");
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("Password must be at least 8 characters.");
    process.exit(1);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await prisma.admin.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    console.error(`An admin with email "${normalizedEmail}" already exists (id: ${existing.id}).`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const admin = await prisma.admin.create({
    data: { email: normalizedEmail, name: name.trim(), passwordHash, enabled: true },
  });

  console.log(`\nCreated admin "${admin.name}" <${admin.email}> (id: ${admin.id}).`);
  console.log("They can log in at /login with the email and password you just set.\n");

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
