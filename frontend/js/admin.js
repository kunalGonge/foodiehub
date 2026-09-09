/**
 * admin.js — FoodieHub Admin Dashboard
 * Handles: auth guard, dashboard stats, restaurants, foods,
 * orders, categories, users — all via real backend APIs.
 */

import { requireAdmin, logout } from './auth.js';
import {
  restaurantAPI, foodAPI, categoryAPI, orderAPI, getUser,
} from './api.js';
import { showToast, formatDate, formatPrice } from './utils.js';
import { mountAdminCharts } from './plugins/charts.js';

// ── Guard: redirect non-admins immediately ────────────────
if (!requireAdmin()) {
  throw new Error('Admin access required');
}

// ── State ─────────────────────────────────────────────────
let allRestaurants = []; // cached for dropdowns

const state = {
  restaurants: { page: 1, pages: 1, data: [], filter: {} },
  foods:       { page: 1, pages: 1, data: [], filter: {} },
  orders:      { page: 1, pages: 1, data: [], filter: {} },
  users:       { page: 1, pages: 1, data: [], filter: {} },
};

// ── DOM refs ──────────────────────────────────────────────
const sidebar        = document.getElementById('adminSidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const hamburgerBtn   = document.getElementById('hamburgerBtn');
const topbarTitle    = document.getElementById('topbarTitle');
const sidebarLogout  = document.getElementById('sidebarLogout');

// modal refs
const globalModal       = document.getElementById('globalModal');
const globalModalDialog = document.getElementById('globalModalDialog');
const globalModalTitle  = document.getElementById('globalModalTitle');
const globalModalBody   = document.getElementById('globalModalBody');
const globalModalFooter = document.getElementById('globalModalFooter');
const globalModalClose  = document.getElementById('globalModalClose');
const globalModalCancel = document.getElementById('globalModalCancel');
const globalModalSubmit = document.getElementById('globalModalSubmit');

// ── Section titles map ────────────────────────────────────
const sectionTitles = {
  'dashboard':    'Dashboard',
  'restaurants':  'Restaurants',
  'menu-items':   'Menu Items',
  'orders':       'Orders',
  'categories':   'Categories',
  'users':        'Users',
};

// ── Expose adminNav globally (used by inline onclick) ─────
window.adminNav = adminNav;

// ─────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────
async function init() {
  // Populate sidebar user info
  const user = getUser();
  if (user) {
    document.getElementById('sidebarUserName').textContent = user.name || user.email || 'Admin';
    document.getElementById('sidebarAvatar').textContent   = (user.name || 'A')[0].toUpperCase();
  }

  // Sidebar nav clicks
  document.querySelectorAll('.sidebar-nav-link[data-section]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminNav(btn.dataset.section);
      // close sidebar on mobile
      closeSidebar();
    });
  });

  // Hamburger
  hamburgerBtn.addEventListener('click', toggleSidebar);
  sidebarOverlay.addEventListener('click', closeSidebar);

  // Logout
  sidebarLogout.addEventListener('click', () => {
    logout();
  });

  // Modal close buttons
  globalModalClose.addEventListener('click', closeModal);
  globalModalCancel.addEventListener('click', closeModal);
  globalModal.addEventListener('click', e => {
    if (e.target === globalModal) closeModal();
  });

  // SECTION: Restaurants
  document.getElementById('addRestaurantBtn').addEventListener('click', () => openRestaurantModal());
  document.getElementById('restaurantStatusFilter').addEventListener('change', e => {
    state.restaurants.filter.isOpen = e.target.value;
    state.restaurants.page = 1;
    loadRestaurants();
  });

  // SECTION: Food Items
  document.getElementById('addFoodBtn').addEventListener('click', () => openFoodModal());
  document.getElementById('foodRestaurantFilter').addEventListener('change', e => {
    state.foods.filter.restaurantId = e.target.value;
    state.foods.page = 1;
    loadFoods();
  });
  document.getElementById('foodVegFilter').addEventListener('change', e => {
    state.foods.filter.isVeg = e.target.value;
    state.foods.page = 1;
    loadFoods();
  });

  // SECTION: Orders
  document.getElementById('orderStatusFilter').addEventListener('change', e => {
    state.orders.filter.status = e.target.value;
    state.orders.page = 1;
    loadOrders();
  });

  // SECTION: Categories
  document.getElementById('addCategoryBtn').addEventListener('click', () => openCategoryModal());

  // SECTION: Users (filter UI only — API may not support server-side)
  document.getElementById('userRoleFilter').addEventListener('change', e => {
    state.users.filter.role = e.target.value;
    state.users.page = 1;
    loadUsers();
  });

  // Load initial section
  await loadDashboard();
  // Preload restaurants list for dropdowns
  loadAllRestaurants();
}

