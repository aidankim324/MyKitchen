# MyKitchen

MyKitchen is a kitchen inventory app for keeping track of what is in the fridge, freezer, and
pantry: quantities, purchase and opened dates, and expiration dates. Each signed-in user has their
own private inventory.

- Live app: https://my-kitchen-drab.vercel.app/
- Guest demo (read-only sample data, no account): https://my-kitchen-drab.vercel.app/guest

## Screenshots

These are from the guest demo, which uses sample data.

![Dashboard on desktop](docs/screenshots/dashboard-desktop.png)

![Inventory on desktop](docs/screenshots/inventory-desktop.png)

<p>
  <img src="docs/screenshots/dashboard-mobile.png" alt="Dashboard on a phone" width="280">
  <img src="docs/screenshots/inventory-mobile.png" alt="Inventory on a phone" width="280">
</p>

## What it does

- Add, edit, and delete items with a name, category, storage location, quantity, unit, dates, and
  notes.
- Change an item's quantity or mark it opened directly from its card.
- Search by name; filter by location, category, expiration status, and opened status; sort by date
  added, location, purchase date, expiration date, or name.
- A dashboard with counts per location, expired and expiring-soon counts, items that need
  attention, and recently added items.
- Expiration status is computed from the user's local calendar date and the earlier of the printed
  expiration date and an opened-item deadline (opened date plus a rough per-category window, not
  applied in the freezer): expired, expiring soon (within 7 days of a printed date or 2 days of an
  opened-item deadline), fresh, or no date.
- Items whose names match a small set of common foods show a bundled illustration; everything else
  shows a category icon.

Design decisions (ownership checks, validation, the date model, quantity updates, guest mode) are
in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Clerk for authentication, Prisma 7
with `@prisma/adapter-pg` on Supabase Postgres, Zod, and Vitest. Hosted on Vercel.

## Running locally

You need Node.js 22 (see `.nvmrc`), npm, a PostgreSQL database, and a Clerk development
application.

```bash
git clone https://github.com/aidankim324/MyKitchen.git
cd MyKitchen
cp .env.example .env.local
```

Fill in `.env.local` before installing, because `npm install` runs `prisma generate`, which reads
`DIRECT_URL` through `prisma.config.ts`.

| Variable | Value |
|---|---|
| `DATABASE_URL` | Connection string the app uses at runtime (on Supabase, this can be the pooled connection) |
| `DIRECT_URL` | Direct connection string the Prisma CLI uses for migrations; can match `DATABASE_URL` locally |
| `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Keys from your Clerk application |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-in` and `/sign-up` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Where to go after signing in or up, e.g. `/dashboard` |

Then install, apply the committed migrations, and start the dev server on http://localhost:3000:

```bash
npm install
npm run prisma:deploy
npm run dev
```

Other scripts: `npm run lint`, `npm test`, `npm run test:watch`, `npm run test:coverage`,
`npm run build`, `npm run prisma:migrate` (create and apply a migration after editing
`prisma/schema.prisma`), and `npm run prisma:studio`. `npm run check` runs lint, tests, and the
production build; run it before committing.

## Tests and CI

The Vitest suite in `tests/` has:

- Unit tests for the date helpers (calendar-date parsing, the user's "today", expiration
  boundaries), the Zod schemas, the serializer, and image matching.
- Tests with Prisma or Clerk mocked for the owner-scoped update and quantity-adjustment queries and
  for the `PATCH /api/items/[id]` handler.
- Tests in `tests/item-mutations.db.test.ts` that run against a real Postgres database. They
  check that another user cannot update, adjust, or delete an item, that concurrent quantity
  adjustments all apply, and that quantity stays between zero and the 1,000,000 limit.

The Postgres tests run only when `TEST_DATABASE_URL` points to a disposable database with the
migrations applied, so a plain `npm test` skips them:

```bash
DIRECT_URL="$TEST_DATABASE_URL" npm run prisma:deploy
TEST_DATABASE_URL=postgresql://... npm test
```

There are no component, page, or browser end-to-end tests. `npm run test:coverage` measures only
the four helper modules listed in `vitest.config.ts` (`lib/dates.ts`, `lib/item-images.ts`,
`lib/items/serializers.ts`, `validations/item.ts`), so its numbers say nothing about the rest of
the app.

[CI](.github/workflows/ci.yml) runs on every push and pull request. It installs with `npm ci`,
applies the migrations to a Postgres 16 service container, and runs `npm run check` with
`TEST_DATABASE_URL` set, so every test runs. If `CI` is set without `TEST_DATABASE_URL`, the
Postgres test file fails instead of skipping.

## Limitations

- UI behavior is checked by hand; there are no component or end-to-end tests.
- "Today" comes from a time zone cookie set by the browser. The first visit renders with the UTC
  date and then refreshes once, and a tab left open past midnight keeps the old date until the next
  navigation or refresh.
- Images come from a bundled set of illustrations; there are no uploads.
- There is no error monitoring beyond Vercel's runtime logs.

## Roadmap

Barcode lookup first, then receipt scanning. Both will create drafts that the user reviews and
confirms before anything is saved. End-to-end tests for sign-in and item changes are also planned.

## License

[MIT](LICENSE)
