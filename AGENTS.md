# AGENTS.md — DreamPath Learning LMS (`dreampath-lms-platform`)

This file is the canonical guide for AI coding agents working on the DreamPath Learning repository. Read this file, [`docs/HANDOFF.md`](docs/HANDOFF.md), and [`docs/OWNER_TODO.md`](docs/OWNER_TODO.md) before making any changes. If any items in `docs/OWNER_TODO.md` remain unchecked (`[ ]`), remind the owner at an appropriate point in the session.

---

## 1. Project Overview

**DreamPath Learning** (`https://dreampathlearning.com`) is a Next.js App Router LMS built for **OET (Occupational English Test)** preparation for healthcare professionals (Nursing, Medicine, Veterinary, Pharmacy, Physiotherapy). It originated from Antonio Erdeljac's LMS template and was extended with:
- Profession-based onboarding and course filtering (`Course.targetProfession`, `User.profession`)
- OET test modules: Listening (fill-in-the-blank + audio), Reading A/B/C (PDF viewer + MCQ), Writing (timed essay + email export), and Speaking (audio recording + OpenAI Whisper STT + GPT streaming roleplay feedback)
- Subscription & Exam Pass billing in GBP (`FREE £0`, `MONTHLY £24/mo`, `PASS_3M £59/90d`, `PASS_6M £99/180d`) via Stripe, gated uniformly by `lib/access.ts` + `Course.planTier` (see `docs/STRIPE_SETUP_BRIEF.md`)
- Teacher studio, beta waitlist, feedback collection, and admin analytics

## 2. Tech Stack & Key Services

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js 16.5.1 (App Router, Turbopack), React 19.3.1, TypeScript 5.7 | Strictly async `params`/`searchParams`/`headers()`, `proxy.ts`, ESLint 9 flat config (`eslint.config.mjs`) |
| Auth | Clerk (`@clerk/nextjs` v7.12.2) | `proxy.ts` protects `/`, `/admin/*`, `/courses/*`, `/settings/*`, `/credits/*`; `afterSignOutUrl="/"` on `<ClerkProvider>` |
| Database / ORM | PostgreSQL 17.12 on Supabase via Prisma 7.10.1 (`@prisma/adapter-pg` + `pg`) | Config in `prisma.config.ts`; active Prod project: `DreamPath-LMS` (`tiabtsfmbgaibyibxrie`, `eu-west-2`, Agile Care Management Pro org); legacy paused refs: `wwjtdsbniynpiciqpbng` / `emwcwtaulvnbovodsidn` |
| Rich Text & Validation | TipTap 3 (`@tiptap/react`) + DOMPurify, Zod 4.6.7, `@hookform/resolvers` 7 | Replaced vulnerable `react-quill`; `components/editor.tsx` & `components/preview.tsx` |
| Payments | Stripe (`stripe` SDK) | Webhooks at `app/api/webhook/route.ts`, customer portal at `/api/subscription/portal` |
| AI | OpenAI v6 (`whisper-1`, `gpt-4o-mini`) | Server-only client in `lib/openaiClient.ts` |
| Media & Storage | AWS S3 (`lib/s3.ts`), UploadThing, Mux | Speaking audio uploaded to S3 / UploadThing |
| Email | Resend v6 | Contact, tutor applications, writing assignment exports |
| Hosting | Vercel (`dreampath-lms-platform`, `prj_uX53TEVOVF2ddIU6EQ7izhe9Xt6V`) | GitHub repo: `onebase1/learningDreamPath` (branch: `master`) |
| E2E Testing | Playwright (`tests/`, `playwright.config.ts`) | Uses port `3006` (`npm run dev:test`) |

## 3. Repository Structure