// ─────────────────────────────────────────────────────────
// NAVIGATION
// ─────────────────────────────────────────────────────────
function adminNav(section) {
  // Update active sidebar link
  document.querySelectorAll('.sidebar-nav-link').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.section === section);
  });

  // Show correct section
  document.querySelectorAll('.admin-section').forEach(sec => {
    sec.classList.toggle('active', sec.id === `section-${section}`);
  });

  // Update topbar title
  topbarTitle.textContent = sectionTitles[section] || section;

  // Load data for section (only when navigating to it)
  switch (section) {
    case 'dashboard':   loadDashboard(); break;
    case 'restaurants': loadRestaurants(); break;
    case 'menu-items':  loadFoods(); break;
    case 'orders':      loadOrders(); break;
    case 'categories':  loadCategories(); break;
    case 'users':       loadUsers(); break;
  }
}

// ─────────────────────────────────────────────────────────
// SIDEBAR MOBILE
// ─────────────────────────────────────────────────────────
function toggleSidebar() {
  sidebar.classList.toggle('open');
  sidebarOverlay.classList.toggle('visible');
}

function closeSidebar() {
  sidebar.classList.remove('open');
  sidebarOverlay.classList.remove('visible');
}

// ─────────────────────────────────────────────────────────
// MODAL SYSTEM
// ─────────────────────────────────────────────────────────
/**
 * openModal({ title, bodyHtml, large, onSubmit, submitLabel })
 * onSubmit receives the modal body element; should return true on success.
 */
function openModal({ title, bodyHtml, large = false, onSubmit, submitLabel = 'Save', hideFooter = false }) {
  globalModalTitle.textContent  = title;
  globalModalBody.innerHTML     = bodyHtml;
  globalModalDialog.classList.toggle('modal-lg', large);

  // Footer
  globalModalFooter.style.display = hideFooter ? 'none' : '';
  globalModalSubmit.textContent   = submitLabel;

  // Remove old submit listener
  const newSubmit = globalModalSubmit.cloneNode(true);
  globalModalSubmit.parentNode.replaceChild(newSubmit, globalModalSubmit);

  if (onSubmit && !hideFooter) {
    newSubmit.addEventListener('click', async () => {
      newSubmit.disabled    = true;
      newSubmit.textContent = 'Saving…';
      const result = await onSubmit(globalModalBody);
      if (result) {
        closeModal();
      } else {
        newSubmit.disabled    = false;
        newSubmit.textContent = submitLabel;
      }
    });
  }

  globalModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  globalModal.classList.add('hidden');
  document.body.style.overflow = '';
}

// ─────────────────────────────────────────────────────────
// PAGINATION HELPER
// ─────────────────────────────────────────────────────────
function renderPagination(containerId, st, loadFn) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (st.pages <= 1) { container.innerHTML = ''; return; }

  const { page, pages, total } = st;
  let btns = '';
  btns += `<button class="pag-btn" ${page === 1 ? 'disabled' : ''} data-p="${page - 1}">‹</button>`;
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) {
      btns += `<button class="pag-btn ${i === page ? 'active' : ''}" data-p="${i}">${i}</button>`;
    } else if (Math.abs(i - page) === 2) {
      btns += `<span class="pag-btn" style="pointer-events:none;border:none;background:none">…</span>`;
    }
  }
  btns += `<button class="pag-btn" ${page === pages ? 'disabled' : ''} data-p="${page + 1}">›</button>`;

  container.innerHTML = `
    <span class="pag-info">Page ${page} of ${pages}${total ? ` — ${total} records` : ''}</span>
    <div class="pag-buttons">${btns}</div>
  `;

  container.querySelectorAll('.pag-btn[data-p]').forEach(btn => {
    btn.addEventListener('click', () => {
      st.page = parseInt(btn.dataset.p);
      loadFn();
    });
  });
}

// ─────────────────────────────────────────────────────────
// STATUS BADGE HELPER
// ─────────────────────────────────────────────────────────
function badge(text, cssKey) {
  const key = (cssKey || text || '').toString().toLowerCase().replace(/\s/g, '_');
  return `<span class="status-badge badge-${key}">${text}</span>`;
}

// ─────────────────────────────────────────────────────────
// LOADING ROW HELPER
// ─────────────────────────────────────────────────────────
function loadingRow(cols) {
  return `<tr class="table-loading-row"><td colspan="${cols}" style="text-align:center;padding:2.5rem"><span class="spin"></span></td></tr>`;
}
function emptyRow(cols, msg = 'No records found') {
  return `<tr class="table-empty-row"><td colspan="${cols}">📭 ${msg}</td></tr>`;
}
function errorRow(cols, msg = 'Failed to load data') {
  return `<tr class="table-empty-row"><td colspan="${cols}">⚠️ ${msg}</td></tr>`;
}

