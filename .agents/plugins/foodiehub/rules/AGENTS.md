# FoodieHub Full-Stack Architecture Standards

## Frontend Architecture
- Use standard ES Modules (`import`/`export`) without heavy bundler dependencies.
- Maintain the obsidian glass aesthetic defined by CSS custom properties in `frontend/css/styles.css`.
- Use `frontend/js/api.js` for all backend REST communications.
- Every page must initialize navigation authentication state via `updateNavAuth()` and cart badge via `updateCartBadge()`.
- Interactive sound effects must use `frontend/js/plugins/sound.js` powered by the Web Audio API.
- All analytical visualizations must use `frontend/js/plugins/charts.js` powered by HTML5 Canvas.

## Backend Architecture
- REST API organized into controllers (`backend/controllers/`), middleware (`backend/middleware/`), and models (`backend/models/`).
- Authentication uses JWT stored in client `localStorage` with `Authorization: Bearer <token>` headers.
- Passwords must always be hashed with bcrypt before saving.
- Response payloads must consistently format JSON as `{ success: true, data: ... }` or `{ success: false, message: ... }`.
- In development, CORS configuration must allow requests from any local development port (`localhost` / `127.0.0.1`).

## Data Integrity & Seeding
- Seed script is maintained at `backend/utils/seed.js` and should populate complete test datasets across all entities (Users, Restaurants, Categories, FoodItems, Orders with all lifecycle statuses, and Reviews).
