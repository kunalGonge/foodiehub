/**
 * profile.js — User profile page logic
 */
import { authAPI, getUser, setUser } from './api.js';
import { requireAuth, updateNavAuth, logout } from './auth.js';
import { showToast, initHamburger, updateCartBadge } from './utils.js';
import { initAIConcierge } from './ai-concierge.js';

document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  updateNavAuth();
  initHamburger();
  updateCartBadge();
  initAIConcierge();

  // Attach logout buttons
  document.getElementById('logout-btn')?.addEventListener('click', logout);
  document.getElementById('sidebar-logout-btn')?.addEventListener('click', logout);

  const nameInput = document.getElementById('profile-name');
  const phoneInput = document.getElementById('profile-phone');
  const emailInput = document.getElementById('profile-email');
  const avatarInput = document.getElementById('profile-avatar');
  const streetInput = document.getElementById('profile-street');
  const cityInput = document.getElementById('profile-city');
  const stateInput = document.getElementById('profile-state');
  const pincodeInput = document.getElementById('profile-pincode');

  const displayNameEl = document.getElementById('user-display-name');
  const displayEmailEl = document.getElementById('user-display-email');
  const roleBadgeEl = document.getElementById('user-role-badge');
  const avatarWrapEl = document.getElementById('user-avatar-wrap');
  const alertEl = document.getElementById('profile-alert');
  const formEl = document.getElementById('profile-form');
  const saveBtn = document.getElementById('save-btn');

  function renderUserInfo(user) {
    if (!user) return;
    displayNameEl.textContent = user.name || 'FoodieHub User';
    displayEmailEl.textContent = user.email || '';
    roleBadgeEl.textContent = user.role === 'admin' ? 'Admin' : 'Customer';

    if (user.avatar) {
      avatarWrapEl.innerHTML = `<img src="${user.avatar}" alt="${user.name}" class="profile-avatar-img" onerror="this.onerror=null; this.parentElement.innerHTML='<span>${(user.name||'U')[0].toUpperCase()}</span>';"/>`;
    } else {
      avatarWrapEl.innerHTML = `<span>${(user.name || 'U')[0].toUpperCase()}</span>`;
    }

    nameInput.value = user.name || '';
    phoneInput.value = user.phone || '';
    emailInput.value = user.email || '';
    avatarInput.value = user.avatar || '';

    if (user.address) {
      streetInput.value = user.address.street || '';
      cityInput.value = user.address.city || '';
      stateInput.value = user.address.state || '';
      pincodeInput.value = user.address.pincode || '';
    }
  }

  // Initial populate from localStorage
  const cachedUser = getUser();
  if (cachedUser) renderUserInfo(cachedUser);

  // Fetch fresh user data from API
  try {
    const res = await authAPI.getMe();
    if (res.success && res.data) {
      renderUserInfo(res.data);
      setUser(res.data);
    }
  } catch (err) {
    console.warn('Could not fetch latest user profile:', err);
  }

  // Handle profile update
  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    if (!name) {
      showToast('Name is required', 'error');
      return;
    }

    const payload = {
      name,
      phone: phoneInput.value.trim(),
      avatar: avatarInput.value.trim(),
      address: {
        street: streetInput.value.trim(),
        city: cityInput.value.trim(),
        state: stateInput.value.trim(),
        pincode: pincodeInput.value.trim(),
      },
    };

    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';
    alertEl.classList.add('hidden');

    try {
      const res = await authAPI.updateMe(payload);
      if (res.success && res.data) {
        setUser(res.data);
        renderUserInfo(res.data);
        updateNavAuth();
        showToast('Profile updated successfully!', 'success');
        alertEl.className = 'alert alert-success';
        alertEl.textContent = 'Profile updated successfully!';
        alertEl.classList.remove('hidden');
      } else {
        throw new Error(res.message || 'Failed to update profile');
      }
    } catch (err) {
      const msg = err.json?.message || err.message || 'Failed to update profile';
      showToast(msg, 'error');
      alertEl.className = 'alert alert-danger';
      alertEl.textContent = msg;
      alertEl.classList.remove('hidden');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Changes';
    }
  });
});