// ─────────────────────────────────────────────────────────
// DASHBOARD
// ─────────────────────────────────────────────────────────
async function loadDashboard() {
  // Fire stats in parallel
  try {
    const [restRes, orderRes, deliveredRes] = await Promise.allSettled([
      restaurantAPI.getAll({ limit: 1 }),
      orderAPI.getAll({ limit: 1 }),
      orderAPI.getAll({ status: 'DELIVERED', limit: 500 }),
    ]);

    // Restaurants count
    if (restRes.status === 'fulfilled') {
      const count = restRes.value?.pagination?.total ?? restRes.value?.data?.length ?? '—';
      document.getElementById('statRestaurants').textContent = count;
      const bRest = document.getElementById('badge-restaurants');
      if (bRest && count !== '—') bRest.textContent = count;
    }

    // Orders count
    if (orderRes.status === 'fulfilled') {
      const count = orderRes.value?.pagination?.total ?? orderRes.value?.data?.length ?? '—';
      document.getElementById('statOrders').textContent = count;
      const bOrd = document.getElementById('badge-orders');
      if (bOrd && count !== '—') bOrd.textContent = count;
    }

    // Foods & Categories badges
    foodAPI.getAll({ limit: 1 }).then(r => {
      const count = r?.pagination?.total ?? r?.data?.length;
      const b = document.getElementById('badge-foods');
      if (b && count !== undefined) b.textContent = count;
    }).catch(() => {});

    categoryAPI.getAll().then(r => {
      const count = r?.data?.length;
      const b = document.getElementById('badge-categories');
      if (b && count !== undefined) b.textContent = count;
    }).catch(() => {});

    // Revenue
    if (deliveredRes.status === 'fulfilled') {
      const orders = deliveredRes.value?.data || [];
      const revenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
      document.getElementById('statRevenue').textContent = formatPrice(revenue);
    }
  } catch (e) {
    // ignore — individual stats already handled
  }

  // Users stat — try /auth/users endpoint
  try {
    const res = await fetch('http://localhost:5000/api/auth/users', {
      headers: { Authorization: `Bearer ${localStorage.getItem('fh_token')}` },
    });
    const json = await res.json().catch(() => ({}));
    const count = json?.pagination?.total ?? json?.data?.length ?? '—';
    document.getElementById('statUsers').textContent = count;
  } catch {
    document.getElementById('statUsers').textContent = '—';
  }

  // Mount Analytics & Intelligence Charts Plugin
  const chartsContainer = document.getElementById('adminChartsContainer');
  if (chartsContainer) {
    try {
      const allOrdersRes = await orderAPI.getAll({ limit: 100 }).catch(() => ({ data: [] }));
      const allOrders = allOrdersRes?.data || [];
      mountAdminCharts(chartsContainer, { orders: allOrders });
    } catch (err) {
      console.warn('Could not mount analytics charts:', err);
    }
  }

  // Recent orders table
  await loadRecentOrders();
}

