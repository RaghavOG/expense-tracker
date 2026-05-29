# System Design

## Core Flow

User Input (text/manual)
→ Parser Agent (LLM)
→ Validation Layer
→ Split Resolver (deterministic)
→ Database (MongoDB)
→ Ledger Calculation
→ Insights (LLM)

---

## Data Model Concepts

Expense:
- totalAmount
- category
- paidBy
- splits[]

Split:
- person
- amount

---

## Ledger Concept

- Derived from expenses
- Not stored
- Calculated dynamically

---

## Key Rules

- sum(splits) === totalAmount
- No duplicate entries
- Always confirm before saving AI-parsed data

---

## System Principles

- LLM = assistant, not authority
- Validation is mandatory
- Logic should be predictable

---

## Architecture

- agents/ → AI + logic units
- orchestrator/ → flow controller
- validation/ → schema enforcement
- db/ → persistence layer

---

## Performance

- Avoid unnecessary DB writes
- Keep computations efficient