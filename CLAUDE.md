@AGENTS.md

# Termin

Online booking for appointment businesses in Montenegro: dentists, nail studios, barbers, massage,
fitness, sports courts, equipment rental and others. "Termin" is a working name.

- **Repo:** https://github.com/chaser-22/termin, default branch `main`
- **Owner sells through:** Instagram DMs and their own Instagram account, not in person
- **Languages:** Montenegrin (`me`, the main audience) and English (`en`)
- **Live:** https://termin-ten.vercel.app (Vercel project `termin`, team `ivan-radonjics-projects`, deploys from `main`;
  Neon Postgres and functions in Frankfurt). Pushed branches get previews with their own database.

## Working agreements

- **Ask before merging or pushing to `main`, and before any production deployment.** Each approval
  covers that one action.
- Work on a `design/<name>` branch off `main`. After merging, delete the branch so only `main` remains.
- **The owner decides on designs.** When asked for an opinion, give a recommendation and reasons.
- **Show only real, implemented features.** No fake testimonials, data or customer numbers.
- Keep things simple. Desktop homepage is the current focus, but check phones too (down to 320px).
- Every piece of UI text goes in **both languages**. Montenegrin uses ijekavian forms such as "sjutra".
- Before merging, run lint, typecheck, tests and a production build (`npm run check -- --build`).
- Verify visible changes in the browser; report honestly what was and wasn't checked.
- Match the existing code: short comments that explain why, small components, no new libraries without need.

## Keep usage low

- Read only the files and line ranges you need; search before reading.
- Scale checking to the change. Text or number tweak: lint and typecheck of what changed. Layout change: add one
  browser check. Before merging: `npm run check -- --build`, once.
- In the browser, prefer one targeted script or page text over screenshots and full page reads.
- Keep command output short (tail, grep, quiet flags).
- No subagents, web research or extra features unless the owner asks.
- Replies: what changed, what wasn't checked, and any question. Keep them short.

## Commands

| Command | What it does |
|---|---|
| `npm run check` | Route types, lint, typecheck, tests; short output. Use this instead of running them one by one |
| `npm run check -- --build` | The same plus a production build (stop the dev server first, then delete `.next`) |
| `npm run dev` | Start at http://localhost:3000 |
| `npm run db:seed`, `npm run db:reset` | Demo data (stop the dev server first) |
| `npm run db:generate` | New migration after editing `src/db/schema.ts` |
| `npx tsx scripts/invite.ts "Business name" barber` | Personal invite link (`/p/<code>`; dev server stopped) |

No `.env` is needed locally: emails and SMS print to the server log, and the database is embedded.

## Stack

