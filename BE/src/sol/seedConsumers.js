import { prisma } from "./db.js";
import { generateClientId, generateClientSecret, hashSecret } from "./consumerAuth.js";

// The two consumers named in the brief. Solmar defaults to canonical JSON,
// Resfinity to its XML adapter — confirmed with the user, matches their
// names directly.
const KNOWN_CONSUMERS = [
  { name: "Solmar", defaultFormat: "canonical" },
  { name: "Resfinity", defaultFormat: "resfinity" },
];

// Only creates what's missing — never regenerates an existing consumer's
// secret on restart, which would silently break whoever already has it.
// A seeded consumer's plaintext secret is only ever shown here, in the
// startup log, the moment it's created — same "shown once" principle as the
// FE's create/rotate reveal modal, just surfaced through server logs since
// nobody clicked a "create" button for these two.
export async function seedKnownConsumers() {
  for (const { name, defaultFormat } of KNOWN_CONSUMERS) {
    const existing = await prisma.consumer.findFirst({ where: { name } });
    if (existing) continue;

    const clientId = generateClientId();
    const clientSecret = generateClientSecret();
    const clientSecretHash = await hashSecret(clientSecret);

    await prisma.consumer.create({
      data: { name, clientId, clientSecretHash, defaultFormat, enabled: true },
    });

    console.log(`\n[seedConsumers] Created consumer "${name}":`);
    console.log(`  clientId:     ${clientId}`);
    console.log(`  clientSecret: ${clientSecret}  (save this now — it will not be shown again)\n`);
  }
}
