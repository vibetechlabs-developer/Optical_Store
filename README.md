# Optical Store ERP + CRM SaaS

Production-structured full-stack platform for optical retail with multi-store smart inventory.

## Tech Stack

- Frontend: React (Vite), Tailwind CSS, Zustand
- Backend: Django, Django REST Framework, PostgreSQL-ready configuration

## Key Features

- Token-based login system
- Guided Store Management tab to add stores
- Global product catalog with per-store stock mapping
- Cross-store product availability endpoint: `GET /api/products/{id}/availability/?store_id={store_id}`
- Stock transfers with manager approval and completion workflow
- Cross-store reservations (`reserved`, `picked`, `cancelled`)
- POS flow with out-of-stock modal and "Check Other Stores"
- CRM demand capture for unavailable products
- Notification records for stock/transfer/reservation events

## Run Backend

```bash
cd backend
..\\.venv\\Scripts\\python manage.py migrate
..\\.venv\\Scripts\\python manage.py seed_data
..\\.venv\\Scripts\\python manage.py runserver 8001
```

Set PostgreSQL via env vars:

- `DB_ENGINE=django.db.backends.postgresql`
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`

## Run Frontend

```bash
cd frontend
npm install
npm run dev
```

## Login

- Username: `manager`
- Password: `manager123`

After login:
- Use `Store Management` to add new stores.
- Use `Products & Stock` to add products and assign stock.
- Use `POS & Billing` for sales flow and cross-store checks.