- **Next.js 16.4.6** App Router, `cacheComponents: true`, `partialPrefetching: true`, Turbopack
- **React 19.3** (uses `ViewTransition`, and Next's `Activity` behaviour; see Gotchas)
- **TypeScript**, import alias `@/` → `src/`
- **Tailwind CSS v4** (`@theme inline`, `@utility`), all in `src/app/globals.css`
- **Drizzle ORM** on Postgres: Neon in production, embedded **PGlite** locally at `.data/pglite`
- **zod** for validation, **lucide-react** for icons, **date-fns** with `@date-fns/tz` for time zones
- **Vitest** for tests
- Fonts: Bricolage Grotesque (display), Plus Jakarta Sans (body)

This Next.js has breaking changes from older versions. Read `node_modules/next/dist/docs/` before
writing framework code, especially `01-app/02-guides/preserving-ui-state.md`.

## Code map

```
src/app/page.tsx              Homepage layout
src/app/PillHeader.tsx        Corners-only header: no bar at the top, hides on scroll down, returns as a glass bar on scroll up or Tab
src/app/IndustryCarousel.tsx  Scroll-snap carousel; exports SplitDemo (the animated client/owner demo) and QrPattern
src/app/demoData.ts           Builds the demo's data and labels for an industry (homepage and /za pages share it)
src/app/za/[vertical]/Story.tsx  Industry page: headline, the try-it demo, emails and QR card, three steps, FAQ
src/app/za/[vertical]/LiveDemo.tsx  Book on a drawn phone, watch it land on a drawn laptop; plays itself until touched
src/lib/industryPages.ts      Each industry page's headline, example calendar and FAQ (a test checks the calendar)
src/app/FeatureTiles.tsx      "Šta još dobijate" tiles; copy in features.ts
src/app/HomeMore.tsx          Steps, FAQ, final sign-up; copy in homeEnd.ts
src/app/FaqItem.tsx           Animated FAQ row
src/app/actions.ts            Public server actions: booking, login, sign-up, language
src/app/dashboard/actions.ts  Owner server actions
src/app/[slug]/BookingFlow.tsx  Client booking steps
src/components/PageBrand.tsx  Applies a brand colour to a whole page; read its comment first
src/components/HtmlLang.tsx   Keeps <html lang> and titles in the visitor's language
src/components/DeadEnd.tsx    Error message with a link home
src/db/schema.ts              Tables
src/db/client.ts              Chooses Neon or PGlite
src/i18n/dict.ts              All UI text, in `me` and `en`
src/i18n/server.ts            getDict(): language from the `lang` cookie, else the browser
src/lib/brand.ts              The 7 brand colours, each with light and dark shades
src/lib/verticals.ts          Industry content, demos and accent colours
src/lib/templates.ts          Starter services and hours per business type
src/lib/terms.ts              Per-industry wording
src/lib/slots.ts              Pure availability logic (tested)
src/lib/server/booking.ts     Slots and createBooking
src/lib/server/notify.ts      Owner notifications and client reminders
src/lib/server/setup.ts       New-business creation; TRIAL_DAYS lives here
src/lib/server/auth.ts        Email-link tokens and sessions
src/lib/contact.ts            Your contact details and PRICE_PER_MONTH
src/lib/plans.ts              Plans and prices, SELLER details for invoices, periodRange
src/lib/priceList.ts          Price-list parser for demo pages (rules, no AI; tested)
src/lib/server/admin.ts       isAdminEmail / requireAdmin (404 for everyone else)
src/lib/server/billing.ts     Pro-formas, mark paid, invoices, renewal reminders (tested)
src/app/admin/                Founder area and its actions
src/app/privacy/content.ts    Privacy text and OPERATOR details
```

## Colour system

- **Caramel on warm white is the Termin brand** (the variables at the top of `globals.css`): headline accent,
  sign-up buttons, ticks, later homepage sections. `adriatic` teal is only a business colour.
- **Industry colour** on the homepage applies only to the demo card and its arrow and dots, via
  `[data-accent="<slug>"]`. Feature tiles deliberately stay caramel.
- **`/za/...` pages** use that industry's colour across the page.
- **Booking pages and the dashboard** use the business's chosen `brandColor`.
- A whole-page colour must always go through `PageBrand`, never a bare `<style>` (see Gotchas).

## Gotchas learned the hard way

**Pages you leave stay alive, hidden.** With Cache Components, Next keeps up to 3 previous routes mounted
under `<Activity>`. Anything global they set (CSS variables, `:root` styles) keeps applying to the visible
page. `PageBrand` handles this: a rule made in the browser starts off, and turns on only while its page is
visible. A hidden page can also be rebuilt (logging out does this), which is why it must start off.

**Stale styles after CSS changes.** New keyframes in `globals.css`, or a production build while the dev
server runs, can leave the dev server serving old CSS. Pages then look like an old design though the code
is right. Fix:

Stop the dev server, delete the `.next` folder, then run `npm run dev` again. To delete it from a terminal:
`rmdir /s /q .next` in Command Prompt, or `Remove-Item -Recurse -Force .next` in PowerShell.

**Stuck database lock.** If the server was killed and the database won't open, and no `node` process is
running, delete `.data/pglite/postmaster.pid`. If the database is corrupt, move `.data/pglite` aside and
run `npm run db:seed` to recreate it.

**`next dev` rewrites `AGENTS.md`.** Its generated block returns if removed; leave it alone.

**Runtime data needs a Suspense boundary.** Anything reading cookies, headers or the database must sit
under `<Suspense>`. The root layout is static, so `<html lang>` is corrected on the client by `HtmlLang`.

**Testing in Claude's built-in browser while it's hidden.** It only draws frames when forced, so smooth
scrolling, transitions and page changes appear to hang. Taking a screenshot forces a frame. Don't call
something broken until it's been checked with frames forced. Native `confirm()` dialogs also can't be
answered there, so override `window.confirm` when testing cancel.

**Don't run a second server against the local database.** It allows one process, and sharing it risks
corrupting it. To try the production build locally, stop the dev server first and use `termin-prod` (port 3001).

## More detail (read only when relevant)

- `docs/reference.md`: routes, environment variables, data model, billing, demo pages, notifications, homepage order and history
- `docs/status.md`: what's tested, the roadmap, the go-live checklist, moving the folder
