# 🚀 JARVIS ERP System - FastAPI Backbone Overview

## Overview
This document provides the first working FastAPI backbone for the JARVIS ERP System.  
It implements the core workflow of **voice ➜ invoice ➜ inventory update ➜ confirmation**,  
with proper support for fractional quantities, idempotency, and payment tracking.  
It is designed as a single-file bootstrap that can be split into modules later.

---

## Endpoints
- **GET /health** → Quick health check  
- **GET /inventory/{sku}** → Read stock  
- **POST /inventory/adjust** → Adjust stock levels (supports fractional quantities)  
- **POST /invoices** → Create invoice (handles fractional quantities, tax, inventory decrement, idempotency)  
- **POST /payments** → Record a payment; auto-marks invoice paid when fully covered  

---

## How to Run
1. Ensure PostgreSQL is running and set `DATABASE_URL` (asyncpg DSN), e.g.:  
   ```bash
   export DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/jarvis
   ```
2. Install dependencies:  
   ```bash
   pip install fastapi uvicorn[standard] sqlalchemy[asyncio] asyncpg pydantic
   ```
3. Start server:  
   ```bash
   uvicorn local-server.api.app:app --reload
   ```

---

## Example Commands

### Create invoice
```bash
curl -X POST http://localhost:8000/invoices   -H "Content-Type: application/json"   -H "Authorization: Role admin"   -H "Idempotency-Key: test-123"   -d '{
    "customer_id": 1,
    "items": [
      {"sku":"CUKE-001","quantity":3},
      {"sku":"CARROT-20LB","quantity":1.0,"unit":"lb"},
      {"sku":"RBP-CASE","quantity":0.5},
      {"sku":"PINE-XL","quantity":5}
    ],
    "notes":"Voice: El Patron order",
    "tax_rate":"0.0775"
  }'
```

### Adjust inventory
```bash
curl -X POST http://localhost:8000/inventory/adjust   -H "Content-Type: application/json"   -H "Authorization: Role admin"   -d '{"sku":"CUKE-001","delta":25.5,"reason":"received shipment"}'
```

### Check inventory
```bash
curl http://localhost:8000/inventory/CUKE-001 -H "Authorization: Role rep"
```

### Record payment
```bash
curl -X POST http://localhost:8000/payments   -H "Content-Type: application/json"   -H "Authorization: Role admin"   -d '{"invoice_id":1,"amount":"120.00","method":"cash"}'
```

---

## Notes for AI Team

- **Claude**: Align ORM columns with final schema (precision, indexes). Replace auto-create with Alembic migrations.  
- **Grok (voice)**: Use `POST /invoices` directly from Android after parsing voice input. Pass `Idempotency-Key` to prevent duplicates.  
- **Gemini (UI)**: Build mobile/desktop UIs on top of these endpoints. RBAC placeholder: `Authorization: Role <driver|rep|admin>`.  
- **Morales**: Provide finalized schema details from Claude so this API can be modularized (routers, services, JWT, Alembic, Docker).  
