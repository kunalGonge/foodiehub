/**
 * order-details.js — Order Details page logic for FoodieHub
 * Loads a single order by ID, renders timeline, items table, delivery/payment info.
 */
import { orderAPI } from './api.js';
import { updateNavAuth, requireAuth } from './auth.js';
import { showToast, formatPrice, formatDate, updateCartBadge, showError, initHamburger, initScrollTop, initSoundToggle } from './utils.js';
import { mountDeliveryTracker } from './plugins/delivery-map.js';

// ── Init ───────────────────────────────────────────────────
updateNavAuth();
initHamburger();
initScrollTop();
initSoundToggle();
updateCartBadge();

if (!requireAuth()) throw new Error('Not authenticated');

const contentEl = document.getElementById('order-details-content');

// ── Get orderId from URL params ─────────────────────────────
const orderId = new URLSearchParams(window.location.search).get('id');
if (!orderId) {
  showError(contentEl, 'No order ID provided. <a href="/frontend/orders.html">Go to Orders</a>');
  throw new Error('No orderId');
}

// ── Timeline config ────────────────────────────────────────
const TIMELINE_STEPS = [
  { status: 'PLACED',           icon: '📋', label: 'Placed' },
  { status: 'CONFIRMED',        icon: '✅', label: 'Confirmed' },
  { status: 'PREPARING',        icon: '🍳', label: 'Preparing' },
  { status: 'OUT_FOR_DELIVERY', icon: '🛵', label: 'On the way' },
  { status: 'DELIVERED',        icon: '🎉', label: 'Delivered' },
];

