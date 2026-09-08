/**
 * enhanced_seed.js — Comprehensive demo data seeder for FoodieHub.
 * Seeds: Users, Categories, Restaurants, Food Items, Cart, Orders, and Reviews.
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');

const User = require('../models/User');
const Category = require('../models/Category');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Review = require('../models/Review');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/foodiehub';

// ── 1. Categories (10 categories) ─────────────────────────
const categoriesData = [
  { name: 'Pizza',    icon: '🍕', slug: 'pizza',    isActive: true },
  { name: 'Burgers',  icon: '🍔', slug: 'burgers',  isActive: true },
  { name: 'Indian',   icon: '🍛', slug: 'indian',   isActive: true },
  { name: 'Biryani',  icon: '🍚', slug: 'biryani',  isActive: true },
  { name: 'Sushi',    icon: '🍱', slug: 'sushi',    isActive: true },
  { name: 'Chinese',  icon: '🥡', slug: 'chinese',  isActive: true },
  { name: 'Healthy',  icon: '🥗', slug: 'healthy',  isActive: true },
  { name: 'Mexican',  icon: '🌮', slug: 'mexican',  isActive: true },
  { name: 'Desserts', icon: '🍰', slug: 'desserts', isActive: true },
  { name: 'Drinks',   icon: '🧃', slug: 'drinks',   isActive: true },
];

// ── 2. Users (8 realistic users) ──────────────────────────
const usersData = [
  {
    name: 'Admin User',
    email: 'admin@foodiehub.com',
    password: 'admin123',
    role: 'admin',
    phone: '+91 98765 00001',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    address: { street: 'HQ Tower, Senapati Bapat Road', city: 'Pune', state: 'Maharashtra', pincode: '411016' },
  },
  {
    name: 'Demo Customer',
    email: 'demo@foodiehub.com',
    password: 'demo123',
    role: 'customer',
    phone: '+91 98765 43210',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    address: { street: '101 Phoenix Towers, FC Road', city: 'Pune', state: 'Maharashtra', pincode: '411004' },
  },
  {
    name: 'Priya Sharma',
    email: 'priya.sharma@example.com',
    password: 'User1234!',
    role: 'customer',
    phone: '+91 98220 11223',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    address: { street: 'Flat 4B, Koregaon Park Plaza', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
  },
  {
    name: 'Rahul Verma',
    email: 'rahul.verma@example.com',
    password: 'User1234!',
    role: 'customer',
    phone: '+91 97654 32109',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    address: { street: '78 Marine Drive', city: 'Mumbai', state: 'Maharashtra', pincode: '400020' },
  },
  {
    name: 'Ananya Patel',
    email: 'ananya.patel@example.com',
    password: 'User1234!',
    role: 'customer',
    phone: '+91 98111 22334',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
    address: { street: '12 Indiranagar 100ft Rd', city: 'Bangalore', state: 'Karnataka', pincode: '560038' },
  },
  {
    name: 'Vikram Singh',
    email: 'vikram.singh@example.com',
    password: 'User1234!',
    role: 'customer',
    phone: '+91 99887 76655',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    address: { street: '22 Aundh Harmony', city: 'Pune', state: 'Maharashtra', pincode: '411007' },
  },
  {
    name: 'Neha Gupta',
    email: 'neha.gupta@example.com',
    password: 'User1234!',
    role: 'customer',
    phone: '+91 98777 66554',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
    address: { street: '55 Baner Hill View', city: 'Pune', state: 'Maharashtra', pincode: '411045' },
  },
  {
    name: 'Arjun Mehta',
    email: 'arjun.mehta@example.com',
    password: 'User1234!',
    role: 'customer',
    phone: '+91 98333 44556',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150',
    address: { street: 'Bandra West Promenade', city: 'Mumbai', state: 'Maharashtra', pincode: '400050' },
  },
];

// ── 3. Restaurants (10 diverse establishments) ─────────────
const restaurantsData = [
  {
    name: 'Pizza Palace',
    description: 'Authentic wood-fired Neapolitan pizzas, artisanal sourdough crusts, and Italian sides.',
    cuisineType: 'Italian, Pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800',
    address: { street: 'MG Road', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
    phone: '020-12345678',
    deliveryTime: 30,
    deliveryFee: 40,
    minOrderAmount: 199,
    isOpen: true,
    isFeatured: true,
    categorySlug: 'pizza',
  },
  {
    name: 'Burger Barn',
    description: 'Gourmet smash burgers, crispy chicken fillets, loaded fries, and decadent thickshakes.',
    cuisineType: 'American, Burgers',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800',
    address: { street: 'FC Road', city: 'Pune', state: 'Maharashtra', pincode: '411004' },
    phone: '020-23456789',
    deliveryTime: 25,
    deliveryFee: 30,
    minOrderAmount: 149,
    isOpen: true,
    isFeatured: true,
    categorySlug: 'burgers',
  },
  {
    name: 'Spice Garden',
    description: 'Rich North Indian gravies, smoky tandoori kebabs, and aromatic Mughlai specialties.',
    cuisineType: 'North Indian, Mughlai',
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800',
    address: { street: 'Koregaon Park Lane 7', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
    phone: '020-34567890',
    deliveryTime: 35,
    deliveryFee: 0,
    minOrderAmount: 299,
    isOpen: true,
    isFeatured: true,
    categorySlug: 'indian',
  },
  {
    name: 'Tokyo Bites',
    description: 'Fresh sushi nigiri, maki rolls, ramen bowls, and izakaya favorites crafted by master chefs.',
    cuisineType: 'Japanese, Sushi',
    image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=800',
    address: { street: 'Baner Road High Street', city: 'Pune', state: 'Maharashtra', pincode: '411045' },
    phone: '020-45678901',
    deliveryTime: 40,
    deliveryFee: 60,
    minOrderAmount: 399,
    isOpen: true,
    isFeatured: false,
    categorySlug: 'sushi',
  },
  {
    name: 'Dragon Express',
    description: 'Sizzling Indo-Chinese wok noodles, spicy schezwan gravies, and juicy steamed dumplings.',
    cuisineType: 'Chinese, Asian',
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800',
    address: { street: 'Camp Area', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
    phone: '020-56789012',
    deliveryTime: 20,
    deliveryFee: 20,
    minOrderAmount: 99,
    isOpen: false,
    isFeatured: false,
    categorySlug: 'chinese',
  },
  {
    name: 'The Green Bowl',
    description: 'Nutrient-rich microgreen salads, warm grain bowls, cold-pressed juices, and healthy wraps.',
    cuisineType: 'Healthy, Continental',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800',
    address: { street: 'DP Road, Aundh', city: 'Pune', state: 'Maharashtra', pincode: '411007' },
    phone: '020-67890123',
    deliveryTime: 20,
    deliveryFee: 25,
    minOrderAmount: 199,
    isOpen: true,
    isFeatured: true,
    categorySlug: 'healthy',
  },
  {
    name: 'Royal Biryani House',
    description: 'Authentic Hyderabadi and Lucknowi dum biryanis layered with saffron, meat, and caramelized onions.',
    cuisineType: 'Biryani, Mughlai',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800',
    address: { street: 'Bandra Linking Road', city: 'Mumbai', state: 'Maharashtra', pincode: '400050' },
    phone: '022-78901234',
    deliveryTime: 35,
    deliveryFee: 35,
    minOrderAmount: 249,
    isOpen: true,
    isFeatured: true,
    categorySlug: 'biryani',
  },
  {
    name: 'Taco Fiesta',
    description: 'Vibrant street-style tacos, stuffed burritos, melted quesadillas, and zesty fresh guacamole.',
    cuisineType: 'Mexican, Tex-Mex',
    image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=800',
    address: { street: 'Juhu Tara Road', city: 'Mumbai', state: 'Maharashtra', pincode: '400049' },
    phone: '022-89012345',
    deliveryTime: 30,
    deliveryFee: 40,
    minOrderAmount: 199,
    isOpen: true,
    isFeatured: false,
    categorySlug: 'mexican',
  },
  {
    name: 'Sweet Treats Bakery',
    description: 'Artisanal cheesecakes, Belgian chocolate brownies, flaky croissants, and specialty coffees.',
    cuisineType: 'Desserts, Bakery',
    image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800',
    address: { street: 'Indiranagar 12th Main', city: 'Bangalore', state: 'Karnataka', pincode: '560038' },
    phone: '080-90123456',
    deliveryTime: 25,
    deliveryFee: 30,
    minOrderAmount: 150,
    isOpen: true,
    isFeatured: true,
    categorySlug: 'desserts',
  },
  {
    name: 'Coastal Catch',
    description: 'Fresh Malvani curries, crispy fried surmai, butter garlic prawns, and neer dosa.',
    cuisineType: 'Seafood, Coastal',
    image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=800',
    address: { street: 'Worli Sea Face', city: 'Mumbai', state: 'Maharashtra', pincode: '400018' },
    phone: '022-91234567',
    deliveryTime: 40,
    deliveryFee: 50,
    minOrderAmount: 349,
    isOpen: false,
    isFeatured: false,
    categorySlug: 'indian',
  },
];

// ── 4. Food Items (36 items) ───────────────────────────────
const foodItemsData = [
  // 0: Pizza Palace
  { restIdx: 0, name: 'Margherita Pizza', description: 'Classic San Marzano tomato sauce, fresh mozzarella fior di latte, and aromatic sweet basil.', price: 299, isVeg: true, isSpicy: false, isFeatured: true, categorySlug: 'pizza', image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500' },
  { restIdx: 0, name: 'Pepperoni Classico', description: 'Loaded with smoky Italian pepperoni slices, mozzarella, and oregano on crispy sourdough.', price: 429, discountedPrice: 389, isVeg: false, isSpicy: true, isFeatured: true, categorySlug: 'pizza', image: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=500' },
  { restIdx: 0, name: 'BBQ Smoked Chicken Pizza', description: 'Tender pulled chicken tossed in hickory BBQ sauce with red onions and cilantro.', price: 459, isVeg: false, isSpicy: false, isFeatured: false, categorySlug: 'pizza', image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500' },
  { restIdx: 0, name: 'Truffle Mushroom Pizza', description: 'Earthy cremini mushrooms, white truffle oil, roasted garlic cream, and parmesan.', price: 499, isVeg: true, isSpicy: false, isFeatured: true, categorySlug: 'pizza', image: 'https://images.unsplash.com/photo-1604382355076-af4b0eb60143?w=500' },
  { restIdx: 0, name: 'Cheesy Garlic Bread', description: 'Crusty artisan loaf slathered with roasted garlic herb butter and melted mozzarella.', price: 179, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'pizza', image: 'https://images.unsplash.com/photo-1619895092538-128341789043?w=500' },

  // 1: Burger Barn
  { restIdx: 1, name: 'Barn Double Smash Burger', description: 'Two 100% prime beef patties smashed crisp, double cheddar, caramelized onions, secret sauce.', price: 299, discountedPrice: 259, isVeg: false, isSpicy: false, isFeatured: true, categorySlug: 'burgers', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500' },
  { restIdx: 1, name: 'Crispy Korean Chicken Burger', description: 'Crispy fried chicken thigh glazed in sweet gochujang chili sauce with tangy slaw.', price: 279, isVeg: false, isSpicy: true, isFeatured: true, categorySlug: 'burgers', image: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?w=500' },
  { restIdx: 1, name: 'Truffle Veggie Crunch Burger', description: 'Crispy herbed quinoa and vegetable patty, truffle mayo, lettuce, and brioche bun.', price: 229, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'burgers', image: 'https://images.unsplash.com/photo-1520072959219-c595dc870360?w=500' },
  { restIdx: 1, name: 'Cajun Cheese Loaded Fries', description: 'Crispy skin-on potato fries dusted in Cajun seasoning, smothered in hot melted cheddar.', price: 169, isVeg: true, isSpicy: true, isFeatured: false, categorySlug: 'burgers', image: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?w=500' },
  { restIdx: 1, name: 'Thick Oreo Chocolate Shake', description: 'Rich Dutch chocolate ice cream blended with crushed Oreo cookies and whipped cream.', price: 159, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'drinks', image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500' },

  // 2: Spice Garden
  { restIdx: 2, name: 'Murgh Makhani (Butter Chicken)', description: 'Tender tandoor-roasted chicken simmered in silky tomato, cashew, and fenugreek gravy.', price: 389, discountedPrice: 349, isVeg: false, isSpicy: false, isFeatured: true, categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=500' },
  { restIdx: 2, name: 'Paneer Tikka Masala', description: 'Char-grilled cottage cheese cubes cooked in spicy bell pepper onion tomato masala.', price: 329, isVeg: true, isSpicy: true, isFeatured: true, categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=500' },
  { restIdx: 2, name: 'Dal Makhani', description: 'Slow-cooked black lentils overnight on charcoal with butter, cream, and gentle spices.', price: 269, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500' },
  { restIdx: 2, name: 'Butter Garlic Naan', description: 'Leavened clay-oven flatbread brushed generously with garlic butter and fresh cilantro.', price: 69, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=500' },

  // 3: Tokyo Bites
  { restIdx: 3, name: 'Salmon Nigiri (4 pcs)', description: 'Fresh sashimi-grade Norwegian salmon gently draped over hand-pressed seasoned sushi rice.', price: 449, isVeg: false, isSpicy: false, isFeatured: true, categorySlug: 'sushi', image: 'https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=500' },
  { restIdx: 3, name: 'Spicy Tuna Maki Roll', description: 'Finely minced yellowfin tuna tossed with sriracha mayo and wrapped in toasted nori.', price: 399, isVeg: false, isSpicy: true, isFeatured: true, categorySlug: 'sushi', image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500' },
  { restIdx: 3, name: 'Shiitake Tempura Roll', description: 'Crispy tempura shiitake mushroom, avocado, cucumber, unagi reduction glaze.', price: 329, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'sushi', image: 'https://images.unsplash.com/photo-1562802378-063ec186a863?w=500' },
  { restIdx: 3, name: 'Tonkotsu Ramen Bowl', description: 'Rich 12-hour pork broth, chashu pork belly slices, marinated ajitsuke egg, spring onion.', price: 479, discountedPrice: 429, isVeg: false, isSpicy: false, isFeatured: true, categorySlug: 'sushi', image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500' },

  // 4: Dragon Express
  { restIdx: 4, name: 'Hakka Chicken Noodles', description: 'Wok-tossed egg noodles with shredded chicken, crisp cabbage, carrots, and dark soy.', price: 219, isVeg: false, isSpicy: false, isFeatured: false, categorySlug: 'chinese', image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=500' },
  { restIdx: 4, name: 'Schezwan Egg Fried Rice', description: 'Steamed jasmine rice tossed in fiery homemade Sichuan chili sauce with scallions.', price: 199, isVeg: false, isSpicy: true, isFeatured: false, categorySlug: 'chinese', image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=500' },
  { restIdx: 4, name: 'Chicken Steamed Momos (8 pcs)', description: 'Delicate handmade Himalayan dumplings stuffed with juicy minced chicken and coriander.', price: 169, isVeg: false, isSpicy: true, isFeatured: true, categorySlug: 'chinese', image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=500' },

  // 5: The Green Bowl
  { restIdx: 5, name: 'Mediterranean Falafel Bowl', description: 'Herb falafels, wild quinoa, beetroot hummus, kalamata olives, cucumber, tahini lemon dressing.', price: 299, isVeg: true, isSpicy: false, isFeatured: true, categorySlug: 'healthy', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500' },
  { restIdx: 5, name: 'Grilled Chicken Caesar Salad', description: 'Charred chicken breast, crisp romaine lettuce, sourdough croutons, shaved parmesan, caesar dip.', price: 329, discountedPrice: 289, isVeg: false, isSpicy: false, isFeatured: true, categorySlug: 'healthy', image: 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=500' },
  { restIdx: 5, name: 'Detox Green Cold-Pressed Juice', description: 'Organic celery, granny smith green apple, cucumber, mint, and ginger pressed fresh.', price: 149, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'drinks', image: 'https://images.unsplash.com/photo-1610970881699-44a5587cabec?w=500' },

  // 6: Royal Biryani House
  { restIdx: 6, name: 'Hyderabadi Dum Mutton Biryani', description: 'Aged basmati rice cooked on slow dum with tender goat meat, saffron milk, and fried onions.', price: 479, discountedPrice: 429, isVeg: false, isSpicy: true, isFeatured: true, categorySlug: 'biryani', image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500' },
  { restIdx: 6, name: 'Lucknowi Chicken Biryani', description: 'Fragrant mild Awadhi biryani infused with kewra water, green cardamom, and tender chicken.', price: 389, isVeg: false, isSpicy: false, isFeatured: true, categorySlug: 'biryani', image: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=500' },
  { restIdx: 6, name: 'Paneer Subz Dum Biryani', description: 'Spiced cottage cheese cubes and garden vegetables layered with aromatic long grain rice.', price: 319, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'biryani', image: 'https://images.unsplash.com/photo-1642821373181-696a54913e93?w=500' },
  { restIdx: 6, name: 'Mirchi Ka Salan', description: 'Traditional Hyderabadi side curry made with roasted peanuts, sesame seeds, and bhavnagri chillies.', price: 129, isVeg: true, isSpicy: true, isFeatured: false, categorySlug: 'biryani', image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500' },

  // 7: Taco Fiesta
  { restIdx: 7, name: 'Birria Beef Tacos (3 pcs)', description: 'Crispy corn tortillas dipped in chili broth, filled with shredded braised beef and cheese, with consome.', price: 399, isVeg: false, isSpicy: true, isFeatured: true, categorySlug: 'mexican', image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=500' },
  { restIdx: 7, name: 'Baja Crispy Fish Tacos', description: 'Beer-battered fish fillets, chipotle crema, shredded purple cabbage, and pico de gallo.', price: 349, isVeg: false, isSpicy: false, isFeatured: true, categorySlug: 'mexican', image: 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=500' },
  { restIdx: 7, name: 'Guacamole & Fresh Corn Chips', description: 'Freshly smashed Haas avocados with lime, cilantro, jalapeno, and sea salt with crispy tortilla chips.', price: 219, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'mexican', image: 'https://images.unsplash.com/photo-1604467715878-83e57e8bc129?w=500' },

  // 8: Sweet Treats Bakery
  { restIdx: 8, name: 'New York Baked Cheesecake', description: 'Velvety Philadelphia cream cheese baked on a buttery graham cracker crust with berry compote.', price: 249, isVeg: true, isSpicy: false, isFeatured: true, categorySlug: 'desserts', image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=500' },
  { restIdx: 8, name: 'Warm Belgian Chocolate Fudge Brownie', description: 'Decadent 70% dark Belgian chocolate brownie served warm with molten ganache center.', price: 189, discountedPrice: 159, isVeg: true, isSpicy: false, isFeatured: true, categorySlug: 'desserts', image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500' },
  { restIdx: 8, name: 'Butter Croissant', description: 'Flaky golden French pastry laminated with pure Normandy cultured butter.', price: 129, isVeg: true, isSpicy: false, isFeatured: false, categorySlug: 'desserts', image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500' },

  // 9: Coastal Catch
  { restIdx: 9, name: 'Prawns Butter Garlic', description: 'Jumbo coastal prawns sauteed in golden melted butter, crushed garlic, and black pepper.', price: 449, isVeg: false, isSpicy: false, isFeatured: true, categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=500' },
  { restIdx: 9, name: 'Malvani Fish Curry with Steamed Rice', description: 'Kingfish steak simmered in coconut milk, fresh tamarind, and roasted Malvani masala.', price: 419, isVeg: false, isSpicy: true, isFeatured: false, categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500' },
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB:', MONGODB_URI);

  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Restaurant.deleteMany({}),
    FoodItem.deleteMany({}),
    Cart.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
  ]);
  console.log('🗑️  Cleared existing collections');

  // 1. Create Categories
  const createdCategories = await Category.create(categoriesData);
  const catMap = Object.fromEntries(createdCategories.map(c => [c.slug, c._id]));
  console.log('🏷️  Created ' + createdCategories.length + ' categories');

  // 2. Create Users
  const createdUsers = [];
  for (const u of usersData) {
    const user = await User.create(u);
    createdUsers.push(user);
  }
  const adminUser = createdUsers.find(u => u.role === 'admin');
  const demoCustomer = createdUsers.find(u => u.email === 'demo@foodiehub.com');
  console.log('👤 Created ' + createdUsers.length + ' users');

  // 3. Create Restaurants
  const createdRestaurants = [];
  for (const r of restaurantsData) {
    const { categorySlug, ...restFields } = r;
    const restaurant = await Restaurant.create({
      ...restFields,
      owner: adminUser._id,
      categories: catMap[categorySlug] ? [catMap[categorySlug]] : [],
    });
    createdRestaurants.push(restaurant);
  }
  console.log('🏪 Created ' + createdRestaurants.length + ' restaurants');

  // 4. Create Food Items
  const createdFoods = [];
  for (const f of foodItemsData) {
    const { restIdx, categorySlug, ...foodFields } = f;
    const food = await FoodItem.create({
      ...foodFields,
      restaurant: createdRestaurants[restIdx]._id,
      category: catMap[categorySlug] || null,
      isAvailable: true,
    });
    createdFoods.push(food);
  }
  console.log('🍕 Created ' + createdFoods.length + ' food items across all menus');

  // 5. Pre-populate Cart for Demo Customer
  const cartFood1 = createdFoods[0]; // Margherita
  const cartFood2 = createdFoods[1]; // Pepperoni Classico
  await Cart.create({
    user: demoCustomer._id,
    restaurant: createdRestaurants[0]._id,
    items: [
      {
        foodItem: cartFood1._id,
        restaurant: createdRestaurants[0]._id,
        name: cartFood1.name,
        price: cartFood1.price,
        image: cartFood1.image,
        quantity: 2,
      },
      {
        foodItem: cartFood2._id,
        restaurant: createdRestaurants[0]._id,
        name: cartFood2.name,
        price: cartFood2.discountedPrice || cartFood2.price,
        image: cartFood2.image,
        quantity: 1,
      },
    ],
  });
  console.log('🛒 Created pre-populated active Cart for demo customer');

  // 6. Create Realistic Orders across all statuses
  const sampleOrders = [
    {
      user: demoCustomer._id,
      restaurant: createdRestaurants[0]._id,
      items: [
        { foodItem: createdFoods[0]._id, name: createdFoods[0].name, price: createdFoods[0].price, quantity: 1, image: createdFoods[0].image },
        { foodItem: createdFoods[1]._id, name: createdFoods[1].name, price: 389, quantity: 1, image: createdFoods[1].image },
      ],
      deliveryInfo: {
        name: demoCustomer.name,
        phone: demoCustomer.phone,
        street: demoCustomer.address.street,
        city: demoCustomer.address.city,
        state: demoCustomer.address.state,
        pincode: demoCustomer.address.pincode,
      },
      subtotal: 688,
      deliveryFee: 40,
      totalAmount: 728,
      status: 'PLACED',
      statusHistory: [{ status: 'PLACED', note: 'Order placed via Web', changedAt: new Date(Date.now() - 1000 * 60 * 15) }],
      paymentMethod: 'CASH_ON_DELIVERY',
      isPaid: false,
      notes: 'Please ring bell and leave with security if not home.',
    },
    {
      user: demoCustomer._id,
      restaurant: createdRestaurants[1]._id,
      items: [
        { foodItem: createdFoods[5]._id, name: createdFoods[5].name, price: 259, quantity: 2, image: createdFoods[5].image },
        { foodItem: createdFoods[8]._id, name: createdFoods[8].name, price: 169, quantity: 1, image: createdFoods[8].image },
      ],
      deliveryInfo: {
        name: demoCustomer.name,
        phone: demoCustomer.phone,
        street: demoCustomer.address.street,
        city: demoCustomer.address.city,
        state: demoCustomer.address.state,
        pincode: demoCustomer.address.pincode,
      },
      subtotal: 687,
      deliveryFee: 30,
      totalAmount: 717,
      status: 'CONFIRMED',
      statusHistory: [
        { status: 'PLACED', note: 'Order placed', changedAt: new Date(Date.now() - 1000 * 60 * 45) },
        { status: 'CONFIRMED', note: 'Kitchen accepted order', changedAt: new Date(Date.now() - 1000 * 60 * 30) },
      ],
      paymentMethod: 'ONLINE',
      isPaid: true,
      notes: 'Extra napkins please!',
    },
    {
      user: demoCustomer._id,
      restaurant: createdRestaurants[2]._id,
      items: [
        { foodItem: createdFoods[10]._id, name: createdFoods[10].name, price: 349, quantity: 1, image: createdFoods[10].image },
        { foodItem: createdFoods[13]._id, name: createdFoods[13].name, price: 69, quantity: 3, image: createdFoods[13].image },
      ],
      deliveryInfo: {
        name: demoCustomer.name,
        phone: demoCustomer.phone,
        street: demoCustomer.address.street,
        city: demoCustomer.address.city,
        state: demoCustomer.address.state,
        pincode: demoCustomer.address.pincode,
      },
      subtotal: 556,
      deliveryFee: 0,
      totalAmount: 556,
      status: 'PREPARING',
      statusHistory: [
        { status: 'PLACED', note: 'Order placed', changedAt: new Date(Date.now() - 1000 * 60 * 60) },
        { status: 'CONFIRMED', note: 'Kitchen accepted', changedAt: new Date(Date.now() - 1000 * 60 * 50) },
        { status: 'PREPARING', note: 'Chef is simmering fresh curry', changedAt: new Date(Date.now() - 1000 * 60 * 20) },
      ],
      paymentMethod: 'CASH_ON_DELIVERY',
      isPaid: false,
    },
    {
      user: demoCustomer._id,
      restaurant: createdRestaurants[6]._id,
      items: [
        { foodItem: createdFoods[24]._id, name: createdFoods[24].name, price: 429, quantity: 2, image: createdFoods[24].image },
      ],
      deliveryInfo: {
        name: demoCustomer.name,
        phone: demoCustomer.phone,
        street: demoCustomer.address.street,
        city: demoCustomer.address.city,
        state: demoCustomer.address.state,
        pincode: demoCustomer.address.pincode,
      },
      subtotal: 858,
      deliveryFee: 35,
      totalAmount: 893,
      status: 'OUT_FOR_DELIVERY',
      statusHistory: [
        { status: 'PLACED', note: 'Order placed', changedAt: new Date(Date.now() - 1000 * 60 * 90) },
        { status: 'CONFIRMED', note: 'Confirmed', changedAt: new Date(Date.now() - 1000 * 60 * 75) },
        { status: 'PREPARING', note: 'Food packed', changedAt: new Date(Date.now() - 1000 * 60 * 45) },
        { status: 'OUT_FOR_DELIVERY', note: 'Rider Ramesh picked up your parcel', changedAt: new Date(Date.now() - 1000 * 60 * 10) },
      ],
      paymentMethod: 'ONLINE',
      isPaid: true,
      notes: 'Call 9876543210 on gate arrival.',
    },
    {
      user: demoCustomer._id,
      restaurant: createdRestaurants[0]._id,
      items: [
        { foodItem: createdFoods[3]._id, name: createdFoods[3].name, price: 499, quantity: 1, image: createdFoods[3].image },
        { foodItem: createdFoods[4]._id, name: createdFoods[4].name, price: 179, quantity: 2, image: createdFoods[4].image },
      ],
      deliveryInfo: {
        name: demoCustomer.name,
        phone: demoCustomer.phone,
        street: demoCustomer.address.street,
        city: demoCustomer.address.city,
        state: demoCustomer.address.state,
        pincode: demoCustomer.address.pincode,
      },
      subtotal: 857,
      deliveryFee: 40,
      totalAmount: 897,
      status: 'DELIVERED',
      statusHistory: [
        { status: 'PLACED', changedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2) },
        { status: 'CONFIRMED', changedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2 + 1000 * 60 * 10) },
        { status: 'DELIVERED', note: 'Handed to customer', changedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2 + 1000 * 60 * 45) },
      ],
      paymentMethod: 'ONLINE',
      isPaid: true,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
    },
    {
      user: demoCustomer._id,
      restaurant: createdRestaurants[1]._id,
      items: [
        { foodItem: createdFoods[6]._id, name: createdFoods[6].name, price: 279, quantity: 1, image: createdFoods[6].image },
      ],
      deliveryInfo: {
        name: demoCustomer.name,
        phone: demoCustomer.phone,
        street: demoCustomer.address.street,
        city: demoCustomer.address.city,
        state: demoCustomer.address.state,
        pincode: demoCustomer.address.pincode,
      },
      subtotal: 279,
      deliveryFee: 30,
      totalAmount: 309,
      status: 'CANCELLED',
      statusHistory: [
        { status: 'PLACED', changedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5) },
        { status: 'CANCELLED', note: 'Cancelled by customer', changedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5 + 1000 * 60 * 5) },
      ],
      paymentMethod: 'CASH_ON_DELIVERY',
      isPaid: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5),
    },
    {
      user: createdUsers[2]._id,
      restaurant: createdRestaurants[8]._id,
      items: [
        { foodItem: createdFoods[31]._id, name: createdFoods[31].name, price: 249, quantity: 2, image: createdFoods[31].image },
        { foodItem: createdFoods[32]._id, name: createdFoods[32].name, price: 159, quantity: 2, image: createdFoods[32].image },
      ],
      deliveryInfo: {
        name: createdUsers[2].name,
        phone: createdUsers[2].phone,
        street: createdUsers[2].address.street,
        city: createdUsers[2].address.city,
        state: createdUsers[2].address.state,
        pincode: createdUsers[2].address.pincode,
      },
      subtotal: 816,
      deliveryFee: 30,
      totalAmount: 846,
      status: 'DELIVERED',
      isPaid: true,
      paymentMethod: 'ONLINE',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12),
    },
    {
      user: createdUsers[3]._id,
      restaurant: createdRestaurants[7]._id,
      items: [
        { foodItem: createdFoods[28]._id, name: createdFoods[28].name, price: 399, quantity: 2, image: createdFoods[28].image },
        { foodItem: createdFoods[30]._id, name: createdFoods[30].name, price: 219, quantity: 1, image: createdFoods[30].image },
      ],
      deliveryInfo: {
        name: createdUsers[3].name,
        phone: createdUsers[3].phone,
        street: createdUsers[3].address.street,
        city: createdUsers[3].address.city,
        state: createdUsers[3].address.state,
        pincode: createdUsers[3].address.pincode,
      },
      subtotal: 1017,
      deliveryFee: 40,
      totalAmount: 1057,
      status: 'DELIVERED',
      isPaid: true,
      paymentMethod: 'ONLINE',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6),
    },
  ];

  for (const ord of sampleOrders) {
    await Order.create(ord);
  }
  console.log('📦 Created ' + sampleOrders.length + ' orders across all lifecycle statuses');

  // 7. Create Reviews across multiple restaurants
  const reviewsSeed = [
    { user: demoCustomer._id,   restaurant: createdRestaurants[0]._id, rating: 5, comment: 'Phenomenal wood-fired crust! The Truffle Mushroom pizza is to die for.' },
    { user: createdUsers[2]._id, restaurant: createdRestaurants[0]._id, rating: 4, comment: 'Arrived steaming hot. Packaging kept the crust wonderfully crispy.' },
    { user: createdUsers[3]._id, restaurant: createdRestaurants[0]._id, rating: 5, comment: 'Best Italian pizza in town hands down.' },
    { user: demoCustomer._id,   restaurant: createdRestaurants[1]._id, rating: 5, comment: 'The Double Smash burger has the crispiest edges and juiciest meat!' },
    { user: createdUsers[4]._id, restaurant: createdRestaurants[1]._id, rating: 4, comment: 'Cajun cheese fries were fantastic. Oreo shake was thick and delicious.' },
    { user: createdUsers[5]._id, restaurant: createdRestaurants[2]._id, rating: 5, comment: 'Butter chicken and garlic naan combination was absolute perfection.' },
    { user: demoCustomer._id,   restaurant: createdRestaurants[2]._id, rating: 5, comment: 'Authentic rich gravy. Generous portions.' },
    { user: createdUsers[6]._id, restaurant: createdRestaurants[3]._id, rating: 4, comment: 'Very fresh salmon nigiri, nicely presented with pickled ginger.' },
    { user: createdUsers[7]._id, restaurant: createdRestaurants[5]._id, rating: 5, comment: 'The Green Bowl is my top daily clean-eating healthy food source.' },
    { user: demoCustomer._id,   restaurant: createdRestaurants[6]._id, rating: 5, comment: 'Hyderabadi Dum Mutton Biryani was heavenly! Perfectly spiced rice.' },
    { user: createdUsers[3]._id, restaurant: createdRestaurants[7]._id, rating: 4, comment: 'Authentic Birria beef tacos with rich consomme for dipping.' },
    { user: createdUsers[2]._id, restaurant: createdRestaurants[8]._id, rating: 5, comment: 'The baked cheesecake and Belgian fudge brownie are sublime.' },
  ];

  for (const rv of reviewsSeed) {
    await Review.create(rv);
  }
  console.log('⭐ Created ' + reviewsSeed.length + ' reviews');

  // Calculate and update average ratings for restaurants
  for (const rest of createdRestaurants) {
    const reviews = await Review.find({ restaurant: rest._id });
    if (reviews.length) {
      const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
      rest.averageRating = Math.round(avg * 10) / 10;
      rest.totalReviews = reviews.length;
      await rest.save();
    }
  }
  console.log('⭐ Synced restaurant average ratings');

  console.log('\n======================================================');
  console.log('🎉 FOODIEHUB DEMO DATA SEEDING COMPLETE!');
  console.log('======================================================');
  console.log('  Accounts for Testing:');
  console.log('  👑 Admin:     admin@foodiehub.com    / admin123');
  console.log('  👤 Customer:  demo@foodiehub.com     / demo123');
  console.log('  📊 Datasets Loaded:');
  console.log('     - Users:        ' + createdUsers.length);
  console.log('     - Categories:   ' + createdCategories.length);
  console.log('     - Restaurants:  ' + createdRestaurants.length);
  console.log('     - Food Items:   ' + createdFoods.length);
  console.log('     - Active Carts: 1 (with 2 items for demo customer)');
  console.log('     - Orders:       ' + sampleOrders.length + ' (all lifecycle stages)');
  console.log('     - Reviews:      ' + reviewsSeed.length);
  console.log('======================================================\n');

  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed error:', err);
  process.exit(1);
});
