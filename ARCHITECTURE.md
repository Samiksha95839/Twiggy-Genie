# Architecture — Twiggy Genie

## System overview

```mermaid
flowchart TD
    U[User / Browser] --> FE[React + Vite Frontend]
    FE -->|HTTPS REST + JWT| API[Express Backend]
    API --> DB[(MongoDB)]
    MCP[MCP Client] -->|MCP /mcp + Bearer token| MS[MCP Server]
    MS -->|Validate token and forward request| API
    API --> DB
```

The frontend calls the Express API. The MCP server exposes selected backend operations as typed tools and forwards requests to the same API. MongoDB stores application records through Mongoose models.

## Main backend components

- `backend/src/server.js`: configures Express, mounts route groups and exposes `GET /api/health`.
- `backend/src/routes/`: auth, user, restaurant, cart, order and eval routes.
- `backend/src/controllers/`: request handling and business logic.
- `backend/src/models/`: Mongoose schemas.
- `mcp-server/src/server.js`: Streamable HTTP MCP endpoint at `/mcp`, Zod input schemas and tool registration.

## Data model (high-level)

The current model files represent these entities and relationships:

- **User**: name, email, password hash, city, address, diet, allergens and budget.
- **Restaurant**: external/business ID, name, city, cuisine, description, coordinates, rating, opening hours/open status and price band.
- **Dish**: dish ID, restaurant ID, name, veg type, Jain suitability, spice level, allergens, price, preparation minutes and rating.
- **Cart**: user reference, restaurant reference and embedded cart items (dish ID, restaurant ID, name, price, quantity).
- **Order**: user reference, restaurant details, embedded order items, total, delivery address, status, confirmation ID and confirmation expiry.

Relationship intent: one user can own a cart and multiple orders; a restaurant has multiple dishes; cart/order items reference dishes and restaurants by identifiers while preserving the item name and price snapshot.

## API and MCP contract

REST route groups mounted by the backend:
- `/api/auth`
- `/api/user`
- `/api/restaurants`
- `/api/cart`
- `/api/orders`
- `/api/eval`

MCP tool identifiers (preserve exact spelling):
`health_check`, `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.

The MCP server requires a Bearer token for backend operations and validates it via `GET /api/user` before forwarding the request. Tool input schemas are declared with Zod. The order placement tool forwards the preview confirmation ID to the backend.

## Design trade-offs

1. **Shared REST business layer:** both the browser and MCP server use the same backend routes, reducing duplicated business logic.
2. **MongoDB documents:** embedded cart/order line items make reads straightforward and preserve price/name snapshots, but require deliberate consistency handling when dishes change.
3. **JWT bearer authentication:** simple for browser and MCP clients; tokens must be protected and expiration/refresh behavior tested.
4. **MCP forwarding layer:** keeps tool definitions separate from business logic; it also makes backend availability and authorization validation critical dependencies.
5. **Deployment split:** frontend, backend and MCP server may run as separate processes/services, so environment URLs and CORS/host allowlists must match deployment configuration.

## Known gaps / verification required

This document describes the current repository structure, not a claim that every challenge requirement is complete. Verify and document:
- complete order simulator transitions and closed-restaurant rejection;
- distance-based ETA calculation;
- strict user ownership checks for every cart/order operation;
- allergen, diet, ₹2,000 confirmation and untrusted restaurant-data guardrails;
- natural-language multi-turn agent behavior and explicit user confirmation;
- MCP Inspector or another real MCP client walkthrough;
- reproducible 25-intent evaluation with task success, violations, average tool calls, latency and cost.

Update this file when those behaviors are implemented and tested.
