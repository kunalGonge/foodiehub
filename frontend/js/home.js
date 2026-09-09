/**
 * home.js — Logic for index.html (FoodieHub landing page)
 * Loads categories, featured restaurants, popular foods from backend API.
 */

import { categoryAPI, restaurantAPI, foodAPI, cartAPI, isLoggedIn } from './api.js';
import { updateNavAuth } from './auth.js';
import {
  showToast, skeletonCards, showError, showEmpty,
  renderStars, formatPrice, updateCartBadge, initScrollTop, initHamburger, initSoundToggle
} from './utils.js';
import { initAIConcierge } from './ai-concierge.js';
import { sound } from './plugins/sound.js';
import { dishLightbox } from './plugins/lightbox.js';
import { initParticleMesh } from './plugins/particles.js';

// ── Placeholder image fallback ─────────────────────────
const PLACEHOLDER_RESTAURANT = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&h=250&fit=crop';
const PLACEHOLDER_FOOD = 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=250&fit=crop';

// ── Init ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  updateNavAuth();
  initHamburger();
  initScrollTop();
  initSoundToggle();
  updateCartBadge();
  initSearchForm();
  initAIConcierge();
  initParticleMesh('.hero');

  // Kick off all loads in parallel
  await Promise.allSettled([
    loadCategories(),
    loadFeaturedRestaurants(),
    loadPopularFoods(),
  ]);
});

// ── Search ─────────────────────────────────────────────
function initSearchForm() {
  const form = document.getElementById('hero-search-form');
  const input = document.getElementById('hero-search-input');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) {
      window.location.href = `/frontend/restaurants.html?search=${encodeURIComponent(q)}`;
    }
  });
}

// ── Categories ─────────────────────────────────────────
async function loadCategories() {
  const grid = document.getElementById('categories-grid');
  if (!grid) return;

  try {
    const res = await categoryAPI.getAll();
    const categories = res.data || res.categories || [];

    if (!categories.length) {
      grid.innerHTML = '<p class="text-muted">No categories found.</p>';
      return;
    }

    grid.innerHTML = categories.map(cat => `
      <div class="category-pill" role="button" tabindex="0"
           onclick="window.location.href='/frontend/restaurants.html?category=${cat._id}'"
           onkeydown="if(event.key==='Enter')window.location.href='/frontend/restaurants.html?category=${cat._id}'"
           aria-label="${cat.name}">
        <span class="icon">${cat.icon || '🍽️'}</span>
        <span class="name">${cat.name}</span>
      </div>
    `).join('');
  } catch (err) {
    console.error('Categories error:', err);
    grid.innerHTML = '<p class="text-muted text-sm">Could not load categories.</p>';
  }
}

// ── Featured Restaurants ───────────────────────────────
async function loadFeaturedRestaurants() {
  const grid = document.getElementById('featured-restaurants-grid');
  if (!grid) return;

  skeletonCards(grid, 8, '180px');

  try {
    const res = await restaurantAPI.getFeatured();
    const restaurants = res.data || res.restaurants || [];

    if (!restaurants.length) {
      showEmpty(grid, '🏪', 'No Featured Restaurants', 'Check back soon!');
      return;
    }

    grid.innerHTML = restaurants.slice(0, 8).map(r => restaurantCard(r)).join('');
  } catch (err) {
    console.error('Featured restaurants error:', err);
    showError(grid, 'Could not load featured restaurants.');
  }
}

// ── Popular Foods ──────────────────────────────────────
async function loadPopularFoods() {
  const grid = document.getElementById('popular-foods-grid');
  if (!grid) return;

  skeletonCards(grid, 8, '160px');

  try {
    const res = await foodAPI.getAll({ limit: 8, sort: '-createdAt' });
    const foods = res.data || res.foods || [];

    if (!foods.length) {
      showEmpty(grid, '🍽️', 'No Dishes Found', 'We\'re adding dishes soon!');
      return;
    }

    grid.innerHTML = foods.slice(0, 8).map(f => foodCard(f)).join('');

    // Attach add-to-cart handlers
    grid.querySelectorAll('.add-to-cart-btn').forEach(btn => {
      btn.addEventListener('click', () => handleAddToCart(btn));
    });

    // Attach Image Lightbox & Zoom Plugin
    dishLightbox.attach('.food-card');
  } catch (err) {
    console.error('Popular foods error:', err);
    showError(grid, 'Could not load popular dishes.');
  }
}

