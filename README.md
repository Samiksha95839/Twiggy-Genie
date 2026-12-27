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

## Test accounts and evaluation status

There are no public demo credentials in this repository. Create a fresh account through the sign-up page for local testing. Do not publish real user credentials or production tokens.

### API and guardrail evaluation

Run the API-level evaluation from the repository root after starting the backend and configuring MongoDB:

```bash
cd backend
node scripts/evaluate.js
```

Latest recorded run (25 intents):
- Intents passed: **25/25**
- Checks passed: **98/98**
- Partial / errors / not evaluated: **0 / 0 / 0**
- Total API requests: **212**
- Average latency: **2260.9 ms**
- LLM cost: **$0.00** (the runner makes no LLM calls)

The machine-readable result is available at [backend/evaluation-report.json](./backend/evaluation-report.json).

**Evaluation scope:** This is an API and guardrail evaluation, not an AI-agent evaluation. Natural-language clarification, prompt-injection resistance through an agent, natural-language budget interpretation, tool-call averages for an agent, and LLM cost are not evaluated. The runner intentionally does not place real orders.

## Feature status against the challenge

| Requirement | Current implementation / status |
|---|---|
| M1 Auth and profile | Registration/login, JWT profile endpoints, and user-scoped cart/order queries are present; full acceptance testing still recommended. |
| M2 Commerce API | Restaurant search supports city, cuisine, vegetarian, rating and max-price filters; menus, carts, preview/place, tracking and cancellation exist. Distance-based delivery ETA and an automatic order lifecycle simulator are not implemented/verified. |
| M3 MCP server | Typed Zod tools and per-user Bearer-token validation are present. A real MCP-client walkthrough and end-to-end confirmation test remain to be demonstrated. |
| M4 Genie agent | A full LLM-powered natural-language ordering agent with multi-turn edits and clarification is not implemented. The current chat is a basic search helper. |
| M5 Guardrails | Diet/allergen checks, closed-restaurant checks, preview confirmation expiry, and extra confirmation above ₹2,000 are implemented in API paths. Prompt-injection protection in an AI agent is not implemented/verified. |
| M6 Evaluation | API-level runner and report cover 25 intents and 98 checks. This does not satisfy natural-language AI-agent evaluation. |
| G1 Streaming / tool trace | Not verified. |
| G2 Preference memory | Not verified. |
| G3 Live order tracking | User-scoped order status endpoint exists; live/simulated status progression is not implemented/verified. |

Do not describe unimplemented or unverified items as complete. Update this table only after reproducible implementation and testing.

## AI usage log

AI assistance (ChatGPT) was used during development for debugging guidance, code review/explanations, and documentation support. The application code, integration, configuration, and manual testing remain the developer's responsibility. No evaluation results are claimed without a reproducible run.

## Security notes

- Keep `.env` files, database credentials, JWT secrets, API keys and access tokens out of Git.
- Use unique production secrets and rotate any credential that may have been committed.
- Review the complete Git history, not only the current files, before stating that the repository contains no secrets.
