/**
 * utils.js — Shared UI utilities used across all pages.
 */

// ── Toast notification ────────────────────────────────────
let toastContainer = null;

function getToastContainer() {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

export function showToast(message, type = 'info', duration = 3500) {
  const container = getToastContainer();
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || icons.info}</span><span>${message}</span>`;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Spinner helpers ───────────────────────────────────────
export function showSpinner(container) {
  container.innerHTML = `<div class="loading-spinner"><div class="spinner"></div></div>`;
}

export function showEmpty(container, icon, title, message, actionHtml = '') {
  container.innerHTML = `
    <div class="empty-state">
      <div class="icon">${icon}</div>
      <h3>${title}</h3>
      <p>${message}</p>
      ${actionHtml}
    </div>`;
}

export function showError(container, message = 'Something went wrong. Please try again.') {
  container.innerHTML = `
    <div class="error-state">
      <div style="font-size:3rem;margin-bottom:1rem">😕</div>
      <h3>Oops!</h3>
      <p>${message}</p>
    </div>`;
}

// ── Skeleton loaders ──────────────────────────────────────
export function skeletonCards(container, count = 8, height = '280px') {
  container.innerHTML = Array.from({ length: count }, () => `
    <div class="card">
      <div class="skeleton" style="height:${height};width:100%"></div>
      <div class="card-body">
        <div class="skeleton" style="height:18px;width:70%;margin-bottom:8px"></div>
        <div class="skeleton" style="height:14px;width:50%"></div>
      </div>
    </div>`).join('');
}

// ── Rating stars ──────────────────────────────────────────
export function renderStars(rating, max = 5) {
  return Array.from({ length: max }, (_, i) =>
    `<span class="rating-star">${i < Math.round(rating) ? '★' : '☆'}</span>`
  ).join('');
}

// ── Format currency ───────────────────────────────────────
export function formatPrice(amount) {
  return `₹${Number(amount).toFixed(2)}`;
}

// ── Format date ───────────────────────────────────────────
export function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

// ── Debounce ──────────────────────────────────────────────
export function debounce(fn, delay = 400) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

// ── Build pagination ──────────────────────────────────────
export function buildPagination(container, pagination, onPage) {
  const { page, pages } = pagination;
  if (pages <= 1) { container.innerHTML = ''; return; }

  let html = `<div class="pagination">`;
  html += `<button class="page-btn" ${page === 1 ? 'disabled' : ''} data-page="${page - 1}">‹</button>`;

  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) {
      html += `<button class="page-btn ${i === page ? 'active' : ''}" data-page="${i}">${i}</button>`;
    } else if (Math.abs(i - page) === 2) {
      html += `<span class="page-btn" style="pointer-events:none">…</span>`;
    }
  }

  html += `<button class="page-btn" ${page === pages ? 'disabled' : ''} data-page="${page + 1}">›</button>`;
  html += `</div>`;
  container.innerHTML = html;

  container.querySelectorAll('.page-btn[data-page]').forEach(btn => {
    btn.addEventListener('click', () => onPage(parseInt(btn.dataset.page)));
  });
}

// ── Cart badge ────────────────────────────────────────────
export async function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (!badge) return;
  try {
    const { cartAPI } = await import('./api.js');
    const { data } = await cartAPI.get();
    const count = data?.items?.length || 0;
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  } catch {
    badge.style.display = 'none';
  }
}

// ── Scroll to top ─────────────────────────────────────────
export function initScrollTop() {
  const btn = document.querySelector('.scroll-top');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// ── Hamburger menu ────────────────────────────────────────
export function initHamburger() {
  const hamburger = document.querySelector('.hamburger');
  const nav = document.querySelector('.navbar-nav');
  if (!hamburger || !nav) return;
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    nav.classList.toggle('open');
  });
}

// ── Sound FX Toggle Control ───────────────────────────────
export function initSoundToggle() {
  const actions = document.querySelector('.navbar-actions');
  if (!actions || document.getElementById('soundToggleBtn')) return;

  const btn = document.createElement('button');
  btn.id = 'soundToggleBtn';
  btn.className = 'sound-toggle-btn';
  btn.title = 'Toggle Sound Effects';
  btn.setAttribute('aria-label', 'Toggle Sound Effects');

  const updateIcon = () => {
    const isEnabled = localStorage.getItem('fh_sound_enabled') !== 'false';
    btn.innerHTML = isEnabled ? '🔊' : '🔇';
    btn.title = isEnabled ? 'Mute Sound FX' : 'Enable Sound FX';
  };
  updateIcon();

  btn.addEventListener('click', async () => {
    const { sound } = await import('./plugins/sound.js');
    const newState = sound.toggle();
    updateIcon();
    showToast(newState ? 'Sound effects enabled 🔊' : 'Sound effects muted 🔇', 'info', 2000);
  });

  // Insert before cart button or at beginning of navbar-actions
  actions.insertBefore(btn, actions.firstChild);
}