const STATUS_ORDER = ['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

const STATUS_META = {
  PLACED:            { label: 'Placed' },
  CONFIRMED:         { label: 'Confirmed' },
  PREPARING:         { label: 'Preparing' },
  OUT_FOR_DELIVERY:  { label: 'Out for Delivery' },
  DELIVERED:         { label: 'Delivered' },
  CANCELLED:         { label: 'Cancelled' },
};

// ── Load order ─────────────────────────────────────────────
async function loadOrder() {
  try {
    const res   = await orderAPI.getById(orderId);
    const order = res.data || res.order || res;
    renderOrder(order);
  } catch (err) {
    showError(contentEl, err.message || 'Failed to load order details.');
  }
}

// ── Render ─────────────────────────────────────────────────
function renderOrder(order) {
  const id          = order._id || order.id || orderId;
  const shortId     = '#' + id.slice(-8).toUpperCase();
  const status      = order.status || 'PLACED';
  const isCancelled = status === 'CANCELLED';
  const canCancel   = status === 'PLACED';
  const restaurant  = order.restaurant?.name || order.restaurantName || '—';
  const items       = order.items || [];
  const addr        = order.deliveryInfo || order.deliveryAddress || {};
  const payment     = order.paymentMethod || 'COD';
  const payStatus   = order.paymentStatus || 'PENDING';
  const date        = order.createdAt ? formatDate(order.createdAt) : '—';
  const deliveryFee = order.deliveryFee ?? 40;
  const subtotal    = items.reduce((s, i) => s + (i.price ?? i.food?.price ?? 0) * i.quantity, 0);
  const total       = order.totalAmount ?? order.total ?? (subtotal + deliveryFee);

  document.title = `Order ${shortId} — FoodieHub`;

  contentEl.innerHTML = `
    <!-- Header -->
    <div class="order-header">
      <div class="order-header-left">
        <h1>Order ${shortId}</h1>
        <div class="order-date-text">Placed on ${date}</div>
      </div>
      <div style="display:flex;align-items:center;gap:var(--space-3)">
        <span class="status-badge status-${status}">${STATUS_META[status]?.label || status}</span>
        ${canCancel ? `<button class="btn btn-danger btn-sm" id="cancel-btn">Cancel Order</button>` : ''}
      </div>
    </div>

    <!-- Timeline (hide if cancelled) -->
    ${!isCancelled ? `
    <div class="detail-card">
      <h3>📍 Order Progress</h3>
      <div class="timeline">
        ${renderTimeline(status)}
      </div>
    </div>
    <!-- Live GPS Delivery Tracker Plugin -->
    <div id="liveDeliveryTrackerContainer"></div>` : `
    <div class="alert alert-danger" style="margin-bottom:var(--space-5)">
      ❌ This order was cancelled.
    </div>`}

    <!-- Items -->
    <div class="detail-card">
      <h3>🍽 Items Ordered (${items.length})</h3>
      <table class="items-table">
        <thead>
          <tr>
            <th></th>
            <th>Item</th>
            <th>Qty</th>
            <th>Price</th>
            <th style="text-align:right">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => {
            const food    = item.food || {};
            const name    = food.name || item.name || 'Item';
            const price   = item.price ?? food.price ?? 0;
            const qty     = item.quantity ?? 1;
            const image   = food.image || item.image || '';
            return `
              <tr>
                <td><img class="item-img-sm" src="${image || 'https://via.placeholder.com/48?text=🍽'}" alt="${name}" onerror="this.src='https://via.placeholder.com/48?text=🍽'" /></td>
                <td><strong>${name}</strong></td>
                <td>${qty}</td>
                <td>${formatPrice(price)}</td>
                <td style="text-align:right;font-weight:600">${formatPrice(price * qty)}</td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>

    <!-- Delivery + Payment info -->
    <div class="detail-card">
      <h3>📦 Delivery Information</h3>
      <div class="info-grid">
        <div class="info-item">
          <label>Recipient</label>
          <span>${addr.fullName || addr.name || '—'}</span>
        </div>
        <div class="info-item">
          <label>Phone</label>
          <span>${addr.phone || '—'}</span>
        </div>
        <div class="info-item">
          <label>Address</label>
          <span>${[addr.street, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ') || '—'}</span>
        </div>
        <div class="info-item">
          <label>Restaurant</label>
          <span>${restaurant}</span>
        </div>
      </div>
    </div>

    <div class="detail-card">
      <h3>💳 Payment Information</h3>
      <div class="info-grid">
        <div class="info-item">
          <label>Payment Method</label>
          <span>${payment === 'ONLINE' ? '💳 Online Payment' : '💵 Cash on Delivery'}</span>
        </div>
        <div class="info-item">
          <label>Payment Status</label>
          <span class="status-badge ${payStatus === 'PAID' ? 'status-DELIVERED' : payStatus === 'FAILED' ? 'status-CANCELLED' : 'status-PLACED'}">${payStatus}</span>
        </div>
      </div>
    </div>

    <!-- Price breakdown -->
    <div class="detail-card">
      <h3>🧾 Price Breakdown</h3>
      <div class="summary-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
      <div class="summary-row"><span>Delivery Fee</span><span>${formatPrice(deliveryFee)}</span></div>
      ${order.discount ? `<div class="summary-row" style="color:var(--success)"><span>Discount</span><span>−${formatPrice(order.discount)}</span></div>` : ''}
      <div class="summary-row total"><span>Total</span><span>${formatPrice(total)}</span></div>
    </div>

    <!-- Notes -->
    ${order.notes ? `
    <div class="detail-card">
      <h3>📝 Order Notes</h3>
      <p style="color:var(--gray-700)">${order.notes}</p>
    </div>` : ''}
  `;

  // Mount Live GPS Delivery Tracker Plugin
  if (!isCancelled) {
    const trackerBox = document.getElementById('liveDeliveryTrackerContainer');
    if (trackerBox) {
      mountDeliveryTracker(trackerBox, order);
    }
  }

  // Cancel button
  if (canCancel) {
    document.getElementById('cancel-btn')?.addEventListener('click', handleCancel);
  }
}

// ── Timeline renderer ──────────────────────────────────────
function renderTimeline(currentStatus) {
  const currentIdx = STATUS_ORDER.indexOf(currentStatus);

  return TIMELINE_STEPS.map((step, idx) => {
    const stepIdx = STATUS_ORDER.indexOf(step.status);
    const isDone  = stepIdx < currentIdx;
    const isActive = stepIdx === currentIdx;
    const cls = isDone ? 'done' : isActive ? 'active' : '';
    return `
      <div class="timeline-step ${cls}">
        <div class="timeline-dot">${isDone ? '✓' : step.icon}</div>
        <div class="timeline-label">${step.label}</div>
      </div>`;
  }).join('');
}

// ── Cancel order ───────────────────────────────────────────
async function handleCancel() {
  if (!confirm('Are you sure you want to cancel this order?')) return;
  const btn = document.getElementById('cancel-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Cancelling…'; }

  try {
    await orderAPI.cancel(orderId);
    showToast('Order cancelled successfully', 'info');
    await loadOrder();
  } catch (err) {
    showToast(err.message || 'Failed to cancel order', 'error');
    if (btn) { btn.disabled = false; btn.textContent = 'Cancel Order'; }
  }
}

// ── Bootstrap ──────────────────────────────────────────────
loadOrder();
