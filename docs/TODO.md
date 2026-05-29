# Expense Tracker — Roadmap & TODO

Status legend: **Done** | **In progress** | **Planned** | **Future**

---

## Core product (master prompt)

| Item | Status | Notes |
|------|--------|--------|
| Manual expense entry | Done | Add page, equal/custom splits |
| Natural language (AI) parse + preview | Done | Parser agent, confirm before save |
| MongoDB persistence | Done | Mongoose + cached connection |
| Split resolver (deterministic) | Done | `splitResolver.ts` |
| Ledger / who owes whom | Done | Balances page + API |
| Budget limits + alerts | Done | 80%/100% thresholds |
| Insight agent (LLM) | Done | Dashboard + `/api/insights` |
| Category charts (Recharts) | Done | `/charts` + dashboard preview |
| Extended categories (14+) | Done | `lib/categories.ts` |

---

## Implemented in this pass

| Item | Status |
|------|--------|
| Delete expense (API + UI) | Done |
| Edit expense (`/expenses/[id]/edit`) | Done |
| Search expenses (note, payer, person in splits) | Done |
| Export expenses CSV | Done |
| Recent expenses on dashboard | Done |
| Health check API | Done |
| User name setting (cookie, server-aware) | Done |
| Toast notifications | Done |
| Agent debug logging | Done |
| Unit tests: split resolver + ledger | Done |
| README setup guide | Done |
| Expense date on manual form | Done |

---

## High priority — still recommended

| Item | Priority | Description |
|------|----------|-------------|
| Record settlement payment | High | Mark “X paid Y ₹N” without full expense |
| Friends / people list | High | Reuse names across forms, autocomplete |
| Pagination on expense list | High | Beyond 200 cap, infinite scroll |
| Category agent (standalone) | Medium | Separate LLM pass if parser category weak |
| Rate limit AI routes | Medium | Protect OpenAI quota |
| E2E smoke tests (Playwright) | Medium | Add → list → balances flow |
| Dark mode toggle | Low | `next-themes` + CSS variables |
| PWA / installable app | Low | `manifest.json`, service worker |

---

## UX improvements

| Item | Priority | Description |
|------|----------|-------------|
| Loading skeletons | Medium | Cards/charts while fetching |
| Error boundary | Medium | Friendly crash UI |
| Optimistic delete/update | Low | Faster feel on list |
| Swipe-to-delete (mobile) | Low | Touch gestures on list rows |
| Empty-state illustrations | Low | Onboarding hints |
| Budget back in bottom nav | Low | Or “More” menu with Budget + Settings |

---

## Data & API

| Item | Priority | Description |
|------|----------|-------------|
| `GET /api/expenses/[id]` | Done | Single expense |
| Bulk import CSV | Medium | Reverse of export |
| Soft delete / audit log | Low | Who changed what |
| Group workspaces | Future | Multi-household accounts |
| Auth (NextAuth / Clerk) | Future | Real multi-user |

---

## AI / agents

| Item | Priority | Description |
|------|----------|-------------|
| Parser agent | Done | GPT-4o-mini JSON |
| Insight agent | Done | Stats-grounded summaries |
| Agent logs persisted | Medium | DB collection vs console |
| Malformed JSON retry | Medium | One retry with stricter prompt |
| Category-only re-classify endpoint | Low | `POST /api/categorize` |

---

## Charts & analytics

| Item | Priority | Description |
|------|----------|-------------|
| Pie / bar / line / area | Done | `/charts` |
| Budget vs actual overlay on chart | Medium | Line + limit reference |
| Year-over-year comparison | Low | Multi-month selector |
| Export chart as PNG | Low | Client-side canvas |

---

## DevOps & quality

| Item | Priority | Description |
|------|----------|-------------|
| `.env.example` documented | Done | See README |
| CI: `type-check` + `test` + `build` | Medium | GitHub Actions |
| Docker Compose (app + Mongo) | Medium | One-command local stack |
| Seed script sample data | Medium | `npm run seed` |
| Structured API errors (codes) | Low | `EXPENSE_DUPLICATE`, etc. |

---

## Security

| Item | Priority | Description |
|------|----------|-------------|
| Auth on API routes | Future | Currently open local app |
| Sanitize note text | Medium | XSS in notes display |
| Env validation on boot | Medium | Zod parse `process.env` |

---

## Documentation

| Item | Status |
|------|--------|
| `docs/copilot-master-prompt.md` | Done |
| `docs/TODO.md` (this file) | Done |
| `README.md` | Done |
| `AGENTS.md` / `system-design.md` | Exists — align category list when changed |
