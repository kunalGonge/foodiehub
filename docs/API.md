# FoodieHub API Documentation

Base URL: `http://localhost:5000/api`

## Authentication

All protected routes require a `Bearer` token in the `Authorization` header:
```
Authorization: Bearer <your-jwt-token>
```

---

## Auth Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | Public | Register a new user |
| POST | `/auth/login` | Public | Login and receive JWT |
| GET | `/auth/me` | Private | Get current user |
| PUT | `/auth/me` | Private | Update profile |

### POST /auth/register
```json
{
  "name": "Kunal Gonge",
  "email": "kunal@example.com",
  "password": "securepass123"
}
```

### POST /auth/login
```json
{
  "email": "kunal@example.com",
  "password": "securepass123"
}
```

---

## Restaurant Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/restaurants` | Public | List/search restaurants |
| GET | `/restaurants/featured` | Public | Featured restaurants |
| GET | `/restaurants/:id` | Public | Single restaurant |
| POST | `/restaurants` | Admin | Create restaurant |
| PUT | `/restaurants/:id` | Admin | Update restaurant |
| DELETE | `/restaurants/:id` | Admin | Remove restaurant |

### Query parameters for GET /restaurants
- `search` — full-text search
- `category` — Category ObjectId
- `city` — filter by city (partial match)
- `isOpen` — `true` / `false`
- `sort` — field to sort by (default `-createdAt`)
- `page` — page number (default `1`)
- `limit` — items per page (default `10`, max `50`)

---

## Food/Menu Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/foods` | Public | List/search food items |
| GET | `/foods/:id` | Public | Single food item |
| POST | `/foods` | Admin | Create food item |
| PUT | `/foods/:id` | Admin | Update food item |
| DELETE | `/foods/:id` | Admin | Remove food item |

### Query parameters for GET /foods
- `search`, `restaurant`, `category`, `isVeg`, `sort`, `page`, `limit`

---

## Category Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/categories` | Public | All categories |
| GET | `/categories/:id` | Public | Single category |
| POST | `/categories` | Admin | Create category |
| PUT | `/categories/:id` | Admin | Update category |
| DELETE | `/categories/:id` | Admin | Remove category |

---

## Cart Endpoints (all private)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/cart` | View cart |
| POST | `/cart/add` | Add item to cart |
| PUT | `/cart/item/:foodItemId` | Update quantity |
| DELETE | `/cart/item/:foodItemId` | Remove item |
| DELETE | `/cart` | Clear cart |

### POST /cart/add
```json
{
  "foodItemId": "64abc...",
  "quantity": 2
}
```

---

## Order Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/orders` | Private | Place an order |
| GET | `/orders/my` | Private | My order history |
| GET | `/orders/:id` | Private | Order details |
| PUT | `/orders/:id/cancel` | Private | Cancel order |
| GET | `/orders` | Admin | All orders |
| PUT | `/orders/:id/status` | Admin | Update order status |

### POST /orders
```json
{
  "deliveryInfo": {
    "name": "Kunal Gonge",
    "phone": "9876543210",
    "street": "123 MG Road",
    "city": "Pune",
    "state": "Maharashtra",
    "pincode": "411001"
  },
  "paymentMethod": "CASH_ON_DELIVERY",
  "notes": "Ring the bell"
}
```

### Order Status Values
`PLACED` → `CONFIRMED` → `PREPARING` → `OUT_FOR_DELIVERY` → `DELIVERED`
Can also be `CANCELLED` at any point.

---

## Review Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/reviews/restaurant/:restaurantId` | Public | Restaurant reviews |
| POST | `/reviews` | Private | Create review |
| PUT | `/reviews/:id` | Private (owner) | Edit review |
| DELETE | `/reviews/:id` | Private (owner/admin) | Delete review |

### POST /reviews
```json
{
  "restaurant": "64abc...",
  "rating": 4,
  "comment": "Great food, fast delivery!"
}
```

---

## Response Format

All responses follow this shape:
```json
{
  "success": true | false,
  "data": { ... },
  "message": "Optional message",
  "pagination": {
    "total": 100,
    "page": 1,
    "pages": 10,
    "limit": 10
  }
}
```

## HTTP Status Codes Used

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request / Validation Error |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient role) |
| 404 | Not Found |
| 500 | Internal Server Error |
