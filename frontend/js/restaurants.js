/**
 * restaurants.js — Logic for restaurants.html
 * Loads all restaurants with filtering, sorting, and pagination.
 */

import { categoryAPI, restaurantAPI } from './api.js';
import { updateNavAuth } from './auth.js';
import {
  showToast, skeletonCards, showError, showEmpty,
  renderStars, formatPrice, updateCartBadge,
  initScrollTop, initHamburger, initSoundToggle, debounce, buildPagination
} from './utils.js';
import { initAIConcierge } from './ai-concierge.js';
import { sound } from './plugins/sound.js';
import { initParticleMesh } from './plugins/particles.js';

// ── State ──────────────────────────────────────────────
const state = {
  page: 1,
  limit: 12,
  search: '',
  category: '',
  sort: '',
  openNow: false,
  totalResults: 0,
};

const PLACEHOLDER = 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&h=250&fit=crop';

// ── Init ───────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateNavAuth();
  initHamburger();
  initScrollTop();
  initSoundToggle();
  updateCartBadge();
  initAIConcierge();
  initParticleMesh('.page-header');

  // Read URL params on load
  const params = new URLSearchParams(window.location.search);
  if (params.get('search'))   { state.search   = params.get('search');   }
  if (params.get('category')) { state.category  = params.get('category'); }
  if (params.get('sort'))     { state.sort      = params.get('sort');     }
  if (params.get('page'))     { state.page      = parseInt(params.get('page')) || 1; }

  // Pre-fill search input
  const searchInput = document.getElementById('search-input');
  if (state.search) searchInput.value = state.search;

  // Pre-fill sort select
  const sortSelect = document.getElementById('sort-select');
  if (state.sort) sortSelect.value = state.sort;

  // Bind controls
  searchInput.addEventListener('input', debounce(() => {
    state.search = searchInput.value.trim();
    state.page = 1;
    fetchRestaurants();
  }, 450));

  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    state.page = 1;
    fetchRestaurants();
  });

  document.getElementById('open-now-toggle').addEventListener('change', (e) => {
    state.openNow = e.target.checked;
    state.page = 1;
    fetchRestaurants();
  });

  // Load categories then restaurants
  loadCategories().then(() => fetchRestaurants());
});

// ── Load categories as filter chips ───────────────────
async function loadCategories() {
  const chipsContainer = document.getElementById('category-chips');
  if (!chipsContainer) return;

  try {
    const res = await categoryAPI.getAll();
    const categories = res.data || res.categories || [];

    const allChip = `
      <button class="filter-chip ${!state.category ? 'active' : ''}"
              data-cat="" aria-pressed="${!state.category}">All</button>`;

    const chips = categories.map(cat => `
      <button class="filter-chip ${state.category === cat._id ? 'active' : ''}"
              data-cat="${cat._id}" aria-pressed="${state.category === cat._id}">
        ${cat.icon || ''} ${cat.name}
      </button>`).join('');

    chipsContainer.innerHTML = allChip + chips;

    chipsContainer.querySelectorAll('.filter-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.playClick();
        const catId = btn.dataset.cat;
        // Toggle: clicking active chip removes filter
        state.category = (state.category === catId && catId !== '') ? '' : catId;
        state.page = 1;

        chipsContainer.querySelectorAll('.filter-chip').forEach(b => {
          const isActive = b.dataset.cat === state.category;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-pressed', isActive);
        });

        fetchRestaurants();
      });
    });
  } catch (err) {
    console.error('Categories load error:', err);
    chipsContainer.innerHTML = '';
  }
}

