/**
 * auth.test.js — Backend authentication API tests.
 * Run: npm test
 */
const request = require('supertest');
const mongoose = require('mongoose');

let app;

// ── Setup ─────────────────────────────────────────────────
beforeAll(async () => {
  // Use a separate test database
  process.env.MONGODB_URI = 'mongodb://localhost:27017/foodiehub_test';
  process.env.JWT_SECRET  = 'test_jwt_secret_key_for_testing_only';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.NODE_ENV    = 'test';
  process.env.ALLOWED_ORIGINS = '*';

  app = require('../server');
  // Wait for connection
  await new Promise((resolve) => setTimeout(resolve, 1000));
});

afterAll(async () => {
  const User = require('../models/User');
  await User.deleteMany({ email: { $in: ['test@example.com', 'existing@example.com'] } });
  await mongoose.connection.close();
});

// ── Health check ──────────────────────────────────────────
describe('GET /api/health', () => {
  it('returns status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
  });
});

// ── Registration ──────────────────────────────────────────
describe('POST /api/auth/register', () => {
  it('registers a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'pass1234' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data).not.toHaveProperty('password');
    expect(res.body.data.email).toBe('test@example.com');
    expect(res.body.data.role).toBe('customer');
  });

  it('rejects duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Another User', email: 'test@example.com', password: 'pass1234' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'User', email: 'not-an-email', password: 'pass1234' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'User', email: 'new@test.com', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects missing name', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'no-name@test.com', password: 'pass1234' });

    expect(res.status).toBe(400);
  });
});

// ── Login ─────────────────────────────────────────────────
describe('POST /api/auth/login', () => {
  it('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'pass1234' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data).not.toHaveProperty('password');
  });

  it('rejects wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects non-existent email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'pass1234' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects missing password field', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com' });

    expect(res.status).toBe(400);
  });
});

// ── Protected route: GET /api/auth/me ─────────────────────
describe('GET /api/auth/me', () => {
  let token;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'pass1234' });
    token = res.body.data.token;
  });

  it('returns current user with valid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('test@example.com');
    expect(res.body.data).not.toHaveProperty('password');
  });

  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with malformed token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer this.is.not.valid');
    expect(res.status).toBe(401);
  });
});