async function loadRecentOrders() {
  const tbody = document.getElementById('recentOrdersTbody');
  tbody.innerHTML = loadingRow(6);
  try {
    const res = await orderAPI.getAll({ limit: 10, page: 1 });
    const orders = res?.data || [];
    if (!orders.length) { tbody.innerHTML = emptyRow(6, 'No orders yet'); return; }

    tbody.innerHTML = orders.map(o => `
      <tr>
        <td class="cell-id">#${(o._id || o.id || '').toString().slice(-8)}</td>
        <td><strong>${o.user?.name || o.userName || '—'}</strong></td>
        <td>${o.restaurant?.name || o.restaurantName || '—'}</td>
        <td><strong>${formatPrice(o.totalAmount || 0)}</strong></td>
        <td>${badge(o.status, o.status?.toLowerCase())}</td>
        <td>${o.createdAt ? formatDate(o.createdAt) : '—'}</td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = errorRow(6, err.message);
  }
}

// ─────────────────────────────────────────────────────────
// ALL RESTAURANTS (for dropdowns)
// ─────────────────────────────────────────────────────────
async function loadAllRestaurants() {
  try {
    const res = await restaurantAPI.getAll({ limit: 500 });
    allRestaurants = res?.data || [];
    // Populate food restaurant filter
    const sel = document.getElementById('foodRestaurantFilter');
    allRestaurants.forEach(r => {
      const opt = document.createElement('option');
      opt.value       = r._id || r.id;
      opt.textContent = r.name;
      sel.appendChild(opt);
    });
  } catch {
    // non-critical
  }
}

// ─────────────────────────────────────────────────────────
// RESTAURANTS SECTION
// ─────────────────────────────────────────────────────────
async function loadRestaurants() {
  const tbody = document.getElementById('restaurantsTbody');
  tbody.innerHTML = loadingRow(7);

  const params = { page: state.restaurants.page, limit: 10 };
  if (state.restaurants.filter.isOpen !== undefined && state.restaurants.filter.isOpen !== '')
    params.isOpen = state.restaurants.filter.isOpen;

  try {
    const res = await restaurantAPI.getAll(params);
    const data = res?.data || [];
    state.restaurants.pages = res?.pagination?.pages || 1;
    state.restaurants.total = res?.pagination?.total;
    state.restaurants.data  = data;

    if (!data.length) { tbody.innerHTML = emptyRow(7); renderPagination('restaurantsPag', state.restaurants, loadRestaurants); return; }

    tbody.innerHTML = data.map(r => `
      <tr>
        <td>
          <div class="cell-name-wrap">
            <div class="table-thumb">${r.logo ? `<img src="${r.logo}" alt="${r.name}" onerror="this.parentElement.textContent='🏪'">` : '🏪'}</div>
            <div>
              <strong>${escHtml(r.name)}</strong>
              <div style="font-size:0.75rem;color:var(--gray-500)">${escHtml(r.phone || '')}</div>
            </div>
          </div>
        </td>
        <td>${escHtml(r.address?.city || r.city || '—')}</td>
        <td>${escHtml(r.cuisineType || r.cuisine || '—')}</td>
        <td>⭐ ${r.rating?.toFixed(1) || '—'}</td>
        <td>${badge(r.isOpen ? 'Open' : 'Closed', r.isOpen ? 'open' : 'closed')}</td>
        <td>${badge(r.isFeatured ? 'Yes' : 'No', r.isFeatured ? 'active' : 'inactive')}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-warning btn-sm btn-icon" title="Edit" data-edit-rest="${r._id || r.id}">✏️</button>
            <button class="btn btn-danger  btn-sm btn-icon" title="Delete" data-del-rest="${r._id || r.id}" data-name="${escHtml(r.name)}">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');

    // Bind edit/delete
    tbody.querySelectorAll('[data-edit-rest]').forEach(btn =>
      btn.addEventListener('click', () => openRestaurantModal(data.find(r => (r._id || r.id) === btn.dataset.editRest)))
    );
    tbody.querySelectorAll('[data-del-rest]').forEach(btn =>
      btn.addEventListener('click', () => confirmDeleteRestaurant(btn.dataset.delRest, btn.dataset.name))
    );

    renderPagination('restaurantsPag', state.restaurants, loadRestaurants);
  } catch (err) {
    tbody.innerHTML = errorRow(7, err.message);
  }
}

function openRestaurantModal(restaurant = null) {
  const isEdit = !!restaurant;
  const r      = restaurant || {};

  openModal({
    title: isEdit ? '✏️ Edit Restaurant' : '🏪 Add Restaurant',
    large: true,
    submitLabel: isEdit ? 'Update' : 'Create',
    bodyHtml: `
      <div class="form-grid">
        <div class="form-group full-width">
          <label>Restaurant Name <span class="req">*</span></label>
          <input id="rf_name" class="form-control" value="${escHtml(r.name || '')}" placeholder="e.g. Spice Garden" />
        </div>
        <div class="form-group full-width">
          <label>Description</label>
          <textarea id="rf_desc" class="form-control" placeholder="Short description…">${escHtml(r.description || '')}</textarea>
        </div>
        <div class="form-group">
          <label>Cuisine Type <span class="req">*</span></label>
          <input id="rf_cuisine" class="form-control" value="${escHtml(r.cuisineType || r.cuisine || '')}" placeholder="Indian, Chinese…" />
        </div>
        <div class="form-group">
          <label>Phone</label>
          <input id="rf_phone" class="form-control" value="${escHtml(r.phone || '')}" placeholder="+91 9999 000000" />
        </div>
        <div class="form-group">
          <label>City <span class="req">*</span></label>
          <input id="rf_city" class="form-control" value="${escHtml(r.address?.city || r.city || '')}" placeholder="Mumbai" />
        </div>
        <div class="form-group">
          <label>Street / Area</label>
          <input id="rf_street" class="form-control" value="${escHtml(r.address?.street || r.street || '')}" placeholder="123 Main St, Bandra" />
        </div>
        <div class="form-group">
          <label>Delivery Fee (₹)</label>
          <input id="rf_fee" class="form-control" type="number" min="0" value="${r.deliveryFee ?? ''}" placeholder="40" />
        </div>
        <div class="form-group">
          <label>Delivery Time (min)</label>
          <input id="rf_time" class="form-control" type="number" min="0" value="${r.deliveryTime ?? ''}" placeholder="30" />
        </div>
        <div class="form-group full-width">
          <label>Logo URL</label>
          <input id="rf_logo" class="form-control" value="${escHtml(r.logo || '')}" placeholder="https://…" />
        </div>
        <div class="form-group full-width">
          <label>Cover Image URL</label>
          <input id="rf_cover" class="form-control" value="${escHtml(r.coverImage || '')}" placeholder="https://…" />
        </div>
        <div class="form-group full-width" style="gap:0">
          <div class="toggle-group">
            <span class="toggle-label">Currently Open</span>
            <label class="toggle-switch"><input type="checkbox" id="rf_isOpen" ${r.isOpen ? 'checked' : ''}><span class="toggle-slider"></span></label>
          </div>
          <div class="toggle-group">
            <span class="toggle-label">Featured Restaurant</span>
            <label class="toggle-switch"><input type="checkbox" id="rf_featured" ${r.isFeatured ? 'checked' : ''}><span class="toggle-slider"></span></label>
          </div>
        </div>
      </div>
    `,
    onSubmit: async (body) => {
      const name     = body.querySelector('#rf_name').value.trim();
      const cuisine  = body.querySelector('#rf_cuisine').value.trim();
      const city     = body.querySelector('#rf_city').value.trim();
      if (!name || !cuisine || !city) { showToast('Name, Cuisine, and City are required', 'warning'); return false; }

      const payload = {
        name,
        description:  body.querySelector('#rf_desc').value.trim(),
        cuisineType:  cuisine,
        phone:        body.querySelector('#rf_phone').value.trim(),
        deliveryFee:  Number(body.querySelector('#rf_fee').value)  || 0,
        deliveryTime: Number(body.querySelector('#rf_time').value) || 30,
        logo:         body.querySelector('#rf_logo').value.trim(),
        coverImage:   body.querySelector('#rf_cover').value.trim(),
        isOpen:       body.querySelector('#rf_isOpen').checked,
        isFeatured:   body.querySelector('#rf_featured').checked,
        address: {
          city:   city,
          street: body.querySelector('#rf_street').value.trim(),
        },
      };

      try {
        if (isEdit) {
          await restaurantAPI.update(r._id || r.id, payload);
          showToast('Restaurant updated!', 'success');
        } else {
          await restaurantAPI.create(payload);
          showToast('Restaurant created!', 'success');
        }
        loadRestaurants();
        loadAllRestaurantsRefresh();
        return true;
      } catch (err) {
        showToast(err.message || 'Failed to save restaurant', 'error');
        return false;
      }
    },
  });
}

function confirmDeleteRestaurant(id, name) {
  openModal({
    title: '🗑️ Delete Restaurant',
    bodyHtml: `
      <div style="text-align:center;padding:1rem 0">
        <div style="font-size:2.5rem;margin-bottom:0.75rem">⚠️</div>
        <p style="color:var(--gray-600);margin-bottom:0.25rem">Are you sure you want to delete</p>
        <strong style="font-size:1rem">${escHtml(name)}</strong>
        <p style="color:var(--danger);font-size:0.8rem;margin-top:0.75rem">This action cannot be undone.</p>
      </div>
    `,
    submitLabel: 'Delete',
    onSubmit: async () => {
      try {
        await restaurantAPI.delete(id);
        showToast('Restaurant deleted', 'success');
        loadRestaurants();
        return true;
      } catch (err) {
        showToast(err.message || 'Delete failed', 'error');
        return false;
      }
    },
  });
  // Make submit button red
  setTimeout(() => {
    const sub = globalModal.querySelector('#globalModalSubmit') || document.getElementById('globalModalSubmit');
    if (sub) { sub.className = 'btn btn-danger'; }
  }, 50);
}

async function loadAllRestaurantsRefresh() {
  try {
    const res = await restaurantAPI.getAll({ limit: 500 });
    allRestaurants = res?.data || [];
  } catch { /* ignore */ }
}

// ─────────────────────────────────────────────────────────
// MENU ITEMS SECTION
// ─────────────────────────────────────────────────────────
async function loadFoods() {
  const tbody = document.getElementById('foodsTbody');
  tbody.innerHTML = loadingRow(7);

  const params = { page: state.foods.page, limit: 10 };
  if (state.foods.filter.restaurantId) params.restaurant = state.foods.filter.restaurantId;
  if (state.foods.filter.isVeg !== undefined && state.foods.filter.isVeg !== '') params.isVeg = state.foods.filter.isVeg;

  try {
    const res  = await foodAPI.getAll(params);
    const data = res?.data || [];
    state.foods.pages = res?.pagination?.pages || 1;
    state.foods.total = res?.pagination?.total;
    state.foods.data  = data;

    if (!data.length) { tbody.innerHTML = emptyRow(7); renderPagination('foodsPag', state.foods, loadFoods); return; }

    tbody.innerHTML = data.map(f => `
      <tr>
        <td>
          <div class="cell-name-wrap">
            <div class="table-thumb">${f.image ? `<img src="${f.image}" alt="${escHtml(f.name)}" onerror="this.parentElement.textContent='🍽️'">` : '🍽️'}</div>
            <div>
              <strong>${escHtml(f.name)}</strong>
              ${f.isSpicy ? '<span style="font-size:.7rem">🌶️ Spicy</span>' : ''}
            </div>
          </div>
        </td>
        <td>${escHtml(f.restaurant?.name || '—')}</td>
        <td>
          <strong>${formatPrice(f.price)}</strong>
          ${f.discountedPrice && f.discountedPrice < f.price
            ? `<br><span style="font-size:.75rem;color:var(--success)">${formatPrice(f.discountedPrice)}</span>`
            : ''}
        </td>
        <td>${badge(f.isVeg ? 'Veg' : 'Non-Veg', f.isVeg ? 'veg' : 'nonveg')}</td>
        <td>${badge(f.isAvailable ? 'Yes' : 'No', f.isAvailable ? 'active' : 'inactive')}</td>
        <td>${badge(f.isFeatured ? 'Yes' : 'No', f.isFeatured ? 'active' : 'inactive')}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-warning btn-sm btn-icon" title="Edit" data-edit-food="${f._id || f.id}">✏️</button>
            <button class="btn btn-danger  btn-sm btn-icon" title="Delete" data-del-food="${f._id || f.id}" data-name="${escHtml(f.name)}">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-edit-food]').forEach(btn =>
      btn.addEventListener('click', () => openFoodModal(data.find(f => (f._id || f.id) === btn.dataset.editFood)))
    );
    tbody.querySelectorAll('[data-del-food]').forEach(btn =>
      btn.addEventListener('click', () => confirmDeleteFood(btn.dataset.delFood, btn.dataset.name))
    );

    renderPagination('foodsPag', state.foods, loadFoods);
  } catch (err) {
    tbody.innerHTML = errorRow(7, err.message);
  }
}

function openFoodModal(food = null) {
  const isEdit = !!food;
  const f      = food || {};

  const restOptions = allRestaurants.map(r =>
    `<option value="${r._id || r.id}" ${(f.restaurant?._id || f.restaurant?.id || f.restaurant) === (r._id || r.id) ? 'selected' : ''}>${escHtml(r.name)}</option>`
  ).join('');

  openModal({
    title: isEdit ? '✏️ Edit Food Item' : '🍽️ Add Food Item',
    large: true,
    submitLabel: isEdit ? 'Update' : 'Create',
    bodyHtml: `
      <div class="form-grid">
        <div class="form-group full-width">
          <label>Item Name <span class="req">*</span></label>
          <input id="ff_name" class="form-control" value="${escHtml(f.name || '')}" placeholder="e.g. Paneer Tikka" />
        </div>
        <div class="form-group full-width">
          <label>Description</label>
          <textarea id="ff_desc" class="form-control">${escHtml(f.description || '')}</textarea>
        </div>
        <div class="form-group">
          <label>Price (₹) <span class="req">*</span></label>
          <input id="ff_price" class="form-control" type="number" min="0" step="0.01" value="${f.price ?? ''}" />
        </div>
        <div class="form-group">
          <label>Discounted Price (₹)</label>
          <input id="ff_disc" class="form-control" type="number" min="0" step="0.01" value="${f.discountedPrice ?? ''}" />
        </div>
        <div class="form-group full-width">
          <label>Restaurant <span class="req">*</span></label>
          <select id="ff_restaurant" class="form-control">
            <option value="">— Select Restaurant —</option>
            ${restOptions}
          </select>
        </div>
        <div class="form-group full-width">
          <label>Image URL</label>
          <input id="ff_image" class="form-control" value="${escHtml(f.image || '')}" placeholder="https://…" />
        </div>
        <div class="form-group full-width" style="gap:0">
          <div class="toggle-group">
            <span class="toggle-label">Vegetarian</span>
            <label class="toggle-switch"><input type="checkbox" id="ff_veg" ${f.isVeg ? 'checked' : ''}><span class="toggle-slider"></span></label>
          </div>
          <div class="toggle-group">
            <span class="toggle-label">Spicy</span>
            <label class="toggle-switch"><input type="checkbox" id="ff_spicy" ${f.isSpicy ? 'checked' : ''}><span class="toggle-slider"></span></label>
          </div>
          <div class="toggle-group">
            <span class="toggle-label">Available</span>
            <label class="toggle-switch"><input type="checkbox" id="ff_avail" ${f.isAvailable !== false ? 'checked' : ''}><span class="toggle-slider"></span></label>
          </div>
          <div class="toggle-group">
            <span class="toggle-label">Featured</span>
            <label class="toggle-switch"><input type="checkbox" id="ff_feat" ${f.isFeatured ? 'checked' : ''}><span class="toggle-slider"></span></label>
          </div>
        </div>
      </div>
    `,
    onSubmit: async (body) => {
      const name       = body.querySelector('#ff_name').value.trim();
      const price      = Number(body.querySelector('#ff_price').value);
      const restaurant = body.querySelector('#ff_restaurant').value;
      if (!name || !price || !restaurant) { showToast('Name, Price, and Restaurant are required', 'warning'); return false; }

      const disc = Number(body.querySelector('#ff_disc').value) || undefined;
      const payload = {
        name,
        description:      body.querySelector('#ff_desc').value.trim(),
        price,
        discountedPrice:  disc,
        restaurant,
        image:            body.querySelector('#ff_image').value.trim(),
        isVeg:            body.querySelector('#ff_veg').checked,
        isSpicy:          body.querySelector('#ff_spicy').checked,
        isAvailable:      body.querySelector('#ff_avail').checked,
        isFeatured:       body.querySelector('#ff_feat').checked,
      };

      try {
        if (isEdit) {
          await foodAPI.update(f._id || f.id, payload);
          showToast('Food item updated!', 'success');
        } else {
          await foodAPI.create(payload);
          showToast('Food item created!', 'success');
        }
        loadFoods();
        return true;
      } catch (err) {
        showToast(err.message || 'Failed to save food item', 'error');
        return false;
      }
    },
  });
}

function confirmDeleteFood(id, name) {
  openModal({
    title: '🗑️ Delete Food Item',
    submitLabel: 'Delete',
    bodyHtml: `
      <div style="text-align:center;padding:1rem 0">
        <div style="font-size:2.5rem;margin-bottom:0.75rem">⚠️</div>
        <p style="color:var(--gray-600);margin-bottom:0.25rem">Delete food item:</p>
        <strong>${escHtml(name)}</strong>
        <p style="color:var(--danger);font-size:0.8rem;margin-top:0.75rem">This cannot be undone.</p>
      </div>
    `,
    onSubmit: async () => {
      try {
        await foodAPI.delete(id);
        showToast('Food item deleted', 'success');
        loadFoods();
        return true;
      } catch (err) {
        showToast(err.message || 'Delete failed', 'error');
        return false;
      }
    },
  });
  setTimeout(() => {
    const sub = document.getElementById('globalModalSubmit');
    if (sub) sub.className = 'btn btn-danger';
  }, 50);
}

// ─────────────────────────────────────────────────────────
// ORDERS SECTION
// ─────────────────────────────────────────────────────────
async function loadOrders() {
  const tbody = document.getElementById('ordersTbody');
  tbody.innerHTML = loadingRow(7);

  const params = { page: state.orders.page, limit: 15 };
  if (state.orders.filter.status) params.status = state.orders.filter.status;

  try {
    const res  = await orderAPI.getAll(params);
    const data = res?.data || [];
    state.orders.pages = res?.pagination?.pages || 1;
    state.orders.total = res?.pagination?.total;
    state.orders.data  = data;

    if (!data.length) { tbody.innerHTML = emptyRow(7, 'No orders found'); renderPagination('ordersPag', state.orders, loadOrders); return; }

    tbody.innerHTML = data.map(o => {
      const status = (o.status || '').toLowerCase();
      return `
        <tr>
          <td class="cell-id">#${(o._id || o.id || '').toString().slice(-8)}</td>
          <td><strong>${escHtml(o.user?.name || o.userName || '—')}</strong><br>
            <span style="font-size:.75rem;color:var(--gray-500)">${escHtml(o.user?.email || '')}</span>
          </td>
          <td>${escHtml(o.restaurant?.name || o.restaurantName || '—')}</td>
          <td><strong>${formatPrice(o.totalAmount || 0)}</strong></td>
          <td>${badge(o.status, status)}</td>
          <td style="white-space:nowrap">${o.createdAt ? formatDate(o.createdAt) : '—'}</td>
          <td>
            <button class="btn btn-warning btn-sm" data-update-order="${o._id || o.id}" data-current="${o.status}">Update Status</button>
          </td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-update-order]').forEach(btn =>
      btn.addEventListener('click', () => openUpdateOrderStatus(btn.dataset.updateOrder, btn.dataset.current))
    );

    renderPagination('ordersPag', state.orders, loadOrders);
  } catch (err) {
    tbody.innerHTML = errorRow(7, err.message);
  }
}

