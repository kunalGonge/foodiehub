/**
 * restaurant-details.js — Logic for restaurant-details.html
 * Loads restaurant info, menu, reviews, handles add-to-cart and review submission.
 */

import { restaurantAPI, foodAPI, cartAPI, reviewAPI, isLoggedIn, getUser } from './api.js';
import { updateNavAuth } from './auth.js';
import {
  showToast, showSpinner, showError, showEmpty,
  renderStars, formatPrice, formatDate,
  updateCartBadge, initScrollTop, initHamburger, initSoundToggle,
  debounce, buildPagination
} from './utils.js';
import { initAIConcierge } from './ai-concierge.js';
import { sound } from './plugins/sound.js';
import { dishLightbox } from './plugins/lightbox.js';

// ── Constants ──────────────────────────────────────────
const PLACEHOLDER_R = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&h=400&fit=crop';
const PLACEHOLDER_F = 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=250&fit=crop';

// ── State ──────────────────────────────────────────────
let restaurantId = null;
let restaurant   = null;
let allFoods     = [];        // full list from API
let filteredFoods = [];       // after category/search filter
let activeCategory = 'all';  // currently selected menu tab
let menuSearchQuery = '';

// In-page cart (mirrors backend but local for immediate UI feedback)
// { foodItemId: { name, price, qty, image } }
const localCart = {};

let reviewRating = 0;
let reviewPage   = 1;

// ── Init ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  updateNavAuth();
  initHamburger();
  initScrollTop();
  initSoundToggle();
  updateCartBadge();
  initAIConcierge();

  const params = new URLSearchParams(window.location.search);
  restaurantId = params.get('id');

  if (!restaurantId) {
    document.body.innerHTML = '<div class="container" style="padding:4rem 1rem;text-align:center"><h2>Restaurant not found</h2><a href="/frontend/restaurants.html" class="btn btn-primary mt-4">Browse Restaurants</a></div>';
    return;
  }

  // Bind menu search
  const menuSearch = document.getElementById('menu-search');
  if (menuSearch) {
    menuSearch.addEventListener('input', debounce(() => {
      menuSearchQuery = menuSearch.value.trim().toLowerCase();
      applyMenuFilter();
    }, 300));
  }

  // Load restaurant + menu + reviews in parallel
  await Promise.allSettled([
    loadRestaurant(),
    loadFoods(),
  ]);
  loadReviews();
  initReviewForm();
  initStarPicker();

  // Pre-populate sidebar with cart from backend (if logged in)
  if (isLoggedIn()) {
    try {
      const cartRes = await cartAPI.get();
      const items = cartRes.data?.items || [];
      items.forEach(item => {
        const id = (typeof item.foodItem === 'object' ? item.foodItem?._id : item.foodItem)
          || (typeof item.food === 'object' ? item.food?._id : item.food);
        const restId = (typeof item.restaurant === 'object' ? item.restaurant?._id : item.restaurant)
          || (cartRes.data?.restaurant?._id || cartRes.data?.restaurant);
        if (id && String(restId) === String(restaurantId)) {
          localCart[id] = {
            name:  item.name || item.foodItem?.name || item.food?.name || 'Item',
            price: item.price ?? item.foodItem?.price ?? item.food?.price ?? 0,
            qty:   item.quantity,
            image: item.image || item.foodItem?.image || item.food?.image || PLACEHOLDER_F,
          };
        }
      });
      renderSidebar();
    } catch { /* silently ignore */ }
  }
});

