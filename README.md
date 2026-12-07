# DreamPath Learning — OET LMS Platform

Specialized **Occupational English Test (OET)** preparation platform for healthcare professionals (Nursing, Medicine, Veterinary, Pharmacy, Physiotherapy), deployed at [dreampathlearning.com](https://dreampathlearning.com).

## Features
- **Profession-Based Onboarding & Browsing:** Tailored OET course filtering by healthcare profession.
- **Full OET Exam Simulation:**
  - **Listening:** Timed audio tracks with fill-in-the-blank & MCQ sections.
  - **Reading (Part A, B & C):** Split-pane PDF viewer with timed questions and automated scoring.
  - **Writing:** Timed clinical letter editor with word counter and email export.
  - **Speaking:** Browser audio recording, AWS S3 / UploadThing storage, OpenAI Whisper transcription, and streaming GPT clinical roleplay feedback.
- **Subscriptions & Checkout:** Stripe subscriptions (`FREE`, `BASIC`, `PRO`, `PREMIUM`) and course checkout.
- **Teacher Studio & Admin:** Course/chapter management, drag-and-drop ordering, beta waitlist, and analytics.

## Quick Start

### Prerequisites
- Node.js `>= 20.x`
- Supabase PostgreSQL database (`DATABASE_URL` and `DIRECT_URL`)
- Clerk, Stripe, OpenAI, Resend, AWS S3, and UploadThing credentials in `.env`

### Install & Run
```bash
npm install
npx prisma generate
npm run dev
```

### Verification Commands
```bash
npx tsc --noEmit
npm run lint
npm run build
npm run test:e2e
```

## Documentation & Agent Guides
- [`AGENTS.md`](AGENTS.md) — Architecture, rules, and commands for AI coding agents
- [`docs/HANDOFF.md`](docs/HANDOFF.md) — Current project state and blockers
- [`docs/HEALTH_CHECK.md`](docs/HEALTH_CHECK.md) — Full audit report and fixes applied
- [`docs/TASKS.md`](docs/TASKS.md) — Prioritized parallel/sequential task backlog
- [`docs/CHECKPOINTS.md`](docs/CHECKPOINTS.md) — Session checkpoint log
