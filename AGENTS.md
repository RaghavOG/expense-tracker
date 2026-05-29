# Agent System

This project follows a **multi-agent architecture**.

---

## Agent Principles

- Agents assist, they do NOT control the system
- All outputs must be validated
- Agents never write directly to DB

---

## Agents

### 1. Parser Agent

Purpose:
Convert natural language → structured expense

Responsibilities:
- Extract amount
- Detect people
- Infer splits
- Suggest category

Constraints:
- Must return valid JSON only
- No explanation text

---

### 2. Category Agent

Purpose:
Classify expense category

Categories:
- food
- travel
- rent
- personal
- misc

Rules:
- Be consistent
- Avoid random classification

---

### 3. Split Resolver

Purpose:
- Ensure splits sum correctly
- Fill missing amounts

Type:
- Deterministic (NO LLM)

---

### 4. Ledger Engine

Purpose:
- Compute who owes whom
- Generate net balances

Rules:
- Always computed dynamically
- Never stored in DB

---

### 5. Insight Agent

Purpose:
- Generate summaries
- Detect overspending
- Provide warnings

---

## Flow

User Input
→ Parser Agent
→ Validation
→ Split Resolver
→ Database
→ Ledger Engine
→ Insight Agent

---

## Critical Rules

- Validation is mandatory before DB writes
- Deterministic logic over AI whenever possible
- Log agent outputs for debugging