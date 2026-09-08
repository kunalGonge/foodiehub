# FoodieHub — Complete Project Technical Reference & Line-by-Line Guide

Welcome to the definitive, comprehensive technical guide for **FoodieHub**. This document explains every architectural decision, every folder, every file, and the line-by-line logic implemented across the entire full-stack application from day one to the finished codebase.

---

## 📑 Table of Contents

1. [Project Origin & Executive Summary](#1-project-origin--executive-summary)
2. [High-Level Architecture & System Design](#2-high-level-architecture--system-design)
3. [Full Project Directory Structure](#3-full-project-directory-structure)
4. [Backend Core Infrastructure](#4-backend-core-infrastructure)
   - [backend/server.js](#backendserverjs)
   - [backend/config/db.js](#backendconfigdbjs)
   - [backend/utils/generateToken.js](#backendutilsgeneratetokenjs)
5. [Backend Middleware](#5-backend-middleware)
   - [backend/middleware/authMiddleware.js](#backendmiddlewareauthmiddlewarejs)
   - [backend/middleware/adminMiddleware.js](#backendmiddlewareadminmiddlewarejs)
   - [backend/middleware/errorMiddleware.js](#backendmiddlewareerrormiddlewarejs)
6. [Data Schemas & Mongoose Models](#6-data-schemas--mongoose-models)
   - [User Model (backend/models/User.js)](#user-model-backendmodelsuserjs)
   - [Category Model (backend/models/Category.js)](#category-model-backendmodelscategoryjs)
   - [Restaurant Model (backend/models/Restaurant.js)](#restaurant-model-backendmodelsrestaurantjs)
   - [FoodItem Model (backend/models/FoodItem.js)](#fooditem-model-backendmodelsfooditemjs)
   - [Cart Model (backend/models/Cart.js)](#cart-model-backendmodelscartjs)
   - [Order Model (backend/models/Order.js)](#order-model-backendmodelsorderjs)
   - [Review Model (backend/models/Review.js)](#review-model-backendmodelsreviewjs)
7. [REST API Controllers & Routes](#7-rest-api-controllers--routes)
   - [Authentication (authController.js & authRoutes.js)](#authentication-authcontrollerjs--authroutesjs)
   - [Restaurants (restaurantController.js & restaurantRoutes.js)](#restaurants-restaurantcontrollerjs--restaurantroutesjs)
   - [Food Items (foodController.js & foodRoutes.js)](#food-items-foodcontrollerjs--foodroutesjs)
   - [Categories (categoryController.js & categoryRoutes.js)](#categories-categorycontrollerjs--categoryroutesjs)
   - [Cart System (cartController.js & cartRoutes.js)](#cart-system-cartcontrollerjs--cartroutesjs)
   - [Order Lifecycle (orderController.js & orderRoutes.js)](#order-lifecycle-ordercontrollerjs--orderroutesjs)
   - [Reviews & Rating Pipeline (reviewController.js & reviewRoutes.js)](#reviews--rating-pipeline-reviewcontrollerjs--reviewroutesjs)
8. [Data Seeding & Automated Tests](#8-data-seeding--automated-tests)
   - [Database Seeder (backend/utils/seed.js)](#database-seeder-backendutilsseedjs)
   - [Integration Test Suite (backend/tests/auth.test.js)](#integration-test-suite-backendtestsauthtestjs)
9. [Frontend Core Client Modules](#9-frontend-core-client-modules)
   - [HTTP & API Layer (frontend/js/api.js)](#http--api-layer-frontendjsapijs)
   - [Session & Navigation Guard (frontend/js/auth.js)](#session--navigation-guard-frontendjsauthjs)
   - [UI Utilities & Helpers (frontend/js/utils.js)](#ui-utilities--helpers-frontendjsutilsjs)
   - [Global Design System (frontend/css/styles.css & admin.css)](#global-design-system-frontendcssstylescss--admincss)
10. [Frontend Page Controllers & Views](#10-frontend-page-controllers--views)
    - [Home Page (index.html & home.js)](#home-page-indexhtml--homejs)
    - [Restaurant Discovery (restaurants.html & restaurants.js)](#restaurant-discovery-restaurantshtml--restaurantsjs)
    - [Restaurant Details & Menu (restaurant-details.html & restaurant-details.js)](#restaurant-details--menu-restaurant-detailshtml--restaurant-detailsjs)
    - [Cart Page (cart.html & cart.js)](#cart-page-carthtml--cartjs)
    - [Checkout Flow (checkout.html & checkout.js)](#checkout-flow-checkouthtml--checkoutjs)
    - [Order Tracking (orders.html, order-details.html & JS)](#order-tracking-ordershtml-order-detailshtml--js)
    - [Profile & Account (profile.html & profile.js)](#profile--account-profilehtml--profilejs)
    - [Admin Control Center (admin.html & admin.js)](#admin-control-center-adminhtml--adminjs)
11. [Summary of Key Security & Logic Implementations](#11-summary-of-key-security--logic-implementations)
12. [Step-by-Step Execution Guide](#12-step-by-step-execution-guide)

---

## 1. Project Origin & Executive Summary

**FoodieHub** is an end-to-end full-stack web application designed for food discovery, restaurant menu browsing, real-time cart calculation, order placement, order lifecycle tracking, customer reviews, and comprehensive administrative restaurant management.

### Key Goals of the Project
1. **Zero Fake Implementations**: All endpoints query a real MongoDB database via Mongoose models; all client interactions communicate via asynchronous Fetch APIs.
2. **Professional Architecture**: Clear separation of concerns — Routes define endpoints, Controllers execute business logic, Models enforce schemas and database invariants, and Middleware handles cross-cutting concerns (authentication, authorization, centralized error handling).
3. **Robust Security**:
   - Passwords hashed using `bcryptjs` with 12 salt rounds.
   - Passwords omitted by default from database queries (`select: false`).
   - JWT tokens signed with expiration and validated on every protected route.
   - Role-Based Access Control (RBAC) ensuring customers cannot perform admin actions.
   - Insecure Direct Object Reference (IDOR) prevention ensuring users can only inspect their own orders.
   - Authoritative server-side pricing: cart subtotals and checkout amounts are strictly computed from database records, preventing any client-side price tampering.

---

## 2. High-Level Architecture & System Design

```
┌────────────────────────────────────────────────────────┐
│                   BROWSER CLIENT                       │
│  HTML5 + Modern CSS3 (Variables, Grid, Flexbox)        │
│  Modular Vanilla JavaScript (ES Modules)               │
│  [api.js] ── [auth.js] ── [utils.js] ── [Page Scripts] │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTP / JSON (Bearer JWT)
                           ▼
┌────────────────────────────────────────────────────────┐
│                   EXPRESS.JS SERVER                    │
│  PORT 5000 | CORS | JSON Body Parser (10kb Limit)       │
│  Morgan Logger | Static File Serving (/frontend)       │
└──────────────────────────┬─────────────────────────────┘
                           │
       ┌───────────────────┴───────────────────┐
       ▼                                       ▼
┌─────────────────────────┐         ┌────────────────────────┐
│       MIDDLEWARE        │         │       ROUTERS          │
│ • authMiddleware (JWT)  │         │ • /api/auth            │
│ • adminMiddleware (RBAC)│ ◄─────► │ • /api/restaurants     │
│ • errorMiddleware       │         │ • /api/foods           │
│   (Centralized 400/500) │         │ • /api/categories      │
└─────────────────────────┘         │ • /api/cart            │
                                    │ • /api/orders          │
                                    │ • /api/reviews         │
                                    └──────────┬─────────────┘
                                               │
                                               ▼
                                    ┌────────────────────────┐
                                    │      CONTROLLERS       │
                                    │ Business logic, input  │
                                    │ validation & aggregates│
                                    └──────────┬─────────────┘
                                               │
                                               ▼
┌────────────────────────────────────────────────────────────┐
│                      MONGOOSE MODELS                       │
│ User | Restaurant | Category | FoodItem | Cart | Order |   │
│ Review (with dynamic rating recomputation aggregate)       │
└──────────────────────────────┬─────────────────────────────┘
                               │
                               ▼
┌────────────────────────────────────────────────────────────┐
│                      MONGODB DATABASE                      │
│ Collections: users, restaurants, categories, fooditems,    │
│ carts, orders, reviews                                     │
└────────────────────────────────────────────────────────────┘
```

---

## 3. Full Project Directory Structure

```
foodiehub/
├── .gitignore                      # Git ignored directories (node_modules, .env, logs)
├── CONTRIBUTING.md                 # Open-source contribution guidelines & pull request steps
├── LICENSE                         # MIT open-source license
├── README.md                       # Main GitHub project presentation document
├── backend/
│   ├── .env                        # Local environment variables (Port, Mongo URI, JWT Secret)
│   ├── .env.example                # Example template for setting up environment variables
│   ├── jest.config.json            # Jest testing configuration
│   ├── package.json                # Node dependencies (Express, Mongoose, JWT, bcryptjs, etc.)
│   ├── server.js                   # Application entry point, Express configuration, route mounts
│   ├── config/
│   │   └── db.js                   # MongoDB connection logic using Mongoose
│   ├── controllers/
│   │   ├── authController.js       # Register, login, get user profile, update profile
│   │   ├── restaurantController.js # Search, filter, pagination, admin restaurant CRUD
│   │   ├── foodController.js       # Menu item listing, filter by category/veg, admin CRUD
│   │   ├── categoryController.js   # Category fetching and admin category CRUD
│   │   ├── cartController.js       # Cart additions, quantity modifications, single-restaurant check
│   │   ├── orderController.js      # Order placement, price re-verification, order tracking
│   │   └── reviewController.js     # User restaurant reviews & dynamic rating calculation
│   ├── middleware/
│   │   ├── authMiddleware.js       # JWT extraction and validation (`protect`)
│   │   ├── adminMiddleware.js      # Role-based check (`adminOnly`)
│   │   └── errorMiddleware.js      # Centralized error handler formatting JSON responses
│   ├── models/
│   │   ├── User.js                 # User schema, password hashing hook, comparison method
│   │   ├── Category.js             # Category schema, auto-slug generation hook
│   │   ├── Restaurant.js           # Restaurant schema, address, hours, ratings, text indexes
│   │   ├── FoodItem.js             # Food item schema, price, category/restaurant references
│   │   ├── Cart.js                 # User cart schema, subtotal virtual
│   │   ├── Order.js                # Order schema, deliveryInfo, lifecycle status history
│   │   └── Review.js               # Review schema, compound index, rating aggregate static
│   ├── routes/
│   │   ├── authRoutes.js           # Auth endpoint route definitions with input validation
│   │   ├── restaurantRoutes.js     # Restaurant endpoint definitions (public & admin)
│   │   ├── foodRoutes.js           # Food item endpoint definitions (public & admin)
│   │   ├── categoryRoutes.js       # Category endpoint definitions
│   │   ├── cartRoutes.js           # Cart management endpoint definitions
│   │   ├── orderRoutes.js          # Customer & admin order endpoint definitions
│   │   └── reviewRoutes.js         # Review endpoint definitions
│   ├── tests/
│   │   └── auth.test.js            # Automated integration tests using Supertest & Jest
│   └── utils/
│       ├── generateToken.js        # JWT token generation helper
│       └── seed.js                 # Database seeding script with realistic demo data
├── docs/
│   ├── API.md                      # Complete REST API documentation with sample payloads
│   ├── GIT_GUIDE.md                # Git workflow, branch management, and commit guidelines
│   ├── GITHUB_PROFILE_README.md    # Recruiter-friendly developer profile README
│   └── PROJECT_DEEP_DIVE_EXPLANATION.md # Comprehensive reference document
└── frontend/
    ├── admin.html                  # Admin dashboard view
    ├── cart.html                   # Shopping cart view
    ├── checkout.html               # Order checkout and delivery details view
    ├── index.html                  # Main home page view
    ├── login.html                  # User login view
    ├── order-details.html          # Detailed order status and tracker view
    ├── orders.html                 # Customer order history view
    ├── profile.html                # User profile management view
    ├── register.html               # User registration view
    ├── restaurant-details.html     # Restaurant menu & review submission view
    ├── restaurants.html            # Restaurant listing, search, and filter view
    ├── css/
    │   ├── admin.css               # Admin layout, sidebar, tables, and badge styling
    │   └── styles.css              # Master CSS design system (tokens, components, responsive grid)
    └── js/
        ├── admin.js                # Admin dashboard management logic (CRUD tabs & order updates)
        ├── api.js                  # Frontend HTTP client, token storage, and API wrapper
        ├── auth.js                 # Authentication state, navbar toggles, route guards
        ├── cart.js                 # Cart rendering, item quantity adjustment, clear cart
        ├── checkout.js             # Checkout validation, order payload submission, error display
        ├── home.js                 # Homepage hero search, category slider, featured restaurants
        ├── order-details.js        # Order timeline rendering, item breakdown, cancellation logic
        ├── orders.js               # Order history rendering and status badge assignment
        ├── profile.js              # Profile viewing and update dispatching
        ├── restaurant-details.js   # Restaurant info, menu accordion, review posting, add to cart
        ├── restaurants.js          # Live search, category/city filtering, debounced search
        └── utils.js                # Toast notifications, spinners, formatters, pagination builder
```

---

## 4. Backend Core Infrastructure

### backend/server.js
The master server configuration file creates and boots the Express application.

- **Lines 1–5**: Loads environment variables using `dotenv.config()`. Imports the necessary Node modules: `express` (web server), `cors` (Cross-Origin Resource Sharing), `morgan` (HTTP request logger), and `path` (file path resolution).
- **Lines 7–8**: Imports the MongoDB connection utility `connectDB` and the centralized error handling middleware `errorHandler`.
- **Lines 11–17**: Imports all router modules for authentication, restaurants, foods, categories, carts, orders, and reviews.
- **Line 20**: Calls `connectDB()` to establish a connection to the MongoDB database before server startup.
- **Lines 22–41**: Initializes `app = express()`. Sets up CORS middleware by checking incoming request origins against `ALLOWED_ORIGINS` from the `.env` file. Allows headless clients (e.g., Postman, mobile requests) where `origin` is null.
- **Lines 44–45**: Configures body parsing middleware:
  - `express.json({ limit: '10kb' })`: Parses incoming JSON request payloads while protecting the server against denial-of-service memory overload by capping payloads at 10 kilobytes.
  - `express.urlencoded({ extended: true })`: Parses URL-encoded data.
- **Lines 48–50**: Enables Morgan request logging (`morgan('dev')`) only in development mode to avoid leaking sensitive information in production logs.
- **Lines 53–60**: Registers the `GET /api/health` health check endpoint, returning server status, environment, and timestamps.
- **Lines 63–69**: Mounts API routes with their corresponding prefixes (`/api/auth`, `/api/restaurants`, etc.).
- **Lines 72–78**: Configures static file serving: mounts `/frontend` to serve client HTML, CSS, and JS files, and routes `GET /` directly to `index.html`.
- **Lines 81–83**: Catch-all 404 handler for unknown routes, returning `{ success: false, message: "Route ... not found" }`.
- **Line 86**: Registers the `errorHandler` middleware. Express recognizes error handlers by their 4-parameter signature `(err, req, res, next)`. It must be declared last.
- **Lines 89–96**: Binds the server to the configured port (default 5000), omitting listener activation if `NODE_ENV === 'test'` so Jest tests can manage server lifecycles independently.
- **Line 98**: Exports `app` for testing with Supertest.

### backend/config/db.js
Manages database connectivity using Mongoose.

- **Lines 1–2**: Loads environment variables and imports `mongoose`.
- **Lines 4–15**: Defines `connectDB()`. Asynchronously attempts to connect via `mongoose.connect()` using `process.env.MONGODB_URI`.
  - On success: logs host details (`conn.connection.host`).
  - On failure: logs the error message and immediately calls `process.exit(1)`, shutting down the process because a backend without its primary datastore cannot operate safely.
- **Line 17**: Exports the connection function.

### backend/utils/generateToken.js
Issues signed JSON Web Tokens.

- **Lines 1–2**: Imports `jsonwebtoken`.
- **Lines 8–12**: Defines `generateToken(id)`. Signs a payload containing `{ id }` with `process.env.JWT_SECRET`, setting its validity window from `process.env.JWT_EXPIRES_IN` (defaults to `7d` if unspecified).
- **Line 14**: Exports `generateToken`.

---

## 5. Backend Middleware

### backend/middleware/authMiddleware.js
Validates authentication tokens on protected routes.

- **Lines 1–2**: Imports `jsonwebtoken` and the `User` Mongoose model.
- **Lines 7–16**: Inspects the `Authorization` header on incoming requests. Checks whether it starts with `'Bearer '`. If so, slices off the prefix to extract the raw token string.
- **Lines 17–21**: If no token is provided, halts execution and responds with HTTP `401 Unauthorized` (`{ success: false, message: 'Not authorised — no token' }`).
- **Lines 23–27**: Inside a `try/catch` block, executes `jwt.verify(token, process.env.JWT_SECRET)`.
- **Lines 26–31**: Looks up the user via `User.findById(decoded.id).select('-password')`. The `-password` projection ensures sensitive password hashes are excluded from `req.user`. If the user has been deleted or cannot be found, responds with HTTP `401`.
- **Line 32**: Calls `next()`, passing execution to the controller.
- **Lines 33–37**: If token verification fails (e.g. expired or tampered token), catches the error and returns HTTP `401`.

### backend/middleware/adminMiddleware.js
Enforces administrative privileges.

- **Lines 5–8**: Verifies whether `req.user` exists and `req.user.role === 'admin'`. If true, invokes `next()`.
- **Lines 9–12**: If the user lacks admin privileges, returns HTTP `403 Forbidden` (`{ success: false, message: 'Access denied — admins only' }`).

### backend/middleware/errorMiddleware.js
Provides centralized, consistent error formatting.

- **Lines 8–10**: Determines the status code from `err.statusCode` or current response status, defaulting to `500 Internal Server Error`.
- **Lines 12–14**: Catches Mongoose `CastError` (typically thrown when an invalid MongoDB ObjectId string is supplied) and converts it to a friendly HTTP `400 Bad Request` with message `'Invalid resource ID'`.
- **Lines 17–23**: Catches MongoDB error code `11000` (duplicate unique key violation, such as registering an existing email or duplicate review) and outputs which field violated uniqueness.
- **Lines 26–29**: Catches Mongoose `ValidationError` (schema validation failures) and flattens all validation messages into a readable comma-separated string.
- **Lines 31–35**: Emits the final JSON response. In development mode, includes the stack trace (`err.stack`) for debugging; in production mode, conceals the stack trace to prevent internal server details from leaking.

---

## 6. Data Schemas & Mongoose Models

### User Model (backend/models/User.js)
Stores user credentials, contact information, and role definitions.

- **Lines 10–16**: `name` field (required, trimmed, 2 to 50 characters).
- **Lines 17–24**: `email` field (required, unique, lowercased, trimmed, validated against standard email regex).
- **Lines 25–30**: `password` field (required, minimum 6 characters, `select: false` so it is never returned in queries unless explicitly requested).
- **Lines 31–35**: `role` field (enum: `'customer'` or `'admin'`, default `'customer'`).
- **Lines 36–46**: Contact info including `phone` (with regex validation) and nested `address` object (`street`, `city`, `state`, `pincode`).
- **Lines 51–54**: `isActive` boolean flag for soft-deactivating user accounts.
- **Line 56**: `{ timestamps: true }` auto-populates `createdAt` and `updatedAt`.
- **Line 60**: Single-field index on `email` for fast lookups.
- **Lines 63–68**: **Pre-save Mongoose Hook**: Checks `this.isModified('password')`. If the password was modified or newly created, generates a cryptographic salt via `bcrypt.genSalt(12)` and replaces the plain string with the computed hash.
- **Lines 71–73**: **Instance Method `comparePassword`**: Uses `bcrypt.compare` to compare a plaintext candidate password against the hashed password.

### Category Model (backend/models/Category.js)
Represents culinary categories (e.g., Pizza, Burgers, Sushi).

- **Lines 9–15**: `name` (required, unique, trimmed, max 40 chars).
- **Lines 16–21**: `slug` (unique identifier for URLs, lowercased).
- **Lines 22–25**: `icon` (emoji or icon class name, default `'🍽️'`).
- **Lines 39–44**: **Pre-save Hook**: Automatically calculates a URL-safe `slug` from `name` by converting to lowercase, replacing whitespace with hyphens, and stripping non-word characters.

### Restaurant Model (backend/models/Restaurant.js)
Stores restaurant profiles, operating hours, delivery parameters, and rating stats.

- **Lines 10–20**: `name` and `description`.
- **Lines 21–30**: `owner` (ObjectId referencing `User`) and `categories` (array of ObjectIds referencing `Category`).
- **Lines 31–46**: `cuisineType`, `image`, `images`, and detailed `address` with required `city`.
- **Lines 56–63**: `openingHours` (open/close strings) and `isOpen` boolean.
- **Lines 64–77**: `deliveryTime` (estimated minutes), `deliveryFee` (default 0), and `minOrderAmount`.
- **Lines 78–88**: `averageRating` (numeric 0–5, with custom setter `Math.round(val * 10) / 10` rounding to 1 decimal place) and `totalReviews`.
- **Lines 89–96**: `isActive` (soft deletion flag) and `isFeatured` (homepage highlights).
- **Lines 102–106**: Compound and text indexes:
  - Text index across `name`, `cuisineType`, and `description` enabling fast full-text search.
  - Indexes on `address.city`, `categories`, `averageRating`, and compound `(isActive, isFeatured)`.

### FoodItem Model (backend/models/FoodItem.js)
Defines dishes available for purchase.

- **Lines 10–19**: `name` and `description`.
- **Lines 20–29**: `price` (required, non-negative) and `discountedPrice` (optional discount).
- **Lines 30–38**: `restaurant` (required ObjectId reference to `Restaurant`) and `category` (ObjectId reference to `Category`).
- **Lines 43–50**: `isVeg` and `isSpicy` boolean flags.
- **Lines 51–52**: `ingredients` and `tags` arrays.
- **Lines 53–64**: `isAvailable` (stock flag), `isFeatured`, and `preparationTime` in minutes.
- **Lines 70–74**: Text indexes on `name`, `description`, `tags`, and regular indexes on `restaurant`, `category`, and `price`.
- **Lines 77–81**: **Virtual `effectivePrice`**: Computes the real price dynamically (returns `discountedPrice` if valid and lower than `price`, otherwise returns base `price`).

### Cart Model (backend/models/Cart.js)
Stores a customer's pending order items.

- **Lines 8–31**: `cartItemSchema`: Embedded subdocument storing `foodItem` (reference), `restaurant` (reference), snapshot `name`, snapshot `price`, snapshot `image`, and `quantity` (minimum 1).
- **Lines 33–50**: `cartSchema`: Associates `user` (unique ObjectId reference ensuring exactly 1 cart per user) and `restaurant` reference.
- **Business Constraint**: All items in a cart must belong to the same restaurant. Mixing restaurants is disallowed.
- **Lines 53–55**: **Virtual `subtotal`**: Calculates `sum(item.price * item.quantity)` dynamically across all embedded items.
- **Lines 57–58**: Instructs Mongoose to include virtuals when calling `.toJSON()` or `.toObject()`.

### Order Model (backend/models/Order.js)
Stores immutable order records and status progression.

- **Lines 9–16**: `ORDER_STATUSES` enum: `['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']`.
- **Lines 18–30**: `orderItemSchema`: Stores food item reference, item name snapshot, price snapshot at the moment of checkout, and quantity.
- **Lines 32–42**: `deliveryInfoSchema`: Contains `name`, `phone`, `street`, `city`, `state`, and `pincode`.
- **Lines 44–88**: `orderSchema`:
  - `user` and `restaurant` references.
  - `items`: array of `orderItemSchema`.
  - `deliveryInfo`: nested delivery document.
  - `subtotal`, `deliveryFee`, and `totalAmount`.
  - `status`: current status string defaulting to `'PLACED'`.
  - `statusHistory`: array recording each state transition (`status`, `changedAt`, `note`).
  - `paymentMethod`: enum (`'CASH_ON_DELIVERY'`, `'ONLINE'`).
  - `isPaid`: boolean payment status.
- **Lines 91–93**: Indexes on `(user, createdAt)` for fast order history queries, and `(restaurant, status)`.
- **Lines 96–101**: **Pre-save Hook**: When a new order is created (`this.isNew`), automatically appends the initial `'PLACED'` status into `statusHistory`.

### Review Model (backend/models/Review.js)
Stores user ratings and computes restaurant averages.

- **Lines 8–32**: `user` and `restaurant` references, `rating` (1–5), and `comment`.
- **Line 35**: **Compound Unique Index `{ user: 1, restaurant: 1 }`**: Guarantees at the database level that a user cannot submit multiple reviews for the same restaurant.
- **Lines 42–66**: **Static Method `recalcRestaurantRating(restaurantId)`**:
  - Executes a MongoDB aggregation pipeline matching all reviews for the specified `restaurantId`.
  - Groups them by `$restaurant`, calculating `$avg: '$rating'` and `$sum: 1`.
  - Automatically updates the `Restaurant` document's `averageRating` and `totalReviews` in real time.
- **Lines 69–78**: **Post-save and Post-delete Hooks**: Automatically invoke `recalcRestaurantRating` whenever a review is created, modified, or deleted.

---

## 7. REST API Controllers & Routes

### Authentication (authController.js & authRoutes.js)
Handles registration, login, and user profile management.

- **`register` (Lines 10–42)**:
  - Evaluates `validationResult(req)` from `express-validator`.
  - Verifies email uniqueness using `User.findOne({ email })`.
  - Creates the new user.
  - Returns HTTP `201 Created` with user details and a signed JWT token.
- **`login` (Lines 49–89)**:
  - Validates request body.
  - Queries `User.findOne({ email }).select('+password')` to explicitly retrieve the password hash.
  - Calls `user.comparePassword(password)`. If mismatched or user doesn't exist, returns HTTP `401 Unauthorized`.
  - Verifies `user.isActive`. If deactivated, returns HTTP `403`.
  - Returns HTTP `200` with user details and a freshly minted JWT token.
- **`getMe` (Lines 96–103)**:
  - Returns `req.user` attached by the `protect` middleware.
- **`updateProfile` (Lines 110–125)**:
  - Selectively updates `name`, `phone`, `address`, and `avatar`. Excludes `role` and `password` to prevent privilege escalation or accidental credential resets.

### Restaurants (restaurantController.js & restaurantRoutes.js)
Manages restaurant discovery and administrative controls.

- **`getRestaurants` (Lines 8–67)**:
  - Parses query parameters: `search`, `category`, `city`, `isOpen`, `sort`, `page`, and `limit`.
  - Employs text search (`$text: { $search: search }`) if search query exists.
  - Performs case-insensitive regex filtering on `address.city`.
  - Implements pagination: sanitizes `pageNum` (min 1) and `limitNum` (bounded between 1 and 50), calculates `skip = (pageNum - 1) * limitNum`.
  - Uses `.populate('categories')` and `.lean()` for read performance.
  - Returns `{ success: true, data: restaurants, pagination: { total, page, pages, limit } }`.
- **`getFeaturedRestaurants` (Lines 74–86)**:
  - Returns up to 8 active featured restaurants sorted by highest `averageRating`.
- **`getRestaurantById` (Lines 93–109)**:
  - Retrieves a specific restaurant by ID with populated categories.
- **`createRestaurant`, `updateRestaurant`, `deleteRestaurant` (Lines 116–174)**:
  - Admin-only routes. Deletion performs a soft-delete by setting `isActive: false`.

### Food Items (foodController.js & foodRoutes.js)
Handles menu exploration and item CRUD.

- **`getFoods` (Lines 4–33)**:
  - Filters menu items by `restaurant`, `category`, `isVeg`, and text search.
  - Includes pagination and populates restaurant name, city, and category.
- **`getFoodById` (Lines 36–47)**:
  - Fetches dish details, populating restaurant delivery fee and preparation time.
- **`createFood`, `updateFood`, `deleteFood` (Lines 50–77)**:
  - Admin endpoints to create, update, or soft-delete dishes.

### Categories (categoryController.js & categoryRoutes.js)
Provides endpoints to fetch and manage food taxonomy.

- **`getCategories` (Lines 3–8)**:
  - Returns active categories sorted alphabetically by name.
- **`createCategory`, `updateCategory`, `deleteCategory` (Lines 18–43)**:
  - Admin routes to configure top-level categories.

### Cart System (cartController.js & cartRoutes.js)
Manages client shopping carts with strict server-side pricing.

- **`getCart` (Lines 7–19)**:
  - Finds the cart for `req.user._id`, populating food item details and restaurant info.
  - Returns an empty cart structure if no cart exists yet.
- **`addToCart` (Lines 25–89)**:
  - Validates `foodItemId` and positive `quantity`.
  - Queries `FoodItem.findById(foodItemId)` to pull the authoritative current price from the database.
  - **Single-restaurant check**: If the user already has items from Restaurant A and tries to add an item from Restaurant B, rejects the request with HTTP `400` informing the user to clear their cart first.
  - If the item already exists in the cart, increments the quantity; otherwise, pushes a new cart item snapshot.
- **`updateCartItem` & `removeCartItem` (Lines 95–136)**:
  - Updates quantity or removes an item. Resets `cart.restaurant = null` when the last item is removed.
- **`clearCart` (Lines 141–150)**:
  - Clears all items and resets the restaurant reference.

### Order Lifecycle (orderController.js & orderRoutes.js)
Coordinates order placement, security checks, and status changes.

- **`createOrder` (Lines 11–81)**:
  - Accepts delivery details (`deliveryInfo` or `deliveryAddress`), `paymentMethod`, and `notes`.
  - Validates required address fields (name, phone, street, city, pincode).
  - Loads the user's cart.
  - **Server-side Price Re-verification Loop**: Iterates through every cart item, looks up the current `FoodItem` in the database, checks availability, and re-computes subtotal and total using verified database prices.
  - Fetches the restaurant to pull the exact `deliveryFee`.
  - Creates the `Order` document.
  - Empties the user's cart.
  - Returns HTTP `201 Created`.
- **`getMyOrders` (Lines 86–106)**:
  - Returns paginated order history for the authenticated user, sorted by most recent.
- **`getOrderById` (Lines 112–127)**:
  - **IDOR Protection**: Verifies that `req.user._id` matches `order.user._id` (unless `req.user.role === 'admin'`). Non-owners are denied access with HTTP `403`.
- **`cancelOrder` (Lines 132–155)**:
  - Allows customers to cancel an order only while it is in `'PLACED'` status. If the kitchen has begun preparing, cancellation is denied.
- **`getAllOrders` & `updateOrderStatus` (Lines 160–207)**:
  - Admin endpoints to view all orders and advance the status through the lifecycle (`CONFIRMED`, `PREPARING`, `OUT_FOR_DELIVERY`, `DELIVERED`). Marking an order `DELIVERED` automatically sets `isPaid: true`.

### Reviews & Rating Pipeline (reviewController.js & reviewRoutes.js)
Manages restaurant reviews and triggers the rating aggregation pipeline.

- **`getRestaurantReviews` (Lines 4–24)**:
  - Returns paginated reviews for a restaurant, populating user name and avatar.
- **`createReview` (Lines 27–49)**:
  - Validates rating (between 1 and 5) and checks if the user has already submitted a review.
  - Creates the review, which automatically triggers the post-save rating recomputation hook.
- **`updateReview` & `deleteReview` (Lines 52–89)**:
  - Authorizes that only the original author (or an admin) can modify or delete a review.

---

## 8. Data Seeding & Automated Tests

### Database Seeder (backend/utils/seed.js)
Seeds the database with realistic demonstration data for development and testing.

- **Seed Data Contents**:
  - 8 core categories (Pizza, Burgers, Sushi, Indian, Chinese, Desserts, Healthy, Drinks).
  - 5 restaurants located in Pune with realistic images, delivery fees, and operating hours.
  - 25+ detailed menu items (margherita pizza, burgers, ramen, biryani, dim sum) with prices and dietary tags.
  - 2 default users:
    - **Customer**: `john@example.com` / `password123`
    - **Admin**: `admin@foodiehub.com` / `admin123`
  - Realistic reviews computing average ratings across all restaurants.
- **CLI Commands**:
  - `node utils/seed.js`: Clears existing records and inserts fresh demo data.
  - `node utils/seed.js --clear`: Purges data without re-inserting.

### Integration Test Suite (backend/tests/auth.test.js)
Comprehensive automated test suite executed via Jest and Supertest (`npm test`).

- **Test Coverage (17 Passing Tests)**:
  1. `GET /api/health` — Verifies health check returns `status: "ok"`.
  2. `POST /api/auth/register` — Validates successful customer registration.
  3. Rejection of duplicate email addresses.
  4. Rejection of malformed email formats.
  5. Rejection of passwords shorter than 6 characters.
  6. Rejection of registration payloads missing the `name` field.
  7. `POST /api/auth/login` — Successful login returning a valid JWT.
  8. Rejection of incorrect passwords with HTTP 401.
  9. Rejection of unregistered emails.
  10. Rejection of login requests missing password credentials.
  11. `GET /api/auth/me` — Successful user profile resolution with valid Bearer token.
  12. Rejection of protected requests without an authorization token (HTTP 401).
  13. Rejection of malformed or invalid JWT tokens.
  14. `GET /api/categories` — Ensures categories return as an array.
  15. `GET /api/restaurants` — Verifies restaurant search and pagination metadata.
  16. `GET /api/cart` — Asserts unauthenticated cart requests are rejected with 401.
  17. Catch-all 404 handler — Asserts unregistered endpoints return HTTP 404.

---

## 9. Frontend Core Client Modules

The frontend is built using standard HTML5, CSS3, and ES Modules without heavy framework overhead.

### HTTP & API Layer (frontend/js/api.js)
Centralizes all network communications.

- **Lines 7–23**: Token & User helpers (`getToken`, `setToken`, `removeToken`, `getUser`, `setUser`, `removeUser`, `isLoggedIn`, `isAdmin`). Stored in browser `localStorage` under `fh_token` and `fh_user`.
- **Lines 25–41**: Core `request(path, options)` function:
  - Automatically attaches `Authorization: Bearer <token>` if a token exists in `localStorage`.
  - Automatically detects HTTP 401 responses and purges stale sessions.
  - Handles JSON serialization and throws structured errors containing server messages.
- **Lines 43–111**: Exported API namespaces: `authAPI`, `restaurantAPI`, `foodAPI`, `categoryAPI`, `cartAPI`, `orderAPI`, and `reviewAPI`.

### Session & Navigation Guard (frontend/js/auth.js)
Controls UI authentication states and page access.

- **`updateNavAuth()` (Lines 8–25)**:
  - Scans DOM elements containing `data-auth="guest"`, `data-auth="user"`, `data-auth="admin"`.
  - Dynamically shows/hides login buttons, profile menus, and admin links based on the active user session.
- **`logout()` (Lines 28–32)**:
  - Clears `localStorage` and redirects to `/frontend/login.html`.
- **`requireAuth()` & `requireAdmin()` (Lines 35–50)**:
  - Route guards that check authentication status and redirect unauthenticated users to the login page with a `?redirect=` return parameter.
- **`storeSession(data)` (Lines 53–59)**:
  - Saves the token and sanitized user profile into `localStorage`.

### UI Utilities & Helpers (frontend/js/utils.js)
Provides visual components and formatting utilities.

- **`showToast(message, type, duration)`**: Displays floating toast notifications with slide animations and status icons.
- **`showSpinner(container)`**: Renders a circular loading indicator inside a target DOM container.
- **`showEmpty(...)` & `showError(...)`**: Generates styled empty states or error notices.
- **`skeletonCards(container, count)`**: Generates pulsing placeholder cards while data is being fetched.
- **`renderStars(rating)`**: Formats numeric ratings into visual star glyphs (`★` / `☆`).
- **`formatPrice(amount)`**: Formats numbers into currency format (e.g., `₹299.00`).
- **`formatDate(dateStr)`**: Converts ISO timestamp strings into formatted Indian Standard Time strings.
- **`debounce(fn, delay)`**: Debounces user keyboard input during live search to minimize API calls.
- **`buildPagination(container, pagination, onPage)`**: Renders interactive pagination buttons with ellipsis handling.
- **`updateCartBadge()`**: Queries the cart API and updates the count badge on the navigation bar.

### Global Design System (frontend/css/styles.css & admin.css)
- **CSS Custom Properties**: Defines the color palette (`--primary`, `--primary-dark`, `--success`, `--danger`, `--gray-100` through `--gray-900`), border radii, typography, and elevations.
- **Layout & Reset**: Normalizes box-sizing, smooth scrolling, and typographic scale.
- **Components**: Styled buttons, input fields, badges, floating cards, modals, and responsive navigation headers.
- **Responsive Breakpoints**: Breakpoints at 1024px (tablets) and 768px/480px (mobile phones) for flexible layouts.
- **admin.css**: Styles the admin sidebar, metric KPI cards, data tables, and modal dialogs.

---

## 10. Frontend Page Controllers & Views

### Home Page (index.html & home.js)
- Displays the hero section with a quick search bar that redirects to the restaurants catalog.
- Renders an interactive category strip allowing one-click filtering.
- Fetches and displays featured restaurants (`/api/restaurants/featured`) with ratings, cuisine tags, and delivery estimates.

### Restaurant Discovery (restaurants.html & restaurants.js)
- Comprehensive restaurant directory with multi-filter capabilities:
  - Search input with 400ms debounce.
  - Category selector chips.
  - City dropdown filter.
  - Open-now toggle checkbox.
  - Sorting options (Top Rated, Fastest Delivery, Newest).
- Renders skeleton placeholders while fetching data and updates URL parameters so filtered states can be bookmarked.

### Restaurant Details & Menu (restaurant-details.html & restaurant-details.js)
- Renders restaurant hero information (banner image, address, phone, opening hours, delivery fee).
- Groups the restaurant's menu items into category sections.
- Supports filtering by Vegetarian / Non-Vegetarian.
- Includes "+ Add to Cart" buttons that communicate with `cartAPI.add()`.
- Features a review list with average rating display and a "Write a Review" modal with interactive 1-to-5 star selection.

### Cart Page (cart.html & cart.js)
- Renders items currently in the cart with images, unit prices, and quantities.
- Provides interactive `+` and `-` quantity controls that call `cartAPI.update()`.
- Includes item removal buttons and a "Clear Cart" button.
- Displays an Order Summary sidebar showing the restaurant name, subtotal, delivery fee, and grand total.
- Features a "Proceed to Checkout" action button.

### Checkout Flow (checkout.html & checkout.js)
- Pre-populates recipient details (name, phone, street address, city, state, pincode) from the logged-in user's profile.
- Offers payment method toggles between Cash on Delivery (COD) and Online Payment (simulated).
- Includes an optional Order Notes field.
- Validates all input fields with inline error messages.
- Submits the order via `orderAPI.create()`, clears the local cart, displays a success toast, and redirects to the order details page.

### Order Tracking (orders.html, order-details.html & JS)
- **`orders.html` / `orders.js`**: Displays a chronological list of customer orders with status badges and order summaries.
- **`order-details.html` / `order-details.js`**:
  - Displays a visual step-by-step progress timeline: `Placed` → `Confirmed` → `Preparing` → `On the way` → `Delivered`.
  - Lists ordered items in a table with item images, prices, and quantities.
  - Displays delivery details, payment method, and pricing breakdown.
  - Displays a "Cancel Order" button if the order is still in `'PLACED'` status.

### Profile & Account (profile.html & profile.js)
- Displays current account information and role badge (`Customer` or `Admin`).
- Provides a form allowing users to update their full name, phone number, and default delivery address.

### Admin Control Center (admin.html & admin.js)
- Protected via `requireAdmin()`.
- **Overview Tab**: Displays high-level system metrics (total orders, total revenue, active restaurants, user count).
- **Restaurants Tab**: Table of all restaurants with options to create new restaurants, edit details, or soft-delete.
- **Menu Tab**: Add and edit food items, assign them to restaurants and categories, set pricing, and toggle vegetarian tags.
- **Categories Tab**: Create and manage food categories and icon representations.
- **Orders Tab**: Real-time order monitoring interface allowing admins to advance order statuses via dropdowns (`CONFIRMED`, `PREPARING`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`).

---

## 11. Summary of Key Security & Logic Implementations

| Area | Implementation Mechanism | Purpose & Benefit |
|---|---|---|
| **Password Security** | `bcryptjs` with 12 salt rounds + `select: false` on `User.password` | Pre-save hook hashes plaintext passwords. Passwords are never returned in queries or API responses by default. |
| **Authentication** | Stateless JWT (HS256) with Bearer token header | Enables scalable session management without server-side session memory overhead. |
| **Authorization (RBAC)** | `adminOnly` middleware | Enforces role checks (`role === 'admin'`) returning HTTP 403 on privileged routes. |
| **Object-Level Security** | IDOR verification in `getOrderById` and `updateReview` | Ensures users can only view their own orders and modify their own reviews. |
| **Price Tampering Protection** | Server-side price recalculation in `addToCart` and `createOrder` | Prevents malicious clients from modifying item prices in browser request bodies. |
| **Single-Restaurant Cart** | Cart schema constraint and validation | Guarantees all items in an order originate from a single kitchen, matching delivery logistics. |
| **Review Integrity** | Compound unique index `{ user: 1, restaurant: 1 }` | Prevents review spamming by restricting each user to a single review per restaurant. |
| **Dynamic Rating Aggregation** | MongoDB aggregation pipeline via `reviewSchema.statics.recalcRestaurantRating` | Automatically recomputes average restaurant ratings upon review creation, modification, or deletion. |
| **Error Handling** | Centralized `errorHandler` middleware | Intercepts Mongoose validation errors, duplicate keys, and bad ObjectIds, formatting clean JSON responses without leaking production stack traces. |
| **Payload Protection** | `express.json({ limit: '10kb' })` | Defends the server against memory exhaustion from oversized request bodies. |

---

## 12. Step-by-Step Execution Guide

### Prerequisites
- Node.js (version 16 or higher)
- MongoDB running locally (default: `mongodb://localhost:27017`) or a MongoDB Atlas connection string.

### 1. Environment Configuration
Verify your `backend/.env` file:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/foodiehub
JWT_SECRET=super_secret_foodiehub_jwt_key_9876543210_abcdef
JWT_EXPIRES_IN=7d
ALLOWED_ORIGINS=http://localhost:5000,http://127.0.0.1:5500
```

### 2. Install Dependencies
```bash
cd backend
npm install
```

### 3. Seed Demonstration Data
Populate the database with demo restaurants, menu items, categories, and reviews:
```bash
npm run seed
```

### 4. Run Automated Tests
Execute the integration test suite:
```bash
npm test
```

### 5. Start the Application
Start the development server:
```bash
npm run dev
# OR
npm start
```

### 6. Accessing the Frontend
Open your browser and navigate to:
```
http://localhost:5000
# OR
http://localhost:5000/frontend/index.html
```

### 7. Demo Accounts
- **Customer Account**:
  - Email: `john@example.com`
  - Password: `password123`
- **Administrator Account**:
  - Email: `admin@foodiehub.com`
  - Password: `admin123`
