/**
 * seed.js — Seeds FoodieHub MongoDB with realistic demo data.
 * Run: node utils/seed.js
 * Clear: node utils/seed.js --clear
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Category = require('../models/Category');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const Review = require('../models/Review');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/foodiehub';

// ── Demo Data ──────────────────────────────────────────────
const categories = [
  { name: 'Pizza',    icon: '🍕', slug: 'pizza' },
  { name: 'Burgers',  icon: '🍔', slug: 'burgers' },
  { name: 'Sushi',    icon: '🍱', slug: 'sushi' },
  { name: 'Indian',   icon: '🍛', slug: 'indian' },
  { name: 'Chinese',  icon: '🥡', slug: 'chinese' },
  { name: 'Desserts', icon: '🍰', slug: 'desserts' },
  { name: 'Healthy',  icon: '🥗', slug: 'healthy' },
  { name: 'Drinks',   icon: '🧃', slug: 'drinks' },
];

const restaurantsData = [
  {
    name: 'Pizza Palace',
    description: 'Authentic wood-fired pizzas with fresh ingredients imported from Italy.',
    cuisineType: 'Italian, Pizza',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600',
    address: { street: 'MG Road', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
    phone: '020-12345678',
    deliveryTime: 30,
    deliveryFee: 40,
    minOrderAmount: 199,
    isOpen: true,
    isFeatured: true,
    openingHours: { open: '11:00', close: '23:00' },
    categorySlug: 'pizza',
  },
  {
    name: 'Burger Barn',
    description: 'Juicy handcrafted burgers with premium patties and fresh toppings.',
    cuisineType: 'American, Burgers',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600',
    address: { street: 'FC Road', city: 'Pune', state: 'Maharashtra', pincode: '411004' },
    phone: '020-23456789',
    deliveryTime: 25,
    deliveryFee: 30,
    minOrderAmount: 149,
    isOpen: true,
    isFeatured: true,
    openingHours: { open: '10:00', close: '22:00' },
    categorySlug: 'burgers',
  },
  {
    name: 'Spice Garden',
    description: 'Authentic North and South Indian cuisine with traditional spices.',
    cuisineType: 'Indian, Mughlai',
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600',
    address: { street: 'Koregaon Park', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
    phone: '020-34567890',
    deliveryTime: 35,
    deliveryFee: 0,
    minOrderAmount: 299,
    isOpen: true,
    isFeatured: true,
    openingHours: { open: '11:00', close: '22:30' },
    categorySlug: 'indian',
  },
  {
    name: 'Tokyo Bites',
    description: 'Fresh sushi rolls and Japanese street food by certified Japanese chefs.',
    cuisineType: 'Japanese, Sushi',
    image: 'https://images.unsplash.com/photo-1562802378-063ec186a863?w=600',
    address: { street: 'Baner Road', city: 'Pune', state: 'Maharashtra', pincode: '411045' },
    phone: '020-45678901',
    deliveryTime: 40,
    deliveryFee: 60,
    minOrderAmount: 399,
    isOpen: true,
    isFeatured: false,
    openingHours: { open: '12:00', close: '22:00' },
    categorySlug: 'sushi',
  },
  {
    name: 'Dragon Express',
    description: 'Fast Indo-Chinese favourites: noodles, fried rice, and momos.',
    cuisineType: 'Chinese, Indo-Chinese',
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600',
    address: { street: 'Camp Area', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
    phone: '020-56789012',
    deliveryTime: 20,
    deliveryFee: 20,
    minOrderAmount: 99,
    isOpen: false,
    isFeatured: false,
    openingHours: { open: '11:00', close: '21:00' },
    categorySlug: 'chinese',
  },
  {
    name: 'The Green Bowl',
    description: 'Healthy salads, bowls, wraps, and smoothies for the health-conscious.',
    cuisineType: 'Healthy, Continental',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600',
    address: { street: 'Aundh', city: 'Pune', state: 'Maharashtra', pincode: '411007' },
    phone: '020-67890123',
    deliveryTime: 20,
    deliveryFee: 25,
    minOrderAmount: 199,
    isOpen: true,
    isFeatured: true,
    openingHours: { open: '08:00', close: '20:00' },
    categorySlug: 'healthy',
  },
];

const foodItemsData = [
  // Pizza Palace
  { restaurantIdx: 0, name: 'Margherita Pizza', description: 'Classic tomato sauce with fresh mozzarella and basil.', price: 299, isVeg: true,  categorySlug: 'pizza',  image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400' },
  { restaurantIdx: 0, name: 'Pepperoni Pizza',  description: 'Loaded with premium pepperoni and mozzarella.',         price: 399, isVeg: false, categorySlug: 'pizza',  image: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=400' },
  { restaurantIdx: 0, name: 'BBQ Chicken Pizza',description: 'Smoky BBQ sauce, grilled chicken, onions.',             price: 449, isVeg: false, categorySlug: 'pizza',  image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400', discountedPrice: 399 },
  { restaurantIdx: 0, name: 'Pasta Arrabiata',  description: 'Spicy tomato pasta with garlic and chilli.',            price: 249, isVeg: true,  categorySlug: 'pizza',  image: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400' },

  // Burger Barn
  { restaurantIdx: 1, name: 'Classic Beef Burger', description: 'Double patty with lettuce, tomato, and special sauce.', price: 249, isVeg: false, categorySlug: 'burgers', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400' },
  { restaurantIdx: 1, name: 'Veggie Crunch Burger', description: 'Crispy veggie patty with coleslaw and mayo.',          price: 199, isVeg: true,  categorySlug: 'burgers', image: 'https://images.unsplash.com/photo-1520072959219-c595dc870360?w=400' },
  { restaurantIdx: 1, name: 'Loaded Fries',          description: 'Crispy fries loaded with cheese and jalapeños.',     price: 149, isVeg: true,  categorySlug: 'burgers', image: 'https://images.unsplash.com/photo-1576107232684-1279f390859f?w=400' },
  { restaurantIdx: 1, name: 'Chocolate Milkshake',   description: 'Thick and creamy chocolate shake.',                  price: 129, isVeg: true,  categorySlug: 'drinks',  image: 'https://images.unsplash.com/photo-1572490122747-3a bm0?w=400' },

  // Spice Garden
  { restaurantIdx: 2, name: 'Butter Chicken',    description: 'Creamy tomato-based curry with tender chicken.',  price: 349, isVeg: false, categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=400', discountedPrice: 299 },
  { restaurantIdx: 2, name: 'Paneer Tikka Masala', description: 'Smoky paneer in rich masala gravy.',            price: 299, isVeg: true,  categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=400' },
  { restaurantIdx: 2, name: 'Garlic Naan',        description: 'Soft fluffy naan with garlic butter.',           price:  59, isVeg: true,  categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400' },
  { restaurantIdx: 2, name: 'Biryani',            description: 'Aromatic basmati rice with spices and meat.',    price: 399, isVeg: false, categorySlug: 'indian', image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400' },

  // Tokyo Bites
  { restaurantIdx: 3, name: 'California Roll',   description: 'Crab, avocado, and cucumber in nori.',            price: 349, isVeg: false, categorySlug: 'sushi', image: 'https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=400' },
  { restaurantIdx: 3, name: 'Veggie Sushi Box',  description: 'Assorted vegetarian sushi (8 pieces).',           price: 299, isVeg: true,  categorySlug: 'sushi', image: 'https://images.unsplash.com/photo-1562802378-063ec186a863?w=400' },
  { restaurantIdx: 3, name: 'Miso Ramen',        description: 'Umami-rich miso broth with noodles and toppings.',price: 399, isVeg: false, categorySlug: 'sushi', image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=400' },

  // Dragon Express
  { restaurantIdx: 4, name: 'Hakka Noodles',    description: 'Stir-fried noodles with veggies and soy sauce.',  price: 159, isVeg: true,  categorySlug: 'chinese', image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400' },
  { restaurantIdx: 4, name: 'Chicken Fried Rice', description: 'Wok-fried rice with egg and chicken.',           price: 199, isVeg: false, categorySlug: 'chinese', image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=400' },
  { restaurantIdx: 4, name: 'Steamed Momos',    description: '8 pieces of juicy steamed dumplings.',            price: 129, isVeg: true,  categorySlug: 'chinese', image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400' },

  // The Green Bowl
  { restaurantIdx: 5, name: 'Caesar Salad',     description: 'Romaine lettuce, croutons, parmesan, caesar dressing.', price: 229, isVeg: true,  categorySlug: 'healthy', image: 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=400' },
  { restaurantIdx: 5, name: 'Quinoa Bowl',      description: 'Quinoa, roasted veggies, hummus, and tahini.',         price: 279, isVeg: true,  categorySlug: 'healthy', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400' },
  { restaurantIdx: 5, name: 'Green Smoothie',   description: 'Spinach, banana, mango, and coconut water.',           price: 149, isVeg: true,  categorySlug: 'drinks',  image: 'https://images.unsplash.com/photo-1610970881699-44a5587cabec?w=400' },
];

// ── Main ───────────────────────────────────────────────────
async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  const clearOnly = process.argv.includes('--clear');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Restaurant.deleteMany({}),
    FoodItem.deleteMany({}),
    Review.deleteMany({}),
  ]);
  console.log('🗑️  Cleared existing data');

  if (clearOnly) {
    console.log('✅ Database cleared. Exiting.');
    process.exit(0);
  }

  // Create categories
  const createdCategories = await Category.create(categories);
  const catMap = Object.fromEntries(createdCategories.map(c => [c.slug, c._id]));
  console.log(`🏷️  Created ${createdCategories.length} categories`);

  // Create users
  const salt = await bcrypt.genSalt(12);
  const [adminUser, customerUser] = await Promise.all([
    User.create({ name: 'Admin User', email: 'admin@foodiehub.com', password: 'admin123', role: 'admin' }),
    User.create({ name: 'Demo Customer', email: 'demo@foodiehub.com', password: 'demo123', role: 'customer' }),
  ]);
  console.log('👤 Created 2 users (admin@foodiehub.com / admin123, demo@foodiehub.com / demo123)');

  // Create restaurants
  const createdRestaurants = [];
  for (const r of restaurantsData) {
    const { categorySlug, ...rest } = r;
    const restaurant = await Restaurant.create({
      ...rest,
      owner: adminUser._id,
      categories: catMap[categorySlug] ? [catMap[categorySlug]] : [],
    });
    createdRestaurants.push(restaurant);
  }
  console.log(`🏪 Created ${createdRestaurants.length} restaurants`);

  // Create food items
  const createdFoods = [];
  for (const f of foodItemsData) {
    const { restaurantIdx, categorySlug, ...rest } = f;
    const food = await FoodItem.create({
      ...rest,
      restaurant: createdRestaurants[restaurantIdx]._id,
      category: catMap[categorySlug] || null,
    });
    createdFoods.push(food);
  }
  console.log(`🍕 Created ${createdFoods.length} food items`);

  // Create sample reviews
  const reviewData = [
    { user: customerUser._id, restaurant: createdRestaurants[0]._id, rating: 5, comment: 'Best pizza in Pune! Wood-fired crust was perfect.' },
    { user: adminUser._id,    restaurant: createdRestaurants[0]._id, rating: 4, comment: 'Great ambiance and taste. Delivery was a bit slow.' },
    { user: customerUser._id, restaurant: createdRestaurants[1]._id, rating: 4, comment: 'Burgers were juicy and fresh. Will order again!' },
    { user: adminUser._id,    restaurant: createdRestaurants[2]._id, rating: 5, comment: 'Butter chicken is absolutely divine. Highly recommended.' },
    { user: customerUser._id, restaurant: createdRestaurants[3]._id, rating: 4, comment: 'Fresh sushi, great packaging for delivery.' },
    { user: customerUser._id, restaurant: createdRestaurants[5]._id, rating: 5, comment: 'Healthy and delicious. My go-to for clean eating days.' },
  ];

  for (const r of reviewData) {
    await Review.create(r);
  }
  console.log(`⭐ Created ${reviewData.length} reviews`);

  console.log('\n🎉 Seed complete!\n');
  console.log('  Admin:    admin@foodiehub.com   / admin123');
  console.log('  Customer: demo@foodiehub.com    / demo123\n');

  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed error:', err.message);
  process.exit(1);
});