function openUpdateOrderStatus(orderId, currentStatus) {
  const statuses = ['PLACED','CONFIRMED','PREPARING','OUT_FOR_DELIVERY','DELIVERED','CANCELLED'];
  openModal({
    title: '📦 Update Order Status',
    submitLabel: 'Update',
    bodyHtml: `
      <div class="form-group" style="margin-bottom:1rem">
        <label>New Status <span class="req">*</span></label>
        <select id="os_status" class="form-control">
          ${statuses.map(s => `<option value="${s}" ${s === currentStatus ? 'selected' : ''}>${s.replace(/_/g,' ')}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Note (optional)</label>
        <input id="os_note" class="form-control" placeholder="e.g. Driver on the way…" />
      </div>
    `,
    onSubmit: async (body) => {
      const status = body.querySelector('#os_status').value;
      const note   = body.querySelector('#os_note').value.trim();
      try {
        await orderAPI.updateStatus(orderId, status, note);
        showToast('Order status updated!', 'success');
        loadOrders();
        return true;
      } catch (err) {
        showToast(err.message || 'Update failed', 'error');
        return false;
      }
    },
  });
}

// ─────────────────────────────────────────────────────────
// CATEGORIES SECTION
// ─────────────────────────────────────────────────────────
async function loadCategories() {
  const tbody = document.getElementById('categoriesTbody');
  tbody.innerHTML = loadingRow(5);
  try {
    const res  = await categoryAPI.getAll();
    const data = res?.data || (Array.isArray(res) ? res : []);

    if (!data.length) { tbody.innerHTML = emptyRow(5, 'No categories yet'); return; }

    tbody.innerHTML = data.map(c => `
      <tr>
        <td style="font-size:1.5rem">${escHtml(c.icon || '📦')}</td>
        <td><strong>${escHtml(c.name)}</strong></td>
        <td><code style="font-size:0.75rem;background:var(--gray-100);padding:2px 6px;border-radius:4px">${escHtml(c.slug || '')}</code></td>
        <td>${badge(c.isActive !== false ? 'Active' : 'Inactive', c.isActive !== false ? 'active' : 'inactive')}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-warning btn-sm btn-icon" title="Edit" data-edit-cat="${c._id || c.id}">✏️</button>
            <button class="btn btn-danger  btn-sm btn-icon" title="Delete" data-del-cat="${c._id || c.id}" data-name="${escHtml(c.name)}">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-edit-cat]').forEach(btn =>
      btn.addEventListener('click', () => openCategoryModal(data.find(c => (c._id || c.id) === btn.dataset.editCat)))
    );
    tbody.querySelectorAll('[data-del-cat]').forEach(btn =>
      btn.addEventListener('click', () => confirmDeleteCategory(btn.dataset.delCat, btn.dataset.name))
    );
  } catch (err) {
    tbody.innerHTML = errorRow(5, err.message);
  }
}

