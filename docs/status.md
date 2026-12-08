# Status and history

## Current state

**Tested on a Vercel preview (2026-12-05):** sign-up, booking, moving, time off, cancelling and all emails
(read from the runtime logs). **Not yet tested:** real phones, Safari and Firefox, real email and SMS delivery,
whether bad URLs return a real 404 status in production, and how animations feel in motion.

**Other branches:** `design/header-tab` is unmerged and holds an alternative header and an unused logo mark
(`src/components/TerminMark.tsx`). Keep it until the logo is decided.

**Local test data:** `qa-owner@example.test` with the business "Test Studio QA" (`/test-studio-qa`) and one
cancelled booking at Nail Studio Lena. Harmless; `npm run db:reset` removes them. Production starts empty.

**Ideas not started:** web push notifications, waitlist, client accounts across businesses, drag-and-drop calendar.

**Roadmap agreed with the owner:** Phase 1 (time off, rescheduling, cancel alerts, longer trial, fixes) is done.
Phase 2: AI setup from a price list or Instagram, richer invite links, "Powered by Termin" on booking pages.
The founder demo-page generator and bank-transfer billing are built (branch `design/demo-and-billing`). Strategy
report: `../reports/Termin best business case Montenegro.md` (winner: Termin Studio, 290 €/year by invoice).
Phase 3: richer booking page and own domain, then an AI website builder (structured sections, not free code).

`README.md` is older than this file and partly out of date; trust this file and the code.

## Before going live

- [ ] Replace placeholders in `src/lib/contact.ts` (Instagram, phone, email). The FAQ's price answer sends people there.
- [ ] Set `PRICE_PER_MONTH` in `src/lib/contact.ts`. The trial (`TRIAL_DAYS` in `src/lib/server/setup.ts`) is 14 days;
  the number is also written in the copy (see the comment there).
- [ ] Fill in `OPERATOR` in `src/app/privacy/content.ts`, and have the text checked against Montenegrin data protection law.
- [ ] Decide on the final name and domain.
- [x] Deploy: Vercel + Neon (`DATABASE_URL` comes from the Neon integration).
- [ ] Set `CRON_SECRET` in Vercel, or the daily reminders (and renewal pro-formas) are refused in production.
- [ ] Set `ADMIN_EMAILS` in Vercel, or `/admin` is closed to everyone in production.
- [ ] Fill in `SELLER` in `src/lib/plans.ts` (name, address, reg. and tax numbers, bank, IBAN, VAT note) before
  the first real pro-forma, and check invoice requirements with an accountant.
- [ ] Set `RESEND_API_KEY` and `EMAIL_FROM`: until then sign-in links only appear in Vercel's runtime logs,
  so no one but you can sign in. Then `APP_URL` once there's a domain, and `INFOBIP_*` for SMS.
- [ ] Note: Vercel's free Hobby plan is non-commercial; paying customers need a paid plan.

## Moving this folder

Nothing in the code or config depends on the folder's location, so the app works from anywhere.

1. **Stop the dev server first** (Ctrl+C in its window). The local database is held open while it runs.
2. Move the whole `booking-app` folder, including hidden items (`.git`, `.data`, `.claude`).
3. **Prefer a move (cut and paste) on the same drive.** Copy tools can drop the empty folders inside
   `.data/pglite`, which breaks the local database. If you must copy, use `robocopy` with `/E`:
   `robocopy "C:\old\booking-app" "D:\new\booking-app" /E`. If the database still breaks, run
   `npm run db:reset`; that replaces local data with fresh demo data.
4. Optional, to make it faster: delete `.next` (about 740 MB, rebuilt automatically) before moving.
   `node_modules` (about 670 MB) can move with it, or be deleted and restored with `npm install`.
5. Avoid synced folders such as OneDrive or Dropbox: they fight with the live database files.
6. In the new location run `npm run dev` and open http://localhost:3000.

The parent folder's `.claude/launch.json` (`termin-desktop`) is only a shortcut for opening Claude one
level up. It isn't needed if you open `booking-app` directly, which has its own `.claude/launch.json`.

Claude Code stores conversation history by folder path, so earlier sessions won't appear under the new
location. This file is what carries the context across.
