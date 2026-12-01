# Velq Supply — launch checklist

Nothing below can be done in code. Tick each item before taking the first paid entry.

## Placeholders to fill (from the brief)

| Placeholder | Where it lives | How to change |
|---|---|---|
| [DOMAIN] | `NEXT_PUBLIC_SITE_URL` env var | Vercel env + Supabase/Stripe URLs |
| [CONTACT EMAIL] | `contactEmail` in settings (privacy page uses it) | /admin → Settings |
| [DRAW DATE/TIME] — planned Sun 6 Dec 2026, 8pm | Competition + giveaway close/draw, and `liveDrawAt` in settings | /admin (while competition is DRAFT) |
| [INSTAGRAM GIVEAWAY POST URL] | Giveaway `instagramPostUrl` | /admin → Giveaways |
| [SLIDE PRICES + SIZE RUNS] | Seeded as £38 and UK 4–12 with **0 stock** (black + cream) | /admin → Stock |
| [SHELL SHOP PRICE — planned £449] | Shell jacket product (DRAFT) | /admin → Stock |
| [DELIVERY PRICE] | Seeded £0 — Stripe checkout shows this | /admin → Settings |
| [GIVEAWAY AGE RULE] | Seeded "I am 18 or over" | /admin → Settings |
| [SKILL QUESTION CONFIRMATION] | "Which company owns The North Face?" (VF Corporation / Nike, Inc. / Adidas AG / Kering) | /admin → Competitions (only while DRAFT) |
| [SUPPLIER PRICE PER SHELL SIZE + LEAD TIME, IN WRITING] | Off-site — the any-size prize promise depends on it | Get it in writing |

## Photos still needed

Each one is a labelled "PHOTO SLOT" placeholder today. Replace the file, keeping the same name:

- `public/prizes/shell-1.jpg` … `shell-5.jpg` — the hero jacket. shell-1 is the full-bleed hero; 2–5 are detail shots and the shop gallery.
- `public/prizes/stockx-shell.png` — your StockX screenshot (Listed £662 / Last Sale £427). Re-check on launch day.
- `public/giveaway/slides-1.jpg` … `slides-3.jpg` — your black slides.
- `public/shop/yeezy-slide-black-1.jpg`, `-2.jpg`, `public/shop/yeezy-slide-cream-1.jpg`, `-2.jpg` — shop photos.
- `public/shop/mm6-hoodie-navy-1.jpg`, `public/shop/mm6-hoodie-black-1.jpg` — only needed if you ever publish the MM6 hoodies.

Or upload new photos in /admin; uploads go to Supabase Storage.

## Keys and accounts

- Supabase project: database URLs, anon key, service role key, public `velq-media` bucket, email auth, redirect URL.
- Stripe: live secret key, webhook endpoint + signing secret, Apple Pay / Google Pay switched on.
- Resend: API key, verified sending domain, `EMAIL_FROM`.
- `ADMIN_EMAILS` and `ADMIN_NOTIFY_EMAIL` set to your address.
- Optional: Meta Pixel, TikTok Pixel and GA4 IDs.

## Human decisions — kept out of code on purpose

- **MM6 hoodies:** stay DRAFT with quantities UNCONFIRMED until you re-count. Publishing asks you to confirm.
- **Every stock quantity:** the slides are seeded at 0 per size until you enter real counts.
- **Legal wording:**
  - Have a lawyer check `/legal/terms`, `/legal/free-entry`, `/legal/giveaway-terms`, `/legal/privacy`, `/legal/shop-terms` and the skill question's difficulty **before the first paid entry**.
  - The research quote was around £1,195, up to 21 days.
  - No paid Meta ads until that's done.
- **Burberry tees:** not on the site anywhere. Keep it that way.

## Go-live steps (in order)

1. Replace the photos and fill every placeholder above.
2. Get the legal check done.
3. /admin → Competitions → Supreme x TNF: confirm the question, dates and copy → status **LIVE**.
4. /admin → Giveaways → Free Yeezy Slides: add the Instagram post URL → status **LIVE**.
5. /admin → Stock: enter slide counts and prices → **LIVE**. Shell jacket price → **LIVE** when ready.
6. Run the tests below on the live site with Stripe in test mode, then switch to live keys.

## Tests to run by hand

- [ ] One real giveaway entry end to end. Check the email arrives and a second entry with the same email or handle is blocked.
- [ ] One test-mode ticket purchase: skill question → Stripe → pack reveal → email → /my-tickets.
- [ ] One wrong skill answer: no Stripe page, no charge.
- [ ] One test-mode shop order: stock drops by one, confirmation email, mark dispatched with tracking, dispatch email.
- [ ] One postal entry logged in admin: ticket number allocated from the same pool.
- [ ] Phone check at 390px: giveaway entry under a minute, ticket purchase under two.

## Traffic plan (the job after the build)

- Two faceless posts a day on Instagram and TikTok: one day-in-the-life from the stockroom, one reseller meme.
- Stories point at the free giveaway daily.
- Pin the giveaway post and push it in every caption.
- Make the 6 December live draw the content event: film it, save it, publish the winner, fill the winners wall.
