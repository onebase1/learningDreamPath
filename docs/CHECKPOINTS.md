# DreamPath Learning — Agent Checkpoints (`docs/CHECKPOINTS.md`)

Append a new checkpoint entry at the top of this file after completing any significant milestone or task.

---

## Checkpoint 002 — New Supabase DB Provisioned (`tiabtsfmbgaibyibxrie`), All 1,976 Records Restored & Vercel Synced
- **Date:** 2026-12-08
- **Agent / Task ID:** Antigravity / `T-06` (Database Migration)
- **Branch:** `master`
- **Summary of Changes:**
  - Created new Supabase Pro project **`DreamPath-LMS`** (`tiabtsfmbgaibyibxrie`, `eu-west-2`, PostgreSQL 17.12) under **Agile Care Management** (`xekyxsnkpukvcawnerqk`) after legacy org `vogdbrapprhziguxhxlu` was under service restrictions.
  - Applied full Prisma DDL (`init_dreampath_schema`) and created [scripts/import-dreampath-export.ts](scripts/import-dreampath-export.ts).
  - Imported all **1,976 records** from `supabase-exports/supabase-export-2025-07-12T05-05-19-474Z.json`: `7` users, `9` categories, `63` courses, `238` chapters, `1,525` questions, `11` subscriptions, `106` userProgress, `17` courseProgress.
  - Updated `DATABASE_URL` and `DIRECT_URL` in local `.env`, `.env.production.local`, and Vercel (`production`, `preview`, `development`), plus added missing `NEXT_PUBLIC_APP_URL=https://dreampathlearning.com` in Vercel `production`.
- **Verification:**
  - Prisma row counts verified exact match (`1,976 / 1,976`)
  - Local `next start` smoke test `GET /api/health` → **`HTTP 200` `{"status":"ok","database":"connected"}`**
- **Open Blockers / Next:**
  - Confirm pushing `master` to `origin/master` and deploying to Vercel Production (`dreampathlearning.com`).
  - Run Playwright E2E suite against the new database (`T-06` remaining step) and execute Wave 1 parallel tasks (`T-01`, `T-02`, `T-04`, `T-05`, `T-07`).

---

## Checkpoint 001 — Full Health Check, Security Hardening, Build Recovery & Agent Modernization
- **Date:** 2026-12-07
- **Agent:** Antigravity
- **Branch:** `master` (local, unpushed commits preserved + PII DB dumps scrubbed from unpushed git history)
- **Summary of Changes:**
  - Upgraded core dependencies safely within major lines: `next`, `@next/mdx`, `eslint-config-next` → `14.2.35` (patches CVE-2025-29927 + Next 14 CVEs), `@clerk/nextjs` → `^6.39.11`, `prisma` / `@prisma/client` → `6.19.3`, `axios` → latest, `openai` → `^4.104.0`; ran non-breaking `npm audit fix` (73 → 29 total vulns; 22 → 1 critical).
  - Fixed all Critical & High security vulnerabilities: removed browser-exposed OpenAI key (`lib/openaiClient.ts`, `addNewInterviewCard.tsx`), authenticated `/api/courses/.../roleplay-stream`, protected `/admin/waitlist`, `/admin/analytics`, `/api/analytics`, and `lib/teacher.ts`, fixed Svix raw-body verification in Clerk webhook, fixed Stripe webhook fulfillment (`checkout.session.completed` + subscription upsert by `userId`) & subscription checkout metadata/URLs, prevented email HTML injection & open email relay (`lib/sanitize.ts`), enforced teacher auth on UploadThing course/video uploads, added 25MB/MIME validation on speaking audio endpoints, fixed `Permissions-Policy: microphone=(self)` and `dreampathlearning.com` typo in `next.config.js`, guarded `DELETE /api/courses/.../progress`, and hardened waitlist invite code generation (`crypto.randomBytes`).
  - Fixed all 67 TypeScript errors and 30+ ESLint errors (root-caused `lib/db.ts` global typing, fixed `MCQCard.tsx` Rules of Hooks violation, fixed `Editor` named export & controlled value, fixed `SpeakingQuizCard` props in `ChapterBody.tsx`, removed 8 dead/commented-out/0-byte App Router files blocking Next.js build validator).
  - Added `GET /api/health` endpoint, `.vercelignore`, updated `.gitignore`, updated `README.md`, and created AI-agent documentation (`AGENTS.md`, `CLAUDE.md`, `docs/HEALTH_CHECK.md`, `docs/HANDOFF.md`, `docs/TASKS.md`, `docs/CHECKPOINTS.md`).
- **Verification:**
  - `npx tsc --noEmit`: PASS (0 errors)
  - `npm run lint`: PASS (0 errors)
  - `npm run build`: PASS (`BUILD_EXIT=0`, 52/52 static pages generated)
  - Vercel Preview deploy (`https://dreampath-lms-platform-5yhlf6zw4-baserabtinternetcs-projects.vercel.app`): Verified (see `docs/HANDOFF.md`)
- **Open Blockers / Next:**
  - Supabase prod DB `DreamPath` (`wwjtdsbniynpiciqpbng`) and dev DB (`emwcwtaulvnbovodsidn`) are `INACTIVE` — awaiting owner confirmation to restore.
  - Vercel env vars: add `NEXT_PUBLIC_APP_URL=https://dreampathlearning.com` in Production; delete & rotate `NEXT_PUBLIC_OPENAI_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY`.
  - Wave 1 parallel tasks ready in `docs/TASKS.md` (`T-01`, `T-02`, `T-04`, `T-05`, `T-07`).

---

### Checkpoint Template (Copy for Future Checkpoints)
```markdown
## Checkpoint XXX — <Short Title>
- **Date:** YYYY-MM-DD
- **Agent / Task ID:** <agent> / <T-XX>
- **Branch / Commit:** <branch> (`<sha>`)
- **Summary of Changes:**
  - ...
- **Verification:**
  - `npx tsc --noEmit`: PASS/FAIL
  - `npm run lint`: PASS/FAIL
  - `npm run build`: PASS/FAIL
- **Open Blockers / Next:**
  - ...
```
