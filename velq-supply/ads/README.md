# Velq Supply — social ads

Rendered 9:16 videos (60fps) and static graphics for Instagram / TikTok / Meta. Built with Remotion, so every frame is rendered (smooth, no screen-recording lag).

| Output | What it is |
|---|---|
| `velq-how-it-works.mp4` (15s) | App demo: phone shows the real flow — prize, pick 10 tickets, answer the question, ticket numbers — under big captions, then end card |
| `velq-free-slides.mp4` (10s) | Free giveaway offer: headline, product, 3 entry steps ticking off, end card |
| `velq-draw-countdown.mp4` (9s) | "Ends Sunday" hype: 349 tickets, £2.49, sold bar, £400 cash alternative |
| `velq-offer-feed.png` / `velq-offer-story.png` | Static offer for feed (4:5) and stories (9:16) |
| `velq-free-slides-feed.png` | Static free-giveaway offer (4:5) |

## Make them with your real photos

1. Replace the photo files in the website's `public/prizes/` and `public/giveaway/` (same filenames).
2. From this folder:

```bash
npm install
npm run render        # syncs photos, renders everything into out/
```

Preview and tweak timing in the browser with `npm run dev` (Remotion Studio).

Change prices, dates or wording in `src/kit/brand.ts` — one place.

## Rules baked in (UK CAP code for prize promotions)

Every competition ad carries: 18+, UK residents, skill question and free postal entry route, T&Cs link. The giveaway ads say no purchase necessary and carry the adidas/Yeezy disclaimer. Don't remove these lines, and don't add "deposit", "bet" or instant-win wording.

No music is baked in — add a trending sound in Instagram/TikTok when you post.
