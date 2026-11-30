# Session handoff (2026-11-30)

This file passes context from one Claude Code session to the next. It describes state, not rules.
The rules are in `CLAUDE.md`; read that first and follow it. This file lives on the
`claude/session-handoff` branch and should not be merged into `main`.

## How the owner wants work done

- **Models.** The main session runs on Sonnet. For design decisions and before opening or merging
  any PR, consult an Opus advisor: spawn a subagent with `model: "opus"` and give it the diff, the
  goal, and the question. Implementation subagents, when used, run on Sonnet at medium effort.
  The advisor reviews; it does not need to write the code.
- **Review before merge.** Every change gets a review (your own plus the Opus advisor) before its
  PR is opened. The owner has approved merging reviewed PRs once CI passes. Check with them before
  anything outward-facing beyond that, such as deleting branches or changing Vercel or Clerk.
- **One change per PR.** Work can run in parallel, but merge one PR at a time and wait for CI on
  `main` (and the Vercel production status on the merge commit) before the next merge.
- **Stacked PRs.** If a PR's base is another PR's branch, change its base to `main` (with
  `update_pull_request`) before merging. GitHub does not do this on its own here because merged
  branches are not deleted. Use merge commits, not squash, so stacked branches stay consistent.
- **Communication.** The owner is new to this setup. Explain results in plain language, say what
  they need to check themselves, and give a recommendation rather than a list of options.

## Current state of `main` (merge commit `0938648`)