function openCategoryModal(category = null) {
  const isEdit = !!category;
  const c      = category || {};

  openModal({
    title: isEdit ? '✏️ Edit Category' : '🏷️ Add Category',
    submitLabel: isEdit ? 'Update' : 'Create',
    bodyHtml: `
      <div class="form-grid">
        <div class="form-group full-width">
          <label>Category Name <span class="req">*</span></label>
          <input id="cf_name" class="form-control" value="${escHtml(c.name || '')}" placeholder="e.g. Biryani" />
        </div>
        <div class="form-group full-width">
          <label>Icon (emoji) <span class="req">*</span></label>
          <input id="cf_icon" class="form-control" value="${escHtml(c.icon || '')}" placeholder="🍚" maxlength="4" style="font-size:1.5rem" />
        </div>
        <div class="form-group full-width">
          <label>Slug</label>
          <input id="cf_slug" class="form-control" value="${escHtml(c.slug || '')}" placeholder="biryani (auto-generated if blank)" />
        </div>
        <div class="form-group full-width" style="gap:0">
          <div class="toggle-group">
            <span class="toggle-label">Active</span>
            <label class="toggle-switch"><input type="checkbox" id="cf_active" ${c.isActive !== false ? 'checked' : ''}><span class="toggle-slider"></span></label>
          </div>
        </div>
      </div>
    `,
    onSubmit: async (body) => {
      const name = body.querySelector('#cf_name').value.trim();
      const icon = body.querySelector('#cf_icon').value.trim();
      if (!name || !icon) { showToast('Name and Icon are required', 'warning'); return false; }

      const slugRaw = body.querySelector('#cf_slug').value.trim();
      const slug    = slugRaw || name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const payload = {
        name,
        icon,
        slug,
        isActive: body.querySelector('#cf_active').checked,
      };

      try {
        if (isEdit) {
          await categoryAPI.update(c._id || c.id, payload);
          showToast('Category updated!', 'success');
        } else {
          await categoryAPI.create(payload);
          showToast('Category created!', 'success');
        }
        loadCategories();
        return true;
      } catch (err) {
        showToast(err.message || 'Failed to save category', 'error');
        return false;
      }
    },
  });
}