// ── Category API ──────────────────────────────────────────
describe('GET /api/categories', () => {
  it('returns categories list', async () => {
    const res = await request(app).get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// ── Restaurant API ────────────────────────────────────────
describe('GET /api/restaurants', () => {
  it('returns restaurants with pagination', async () => {
    const res = await request(app).get('/api/restaurants?page=1&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.pagination).toHaveProperty('total');
  });
});

// ── Cart Auth Guard ───────────────────────────────────────
describe('Cart — auth guard', () => {
  it('returns 401 when accessing cart without token', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.status).toBe(401);
  });
});

// ── 404 handler ───────────────────────────────────────────
describe('404 handler', () => {
  it('returns 404 for unknown route', async () => {
    const res = await request(app).get('/api/nonexistent-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ── Admin Users Endpoint ──────────────────────────────────
describe('GET /api/auth/users', () => {
  let adminToken;
  let normalToken;

  beforeAll(async () => {
    const User = require('../models/User');
    await User.deleteMany({ email: { $in: ['admin_test@foodiehub.com', 'cust_test@foodiehub.com'] } });

    await User.create({
      name: 'Admin Test',
      email: 'admin_test@foodiehub.com',
      password: 'Password123!',
      role: 'admin',
    });
    const aRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin_test@foodiehub.com', password: 'Password123!' });
    adminToken = aRes.body.data.token;

    await User.create({
      name: 'Cust Test',
      email: 'cust_test@foodiehub.com',
      password: 'Password123!',
      role: 'customer',
    });
    const cRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'cust_test@foodiehub.com', password: 'Password123!' });
    normalToken = cRes.body.data.token;
  });

  it('allows admin to list all users', async () => {
    const res = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects regular customer with 403 Forbidden', async () => {
    const res = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${normalToken}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});

// ── End-to-End Cart & Order Flow ──────────────────────────
describe('Cart & Order Full Lifecycle', () => {
  let userToken;
  let adminToken;
  let restId;
  let foodId;
  let orderId;

  beforeAll(async () => {
    const Restaurant = require('../models/Restaurant');
    const FoodItem = require('../models/FoodItem');
    const Category = require('../models/Category');

    const uRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'cust_test@foodiehub.com', password: 'Password123!' });
    userToken = uRes.body.data.token;

    const aRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin_test@foodiehub.com', password: 'Password123!' });
    adminToken = aRes.body.data.token;

    let cat = await Category.findOne();
    if (!cat) {
      cat = await Category.create({ name: 'Burgers', slug: 'burgers-test', icon: '🍔' });
    }

    const rest = await Restaurant.create({
      name: 'E2E Test Diner',
      description: 'Diner for automated testing',
      cuisineType: 'American',
      address: { street: '1 Test Way', city: 'Pune', state: 'MH', pincode: '411001' },
      phone: '+91 9111111111',
      deliveryFee: 40,
      deliveryTime: 30,
      isOpen: true,
    });
    restId = rest._id;

    const food = await FoodItem.create({
      name: 'E2E Test Burger',
      description: 'Tasty burger',
      price: 200,
      discountedPrice: 180,
      category: cat._id,
      restaurant: restId,
      isVeg: false,
      isAvailable: true,
    });
    foodId = food._id;
  });

  afterAll(async () => {
    const Restaurant = require('../models/Restaurant');
    const FoodItem = require('../models/FoodItem');
    const Order = require('../models/Order');
    const Cart = require('../models/Cart');

    await Restaurant.deleteMany({ name: 'E2E Test Diner' });
    await FoodItem.deleteMany({ name: 'E2E Test Burger' });
    await Order.deleteMany({ 'deliveryInfo.name': 'Cust Test' });
    await Cart.deleteMany({});
  });

  it('adds food item to cart', async () => {
    const res = await request(app)
      .post('/api/cart/add')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ foodItemId: foodId.toString(), quantity: 2 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].quantity).toBe(2);
  });

  it('retrieves user cart with populated details', async () => {
    const res = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items[0].name).toBe('E2E Test Burger');
    expect(res.body.data.items[0].price).toBe(180);
  });

  it('updates item quantity in cart', async () => {
    const res = await request(app)
      .put(`/api/cart/item/${foodId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ quantity: 1 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items[0].quantity).toBe(1);
  });

  it('creates order with COD and clears cart', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        deliveryAddress: {
          fullName: 'Cust Test',
          phone: '9876543210',
          street: '1 Test Way',
          city: 'Pune',
          state: 'MH',
          pincode: '411001',
        },
        paymentMethod: 'COD',
        notes: 'Test note',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('PLACED');
    expect(res.body.data.paymentMethod).toBe('CASH_ON_DELIVERY');
    expect(res.body.data.subtotal).toBe(180);
    expect(res.body.data.deliveryFee).toBe(40);
    expect(res.body.data.totalAmount).toBe(220);

    orderId = res.body.data._id;

    // Cart is now empty
    const cartRes = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${userToken}`);
    expect(cartRes.body.data.items.length).toBe(0);
  });

  it('admin updates order status to CONFIRMED and DELIVERED', async () => {
    const res1 = await request(app)
      .put(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CONFIRMED', note: 'Kitchen started' });

    expect(res1.status).toBe(200);
    expect(res1.body.data.status).toBe('CONFIRMED');

    const res2 = await request(app)
      .put(`/api/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DELIVERED', note: 'Delivered' });

    expect(res2.status).toBe(200);
    expect(res2.body.data.status).toBe('DELIVERED');
    expect(res2.body.data.isPaid).toBe(true);
  });
});
