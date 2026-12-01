// Launch defaults used ONCE by the seed / first settings row.
// After seeding, every one of these lives in the database and is edited in /admin.
// [DRAW DATE/TIME — planned Sun 6 Dec 2026, 8pm] — confirm, then change in /admin/settings.
const drawAt = new Date("2026-12-06T20:00:00Z"); // 8pm UK (GMT in December)

export const LAUNCH = {
  drawAt,
  closesAt: drawAt,
  postalInstructions:
    "Send one unenclosed postcard per entry, by first or second class post, with: your full name, postal address, email, phone number, the name of the competition, and your answer to the skill question. You need a Velq Supply account registered with the same email. One ticket per postcard. Postcards must arrive before the competition closes.",
};
