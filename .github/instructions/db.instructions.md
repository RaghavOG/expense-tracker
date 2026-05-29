# Database Instructions

## Database

- MongoDB (Mongoose or Prisma Mongo)

---

## Models

Expense:
- totalAmount
- category
- paidBy
- note
- createdAt

Split:
- person
- amount

---

## Structure

- Expense contains embedded splits array

---

## Rules

- sum(splits) must equal totalAmount
- Do not store derived values (like balances)

---

## Indexing

- createdAt
- category

---

## Data Integrity

- Prevent duplicate entries
- Validate before saving

---

## Future Scope

- User accounts
- Multi-user support
- Group-based expenses