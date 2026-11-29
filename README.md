# xbtbed

A US marketplace where hosts list stays and guests book them, paying in USD, BTC or XBT.

## Where the build stands

**Phase 1 (Foundation): done.** Sign-in, listing creation with photos, search with map and filters,
listing pages, and the first version of the host dashboard.

| Part | Where it lives |
| --- | --- |
| Pages | `src/app/` (home, `search`, `rooms/[id]`, `host`, `signin`, `account`) |
| Database design | `prisma/schema.prisma`, changes in `prisma/migrations/` |
| Sign-in | `src/auth.ts` (email link through Resend, plus Google) |
| Price calculation | `src/lib/pricing.ts` (tested in `src/lib/pricing.test.ts`) |
| Search | `src/lib/search.ts` (PostGIS map-area search) |
| Settings list | `.env.example` |

Money is stored as whole numbers: US cents for USD, satoshis for BTC and XBT.

## Settings needed on Vercel

See `.env.example`. Phase 1 needs: the Neon database addresses, `AUTH_SECRET`, `AUTH_RESEND_KEY`,
the three Cloudinary keys and `NEXT_PUBLIC_MAPBOX_TOKEN`. Google sign-in is optional.

Vercel runs `npm run vercel-build`, which applies database changes (`prisma migrate deploy`) before building.

## Checks

- `npm test`: price and money calculations
- `npm run typecheck` and `npm run lint`
- `python3 tests/e2e_phase1.py`: browser test of the whole Phase 1 flow (needs a running dev server
  and the test listings from `npm run db:seed`)

## Test data

`npm run db:seed` adds 14 test listings with drawn placeholder photos (`public/seed/`) to a preview
database. It refuses to run on the live site. Remove `public/seed/` before public launch.

## Notes for future changes

- The first migration was written by hand (the build computer couldn't download Prisma's migration
  tool). It includes a PostGIS `location` column that the database fills in from `approxLatitude` and
  `approxLongitude`. If `prisma migrate dev` later proposes changing that column, keep it.
- Listings show an approximate point (150 to 500 m from the real address) on public maps. The street
  address is never sent to the public listing page.
- Without Mapbox keys, hosts type coordinates by hand and the map shows a placeholder.
- Without Cloudinary keys, photo uploads go to `public/uploads/` on a developer computer only.
- Without Resend keys, a developer computer prints sign-in links to the terminal and to
  `.dev-sign-in-links.log` instead of emailing them. On Vercel, Resend is required.