// ── Restaurant Card HTML ───────────────────────────────
function restaurantCard(r) {
  const img = r.image || PLACEHOLDER_RESTAURANT;
  const rating = r.averageRating ?? r.rating ?? 0;
  const stars = renderStars(rating);
  const isOpen = r.isOpen !== false;
  const cuisines = Array.isArray(r.cuisineType) ? r.cuisineType.join(', ') : (r.cuisineType || '');
  const deliveryTime = r.deliveryTime || '30–40';
  const deliveryFee = r.deliveryFee != null ? formatPrice(r.deliveryFee) : 'Free';

  return `
    <div class="card restaurant-card" onclick="window.location.href='/frontend/restaurant-details.html?id=${r._id}'" role="button" tabindex="0"
         onkeydown="if(event.key==='Enter')window.location.href='/frontend/restaurant-details.html?id=${r._id}'"
         aria-label="View ${r.name}">
      <img class="card-img" src="${img}" alt="${r.name}" loading="lazy"
           onerror="this.src='${PLACEHOLDER_RESTAURANT}'">
      <div class="card-body">
        <div class="restaurant-name">${r.name}</div>
        <div class="restaurant-tags">${cuisines}</div>
        <div class="restaurant-meta">
          <span class="rating">
            ${stars}
            <span class="rating-value">${Number(rating).toFixed(1)}</span>
          </span>
          <span>⏱ ${deliveryTime} min</span>
          <span>🚚 ${deliveryFee}</span>
          <span class="${isOpen ? 'badge-open' : 'badge-closed'}">${isOpen ? '● Open' : '● Closed'}</span>
        </div>
      </div>
    </div>`;
}

// ── Food Card HTML ─────────────────────────────────────
function foodCard(f) {
  const img = f.image || PLACEHOLDER_FOOD;
  const isVeg = f.isVeg !== false;
  const price = formatPrice(f.price);
  const originalPrice = f.originalPrice ? formatPrice(f.originalPrice) : '';

  return `
    <div class="card food-card">
      <img class="card-img" src="${img}" alt="${f.name}" loading="lazy"
           onerror="this.src='${PLACEHOLDER_FOOD}'">
      <div class="card-body">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
          <span class="veg-badge ${isVeg ? 'veg' : 'nonveg'}" title="${isVeg ? 'Veg' : 'Non-Veg'}"></span>
          <span class="food-name">${f.name}</span>
        </div>
        <p class="food-description">${(f.description || '').slice(0, 80)}${f.description?.length > 80 ? '…' : ''}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
          <div>
            <span class="food-price">${price}</span>
            ${originalPrice ? `<span class="food-price-original">${originalPrice}</span>` : ''}
          </div>
          <button
            class="btn btn-primary btn-sm add-to-cart-btn"
            data-id="${f._id}"
            data-name="${f.name}"
            data-restaurant="${f.restaurant?._id || f.restaurant || ''}">
            + Add
          </button>
        </div>
      </div>
    </div>`;
}

// ── Add to Cart ────────────────────────────────────────
async function handleAddToCart(btn) {
  if (!isLoggedIn()) {
    showToast('Please log in to add items to your cart', 'warning');
    setTimeout(() => {
      window.location.href = `/frontend/login.html?redirect=${encodeURIComponent(window.location.pathname)}`;
    }, 1200);
    return;
  }

  const foodItemId = btn.dataset.id;
  const name = btn.dataset.name;
  const original = btn.textContent;

  btn.disabled = true;
  btn.textContent = '…';

  try {
    await cartAPI.add(foodItemId, 1);
    sound.playCartAdd();
    showToast(`${name} added to cart! 🛒`, 'success');
    updateCartBadge();
    btn.textContent = '✓ Added';
    setTimeout(() => { btn.textContent = original; btn.disabled = false; }, 2000);
  } catch (err) {
    showToast(err.message || 'Could not add to cart', 'error');
    btn.textContent = original;
    btn.disabled = false;
  }
}
