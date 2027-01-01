# Reference

Read the part you need; CLAUDE.md has the everyday rules.

## Routes

| Route | Purpose |
|---|---|
| `/` | Marketing homepage |
| `/za/[vertical]` | Industry landing page, linked from the homepage cards |
| `/start`, `/start?type=<type>` | Free-trial sign-up (name, type, email; no password) |
| `/p/[code]` | Personal invitation you send to a business |
| `/login`, `/auth/verify` | Email-link sign-in |
| `/dashboard` + `/services`, `/staff`, `/settings`, `/setup` | Owner area |
| `/[slug]` | A business's public booking page; `?preview=1` saves nothing; `?reschedule=<token>` lets a client move their booking |
| `/booking/[token]` | Client's confirmation page: view, cancel, add to calendar |
| `/booking/[token]/calendar.ics` | Calendar file |
| `/api/slots` | Available times |
| `/api/cron/reminders` | Daily reminders (Vercel Cron, `0 16 * * *`, see `vercel.json`) |
| `/admin` | Founder-only (English): businesses, trial dates, billing |
| `/admin/new` | Demo-page generator: paste a price list, get a draft page and an invite link with a ready DM |
| `/admin/[id]` | One business: trial end, pro-formas, mark paid, invoices |
| `/invoice/[token]` | Printable pro-forma or invoice (bilingual labels, Montenegrin content); the link is the secret |
| `/privacy` | Bilingual privacy page |
| `/robots.txt`, `/sitemap.xml` | Private areas hidden from search; sitemap lists every business page |

Slugs in `RESERVED_SLUGS` (`src/lib/slug.ts`) can't be used by businesses. Unknown businesses, booking links
and invite codes call `notFound()`: their own not-found pages, marked noindex. The status stays 200, because
the response has started streaming (see `node_modules/next/dist/docs/01-app/02-guides/streaming.md`).

## Environment variables

There is no `.env` file locally and none is needed. See `.env.example`.

| Variable | Without it |
|---|---|
| `DATABASE_URL` | Uses the embedded local database |
| `APP_URL` | Detected from the request |
| `RESEND_API_KEY`, `EMAIL_FROM` | Emails print to the server log; in development the sign-in link appears on screen |
| `CRON_SECRET` | Reminder route is open in development and refused in production |
| `INFOBIP_BASE_URL`, `INFOBIP_API_KEY`, `SMS_FROM` | SMS messages print to the server log |
| `ADMIN_EMAILS` | Comma-separated founder emails for `/admin`. Unset: any signed-in user in development, nobody in production |

## Data and behaviour

**Data model:** `users`, `login_tokens`, `sessions`, `businesses`, `invites`, `staff`, `services`,
`service_staff`, `working_hours`, `class_times`, `time_off`, `customers`, `bookings`, `invoices`. One owner has one business.
`time_off` with no `staff_id` closes the whole business. A customer's phone is optional only for walk-ins.
Business defaults are `Europe/Podgorica` and `EUR`.

**Demo pages (drafts):** `/admin/new` creates a business with `draft = true`, owned by a placeholder user
(`draft+<code>@termin.invalid`), plus an invite pointing at it. A draft's public page is not found, it's left out of
the sitemap, and `createBooking` refuses it. `/p/<code>` shows it in preview. Signing up through that invite hands
the business to the new owner, clears `draft` and starts a 30-day trial (`SETUP_TRIAL_DAYS`).

**Billing (bank transfer only):** the founder issues a pro-forma (`PR-YYYY-NNN`) from `/admin/<id>`; its period starts
when the trial or the current paid period ends. "Mark paid" issues the invoice (`R-YYYY-NNN`) and extends
`businesses.paid_until`. The daily cron also sends renewals: a new pro-forma at 30 days left, one reminder at 7.
Nothing is locked when payment lapses yet; the founder follows up by hand.

**Business types:** `barber, salon, nails, beauty, massage, dentist, clinic, fitness, court, rental, other`.

**Double-booking protection:** `createBooking` locks the staff row inside a transaction, then re-checks
availability. Bookings added from the dashboard go through the same clash check. Time off counts as busy
time (`busyFor` in `src/lib/server/booking.ts`); `moveBooking` re-checks the same way, ignoring the booking's
own old time.

**Client details:** one `customers` row per phone number, but a phone number proves nothing, so an online booking
never changes an existing row. Each booking keeps the name and email given for it (`src/lib/client.ts`).

**Online limits** (`src/lib/server/booking.ts`): 8 an hour per visitor address, 5 an hour per email address, and 4
upcoming per phone number at one business. Dashboard bookings are not limited. The address is stored hashed and
cleared after an hour, on the next online booking.

**Several services in one visit:** a client can book up to 4 online, done back to back by one person who does them all
(`src/lib/services.ts`). The booking keeps the first in `service_id` and the rest in `extra_service_ids`. Classes are
booked on their own. The dashboard's new-booking form still takes one service.

**Notifications:** the owner gets an email for a new online booking, and when a client cancels or moves one.
The client gets an email (or SMS) when the owner moves, cancels or restores their booking, plus the day-before
reminder.

**Local demo data:** `/marko`, `/demo-nokti`, `/demo-stomatolog`, `/demo-masaza`, `/demo-joga`,
`/demo-padel`, `/demo-rent`. To enter a demo dashboard, sign in at `/login` with `demo@example.com`;
the sign-in link appears on screen.

## Homepage

**Homepage order:** `PillHeader` (logo; MNE/EN, Prijava, Počnite besplatno; theme switch lives in the footer) →
"Manje poziva. Više termina." + subtitle → carousel (chip row on desktop only) → "Počnite besplatno" + trust ticks → phone-only "Ili izaberite
direktno" list → `FeatureTiles` → "Kako počinjete" → "Česta pitanja" → final sign-up block → footer.
The owner chose this swipe carousel (2026-12-06) over three later experiments, all kept in git history: the single auto-playing
phone (`2492f19`), the phone beside the owner's laptop with captions (`b8d46ec`), and the rolling-word headline with an industry
picker (`dc0f240`). Those commits have `IndustryDemo.tsx`, the niche tiles, `/?za=<slug>` links and the Email-labelled alerts.
The centred card plays one 13 s CSS loop (`--loop` in globals.css): the booking page
opens (service, time, Potvrdi), then the owner calendar grid gets the email toast and the slot fills. Reduced motion shows static end states.
