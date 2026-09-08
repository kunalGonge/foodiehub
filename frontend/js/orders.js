/**
 * orders.js — My Orders page logic for FoodieHub
 * Lists user orders with status badges, pagination, and link to details.
 */
import { orderAPI } from './api.js';
import { updateNavAuth, requireAuth } from './auth.js';
import { showToast, formatPrice, formatDate, updateCartBadge, showSpinner, showEmpty, showError, buildPagination, initHamburger, initScrollTop } from './utils.js';
import { initAIConcierge } from './ai-concierge.js';

// ── Init ───────────────────────────────────────────────────
updateNavAuth();
initHamburger();
initScrollTop();
updateCartBadge();
initAIConcierge();

if (!requireAuth()) throw new Error('Not authenticated');

const contentEl    = document.getElementById('orders-content');
const paginationEl = document.getElementById('pagination-container');

let currentPage = 1;

// ── Status config ──────────────────────────────────────────
const STATUS_META = {
  PLACED:            { label: 'Placed',            icon: '🔵' },
  CONFIRMED:         { label: 'Confirmed',          icon: '✅' },
  PREPARING:         { label: 'Preparing',          icon: '🍳' },
  OUT_FOR_DELIVERY:  { label: 'Out for Delivery',   icon: '🛵' },
  DELIVERED:         { label: 'Delivered',          icon: '🎉' },
  CANCELLED:         { label: 'Cancelled',          icon: '❌' },
};

// ── Load orders ────────────────────────────────────────────
async function loadOrders(page = 1) {
  currentPage = page;
  showSpinner(contentEl);
  paginationEl.innerHTML = '';

  try {
    const res = await orderAPI.getMyOrders({ page, limit: 10 });
    const orders     = res.data || res.orders || [];
    const pagination = res.pagination || { page, pages: 1 };

    if (!orders.length && page === 1) {
      showEmpty(
        contentEl,
        '📦',
        'No orders yet',
        'You haven\'t placed any orders. Time to eat!',
        `<a href="/frontend/restaurants.html" class="btn btn-primary mt-4">Browse Restaurants</a>`
      );
      return;
    }

    renderOrders(orders);
    buildPagination(paginationEl, pagination, loadOrders);
  } catch (err) {
    showError(contentEl, err.message || 'Failed to load orders. Please try again.');
  }
}

// ── Render orders list ─────────────────────────────────────
function renderOrders(orders) {
  contentEl.innerHTML = orders.map(order => renderOrderCard(order)).join('');
}

function renderOrderCard(order) {
  const id         = order._id || order.id || '';
  const shortId    = '#' + id.slice(-8).toUpperCase();
  const status     = order.status || 'PLACED';
  const meta       = STATUS_META[status] || { label: status, icon: '❓' };
  const restaurant = order.restaurant?.name || order.restaurantName || 'Restaurant';
  const total      = order.totalAmount ?? order.total ?? 0;
  const date       = order.createdAt ? formatDate(order.createdAt) : '—';
  const itemCount  = order.items?.length || 0;

  return `
    <div class="order-card">
      <div class="order-icon">${meta.icon}</div>
      <div class="order-card-info">
        <div class="order-id">Order ${shortId}</div>
        <div class="order-restaurant">${restaurant}</div>
        <div class="order-meta">
          <span>📅 ${date}</span>
          <span>🍽 ${itemCount} item${itemCount !== 1 ? 's' : ''}</span>
        </div>
      </div>
      <div class="order-card-actions">
        <span class="status-badge status-${status}">${meta.label}</span>
        <div class="order-total">${formatPrice(total)}</div>
        <a href="/frontend/order-details.html?id=${id}" class="btn btn-outline btn-sm">View Details</a>
      </div>
    </div>
  `;
}

// ── Bootstrap ──────────────────────────────────────────────
loadOrders(1);