// ── Load Restaurant Info ───────────────────────────────
async function loadRestaurant() {
  const heroEl      = document.getElementById('restaurant-hero');
  const breadcrumb  = document.getElementById('breadcrumb-name');
  const sidebarName = document.getElementById('sidebar-restaurant-name');

  try {
    const res = await restaurantAPI.getById(restaurantId);
    restaurant = res.data || res.restaurant || res;

    if (breadcrumb) breadcrumb.textContent = restaurant.name;
    document.title = `${restaurant.name} — FoodieHub`;
    if (sidebarName) sidebarName.textContent = `From: ${restaurant.name}`;

    const img = restaurant.image || PLACEHOLDER_R;
    const rating = restaurant.averageRating ?? restaurant.rating ?? 0;
    const isOpen = restaurant.isOpen !== false;
    const cuisines = Array.isArray(restaurant.cuisineType)
      ? restaurant.cuisineType.join(', ')
      : (restaurant.cuisineType || 'Multi-cuisine');
    const deliveryTime = restaurant.deliveryTime || '30–40';
    const deliveryFee  = restaurant.deliveryFee != null
      ? (restaurant.deliveryFee === 0 ? 'Free' : formatPrice(restaurant.deliveryFee))
      : 'Free';
    const totalReviews = restaurant.totalReviews ?? restaurant.numReviews ?? 0;
    const stars = renderStars(rating);

    heroEl.innerHTML = `
      <div class="restaurant-hero">
        <img src="${img}" alt="${restaurant.name}"
             onerror="this.src='${PLACEHOLDER_R}'" />
        <div class="restaurant-hero-overlay"></div>
        <div class="restaurant-hero-info">
          <h1>${restaurant.name}</h1>
          <p style="opacity:.8;font-size:.95rem">${cuisines}</p>
          <div class="restaurant-hero-meta">
            <span class="rating">
              ${stars}
              <span class="rating-value" style="font-weight:700">${Number(rating).toFixed(1)}</span>
              ${totalReviews ? `<span style="opacity:.75">(${totalReviews} reviews)</span>` : ''}
            </span>
            <span>⏱ ${deliveryTime} min</span>
            <span>🚚 ${deliveryFee}</span>
            <span class="hero-badge ${isOpen ? 'hero-badge-open' : 'hero-badge-closed'}">
              ${isOpen ? '● Open Now' : '● Closed'}
            </span>
          </div>
          ${restaurant.description ? `<p style="margin-top:.75rem;opacity:.75;font-size:.875rem;max-width:560px">${restaurant.description}</p>` : ''}
        </div>
      </div>`;
  } catch (err) {
    console.error('Restaurant load error:', err);
    heroEl.innerHTML = `<div style="padding:2rem;text-align:center;color:var(--danger)">Could not load restaurant details.</div>`;
    if (breadcrumb) breadcrumb.textContent = 'Unknown';
  }
}

// ── Load Foods ─────────────────────────────────────────
async function loadFoods() {
  const foodsList = document.getElementById('foods-list');
  if (!foodsList) return;

  showSpinner(foodsList);

  try {
    const res = await foodAPI.getAll({ restaurant: restaurantId });
    allFoods = res.data || res.foods || [];

    if (!allFoods.length) {
      showEmpty(foodsList, '🍽️', 'No Menu Items', 'This restaurant has not added any items yet.');
      return;
    }

    buildCategoryTabs();
    applyMenuFilter();

  } catch (err) {
    console.error('Foods load error:', err);
    showError(foodsList, 'Could not load menu items.');
  }
}

// ── Build category tabs from food categories ───────────
function buildCategoryTabs() {
  const tabsEl = document.getElementById('menu-tabs');
  if (!tabsEl) return;

  // Deduplicate categories from foods
  const catMap = new Map(); // name → count
  allFoods.forEach(f => {
    const catName = f.category?.name || f.categoryName || (typeof f.category === 'string' ? f.category : null) || 'Other';
    catMap.set(catName, (catMap.get(catName) || 0) + 1);
  });

  const allBtn = `<button class="menu-tab active" data-cat="all" role="tab" aria-selected="true">
    All (${allFoods.length})
  </button>`;

  const catBtns = [...catMap.entries()].map(([name, count]) => `
    <button class="menu-tab" data-cat="${name}" role="tab" aria-selected="false">
      ${name} (${count})
    </button>`).join('');

  tabsEl.innerHTML = allBtn + catBtns;

  tabsEl.querySelectorAll('.menu-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      tabsEl.querySelectorAll('.menu-tab').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      activeCategory = btn.dataset.cat;
      applyMenuFilter();
    });
  });
}

