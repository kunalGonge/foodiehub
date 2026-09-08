# FoodieHub 🍽️

> A full-stack food discovery and ordering web application built with Node.js, Express, MongoDB, and Vanilla JavaScript.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-7.x-47A248?logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

---

## Overview

FoodieHub lets users discover restaurants, browse menus, add items to a cart, and place orders — all through a clean, responsive interface backed by a secure REST API.

## Features

- 🔐 JWT-based authentication (register / login / protected routes)
- 🏪 Restaurant browsing with search, category filter, city filter, and sorting
- 🍕 Menu item listing with dietary flags (veg/non-veg, spicy)
- 🛒 Shopping cart with server-side authoritative pricing
- 📦 Order placement with full status lifecycle tracking
- ⭐ Reviews and ratings with automatic restaurant score recalculation
- 🛡️ Admin dashboard for restaurant, menu, and order management
- 📱 Responsive mobile-first frontend (HTML + CSS + Vanilla JS)

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js 18+, Express.js 4.x |
| Database | MongoDB 7.x, Mongoose 7.x |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| Validation | express-validator |
| Dev tooling | nodemon, Morgan, Jest, Supertest |

## Architecture

```
foodiehub/
├── backend/          # Node.js/Express REST API
│   ├── config/       # Database connection
│   ├── controllers/  # Business logic
│   ├── middleware/   # Auth, admin guard, error handler
│   ├── models/       # Mongoose schemas
│   ├── routes/       # Express routers
│   └── utils/        # Helpers (JWT generator)
├── frontend/         # Static HTML/CSS/JS
│   ├── css/
│   ├── js/
│   └── *.html        # 13 pages
└── docs/             # API documentation
```

## Database Design

| Collection | Purpose |
|---|---|
| users | Auth, profile, role (customer/admin) |
| restaurants | Restaurant info, location, rating |
| categories | Cuisine categories with icons |
| fooditems | Menu items with pricing |
| carts | Per-user cart (enforces single restaurant) |
| orders | Orders with status history audit trail |
| reviews | Ratings (1–5) with duplicate prevention |

## Installation

### Prerequisites
- Node.js 18+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas))

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/your-username/foodiehub.git
cd foodiehub

# 2. Install backend dependencies
cd backend
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your MongoDB URI and a strong JWT secret

# 4. Seed the database (optional)
npm run seed

# 5. Start the backend
npm run dev
```

## Environment Variables

Create `backend/.env` from `backend/.env.example`:

| Variable | Description | Example |
|---|---|---|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/foodiehub` |
| `JWT_SECRET` | Random secret (min 32 chars) | `some-long-random-string` |
| `JWT_EXPIRES_IN` | Token expiry | `7d` |
| `ALLOWED_ORIGINS` | CORS allowed origins | `http://127.0.0.1:5500` |

## Running Locally

```bash
# Backend (starts on http://localhost:5000)
cd backend && npm run dev

# Frontend
# Open frontend/index.html with Live Server (VS Code extension)
# or serve it with any static file server

# Health check
curl http://localhost:5000/api/health
```

## API Documentation

See [docs/API.md](docs/API.md) for the complete REST API reference.

## Demo Credentials

After running the seed script:

| Role | Email | Password |
|---|---|---|
| Admin | admin@foodiehub.com | admin123 |
| Customer | demo@foodiehub.com | demo123 |

## Testing

```bash
cd backend
npm test
```

## Future Improvements

- [ ] Real payment gateway integration (Razorpay / Stripe)
- [ ] Email notifications on order status change
- [ ] Image upload to cloud storage (Cloudinary)
- [ ] Real-time order tracking with WebSockets
- [ ] Rate limiting and API throttling
- [ ] Docker + Docker Compose setup
- [ ] CI/CD pipeline

## Known Limitations

- Payment is a mock flow (cash on delivery only in current version)
- No real-time updates (requires page refresh to see order status changes)
- Images use external URLs; no local file upload yet

## Author

**Kunal Gonge** — 4th Year CSE Student  
[GitHub](https://github.com/your-username) · [LinkedIn](https://linkedin.com/in/your-profile)
