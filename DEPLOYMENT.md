# Deployment (Vercel + Postgres)

This app is a single Next.js project (frontend + API routes, no separate
backend), which keeps deployment simple: one Vercel project, one managed
Postgres database, no CORS to configure (the frontend calls the API on the
same origin via relative `/api/...` paths — confirmed, there is nothing
hardcoded to `localhost` in application code).

## Database provider: Neon (recommended over Supabase)

Either works fine with Prisma, but Neon has a simpler connection-string
setup for this project specifically:

- Neon's dashboard gives you a **pooled** connection string (for the app's
  runtime queries) and a **direct** one (for migrations) as two plain
  Postgres URLs, ready to paste into `DATABASE_URL` and `DIRECT_URL`
  (see below) with no extra query-string flags required.
- Supabase's pooler (PgBouncer, transaction mode) needs `?pgbouncer=true`
  appended to the pooled URL and prepared statements disabled, on top of
  the same `directUrl` split — one more thing to get wrong.
- Neon's free tier is generous enough for a project at this stage, and it
  has a one-click Vercel integration that provisions the database and
  injects the env vars for you.

If you'd rather use Supabase, the same `DATABASE_URL` / `DIRECT_URL` split
below still applies — just add `?pgbouncer=true` to the pooled URL and use
its "connection pooling" (port 6543) string for `DATABASE_URL` and the
direct (port 5432) string for `DIRECT_URL`.

## Required environment variables (set in Vercel → Project → Settings → Environment Variables)

| Variable | Value | Notes |
|---|---|---|
| `DATABASE_URL` | Pooled connection string from Neon/Supabase | Used by `PrismaClient` at runtime. Serverless functions open many short-lived connections; a pooler keeps that from exhausting Postgres's connection limit. |
| `DIRECT_URL` | Direct (non-pooled) connection string | Used only by `prisma migrate` / `db push`. These rely on session-level features (advisory locks) that transaction-mode poolers don't support — confirmed locally: `prisma migrate status` fails with `Environment variable not found: DIRECT_URL` if this is unset once it's referenced in `schema.prisma`. |
| `JWT_SECRET` | A long random string, **different from the dev value in `.env`** | Signs/verifies the session JWT (`lib/auth/jwt.ts`). Generate one with `openssl rand -base64 48` or `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`. **Never commit this value** — set it only in Vercel's dashboard (or your secrets manager). Rotating it invalidates all existing sessions. |

`NODE_ENV` is set to `production` automatically by Vercel — nothing to
configure there. It's what flips the login cookie to `secure: true`
(`app/api/auth/login/route.ts:67` — already conditional, verified by
reading the code, not assumed) and disables the dev-only Prisma Client
global caching in `lib/prisma.ts`.

No `NEXT_PUBLIC_*` variables are needed — the app has no client-side env
var usage.

## Running migrations against production

Migrations are checked into `prisma/migrations` and applied with:

```bash
# with DATABASE_URL and DIRECT_URL pointed at production (e.g. via
# `vercel env pull .env.production.local` or pasted temporarily)
npx prisma migrate deploy
```

Run this manually before/after each deploy that changes `schema.prisma`
— it is **not** wired into the Vercel build automatically (intentionally;
auto-migrating on every build is risky for a schema change that needs a
maintenance window or manual review). Vercel's own guide for this pattern
suggests either running it locally against prod, or triggering it from
CI/CD as a separate step gated on the migration being reviewed.

## Vercel-specific config

- **Framework detection**: Vercel auto-detects Next.js; no `vercel.json`
  is required. Vercel is a Next.js "verified adapter," so the platform
  builds and serves the app natively.
- **Build command**: default (`next build`, from `package.json`) — no
  override needed.
- **Install step / Prisma Client generation**: fixed in this phase — added
  `"postinstall": "prisma generate"` to `package.json`. Without it, a
  fresh `npm install` on Vercel would install `@prisma/client` but never
  generate the actual client code, and the build would fail with dozens
  of `Module '"@prisma/client"' has no exported member 'X'` TypeScript
  errors. **Verified this by reproducing the failure locally**: deleted
  `node_modules/.prisma/client` and reran the build to confirm it fails
  the same way, then confirmed a fresh `npm install` regenerates it via
  the new postinstall hook and the build passes again.
