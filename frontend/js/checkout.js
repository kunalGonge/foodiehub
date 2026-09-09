/**
 * checkout.js — Checkout page logic for FoodieHub
 * Handles delivery form, payment method, order summary, and order placement.
 */
import { cartAPI, orderAPI, authAPI } from './api.js';
import { updateNavAuth, requireAuth } from './auth.js';
import { showToast, formatPrice, showError, initHamburger, initScrollTop, initSoundToggle } from './utils.js';
import { sound } from './plugins/sound.js';
import { launchConfetti } from './plugins/confetti.js';

// ── Init ───────────────────────────────────────────────────
updateNavAuth();
initHamburger();
initScrollTop();
initSoundToggle();

if (!requireAuth()) throw new Error('Not authenticated');

const contentEl = document.getElementById('checkout-content');

// ── Load cart + user, then render ──────────────────────────
async function init() {
  try {
    const [cartRes, userRes] = await Promise.all([
      cartAPI.get(),
      authAPI.getMe(),
    ]);

    const cart = cartRes.data || cartRes.cart || cartRes;
    const user = userRes.data || userRes.user || userRes;
    const items = cart?.items || [];

    if (!items.length) {
      showError(contentEl, 'Your cart is empty. <a href="/frontend/restaurants.html" class="btn btn-primary">Browse Restaurants</a>');
      return;
    }

    renderCheckout(cart, items, user);
  } catch (err) {
    showError(contentEl, err.message || 'Failed to load checkout. Please try again.');
  }
}

function renderCheckout(cart, items, user) {
  const deliveryFee = cart.restaurant?.deliveryFee ?? cart.deliveryFee ?? 40;
  const subtotal    = items.reduce((sum, item) => {
    const p = item.price ?? item.foodItem?.price ?? item.food?.price ?? 0;
    return sum + p * item.quantity;
  }, 0);
  const total       = subtotal + deliveryFee;

  const addr = user.address || {};

  contentEl.innerHTML = `
    <div class="page-layout">
      <!-- Left: form -->
      <div>
        <!-- Delivery Info -->
        <div class="checkout-card">
          <h3>📍 Delivery Information</h3>
          <form id="checkout-form" novalidate>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="fullName">Full Name *</label>
                <input class="form-control" type="text" id="fullName" name="fullName"
                  placeholder="John Doe" value="${user.name || ''}" required />
                <span class="form-error" id="fullName-error"></span>
              </div>
              <div class="form-group">
                <label class="form-label" for="phone">Phone Number *</label>
                <input class="form-control" type="tel" id="phone" name="phone"
                  placeholder="+91 9876543210" value="${user.phone || ''}" required />
                <span class="form-error" id="phone-error"></span>
              </div>
            </div>

            <div class="form-group" style="margin-top:var(--space-4)">
              <label class="form-label" for="street">Street Address *</label>
              <input class="form-control" type="text" id="street" name="street"
                placeholder="123 Main Street, Apt 4B" value="${addr.street || ''}" required />
              <span class="form-error" id="street-error"></span>
            </div>

            <div class="form-row" style="margin-top:var(--space-4)">
              <div class="form-group">
                <label class="form-label" for="city">City *</label>
                <input class="form-control" type="text" id="city" name="city"
                  placeholder="Mumbai" value="${addr.city || ''}" required />
                <span class="form-error" id="city-error"></span>
              </div>
              <div class="form-group">
                <label class="form-label" for="state">State *</label>
                <input class="form-control" type="text" id="state" name="state"
                  placeholder="Maharashtra" value="${addr.state || ''}" required />
                <span class="form-error" id="state-error"></span>
              </div>
            </div>

            <div class="form-group" style="margin-top:var(--space-4);max-width:200px">
              <label class="form-label" for="pincode">Pincode *</label>
              <input class="form-control" type="text" id="pincode" name="pincode"
                placeholder="400001" maxlength="6" value="${addr.pincode || ''}" required />
              <span class="form-error" id="pincode-error"></span>
            </div>

            <!-- Payment Method -->
            <div class="section-spacer"></div>
            <h3 style="font-size:1.1rem;margin-bottom:var(--space-4);padding-bottom:var(--space-4);border-bottom:1px solid var(--gray-100)">💳 Payment Method</h3>

            <div class="payment-options">
              <label class="payment-option">
                <input type="radio" name="paymentMethod" value="COD" checked />
                <div>
                  <div class="payment-option-label">💵 Cash on Delivery</div>
                  <div class="payment-option-desc">Pay with cash when your order arrives</div>
                </div>
              </label>
              <label class="payment-option">
                <input type="radio" name="paymentMethod" value="ONLINE" />
                <div>
                  <div class="payment-option-label">💳 Online Payment</div>
                  <div class="payment-option-desc">Pay securely via UPI, Card, or Net Banking (simulated)</div>
                </div>
              </label>
            </div>

            <!-- Order Notes -->
            <div class="section-spacer"></div>
            <div class="form-group">
              <label class="form-label" for="notes">Order Notes (Optional)</label>
              <textarea class="form-control" id="notes" name="notes" rows="3"
                placeholder="Any special instructions for your order…" style="resize:vertical"></textarea>
            </div>

            <!-- Submit (hidden here, triggered from sidebar) -->
            <button type="submit" id="place-order-btn" class="btn btn-primary btn-block btn-lg" style="margin-top:var(--space-6)">
              🍔 Place Order — ${formatPrice(total)}
            </button>
          </form>
        </div>
      </div>

      <!-- Right: order summary -->
      <aside>
        <div class="order-summary-card">
          <h3 style="margin-bottom:var(--space-5)">Order Summary</h3>

          <div class="summary-items">
            ${items.map(item => {
              const name  = item.name || item.foodItem?.name || item.food?.name || 'Item';
              const price = item.price ?? item.foodItem?.price ?? item.food?.price ?? 0;
              return `
                <div class="summary-item">
                  <div class="summary-item-name">${item.quantity}× ${name}</div>
                  <div class="summary-item-price">${formatPrice(price * item.quantity)}</div>
                </div>`;
            }).join('')}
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

          <div style="margin-top:var(--space-4);font-size:0.8rem;color:var(--gray-500);text-align:center">
            🔒 Secure checkout
          </div>
        </div>

        <a href="/frontend/cart.html" class="btn btn-ghost btn-block" style="margin-top:var(--space-3)">← Back to Cart</a>
      </aside>
    </div>
  `;

  setupFormHandlers(cart, items, deliveryFee, subtotal, total);
}