```text
app/
  (auth)/            Clerk sign-in & sign-up routes
  (course)/          Course player, chapter quiz cards (Listening/Reading/Writing/Speaking), results
  (dashboard)/       Student dashboard, browse/search, teacher studio, interview prep
  (marketing)/       About, FAQ, Help, Contact, Partners, Testimonials, Become-a-Tutor, Beta
  admin/             Admin waitlist & analytics (protected by Clerk + isTeacher())
  api/               REST & streaming API routes + Stripe/Clerk webhooks + /api/health
  landing/           Public marketing landing page (/landing)
  legal/             Terms & Privacy Policy (MDX + TSX)
  onboarding/        Profession selection onboarding flow
actions/             Server data fetchers (get-courses, get-analytics, get-progress, etc.)
components/          Shared UI components (shadcn/ui, Editor, Preview, Navbar)
config/              Subscription plans (config/subscription.ts)
lib/                 Singletons & utilities (db, stripe, openaiClient, s3, teacher, sanitize, rate-limit)
prisma/              schema.prisma & migrations/
scripts/             CLI scripts for seeding, DB backup/restore, Supabase export (excluded from Next tsc)
tests/               Playwright E2E tests
docs/                Agent handoff, health check report, checkpoints, parallel task backlog
```

## 4. Essential Commands

```bash
# Type check, lint, and full production build (MUST pass before committing/pushing)
npx tsc --noEmit
npm run lint
npm run build

# Local development
npm run dev          # Port 3000
npm run dev:test     # Port 3006 (for Playwright)

# Prisma
npx prisma generate
npx prisma db push   # Only when DB is active and verified

# E2E tests
npm run test:e2e

# Vercel CLI (authenticated as basera-9118)
vercel ls
vercel env ls
vercel deploy        # Preview deploy (safe); use --prod only when explicitly requested
```

## 5. Non-Negotiable Rules for Agents

1. **NEVER commit database dumps, secrets, or test artifacts.**
   - `backups/`, `supabase-exports/`, `playwright-report/`, `test-results/`, and `.env*` are gitignored and MUST stay untracked.
2. **NEVER expose AI or service API keys to the client.**
   - Never use `NEXT_PUBLIC_` for OpenAI, Gemini, Stripe secret, Resend, or AWS keys.
   - `lib/openaiClient.ts` is **server-only** — never import it inside `"use client"` components.
3. **Auth & Authorization on every mutation/admin route.**
   - Use `await auth()` from `@clerk/nextjs/server`.
   - Use `isTeacher(userId)` from `lib/teacher.ts` on all `/admin/**`, `/teacher/**`, and teacher-only API/upload routes.
   - Never trust client-supplied `userId` in request bodies; always bind records to the authenticated Clerk `userId`.
   - Allowlist fields on `PATCH`/`PUT` endpoints (no blind `...await req.json()` spreads into Prisma).
4. **Webhooks require raw request bodies.**
   - Always read `await req.text()` (never `req.json()`) before verifying Svix (Clerk) or Stripe webhook signatures.
5. **Email HTML safety.**
   - Escape all user-provided strings via `escapeHtml()` from `lib/sanitize.ts` before interpolating into Resend HTML emails.
6. **Verify before reporting done.**
   - Run `npx tsc --noEmit`, `npm run lint`, and `npm run build` after changes and record a checkpoint in [`docs/CHECKPOINTS.md`](docs/CHECKPOINTS.md).
7. **Coordinate parallel work via `docs/TASKS.md`.**
   - Claim a task ID, respect its file-ownership boundary, and update `docs/TASKS.md` + `docs/HANDOFF.md` when finished.

## 6. Key Project Docs

- [`docs/HANDOFF.md`](docs/HANDOFF.md) — Current project state, blockers, and immediate next actions
- [`docs/HEALTH_CHECK.md`](docs/HEALTH_CHECK.md) — Full audit report & fixes applied
- [`docs/TASKS.md`](docs/TASKS.md) — Prioritized backlog designed for parallel or sequential agent execution
- [`docs/CHECKPOINTS.md`](docs/CHECKPOINTS.md) — Timestamped milestone log for session continuity
- [`PROJECT_PLAN_PROFESSION_BASED_COURSES.md`](PROJECT_PLAN_PROFESSION_BASED_COURSES.md) — Historical profession-based course plan
- [`SUPABASE-DUPLICATION-GUIDE.md`](SUPABASE-DUPLICATION-GUIDE.md) — Dev/prod Supabase duplication notes
