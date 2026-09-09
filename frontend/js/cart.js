/**
 * cart.js — Cart page logic for FoodieHub
 * Handles displaying cart items, quantity controls, remove, clear, and order summary.
 */
import { cartAPI, isLoggedIn } from './api.js';
import { updateNavAuth, requireAuth } from './auth.js';
import { showToast, formatPrice, updateCartBadge, showSpinner, showEmpty, showError, initHamburger, initScrollTop, initSoundToggle } from './utils.js';
import { initAIConcierge } from './ai-concierge.js';
import { sound } from './plugins/sound.js';

// ── Init ───────────────────────────────────────────────────
updateNavAuth();
initHamburger();
initScrollTop();
initSoundToggle();
initAIConcierge();

if (!requireAuth()) {
  // requireAuth already redirects; stop execution
  throw new Error('Not authenticated');
}

const contentEl = document.getElementById('cart-content');

// ── Render cart ────────────────────────────────────────────
async function loadCart() {
  showSpinner(contentEl);
  try {
    const res  = await cartAPI.get();
    const cart = res.data || res.cart || res;
    renderCart(cart);
  } catch (err) {
    showError(contentEl, err.message || 'Failed to load cart. Please try again.');
  }
}

function renderCart(cart) {
  const items = cart?.items || [];

  if (!items.length) {
    showEmpty(
      contentEl,
      '🛒',
      'Your cart is empty',
      'Looks like you haven\'t added anything yet.',
      `<a href="/frontend/restaurants.html" class="btn btn-primary mt-4">Browse Restaurants</a>`
    );
    updateCartBadge();
    return;
  }

  const restaurant = cart.restaurant || items[0]?.restaurant || {};
  const restaurantName = restaurant.name || cart.restaurantName || 'Restaurant';

  const deliveryFee = restaurant.deliveryFee ?? cart.deliveryFee ?? 40;
  const subtotal    = items.reduce((sum, item) => {
    const itemPrice = item.price ?? item.foodItem?.price ?? item.food?.price ?? 0;
    return sum + itemPrice * item.quantity;
  }, 0);
  const total       = subtotal + deliveryFee;

  contentEl.innerHTML = `
    <div class="page-layout">
      <!-- Cart items -->
      <div>
        <div class="cart-items-card">
          <div class="cart-items-header">
            <h3>${items.length} item${items.length !== 1 ? 's' : ''}</h3>
            <button class="clear-cart-btn" id="clear-cart-btn">🗑 Clear cart</button>
          </div>
          <div class="cart-items-body" id="cart-items-list">
            ${items.map(item => renderCartItem(item)).join('')}
          </div>
        </div>
      </div>

      <!-- Order summary sidebar -->
      <aside>
        <div class="order-summary-card">
          <h3 style="margin-bottom:var(--space-5)">Order Summary</h3>

          <div class="summary-restaurant">
            <span>From</span>
            <strong>${restaurantName}</strong>
          </div>

          <div class="summary-row">
            <span>Subtotal</span>
            <span>${formatPrice(subtotal)}</span>
          </div>
          <div class="summary-row">
            <span>Delivery fee</span>
            <span>${deliveryFee === 0 ? 'Free' : formatPrice(deliveryFee)}</span>
          </div>
          <div class="summary-row total">
            <span>Total</span>
            <span>${formatPrice(total)}</span>
          </div>

          <a href="/frontend/checkout.html" class="btn btn-primary btn-block btn-lg" style="margin-top:var(--space-6)">
            Proceed to Checkout →
          </a>
        </div>
      </aside>
    </div>
  `;

  // Attach event listeners
  document.getElementById('clear-cart-btn').addEventListener('click', handleClearCart);
  attachItemListeners();
  updateCartBadge();
}

function renderCartItem(item) {
  const foodItem    = (typeof item.foodItem === 'object' ? item.foodItem : null) || item.food || {};
  const id          = foodItem._id || item.foodItem || item.foodItemId || item._id;
  const name        = item.name || foodItem.name || 'Item';
  const price       = item.price ?? foodItem.price ?? 0;
  const qty         = item.quantity ?? 1;
  const subtotal    = price * qty;
  const image       = item.image || foodItem.image || 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=250&fit=crop';

  return `
    <div class="cart-item" data-food-id="${id}">
      <img class="cart-item-img" src="${image}" alt="${name}" onerror="this.src='https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=250&fit=crop'" />
      <div class="cart-item-info">
        <div class="cart-item-name">${name}</div>
        <div class="cart-item-price">${formatPrice(price)}</div>
      </div>
      <div class="cart-item-actions">
        <div class="qty-control">
          <button class="qty-btn qty-dec" data-id="${id}" aria-label="Decrease quantity">−</button>
          <span class="qty-value">${qty}</span>
          <button class="qty-btn qty-inc" data-id="${id}" aria-label="Increase quantity">+</button>
        </div>
        <div class="cart-item-subtotal">${formatPrice(subtotal)}</div>
        <button class="cart-item-remove" data-id="${id}" aria-label="Remove item">✕</button>
      </div>
    </div>
  `;
}

function attachItemListeners() {
  document.querySelectorAll('.qty-dec').forEach(btn => {
    btn.addEventListener('click', () => handleQtyChange(btn.dataset.id, -1));
  });
  document.querySelectorAll('.qty-inc').forEach(btn => {
    btn.addEventListener('click', () => handleQtyChange(btn.dataset.id, +1));
  });
  document.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', () => handleRemoveItem(btn.dataset.id));
  });
}

// ── Quantity change ────────────────────────────────────────
async function handleQtyChange(foodId, delta) {
  // Find current qty from DOM
  const itemEl  = document.querySelector(`.cart-item[data-food-id="${foodId}"]`);
  if (!itemEl) return;
  const qtyEl   = itemEl.querySelector('.qty-value');
  const current = parseInt(qtyEl?.textContent || '1', 10);
  const newQty  = current + delta;

  if (newQty < 1) {
    await handleRemoveItem(foodId);
    return;
  }

  try {
    if (delta > 0) sound.playCartAdd();
    else sound.playCartRemove();
    await cartAPI.update(foodId, newQty);
    await loadCart();
  } catch (err) {
    showToast(err.message || 'Failed to update quantity', 'error');
  }
}

// ── Remove item ────────────────────────────────────────────
async function handleRemoveItem(foodId) {
  try {
    sound.playCartRemove();
    await cartAPI.remove(foodId);
    showToast('Item removed from cart', 'info');
    await loadCart();
  } catch (err) {
    showToast(err.message || 'Failed to remove item', 'error');
  }
}

// ── Clear cart ─────────────────────────────────────────────
async function handleClearCart() {
  if (!confirm('Clear all items from your cart?')) return;
  try {
    await cartAPI.clear();
    showToast('Cart cleared', 'info');
    await loadCart();
  } catch (err) {
    showToast(err.message || 'Failed to clear cart', 'error');
  }
}

// ── Bootstrap ──────────────────────────────────────────────
loadCart();
