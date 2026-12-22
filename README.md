# Expense Tracker

Personal and shared expense tracking with one-line and voice entry, splits, balances, budgets, and charts.

Live: https://exptracker.raghavsingla.tech

## Adding an expense

- **Type** `dinner 900 split with Sam yesterday` and press Enter
- **Speak** with the mic (English or Hindi). Uses the browser's own speech recognition, so no API key; works in Chrome, Edge and Safari
- **Tap** a repeat such as `Chai ₹20`, or a shop and then an amount
- Press `N` on any page to open the add box. Every save can be undone

Sentences are read locally by `src/lib/quick-parse.ts`; OpenAI is only an optional fallback.

## Requirements

- Node.js 18+
- MongoDB (local or Atlas)
- OpenAI API key (optional, for AI parse, bulk import & insights)

## Setup

```bash
npm install
cp .env.example .env
# Edit .env: MONGODB_URI, OPENAI_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you will be asked to **log in**.

### Accounts

Users are stored in **MongoDB** (hashed passwords). On first visit:

1. Open **Register** → create account (name, email, password)
2. **Login** on return visits

Set `AUTH_SECRET` or `NEXTAUTH_SECRET` in `.env` for session cookies.

Sessions last **7 days** (httpOnly cookie + Redux Persist for client auth state).

Each user only sees their own expenses and budgets.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run production build |
| `npm run type-check` | TypeScript check |
| `npm run test` | Unit tests (split + ledger) |
| `npm run lint` | ESLint |
| `npm run db:flush -- --confirm` | Delete all users, expenses, budgets (dev) |
| `npm run db:flush -- --confirm --keep-users` | Clear expenses & budgets only |

## Features

- **Add expense** — manual form or natural language (GPT-4o-mini) with preview before save
- **14+ categories** — travel, food, rent, meds, etc. (`src/lib/categories.ts`)
- **Splits** — equal or custom; deterministic resolver ensures totals match
- **Balances** — who owes whom (computed, not stored)
- **Budgets** — monthly limits with 80% / 100% alerts (`/budgets`)
- **Charts** — pie, bar, line, area (`/charts`)
- **Insights** — AI summary from real stats (dashboard)
- **Search & export** — filter list, download CSV
- **Edit / delete** expenses
- **Settings** — display name, UPI/QR, linked people (email + invite)
- **Expense email** — manually email split participants with amount + UPI pay link/QR (never auto-sent)

## CI / CD

GitHub Actions:

- **CI** (`.github/workflows/ci.yml`) — lint, type-check, test, build on push/PR to `main`
- **CD** (`.github/workflows/deploy.yml`) — Vercel production deploy on push to `main` when secrets are set

Add these GitHub repo secrets for deploy (create a Vercel project first):

| Secret | Where to get it |
|--------|-----------------|
| `VERCEL_TOKEN` | Vercel → Account Settings → Tokens |
| `VERCEL_ORG_ID` | `.vercel/project.json` after `vercel link`, or team settings |
| `VERCEL_PROJECT_ID` | same |

App runtime env (`MONGODB_URI`, `AUTH_SECRET`, `OPENAI_API_KEY`, Gmail, etc.) belongs in the **Vercel project** environment, not GitHub.

## API

| Route | Methods |
|-------|---------|
| `/api/expenses` | GET, POST |
| `/api/expenses/[id]` | GET, PATCH, DELETE |
| `/api/expenses/[id]/notify` | POST (opt-in email share) |
| `/api/expenses/export` | GET (CSV) |
| `/api/parse` | POST |
| `/api/balances` | GET |
| `/api/budgets` | GET, POST, DELETE |
| `/api/charts` | GET |
| `/api/insights` | GET |
| `/api/contacts` | GET, POST, PATCH, DELETE |
| `/api/contacts/invite` | POST |
| `/api/health` | GET |
| `/api/settings` | POST |

## Architecture

See `docs/copilot-master-prompt.md`, `AGENTS.md`, and **`docs/TODO.md`** for roadmap and remaining work.

## Health check

```bash
curl http://localhost:3000/api/health
```
