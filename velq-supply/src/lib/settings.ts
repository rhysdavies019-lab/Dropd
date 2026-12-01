import { prisma, type Db, type Tx } from "./db";
import { LAUNCH } from "./launch";

export async function getSettings(db: Db | Tx = prisma) {
  const existing = await db.setting.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return db.setting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, liveDrawAt: LAUNCH.drawAt, postalInstructions: LAUNCH.postalInstructions },
  });
}

export type Settings = Awaited<ReturnType<typeof getSettings>>;