// ── Filter foods and re-render ─────────────────────────
function applyMenuFilter() {
  const foodsList = document.getElementById('foods-list');
  if (!foodsList) return;

  filteredFoods = allFoods.filter(f => {
    const catName = f.category?.name || f.categoryName || (typeof f.category === 'string' ? f.category : null) || 'Other';
    const matchesCat = activeCategory === 'all' || catName === activeCategory;
    const matchesSearch = !menuSearchQuery ||
      f.name.toLowerCase().includes(menuSearchQuery) ||
      (f.description || '').toLowerCase().includes(menuSearchQuery);
    return matchesCat && matchesSearch;
  });

  if (!filteredFoods.length) {
    showEmpty(foodsList, '🔍', 'No Items Found', 'Try a different search or category.');
    return;
  }

  foodsList.innerHTML = filteredFoods.map(f => foodItemCard(f)).join('');

  // Attach handlers
  foodsList.querySelectorAll('.add-food-btn').forEach(btn => {
    btn.addEventListener('click', () => addFoodToCart(btn));
  });
  foodsList.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => changeQty(btn));
  });

  // Reflect current local cart in freshly rendered cards
  Object.entries(localCart).forEach(([id, item]) => {
    if (item.qty > 0) updateCardQtyUI(id, item.qty);
  });

  // Attach Lightbox Zoom Plugin to dish photos
  dishLightbox.attach('.food-card');
}

// ── Food Item Card HTML ────────────────────────────────
function foodItemCard(f) {
  const img = f.image || PLACEHOLDER_F;
  const isVeg = f.isVeg !== false;
  const price = formatPrice(f.price);
  const origPrice = f.originalPrice ? formatPrice(f.originalPrice) : '';
  const inCart = localCart[f._id]?.qty || 0;

  return `
    <div class="food-item-card" data-food-id="${f._id}">
      <img class="food-item-img" src="${img}" alt="${f.name}" loading="lazy"
           onerror="this.src='${PLACEHOLDER_F}'" />
      <div class="food-item-body">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
          <span class="veg-badge ${isVeg ? 'veg' : 'nonveg'}" title="${isVeg ? 'Veg' : 'Non-Veg'}"></span>
          <span class="food-item-name">${f.name}</span>
        </div>
        ${f.description ? `<p class="food-item-desc">${f.description}</p>` : ''}
        <div class="food-item-footer">
          <div>
            <span class="food-price">${price}</span>
            ${origPrice ? `<span class="food-price-original">${origPrice}</span>` : ''}
          </div>
          <div id="cart-ctrl-${f._id}">
            ${inCart === 0
              ? `<button class="btn btn-primary btn-sm add-food-btn"
                         data-id="${f._id}" data-name="${f.name}"
                         data-price="${f.price}" data-img="${img}">
                   + Add
                 </button>`
              : qtyControlHTML(f._id, inCart)
            }
          </div>
        </div>
      </div>
    </div>`;
}

function qtyControlHTML(foodId, qty) {
  return `
    <div class="qty-inline">
      <button class="qty-btn" data-action="dec" data-id="${foodId}" aria-label="Decrease">−</button>
      <span class="qty-value" id="qty-val-${foodId}">${qty}</span>
      <button class="qty-btn" data-action="inc" data-id="${foodId}" aria-label="Increase">+</button>
    </div>`;
}

// ── Add food to cart ───────────────────────────────────
async function addFoodToCart(btn) {
  if (!isLoggedIn()) {
    showToast('Please log in to add items to cart', 'warning');
    setTimeout(() => {
      window.location.href = `/frontend/login.html?redirect=${encodeURIComponent(window.location.href)}`;
    }, 1200);
    return;
  }

  const { id, name, price, img } = btn.dataset;
  btn.disabled = true;
  btn.textContent = '…';

  try {
    await cartAPI.add(id, 1);
    sound.playCartAdd();

    // Update local state
    localCart[id] = localCart[id]
      ? { ...localCart[id], qty: localCart[id].qty + 1 }
      : { name, price: parseFloat(price), qty: 1, image: img };

    updateCardQtyUI(id, localCart[id].qty);
    renderSidebar();
    updateCartBadge();
    showToast(`${name} added to cart 🛒`, 'success');
  } catch (err) {
    showToast(err.message || 'Could not add item', 'error');
    btn.disabled = false;
    btn.textContent = '+ Add';
  }
}

