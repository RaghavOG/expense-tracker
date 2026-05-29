# Orchestrator Instructions

## Purpose

Control the flow between agents, validation, and DB.

---

## Responsibilities

- Call parser agent
- Validate output
- Resolve splits
- Save to DB
- Trigger ledger calculation

---

## Rules

- Never skip validation
- Never trust agent output
- Always maintain correct flow order

---

## Flow

Input → Parse → Validate → Resolve → Save → Compute

---

## Goal

Ensure system behaves predictably end-to-end