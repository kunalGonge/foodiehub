# FoodieHub — Git Setup & Commit Guide

## One-Time Repository Setup

Run these commands from the `foodiehub/` root:

```bash
# 1. Initialize Git
git init

# 2. Set your identity (if not already configured globally)
git config user.name "Kunal Gonge"
git config user.email "your-email@example.com"

# 3. Add .gitignore is already present — verify it
cat .gitignore

# 4. Create remote repo on GitHub first, then:
git remote add origin https://github.com/YOUR_USERNAME/foodiehub.git
```

---

## Logical Commit Sequence

Commit in this order to tell a clean development story:

```bash
# Commit 1 — Initial project scaffold
git add .gitignore README.md LICENSE CONTRIBUTING.md
git commit -m "chore: initial project scaffold and documentation"

# Commit 2 — Backend config and server entry point
git add backend/package.json backend/server.js backend/config/ backend/.env.example backend/jest.config.json
git commit -m "chore: backend package setup and Express server entry point"

# Commit 3 — Middleware
git add backend/middleware/
git commit -m "feat: add auth, admin guard, and centralised error middleware"

# Commit 4 — Mongoose models
git add backend/models/
git commit -m "feat: add User, Category, Restaurant, FoodItem, Cart, Order, Review models"

# Commit 5 — Auth routes and controller
git add backend/routes/authRoutes.js backend/controllers/authController.js backend/utils/generateToken.js
git commit -m "feat: implement JWT authentication (register, login, profile)"

# Commit 6 — Restaurant API
git add backend/routes/restaurantRoutes.js backend/controllers/restaurantController.js
git commit -m "feat: restaurant CRUD API with search, filter, sort, pagination"

# Commit 7 — Food/menu API
git add backend/routes/foodRoutes.js backend/controllers/foodController.js
git commit -m "feat: food item CRUD API with search and category filter"

# Commit 8 — Category API
git add backend/routes/categoryRoutes.js backend/controllers/categoryController.js
git commit -m "feat: category API with slug auto-generation"

# Commit 9 — Cart system
git add backend/routes/cartRoutes.js backend/controllers/cartController.js
git commit -m "feat: cart system with server-side pricing and single-restaurant enforcement"

# Commit 10 — Order system
git add backend/routes/orderRoutes.js backend/controllers/orderController.js
git commit -m "feat: order placement with server-side price verification and status lifecycle"

# Commit 11 — Reviews
git add backend/routes/reviewRoutes.js backend/controllers/reviewController.js
git commit -m "feat: reviews with ratings and automatic restaurant score recalculation"

# Commit 12 — Database seed
git add backend/utils/seed.js
git commit -m "chore: add database seed script with demo restaurants, menus and users"

# Commit 13 — Backend tests
git add tests/
git commit -m "test: add Jest + Supertest backend tests for auth, restaurants, cart guard"

# Commit 14 — Frontend design system
git add frontend/css/styles.css frontend/js/api.js frontend/js/auth.js frontend/js/utils.js
git commit -m "feat: frontend design system, CSS variables, and shared JS modules"

# Commit 15 — Home and restaurant pages
git add frontend/index.html frontend/js/home.js frontend/restaurants.html frontend/js/restaurants.js
git commit -m "feat: home page with hero, categories, featured restaurants and food cards"

# Commit 16 — Restaurant details
git add frontend/restaurant-details.html frontend/js/restaurant-details.js
git commit -m "feat: restaurant details page with menu, cart sidebar, and reviews"

# Commit 17 — Auth pages
git add frontend/login.html frontend/register.html
git commit -m "feat: login and register pages with validation and JWT session handling"

# Commit 18 — Cart and checkout
git add frontend/cart.html frontend/js/cart.js frontend/checkout.html frontend/js/checkout.js
git commit -m "feat: cart page and checkout flow with delivery form and order placement"

# Commit 19 — Orders pages
git add frontend/orders.html frontend/js/orders.js frontend/order-details.html frontend/js/order-details.js
git commit -m "feat: order history and order details with status timeline"

# Commit 20 — Profile and admin dashboard
git add frontend/profile.html frontend/js/profile.js frontend/admin.html frontend/js/admin.js frontend/css/admin.css
git commit -m "feat: profile page and admin dashboard with restaurant/menu/order management"

# Commit 21 — API documentation
git add docs/
git commit -m "docs: add complete REST API documentation"

# Final push
git push -u origin main
```

---

## GitHub Repository Settings

**Repository name:** `foodiehub`

**Description:**
> Full-stack food discovery & ordering app — Node.js, Express, MongoDB, Vanilla JS

**Topics to add:**
`nodejs` `expressjs` `mongodb` `mongoose` `jwt-authentication` `rest-api` `vanilla-javascript` `food-delivery` `full-stack` `beginner-friendly`

**Default branch:** `main`
