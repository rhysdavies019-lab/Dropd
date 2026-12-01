/** Draw-night phases: before → live (30 min before to 3h after) → after. */
export function liveWindow(drawAt: Date, now = new Date()) {
  const opens = new Date(drawAt.getTime() - 30 * 60_000);
  const closes = new Date(drawAt.getTime() + 3 * 3600_000);
  const phase = now < opens ? "before" : now <= closes ? "live" : "after";
  return { phase, opens, closes } as const;
}
