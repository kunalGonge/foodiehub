/**
 * auth.js — Shared auth state management and UI helpers
 * imported by every page that cares about login state.
 */
import { getToken, getUser, removeToken, removeUser, isLoggedIn, isAdmin } from './api.js';

// ── Update navbar based on auth state ────────────────────
export function updateNavAuth() {
  const loggedIn = isLoggedIn();
  const admin    = isAdmin();
  const user     = getUser();

  const guestLinks  = document.querySelectorAll('[data-auth="guest"]');
  const authLinks   = document.querySelectorAll('[data-auth="user"]');
  const adminLinks  = document.querySelectorAll('[data-auth="admin"]');
  const userNameEl  = document.querySelectorAll('[data-user="name"]');

  guestLinks.forEach(el => el.style.display = loggedIn  ? 'none'  : '');
  authLinks.forEach(el  => el.style.display = loggedIn  ? ''      : 'none');
  adminLinks.forEach(el => el.style.display = admin     ? ''      : 'none');

  if (user) {
    userNameEl.forEach(el => { el.textContent = user.name?.split(' ')[0] || 'Account'; });
  }
}

// ── Logout ────────────────────────────────────────────────
export function logout() {
  removeToken();
  removeUser();
  window.location.href = '/frontend/login.html';
}

// ── Require auth (redirect if not logged in) ──────────────
export function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = `/frontend/login.html?redirect=${encodeURIComponent(window.location.pathname)}`;
    return false;
  }
  return true;
}

// ── Require admin ─────────────────────────────────────────
export function requireAdmin() {
  if (!isLoggedIn() || !isAdmin()) {
    window.location.href = '/frontend/index.html';
    return false;
  }
  return true;
}

// ── Store user after login/register ──────────────────────
export function storeSession(data) {
  const payload = data?.data || data || {};
  const token = payload.token || data?.token;
  const user = { ...payload };
  delete user.token;
  if (token) {
    localStorage.setItem('fh_token', token);
    localStorage.setItem('fh_user', JSON.stringify(user));
  }
}