// ── Form Handlers ──────────────────────────────────────────
function setupFormHandlers(cart, items, deliveryFee, subtotal, total) {
  const form = document.getElementById('checkout-form');
  const btn  = document.getElementById('place-order-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const fullName      = form.fullName.value.trim();
    const phone         = form.phone.value.trim();
    const street        = form.street.value.trim();
    const city          = form.city.value.trim();
    const state         = form.state.value.trim();
    const pincode       = form.pincode.value.trim();
    const selectedMethod= form.querySelector('input[name="paymentMethod"]:checked')?.value;
    const paymentMethod = selectedMethod === 'ONLINE' ? 'ONLINE' : 'CASH_ON_DELIVERY';
    const notes         = form.notes.value.trim();

    if (!validate({ fullName, phone, street, city, state, pincode })) return;

    btn.disabled = true;
    btn.innerHTML = `<span class="btn-spinner"></span> Placing order…`;

    try {
      const orderPayload = {
        deliveryAddress: { street, city, state, pincode, fullName, phone },
        paymentMethod,
        notes,
      };

      const res = await orderAPI.create(orderPayload);
      const order = res.data || res.order || res;
      const orderId = order._id || order.id;

      // Trigger celebratory sound and confetti explosion
      sound.playOrderPlaced();
      launchConfetti({ particleCount: 160, duration: 4000 });

      showToast('Order placed successfully! 🎉', 'success');

      // Allow celebration animation to shine before redirecting
      setTimeout(() => {
        window.location.href = `/frontend/order-details.html?id=${orderId}`;
      }, 1400);
    } catch (err) {
      showToast(err.message || 'Failed to place order. Please try again.', 'error');
      btn.disabled = false;
      btn.innerHTML = `🍔 Place Order — ${formatPrice(total)}`;
    }
  });
}

// ── Validation ─────────────────────────────────────────────
function setError(fieldId, message) {
  const el    = document.getElementById(`${fieldId}-error`);
  const input = document.getElementById(fieldId);
  if (el) el.textContent = message;
  if (input) input.classList.toggle('is-invalid', !!message);
}
function clearErrors() {
  ['fullName', 'phone', 'street', 'city', 'state', 'pincode'].forEach(f => setError(f, ''));
}
function validate({ fullName, phone, street, city, state, pincode }) {
  let valid = true;
  if (!fullName) { setError('fullName', 'Full name is required'); valid = false; }
  if (!phone)    { setError('phone', 'Phone number is required'); valid = false; }
  else if (!/^[+\d\s\-()]{7,15}$/.test(phone)) { setError('phone', 'Enter a valid phone number'); valid = false; }
  if (!street)   { setError('street', 'Street address is required'); valid = false; }
  if (!city)     { setError('city', 'City is required'); valid = false; }
  if (!state)    { setError('state', 'State is required'); valid = false; }
  if (!pincode)  { setError('pincode', 'Pincode is required'); valid = false; }
  else if (!/^\d{6}$/.test(pincode)) { setError('pincode', 'Enter a valid 6-digit pincode'); valid = false; }
  return valid;
}

// ── Bootstrap ──────────────────────────────────────────────
init();
