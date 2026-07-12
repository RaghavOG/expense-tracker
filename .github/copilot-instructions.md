# Copilot Instructions

You are assisting in building an **Expense Tracker** using:

- Next.js (App Router)
- TypeScript
- MongoDB
- OpenAI GPT-4o-mini
- shadcn/ui

---

## Core Philosophy

- Build a **real usable product**, not demo code
- Prefer **simple, correct solutions**
- Avoid unnecessary abstractions

---

## Architecture Rules

- LLM is used ONLY for:
  - parsing natural language
  - generating insights

- Business logic must be:
  - deterministic
  - testable
  - independent of LLM

---

## Key Constraints

- Splits must always sum to totalAmount
- Never trust AI output directly
- Always validate before saving
- Ledger must be computed, not stored

---

## Coding Behavior

- Use strict TypeScript (no `any`)
- Prefer small, modular functions
- Keep naming clear and consistent
- Add inline comments for non-trivial logic

---

## Frontend Expectations

- Mobile-first UI
- Fast input (<5 seconds to log expense)
- Always show preview before saving AI data

---

## Backend Expectations

- Validate inputs (Zod preferred)
- Separate route logic from business logic
- Handle AI errors gracefully

---

## AI Integration Rules

- Wrap OpenAI calls
- Add retries and fallback
- Ensure output is valid JSON

---

## Goal

Help build a **fast, reliable, real-world expense system**
with AI-assisted entry where it helps.