All PRs so far (#1 to #7) are merged; none are open. CI passes on `main` and Vercel production is
deployed from it.

| PR | What it did |
|---|---|
| #1 | Owner-scoped item updates in the DB statement itself; atomic quantity `quantityChange`; "today" from a time zone cookie (`TimeZoneSync`, `lib/request-today.ts`); GitHub Actions CI with a Postgres 16 service; `CLAUDE.md` |
| #4 | Next.js 16.2.12 → 16.4.6 (cleared critical advisories); `eslint-config-next` 16.4.6 |
| #2 | Server-side validation: quantity 0 to `MAX_QUANTITY` (1,000,000), at most 2 decimals; date order (opened and expiration not before bought); adjustment SQL clamps to `[0, MAX_QUANTITY]` |
| #3 | README (113 lines) and `docs/ARCHITECTURE.md` (145 lines) rewritten; overstated claims removed |
| #5 | `getItemVisual(name, category)` in `lib/item-images.ts`: about 230 food words mapped to emoji, the match ending latest in the name wins, shared category emoji map |
| #6 | Phone layout: guest dashboard counts in a 2×2 grid; location tabs fit at 320px |
| #7 | README screenshots in `docs/screenshots/` (guest dashboard and inventory, desktop and phone) |

Tests: about 98 Vitest tests. 7 Postgres tests in `tests/item-mutations.db.test.ts` run only with
`TEST_DATABASE_URL`; CI always runs them. `vitest.config.ts` coverage measures only 4 helper
files. There are no component or end-to-end tests.

## Environment notes

- Cloud environment **"MyKitchen"** (personal) allows `my-kitchen-drab.vercel.app` (the live site)
  and `measured-ibex-95.clerk.accounts.dev` (Clerk; every first page load redirects there). Package
  registries are allowed. Use it for any work that needs the live site.
- Running the app locally for screenshots: build and `npm start` with the live site's public
  publishable key (`curl -sS https://my-kitchen-drab.vercel.app/guest | grep -oE 'pk_test_[A-Za-z0-9_-]+' | head -1`),
  `CLERK_SECRET_KEY=sk_test_placeholder`, and dummy `DATABASE_URL`/`DIRECT_URL`. Guest pages
  render; signed-in pages cannot without a login. Never commit any key.
- Playwright: launch Chromium with `proxy: { server: process.env.HTTPS_PROXY }`, plus
  `bypass: 'localhost,127.0.0.1'` when testing locally. The browser already trusts the proxy CA.
- `npm ci`, `npm run lint`, `npm run check` need `DIRECT_URL` and `DATABASE_URL` set (any dummy
  Postgres URL works) because `postinstall` runs `prisma generate`.
- ESLint lints everything under `.`; delete leftover agent worktrees in `.claude/worktrees/`
  before running lint locally, or it reports errors from their build output.
- The live site, GitHub Actions logs (via the GitHub MCP `get_job_logs` with
  `return_content: true`), and the public GitHub API work from the container. Vercel's MCP
  connector needs the owner to authorize team access first.

## Open work, in recommended order

1. **Guest header overlap at 320px.** In `components/guest/GuestHeader.tsx`, the "Inventory" link
   sits under the "Create account" button on very narrow phones. Small fix; check
   `AppHeader.tsx` for the same problem.
2. **Freshness that accounts for the opened date.** `getExpirationStatus` in `lib/dates.ts` uses
   only `expirationDate`, so opened milk shows "Fresh" until its printed date. Needs a product
   decision first: per-category "good for N days after opening" defaults, an optional per-item
   override, or both. Propose a design (with the Opus advisor) and ask the owner before building.
   Keep "today" and date handling in `lib/dates.ts` per `CLAUDE.md`.
3. **Remove guest and signed-in duplication.** `components/guest/GuestInventoryBrowser.tsx` shares
   about 470 of 566 lines with `components/inventory/InventoryBrowser.tsx`, and `app/guest/page.tsx`
   repeats much of `app/(app)/dashboard/page.tsx`. `formatLabel` exists in 5 files,
   `formatDate` and `getStatusDisplay` in 3, `compareExpirationDates` in 4. The two
   `sortItems` copies already break ties differently. Move the pure helpers (filter, sort, format,
   status display) into `lib/`; keep the guest UI components separate so guest mode stays
   read-only and fixture-backed (`CLAUDE.md`). Also: `lib/guest-inventory.ts` (`shiftDate`) and
   `app/guest/page.tsx` (`formatDate`) do their own date math instead of using `lib/dates.ts`.
4. **Design-token consistency.** The Add/Edit form (`components/inventory/ItemForm.tsx`), the
   add and edit pages, `app/(app)/error.tsx`, `not-found.tsx`, `loading.tsx`, and
   `app/(app)/layout.tsx` use raw gray/black Tailwind (`bg-black` buttons, `bg-gray-50`) instead of
   the tokens in `app/globals.css` used elsewhere. `loading.tsx` shows a dashboard-style skeleton on
   every route.
5. **Smaller product gaps.** Nothing happens at quantity 0 (consider a "used up" step); +/− steps
   by 1 even for grams or pounds; quantities display as "2 Count" and "3 Can"; delete uses
   `window.confirm` with no undo; search, filters, and sort are lost on navigation (consider URL
   query state); `error.tsx` claims "your inventory data has not been changed".
6. **Dependencies, one per PR.** `npm audit --omit=dev` shows 0 critical, about 9 high: Prisma's
   tree (`prisma` 7.10.1 fixes it), `zod` below 4.6.6, and `nanoid`, `source-map-js`,
   `baseline-browser-mapping` under Next. Never `npm audit fix --force`.
7. **Small cleanups.** `prisma.config.ts` names `prisma/seed.ts`, which does not exist; CI runs
   twice per push on PR branches (`push` and `pull_request` triggers); no Clerk user-deleted
   webhook, so deleting an account leaves its items.

## Owner-side items (cannot be done from a session)

- **Clerk production keys.** Production uses a Clerk development instance (`pk_test_…`,
  `*.clerk.accounts.dev`): sign-in shows a development banner and limits are lower. Moving to a
  production instance needs a custom domain, then new keys in Vercel's environment variables.
- **Signed-in screenshots** (add-item form, a real inventory) for the README: the owner takes
  them and sends them.
- **Old branches.** The merged `claude/*` branches and `claude/mykitchen-handoff-review-w09ru9`
  are still on GitHub and are safe to delete if the owner agrees.

## Known, accepted behavior

- First visit renders with the UTC date and refreshes once; Safari expires the time zone cookie
  after about 7 days, so this repeats weekly there. It never loops.
- Partial PATCH updates (for example "mark opened") are not checked against the stored bought date;
  the edit form always sends every field.
- The quantity adjustment returns the item via a second read after the atomic `UPDATE`;
  harmless because the UI refreshes from the server.
