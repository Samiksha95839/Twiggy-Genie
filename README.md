# Twiggy Genie — AI Food Ordering Assistant

A full-stack food-ordering application with a React frontend, Express/MongoDB REST API, and an MCP server that exposes ordering operations to AI clients.

- **Live app:** https://twiggy-genie-three-cyan.vercel.app
- **Source:** https://github.com/Samiksha95839/Twiggy-Genie

## Current features

Implemented in the repository:
- User registration and login with JWT authentication.
- User profile read/update endpoints.
- Restaurant search and menu retrieval.
- User-scoped cart operations.
- Order preview, confirmation-based placement, tracking and cancellation.
- MCP tools for restaurant search, menu, cart and order operations.

**Scope and verification note:** This repository is not yet a verified implementation of every challenge requirement. In particular, do not assume that the full simulated order lifecycle, distance-based delivery ETA, natural-language Genie agent, all code-level guardrails, real MCP-client walkthrough, voice/group ordering, or the 25-intent evaluation suite are complete. These need implementation and/or reproducible testing before claiming full compliance.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| API | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JWT |
| MCP | Model Context Protocol SDK, Zod schemas |
| Deployment | Vercel (frontend/application deployment configuration) |

## Repository layout

```text
Twiggy-Genie/
├── frontend/       # React + Vite client
├── backend/        # Express API, models, controllers and routes
├── mcp-server/     # MCP server and typed tool definitions
├── data/           # Project data
├── .env.example    # Environment variable template
├── ARCHITECTURE.md # Architecture, data model and trade-offs
└── vercel.json
```

## Local setup

Requirements: Node.js (LTS), npm, and a MongoDB connection string.

1. Clone:
   ```bash
   git clone https://github.com/Samiksha95839/Twiggy-Genie.git
   cd Twiggy-Genie
   ```
2. Install each package:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   cd ../mcp-server && npm install
   ```
3. Create local environment files. Copy the relevant values from `.env.example` into `backend/.env`, `frontend/.env`, and `mcp-server/.env`. Never commit real credentials.
4. Start each service in a separate terminal:
   ```bash
   # Terminal 1
   cd backend && npm run dev

   # Terminal 2
   cd frontend && npm run dev

   # Terminal 3
   cd mcp-server && npm run dev
   ```

## Environment variables

See [`.env.example`](./.env.example). Replace all placeholders locally. Do not put production secrets in the repository.

## REST API routes

The backend mounts these route groups:
- `/api/auth` — registration and login
- `/api/user` — authenticated profile operations
- `/api/restaurants` — restaurant search and menus
- `/api/cart` — authenticated cart operations
- `/api/orders` — preview, place, track and cancel
- `/api/eval` — evaluation token endpoint
- `GET /api/health` — service health check

Important route paths currently present:
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/user`, `PUT /api/user`
- `GET /api/restaurants/search`
- `GET /api/restaurants/:restaurantId/menu`
- `POST /api/cart/add`, `GET /api/cart`
- `POST /api/orders/preview`, `POST /api/orders/place`
- `GET /api/orders/track/:orderId`
- `POST /api/orders/cancel/:orderId`
- `POST /api/eval/token`

## MCP tool names

Keep these names unchanged:
- `health_check`
- `search_restaurants`
- `get_menu`
- `add_to_cart`
- `view_cart`
- `preview_order`
- `place_order`
- `track_order`
- `cancel_order`

The MCP request helper requires a Bearer token and validates it against the backend user endpoint before forwarding user-scoped operations. `place_order` accepts a confirmation flag and confirmation ID; verify expiry/replay behavior with tests before claiming complete compliance with the challenge.

## Test accounts and test status

There are no public demo credentials in this repository. Create a fresh account through the sign-up page for local testing. Do not publish real user credentials or production tokens.

No reproducible 25-intent end-to-end evaluation report is currently documented here. Do not invent success rates, latency, tool-call averages, or cost figures. Add measured results here after running the evaluation script.

## Feature status against the challenge

| Requirement | Status based on current repository review |
|---|---|
| M1 Auth/profile and user-scoped data | Core auth/profile/cart/order paths exist; verify all ownership and profile constraints with tests |
| M2 Commerce filters, ETA, lifecycle simulator, closed-store enforcement | Partial / not fully verified |
| M3 MCP typed tools and per-user Bearer auth | Tools and Zod input schemas exist; real-client and full confirmation-flow tests still required |
| M4 Natural-language multi-turn Genie agent | Not verified as implemented |
| M5 Allergen/diet/budget/injection guardrails in code | Not fully verified; add adversarial tests before claiming |
| M6 25-intent evaluation suite and metrics | Not documented / pending |
| G1–G3 and bonus features | Not claimed unless separately implemented and demonstrated |

## AI usage log

AI assistance (ChatGPT) was used during development for debugging guidance, code review/explanations, and documentation support. The application code, integration, configuration, and manual testing remain the developer's responsibility. No evaluation results are claimed without a reproducible run.

## Security notes

- Keep `.env` files, database credentials, JWT secrets, API keys and access tokens out of Git.
- Use unique production secrets and rotate any credential that may have been committed.
- Review the complete Git history, not only the current files, before stating that the repository contains no secrets.