- **Runtime**: this Next.js version (16) defaults `proxy.ts` (formerly
  "Middleware") to the **Node.js runtime**, not Edge — confirmed via the
  bundled docs (`node_modules/next/dist/docs/.../16-proxy.md`). This
  matters because `proxy.ts` calls `getSessionFromToken`, which queries
  the database on every request — that requires Node's runtime and
  wouldn't work if this were still defaulting to Edge like in older
  Next.js versions. No API route sets `export const runtime = "edge"`
  either, so `bcrypt` (a native addon) and `pdfkit` are safe — both need
  the Node runtime, not Edge.
- **Output settings**: leave default. `output: "standalone"` is for
  self-hosted Docker deployments, not Vercel — Vercel's adapter handles
  packaging itself.
- PDF report card generation (`pdfkit`) streams directly and never writes
  to disk, so it's compatible with Vercel's read-only filesystem as-is.

## Secrets hygiene (checked)

- `.gitignore` excludes `.env*` (with `.env.example` explicitly
  re-included, which only holds placeholder values).
- `git log --all --full-history -- .env` returns nothing — `.env` has
  never been committed.
- `git ls-files | grep '^\.env'` shows only `.env.example` is tracked.
- No history rewrite needed.

## Known non-blocking issues (not fixed in this phase — flagging, not silently ignoring)

- `npm audit` reports 3 high-severity advisories, all in the `prisma`
  CLI's dev-only dependency chain (`prisma → @prisma/config →
  deepmerge-ts`, a stack-exhaustion DoS). This is a build-time tool
  dependency, not shipped in the deployed runtime bundle. `npm audit fix
  --force` would downgrade `prisma` to `6.12.0`, a breaking change —
  didn't apply it without your sign-off.
- `npm run lint` has 2 pre-existing errors unrelated to this phase
  (`react-hooks/set-state-in-effect` in `app/(app)/students/page.tsx` and
  `components/mode-toggle.tsx`, both from earlier phases). `next build`
  does not run ESLint, so these don't block deployment, but worth a
  cleanup pass separately.
- `proxy.ts` queries the database on every request to check session
  validity. Next's own docs explicitly say proxy/middleware "should not
  be used as a full session management or authorization solution" and
  isn't meant for "slow data fetching." It works today and is what makes
  deactivation take effect immediately, but it's a per-request DB
  round-trip on every API call — worth watching under real load, not
  something this phase changes.

## What I prepared directly vs. what's yours to do

**Prepared in the repo (this commit set):**
- `postinstall` script so Prisma Client generates on every install.
- `directUrl` in `schema.prisma` for pooled-connection compatibility.
- `.env.example` / local `.env` updated with `DIRECT_URL`.
- This document.
- Verified: `secure` cookie flag, no hardcoded localhost/CORS issues,
  `.env` was never committed, a clean `npm run build` in production mode.

**Needs you (I can't do these):**
1. Create a Vercel account/project and connect this GitHub repo (or via
   the Neon Vercel integration, which can also create the project).
2. Create a Neon (or Supabase) project and get the pooled + direct
   connection strings.
3. Set `DATABASE_URL`, `DIRECT_URL`, and `JWT_SECRET` in Vercel's
   environment variables — generate the `JWT_SECRET` value yourself with
   one of the commands above (or ask me to generate one in chat, which I
   did this session — it's in the conversation, not in any file).
4. Run `npx prisma migrate deploy` against the production database once
   it exists (from your machine, with prod env vars loaded).
5. DNS — only needed if you want a custom domain instead of the default
   `*.vercel.app` URL; configure it in Vercel's dashboard once the
   project is live.
6. Actually trigger the first deploy (`vercel --prod` or push to the
   connected branch) — I was asked to prepare, not deploy.
