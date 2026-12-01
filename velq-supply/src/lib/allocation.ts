import type { TicketSource } from "@prisma/client";
import type { Tx } from "./db";

type LockedComp = {
  id: string;
  soldCount: number;
  ticketCap: number;
  maxPerPerson: number;
  status: string;
  closesAt: Date;
  liveAt: Date | null;
};

/** Locks the competition row. Every allocation for one competition is serialised behind this lock. */
export async function lockCompetition(tx: Tx, competitionId: string) {
  const rows = await tx.$queryRaw<LockedComp[]>`
    SELECT id, "soldCount", "ticketCap", "maxPerPerson", status::text AS status, "closesAt", "liveAt"
    FROM "Competition" WHERE id = ${competitionId} FOR UPDATE`;
  if (!rows[0]) throw new Error(`Competition ${competitionId} not found`);
  return rows[0];
}

export class AllocationRefusal extends Error {
  constructor(public reason: string) {
    super(reason);
  }
}

/**
 * Allocates the next `qty` sequential ticket numbers. Must run inside a transaction.
 * Throws AllocationRefusal (and allocates nothing) if the pool or per-person cap would be exceeded,
 * or the competition is no longer open.
 */
export async function allocateNumbers(
  tx: Tx,
  p: { competitionId: string; userId: string; qty: number; source: TicketSource; orderId?: string; postalEntryId?: string; at: Date; ignoreClose?: boolean },
) {
  const comp = await lockCompetition(tx, p.competitionId);
  if (comp.status !== "LIVE") throw new AllocationRefusal("The competition is no longer live.");
  if (!p.ignoreClose && comp.closesAt <= p.at) throw new AllocationRefusal("The competition closed before your payment completed.");
  if (comp.soldCount + p.qty > comp.ticketCap) throw new AllocationRefusal("The competition sold out before your payment completed.");
  const mine = await tx.ticket.count({ where: { competitionId: comp.id, userId: p.userId } });
  if (mine + p.qty > comp.maxPerPerson) throw new AllocationRefusal(`This would take you over the max of ${comp.maxPerPerson} tickets per person.`);

  const numbers = Array.from({ length: p.qty }, (_, i) => comp.soldCount + 1 + i);
  await tx.ticket.createMany({
    data: numbers.map((number) => ({
      competitionId: comp.id,
      number,
      userId: p.userId,
      source: p.source,
      orderId: p.orderId,
      postalEntryId: p.postalEntryId,
      createdAt: p.at,
    })),
  });
  await tx.competition.update({ where: { id: comp.id }, data: { soldCount: { increment: p.qty } } });
  return { numbers, comp };
}