// ── Change qty from +/- buttons ────────────────────────
async function changeQty(btn) {
  if (!isLoggedIn()) return;
  const { action, id } = btn.dataset;
  const current = localCart[id]?.qty || 0;
  const newQty = action === 'inc' ? current + 1 : current - 1;

  // Optimistic UI update
  const ctrl = document.getElementById(`cart-ctrl-${id}`);

  try {
    if (newQty <= 0) {
      sound.playCartRemove();
      // Remove from cart
      const foodItem = allFoods.find(f => f._id === id);
      const name = foodItem?.name || localCart[id]?.name || 'Item';
      const price = foodItem?.price ?? localCart[id]?.price ?? 0;
      const img = foodItem?.image || localCart[id]?.image || PLACEHOLDER_F;

      await cartAPI.remove(id);
      delete localCart[id];

      if (ctrl) {
        ctrl.innerHTML = `<button class="btn btn-primary btn-sm add-food-btn"
          data-id="${id}" data-name="${name}"
          data-price="${price}"
          data-img="${img}">+ Add</button>`;

        // Re-attach handler after re-render
        ctrl.querySelector('.add-food-btn')?.addEventListener('click', e => addFoodToCart(e.currentTarget));
      }
    } else {
      if (action === 'inc') sound.playCartAdd();
      else sound.playCartRemove();
      await cartAPI.update(id, newQty);
      localCart[id].qty = newQty;
      updateCardQtyUI(id, newQty);
    }
    renderSidebar();
    updateCartBadge();
  } catch (err) {
    showToast(err.message || 'Could not update cart', 'error');
  }
}

// ── Update card qty UI ─────────────────────────────────
function updateCardQtyUI(foodId, qty) {
  const ctrl = document.getElementById(`cart-ctrl-${foodId}`);
  if (!ctrl) return;

  if (qty <= 0) {
    const food = allFoods.find(f => f._id === foodId);
    ctrl.innerHTML = `<button class="btn btn-primary btn-sm add-food-btn"
      data-id="${foodId}" data-name="${food?.name || ''}"
      data-price="${food?.price || 0}"
      data-img="${food?.image || PLACEHOLDER_F}">+ Add</button>`;
    ctrl.querySelector('.add-food-btn')?.addEventListener('click', e => addFoodToCart(e.currentTarget));
  } else {
    if (!ctrl.querySelector('.qty-inline')) {
      ctrl.innerHTML = qtyControlHTML(foodId, qty);
      ctrl.querySelectorAll('.qty-btn').forEach(b => b.addEventListener('click', () => changeQty(b)));
    } else {
      const valEl = document.getElementById(`qty-val-${foodId}`);
      if (valEl) valEl.textContent = qty;
    }
  }
}

// ── Render Sidebar ─────────────────────────────────────
function renderSidebar() {
  const itemsEl   = document.getElementById('sidebar-items');
  const summaryEl = document.getElementById('sidebar-summary');
  if (!itemsEl || !summaryEl) return;

  const entries = Object.entries(localCart).filter(([, v]) => v.qty > 0);

  if (!entries.length) {
    itemsEl.innerHTML = `
      <div class="sidebar-empty">
        <div class="icon">🛒</div>
        <p style="font-size:.875rem">Add items to start your order</p>
      </div>`;
    summaryEl.style.display = 'none';
    return;
  }

  const deliveryFee = restaurant?.deliveryFee ?? 0;

  let subtotal = 0;
  const itemsHTML = entries.map(([id, item]) => {
    const lineTotal = item.price * item.qty;
    subtotal += lineTotal;
    return `
      <div class="cart-line-item">
        <span class="cart-line-name">${item.name}</span>
        <span class="cart-line-qty">×${item.qty}</span>
        <span class="cart-line-price">${formatPrice(lineTotal)}</span>
      </div>`;
  }).join('');

  itemsEl.innerHTML = itemsHTML;
  summaryEl.style.display = 'block';

  document.getElementById('sidebar-subtotal').textContent = formatPrice(subtotal);
  document.getElementById('sidebar-delivery').textContent = deliveryFee === 0 ? 'Free' : formatPrice(deliveryFee);
  document.getElementById('sidebar-total').textContent = formatPrice(subtotal + deliveryFee);
}

