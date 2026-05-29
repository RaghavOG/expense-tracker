# Agent Instructions

## Purpose

Define how agents behave in the system.

---

## General Rules

- Agents assist, not control
- Output must be validated
- Never write directly to DB

---

## When to Use LLM

Use LLM only for:
- parsing input
- categorization
- insights

---

## When NOT to Use LLM

- split calculations
- ledger computation
- validation

---

## Reliability Rules

- Always expect incorrect output
- Always validate structure
- Always handle failure cases

---

## Output Rules

- Must be JSON (for parser)
- Must be deterministic where possible

---

## Goal

Make agents predictable, safe, and useful