function confirmDeleteCategory(id, name) {
  openModal({
    title: '🗑️ Delete Category',
    submitLabel: 'Delete',
    bodyHtml: `
      <div style="text-align:center;padding:1rem 0">
        <div style="font-size:2.5rem;margin-bottom:0.75rem">⚠️</div>
        <p>Delete category: <strong>${escHtml(name)}</strong>?</p>
      </div>
    `,
    onSubmit: async () => {
      try {
        await categoryAPI.delete(id);
        showToast('Category deleted', 'success');
        loadCategories();
        return true;
      } catch (err) {
        showToast(err.message || 'Delete failed', 'error');
        return false;
      }
    },
  });
  setTimeout(() => {
    const sub = document.getElementById('globalModalSubmit');
    if (sub) sub.className = 'btn btn-danger';
  }, 50);
}

// ─────────────────────────────────────────────────────────
// USERS SECTION
// ─────────────────────────────────────────────────────────
async function loadUsers() {
  const tbody = document.getElementById('usersTbody');
  tbody.innerHTML = loadingRow(4);

  const params = { page: state.users.page, limit: 20 };
  if (state.users.filter.role) params.role = state.users.filter.role;

  try {
    // Try admin users endpoint
    const res = await fetch(
      `http://localhost:5000/api/auth/users?${new URLSearchParams(params)}`,
      { headers: { Authorization: `Bearer ${localStorage.getItem('fh_token')}` } }
    );
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      tbody.innerHTML = errorRow(4, json.message || 'Not authorized to view users');
      return;
    }

    const data = json?.data || (Array.isArray(json) ? json : []);
    state.users.pages = json?.pagination?.pages || 1;
    state.users.total = json?.pagination?.total;

    if (!data.length) { tbody.innerHTML = emptyRow(4, 'No users found'); renderPagination('usersPag', state.users, loadUsers); return; }

    tbody.innerHTML = data.map(u => `
      <tr>
        <td>
          <div class="cell-name-wrap">
            <div class="table-thumb" style="background:var(--primary);color:#fff;font-weight:700;font-size:.9rem">
              ${(u.name || u.email || 'U')[0].toUpperCase()}
            </div>
            <strong>${escHtml(u.name || '—')}</strong>
          </div>
        </td>
        <td>${escHtml(u.email || '—')}</td>
        <td>${badge(u.role || 'user', u.role || 'user')}</td>
        <td style="white-space:nowrap">${u.createdAt ? formatDate(u.createdAt) : '—'}</td>
      </tr>
    `).join('');

    renderPagination('usersPag', state.users, loadUsers);
  } catch (err) {
    tbody.innerHTML = errorRow(4, err.message);
  }
}

// ─────────────────────────────────────────────────────────
// UTILITY: HTML escape
// ─────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─────────────────────────────────────────────────────────
// BOOT
// ─────────────────────────────────────────────────────────
init();