// ── Load Reviews ───────────────────────────────────────
async function loadReviews(page = 1) {
  const reviewsList = document.getElementById('reviews-list');
  const paginationEl = document.getElementById('reviews-pagination');
  if (!reviewsList) return;

  showSpinner(reviewsList);

  try {
    const res = await reviewAPI.getByRestaurant(restaurantId, { page, limit: 5 });
    const reviews = res.data || res.reviews || [];
    const pagination = res.pagination || { page: 1, pages: 1 };

    if (!reviews.length && page === 1) {
      showEmpty(reviewsList, '💬', 'No Reviews Yet', 'Be the first to review this restaurant!');
      return;
    }

    reviewsList.innerHTML = reviews.map(rv => reviewCard(rv)).join('');

    buildPagination(paginationEl, pagination, (p) => {
      reviewPage = p;
      loadReviews(p);
    });
  } catch (err) {
    console.error('Reviews error:', err);
    showError(reviewsList, 'Could not load reviews.');
  }
}

// ── Review Card HTML ───────────────────────────────────
function reviewCard(rv) {
  const user = rv.user || {};
  const name = user.name || 'Anonymous';
  const initial = name.charAt(0).toUpperCase();
  const rating = rv.rating || 0;
  const date = rv.createdAt ? formatDate(rv.createdAt) : '';
  const stars = renderStars(rating);

  return `
    <div class="review-card">
      <div class="review-header">
        <div class="review-avatar">${initial}</div>
        <div>
          <div class="review-author">${name}</div>
          <div class="rating" style="margin-bottom:2px">${stars}</div>
          ${date ? `<div class="review-date">${date}</div>` : ''}
        </div>
      </div>
      ${rv.comment ? `<p class="review-text">${rv.comment}</p>` : ''}
    </div>`;
}

// ── Star Picker ────────────────────────────────────────
function initStarPicker() {
  const picker = document.getElementById('star-picker');
  if (!picker) return;

  picker.querySelectorAll('span').forEach(star => {
    star.addEventListener('mouseenter', () => highlightStars(parseInt(star.dataset.val)));
    star.addEventListener('mouseleave', () => highlightStars(reviewRating));
    star.addEventListener('click', () => {
      reviewRating = parseInt(star.dataset.val);
      highlightStars(reviewRating);
    });
  });
}

function highlightStars(val) {
  const picker = document.getElementById('star-picker');
  if (!picker) return;
  picker.querySelectorAll('span').forEach(s => {
    s.classList.toggle('filled', parseInt(s.dataset.val) <= val);
  });
}

// ── Review Form ────────────────────────────────────────
function initReviewForm() {
  const formWrap = document.getElementById('review-form-wrap');
  if (!formWrap) return;

  if (isLoggedIn()) {
    formWrap.style.display = 'block';
    const submitBtn = document.getElementById('submit-review-btn');
    const msgEl     = document.getElementById('review-msg');
    const commentEl = document.getElementById('review-comment');

    submitBtn.addEventListener('click', async () => {
      const comment = commentEl.value.trim();
      if (!reviewRating) {
        if (msgEl) { msgEl.style.color = 'var(--danger)'; msgEl.textContent = 'Please select a rating.'; }
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting…';
      if (msgEl) msgEl.textContent = '';

      try {
        await reviewAPI.create({ restaurant: restaurantId, rating: reviewRating, comment });
        if (msgEl) { msgEl.style.color = 'var(--success)'; msgEl.textContent = 'Review submitted!'; }
        commentEl.value = '';
        reviewRating = 0;
        highlightStars(0);
        showToast('Thank you for your review! ⭐', 'success');
        loadReviews(1);
      } catch (err) {
        if (msgEl) { msgEl.style.color = 'var(--danger)'; msgEl.textContent = err.message || 'Could not submit review.'; }
        showToast(err.message || 'Review submission failed', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Review';
      }
    });
  } else {
    // Show login prompt instead
    formWrap.style.display = 'block';
    formWrap.innerHTML = `
      <div class="review-form-card" style="text-align:center;color:var(--gray-500)">
        <p>Please <a href="/frontend/login.html?redirect=${encodeURIComponent(window.location.href)}" style="color:var(--primary);font-weight:600">log in</a> to leave a review.</p>
      </div>`;
  }
}