// ── Fetch and render restaurants ───────────────────────
async function fetchRestaurants() {
  const grid = document.getElementById('restaurants-grid');
  const countEl = document.getElementById('results-count');
  const paginationEl = document.getElementById('pagination-container');

  skeletonCards(grid, state.limit, '180px');
  if (countEl) countEl.textContent = 'Loading…';
  if (paginationEl) paginationEl.innerHTML = '';

  // Build query params
  const query = {
    page: state.page,
    limit: state.limit,
  };
  if (state.search)   query.search   = state.search;
  if (state.category) query.category = state.category;
  if (state.sort)     query.sort     = state.sort;
  if (state.openNow)  query.isOpen   = 'true';

  // Update URL without reload
  const urlParams = new URLSearchParams();
  if (state.search)   urlParams.set('search',   state.search);
  if (state.category) urlParams.set('category', state.category);
  if (state.sort)     urlParams.set('sort',     state.sort);
  if (state.page > 1) urlParams.set('page',     state.page);
  const newUrl = `${window.location.pathname}${urlParams.toString() ? '?' + urlParams : ''}`;
  window.history.replaceState({}, '', newUrl);

  try {
    const res = await restaurantAPI.getAll(query);
    const restaurants = res.data || res.restaurants || [];
    const pagination = res.pagination || { page: 1, pages: 1, total: restaurants.length };

    state.totalResults = pagination.total || restaurants.length;

    if (countEl) {
      const start = (state.page - 1) * state.limit + 1;
      const end   = Math.min(state.page * state.limit, state.totalResults);
      countEl.textContent = state.totalResults
        ? `Showing ${start}–${end} of ${state.totalResults} restaurant${state.totalResults !== 1 ? 's' : ''}`
        : 'No restaurants found';
    }

    if (!restaurants.length) {
      showEmpty(
        grid, '🏪', 'No Restaurants Found',
        state.search || state.category
          ? 'Try adjusting your filters or searching something else.'
          : 'No restaurants available right now.',
        `<a href="/frontend/restaurants.html" class="btn btn-primary mt-4">Clear Filters</a>`
      );
      return;
    }

    grid.innerHTML = restaurants.map(r => restaurantCard(r)).join('');

    buildPagination(paginationEl, pagination, (p) => {
      state.page = p;
      fetchRestaurants();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

  } catch (err) {
    console.error('Restaurants fetch error:', err);
    showError(grid, 'Failed to load restaurants. Please try again.');
    if (countEl) countEl.textContent = '';
  }
}

// ── Restaurant Card ────────────────────────────────────
function restaurantCard(r) {
  const img = r.image || PLACEHOLDER;
  const rating = r.averageRating ?? r.rating ?? 0;
  const stars = renderStars(rating);
  const isOpen = r.isOpen !== false;
  const cuisines = Array.isArray(r.cuisineType)
    ? r.cuisineType.join(', ')
    : (r.cuisineType || 'Multi-cuisine');
  const deliveryTime = r.deliveryTime || '30–40';
  const deliveryFee = r.deliveryFee != null
    ? (r.deliveryFee === 0 ? 'Free delivery' : formatPrice(r.deliveryFee) + ' delivery')
    : 'Free delivery';
  const totalReviews = r.totalReviews ?? r.numReviews ?? 0;

  return `
    <div class="card restaurant-card"
         role="button" tabindex="0"
         onclick="window.location.href='/frontend/restaurant-details.html?id=${r._id}'"
         onkeydown="if(event.key==='Enter')window.location.href='/frontend/restaurant-details.html?id=${r._id}'"
         aria-label="${r.name} — ${cuisines}, ${isOpen ? 'Open' : 'Closed'}">
      <div style="position:relative">
        <img class="card-img" src="${img}" alt="${r.name}" loading="lazy"
             onerror="this.src='${PLACEHOLDER}'" />
        <span class="status-badge ${isOpen ? 'status-CONFIRMED' : 'status-CANCELLED'}"
              style="position:absolute;top:10px;right:10px">
          ${isOpen ? '● Open' : '● Closed'}
        </span>
      </div>
      <div class="card-body">
        <div class="restaurant-name">${r.name}</div>
        <div class="restaurant-tags">${cuisines}</div>
        <div class="restaurant-meta">
          <span class="rating">
            ${stars}
            <span class="rating-value">${Number(rating).toFixed(1)}</span>
            ${totalReviews ? `<span class="rating-count">(${totalReviews})</span>` : ''}
          </span>
        </div>
        <div class="restaurant-meta" style="margin-top:6px">
          <span>⏱ ${deliveryTime} min</span>
          <span>🚚 ${deliveryFee}</span>
        </div>
      </div>
    </div>`;
}
