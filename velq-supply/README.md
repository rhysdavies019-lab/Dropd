# VELQ SUPPLY

Raffles first, shop alongside. Next.js (App Router) + TypeScript + Tailwind, Postgres on Supabase via Prisma, Stripe Checkout, Resend email, Framer Motion. Deploys to Vercel.

- **Prize competitions:** fixed ticket cap, skill question before payment, free postal entry, guaranteed live draw, and pack-reveal of ticket numbers.
- **Free giveaway:** no payment, one entry per email and per Instagram handle.
- **Shop:** "checked in hand" stock, size variants, Royal Mail tracked delivery.
- **/admin:** you control stock, competitions, giveaways, draws, orders, leads and settings without touching code.

---

## 1. Run it locally

```bash
npm install
cp .env.example .env          # then edit — see section 2
npx prisma db push            # create tables
npm run db:seed               # starter data (real stock only, products + competition start as DRAFT)
npm run dev                   # http://localhost:3000
```

**No Supabase or Stripe yet?** Put `DEV_AUTH=1` in `.env` and add your email to `ADMIN_EMAILS`.
- You can log in with any password.
- Checkout "pays" instantly by running a fake event through the real webhook code.
- Both shortcuts are switched off automatically in production builds.

Tests (need a local Postgres; they use a separate `velq_test` database):

```bash
createdb velq_test             # once
npm test                       # money-flow tests: oversell, duplicates, 35 cap, skill question, under-18, webhooks, stock, giveaway
```

## 2. Environment variables

Every variable is listed in `.env.example` with a dummy value. Add the same keys in **Vercel → Project → Settings → Environment Variables**.

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your domain, e.g. `https://velqsupply.co.uk` |
| `DATABASE_URL` / `DIRECT_URL` | Supabase → Project Settings → Database → connection strings (pooled 6543 with `?pgbouncer=true` / direct 5432) |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Same page. Server only — used for photo uploads |
| `SUPABASE_STORAGE_BUCKET` | Name of a **public** Storage bucket you create, e.g. `velq-media` |
| `ADMIN_EMAILS` | Your email. Only these accounts can open `/admin` |
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys (use `sk_test_…` until launch) |
| `STRIPE_WEBHOOK_SECRET` | From the webhook you create in section 4 |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend → API Keys; verify your domain first |
| `ADMIN_NOTIFY_EMAIL` | Where Sell to Velq / sourcing alerts go |
| `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_TIKTOK_PIXEL_ID`, `NEXT_PUBLIC_GA4_ID` | Optional. Leave blank and nothing loads |

## 3. Supabase setup

1. Create a project in the **London (eu-west-2)** region.
2. **Authentication → Providers → Email:** turn it on and keep "Confirm email" on.
3. **Authentication → URL Configuration:**
   - Site URL: your domain.
   - Add `https://yourdomain/auth/callback` to Redirect URLs.
4. **Storage:** create a public bucket named `velq-media`.
5. From your machine, with the production `DATABASE_URL`/`DIRECT_URL` in `.env`, run `npx prisma db push` then `npm run db:seed`.
6. Register on the site with the email you put in `ADMIN_EMAILS`. That account is your admin.

## 4. Stripe setup

1. **Settings → Payment methods:** turn on Cards, Apple Pay and Google Pay.
2. **Developers → Webhooks → Add endpoint:** `https://yourdomain/api/stripe/webhook`, with these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.expired`

   Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
3. Local testing with real Stripe: `stripe listen --forward-to localhost:3000/api/stripe/webhook`, then use the `whsec_…` it prints.
4. **Discount codes:** create Promotion Codes in Stripe. Checkout has a "promo code" box. The site never invents bundle discounts.

**How the money is protected:**
- Tickets are allocated and stock is reduced **only in the verified webhook**, never on the success page.
- Every event is recorded once, and an order is only processed while it's still PENDING, under a row lock.
- If tickets sell out mid-checkout, a credit card goes over £250 in a month, or the 35-per-person cap is hit, the payment is refunded automatically.
- If a size sells out between checkout and payment, that order is refunded automatically too.

## 5. Deploy to Vercel

1. Import the repo. Set **Root Directory** to `velq-supply`.
2. Add the environment variables. The build command is already `prisma generate && next build`.
3. Point your domain at Vercel, then update `NEXT_PUBLIC_SITE_URL` and the Supabase/Stripe URLs.

---

## How to… (all in /admin)

**Publish a product**
1. **Stock → New product** (or open a seeded draft).
2. Fill in name, brand, model, colour, condition and price.
3. Upload photos. They're shrunk in your browser before upload; drag the order with the up/down buttons.
4. Add sizes with a quantity for each. Optionally give a size its own price (the MM6 hoodies use this).
5. Set status **LIVE**. If the counts are marked UNCONFIRMED, you'll be asked to confirm you've re-counted.

Notes:
- Every quantity change is logged.
- Products with orders can be archived but never permanently deleted.

**Create a competition**
1. **Competitions → New**, or edit the seeded Supreme x TNF draft.
2. Set prize, photos, headline, value line, spec rows, FAQ, ticket price, cap, max per person, close/draw times (UK time), skill question with the correct answer, and cash alternative.
3. Tick **Hero** to put it on the homepage.
4. Preview it while DRAFT — as admin you see drafts on the real pages, with a gold banner.
5. Set status **LIVE**. From then on the price, cap, dates and skill question are locked in code; copy, photos and FAQ stay editable.

**Run the draws (both on the same Instagram Live)**
1. Before going live: in **Competitions → Draw**, export the entry CSV (every allocated ticket number). Log any postcards first in **Entries → Postal**.
2. On the Live: draw a number with a verifiable random generator over 1–N (on camera), then type the winning ticket into the draw tool. It shows you the entrant.
3. After the Live: add the video URL and **Publish result**. It appears on the competition page, `/winners`, `/live` and the homepage. Then send the winner email.
4. Giveaway: open **Giveaways → Draw** and tick **Steps verified** once you've checked the winner follows and tagged 2 friends. Press **Draw** (random, logged); redraw if they don't qualify. Then add their town and video URL and publish.
5. No prize or cash goes out until the winner passes ID checks: photo ID, proof of address, payment-account ownership.

**Settings:** draw night date, live link, delivery price, postal address and instructions, referral reward (free entries or site credit — never cash), default spend limit, credit-card cap (max £250), skill-question retry cooldown, giveaway age rule, contact email.

---

## Launch checklist

See [`LAUNCH-CHECKLIST.md`](./LAUNCH-CHECKLIST.md). It lists every placeholder, photo slot and key still to fill.
