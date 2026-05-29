# Backend Instructions

## Architecture

- Next.js API routes
- Layered structure:
  Route → Service → DB

---

## Responsibilities

- Validate input
- Process business logic
- Handle AI integration
- Return structured responses

---

## API Design

POST /api/expenses  
GET /api/expenses  
GET /api/balances  
POST /api/parse-expense  

---

## Validation

- Use Zod
- Validate:
  - totalAmount
  - splits
  - category

---

## Business Rules

- Splits must sum to totalAmount
- Missing splits must be resolved
- No duplicate expense entries

---

## AI Handling

- Wrap OpenAI calls
- Retry on failure
- Validate response format

---

## Error Handling

- Return structured error responses
- Log failures

---

## Security

- Sanitize inputs
- Prevent invalid data writes