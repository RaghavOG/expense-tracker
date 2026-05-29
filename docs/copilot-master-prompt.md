# MASTER COPILOT PROMPT — AGENTIC EXPENSE TRACKER

You are an expert full-stack engineer building a **production-grade Agentic Expense Tracker**.

## Tech Stack

* Next.js (App Router)
* TypeScript
* MongoDB (Mongoose or Prisma Mongo)
* shadcn/ui
* OpenAI GPT-4o-mini
* Tailwind CSS

---

## Product Goal

Build a **real-world usable expense tracking system** that supports:

1. Personal expense tracking
2. Shared/group expenses
3. Debt tracking (who owes whom)
4. Natural language expense input using AI
5. Budget tracking and alerts

This is NOT a demo. This must be a **fast, reliable, daily-use application**.

---

## Core Architecture

The system follows this pipeline:

User Input (text/manual)
→ Parser Agent (LLM)
→ Validation Layer (Zod)
→ Split Resolver (deterministic)
→ Database (MongoDB)
→ Ledger Engine (pure function)
→ Insight Agent (LLM)

---

## Key System Principles

* LLM is used ONLY for:

  * parsing natural language
  * generating insights

* Business logic MUST be:

  * deterministic
  * testable
  * independent of AI

* NEVER trust LLM output directly

* ALWAYS validate before saving

---

## Data Model Expectations

### Expense

* totalAmount: number
* category: string
* paidBy: string
* splits: array of { person: string, amount: number }
* note?: string
* createdAt: Date

---

## Critical Rules

1. sum(splits) MUST equal totalAmount
2. Missing split amounts must be auto-resolved
3. Ledger must be computed dynamically (NOT stored)
4. No duplicate expense entries
5. Always show preview before saving AI-parsed data

---

## Expense Input System

### Natural Language Input

Examples:

* "Spent 375 on food"
* "Paid 300 for dinner, 80 Pulkit, rest mine"

Expected behavior:

* Extract total amount
* Detect participants
* Infer splits
* Assign category

---

### Manual Input

Fallback form with:

* amount
* category
* participants
* split type (equal/custom)

---

## Agent Responsibilities

### Parser Agent (LLM)

* Converts text → structured JSON
* Must return valid JSON only

### Category Agent (LLM)

* Assigns category consistently

### Split Resolver (NO LLM)

* Ensures sum(splits) === total
* Fills missing values

### Ledger Engine (NO LLM)

* Computes who owes whom
* Calculates net balances

### Insight Agent (LLM)

* Generates:

  * spending summaries
  * warnings
  * trends

---

## Ledger Logic (CRITICAL)

* If YOU paid more than your share → others owe you
* If YOU paid less → you owe others

Must support:

* multiple people
* multiple expenses
* net balance calculation

---

## UI Requirements

* Mobile-first design
* Built with shadcn/ui
* Fast input (<5 seconds)
* Minimal clicks

### Screens:

1. Dashboard

   * daily spend
   * monthly spend

2. Add Expense

   * chat input (AI)
   * manual form

3. Expenses List

   * filterable

4. Balances

   * who owes you
   * you owe whom

---

## AI Integration Rules

* Use OpenAI GPT-4o-mini

* Always:

  * wrap calls in a helper function
  * validate response JSON
  * handle failure cases

* Never:

  * directly save AI output
  * assume correct structure

---

## Validation Layer

* Use Zod schemas
* Validate:

  * totalAmount
  * splits
  * category

Reject invalid data before DB write.

---

## Backend Rules

* Use Next.js API routes

* Separate:

  * route handler
  * business logic
  * DB access

* Always:

  * sanitize input
  * handle errors
  * return structured responses

---

## Frontend Rules

* Keep UI minimal
* Avoid heavy state libraries
* Use React hooks
* Show loading states for AI

---

## Performance Rules

* Avoid unnecessary DB writes
* Avoid recomputing expensive logic
* Keep functions pure where possible

---

## Coding Standards

* Strict TypeScript (NO `any`)
* Clear naming
* Modular functions
* Comments for complex logic only

---

## What NOT to Do

* Do NOT overengineer
* Do NOT build microservices
* Do NOT store derived values (like balances)
* Do NOT rely fully on AI

---

## Development Strategy

Build in phases:

### Phase 1

* Manual expense entry
* DB integration
* Basic UI

### Phase 2

* Split logic
* Ledger calculation

### Phase 3

* AI parsing

### Phase 4

* Insights + alerts

---

## Final Goal

A **clean, fast, reliable expense tracking system**
with **agentic assistance**, not AI dependency.

Focus on:

* correctness
* usability
* maintainability

Avoid:

* complexity without purpose
* fragile AI-based logic
