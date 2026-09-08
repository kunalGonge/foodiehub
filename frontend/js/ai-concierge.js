/**
 * ai-concierge.js — FoodieGPT-6 Smart AI Food Concierge
 * Adds a floating assistant and intelligent natural language food discovery modal.
 */
import { foodAPI, cartAPI, isLoggedIn } from './api.js';
import { showToast, formatPrice, updateCartBadge } from './utils.js';

export function initAIConcierge() {
  if (document.getElementById('ai-concierge-root')) return;

  const root = document.createElement('div');
  root.id = 'ai-concierge-root';
  root.innerHTML = `
    <!-- Floating FAB Button -->
    <button id="ai-fab-btn" class="ai-concierge-fab" title="Ask FoodieGPT-6 AI">
      <span class="ai-sparkle-dot"></span>
      <span>✨ FoodieGPT-6 AI</span>
    </button>

    <!-- AI Modal Overlay -->
    <div id="ai-modal" class="modal-overlay hidden">
      <div class="modal" style="max-width: 600px; border-color: rgba(139, 92, 246, 0.4); box-shadow: 0 0 50px rgba(139, 92, 246, 0.25);">
        <div class="modal-header">
          <div class="flex items-center gap-2">
            <span style="font-size: 1.5rem">✨</span>
            <div>
              <h3 class="font-bold text-base gradient-text">FoodieGPT-6 Concierge</h3>
              <p class="text-xs text-[var(--gray-500)]">Natural language menu recommendations</p>
            </div>
          </div>
          <button id="ai-modal-close" class="modal-close">&times;</button>
        </div>

        <div class="space-y-4">
          <!-- Prompt Input -->
          <div class="relative">
            <input 
              type="text" 
              id="ai-prompt-input" 
              class="form-control" 
              placeholder="e.g. 'Healthy keto lunch under ₹300' or 'Late night spicy pizza'..."
              style="padding-right: 48px; border-color: rgba(139, 92, 246, 0.3);"
            />
            <button id="ai-prompt-submit" class="btn btn-primary btn-sm" style="position: absolute; right: 6px; top: 6px; bottom: 6px; padding: 0 14px; border-radius: var(--radius-sm); background: var(--ai-gradient);">
              Ask
            </button>
          </div>

          <!-- Quick Suggestion Chips -->
          <div>
            <span class="text-xs text-[var(--gray-500)] font-semibold block mb-2">Try asking:</span>
            <div class="flex flex-wrap gap-2">
              <button class="ai-chip filter-chip" data-prompt="Crispy veg pizza for dinner">🍕 Wood-fired Pizza</button>
              <button class="ai-chip filter-chip" data-prompt="Healthy fresh salad under 250">🥗 Healthy Salad</button>
              <button class="ai-chip filter-chip" data-prompt="Spicy noodles or momos">🌶️ Spicy Indo-Chinese</button>
              <button class="ai-chip filter-chip" data-prompt="Rich authentic butter chicken">🍛 Butter Chicken</button>
              <button class="ai-chip filter-chip" data-prompt="Fresh sushi box">🍱 Fresh Sushi</button>
            </div>
          </div>

          <!-- AI Response Area -->
          <div id="ai-results-area" class="mt-4 pt-3 border-t border-[var(--border-subtle)]">
            <div class="text-center py-6 text-xs text-[var(--gray-500)]" id="ai-placeholder-msg">
              Type what you're craving or tap a prompt above to get instant AI recommendations.
            </div>
            <div id="ai-cards-container" class="space-y-3 hidden"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(root);

  const fab = document.getElementById('ai-fab-btn');
  const modal = document.getElementById('ai-modal');
  const closeBtn = document.getElementById('ai-modal-close');
  const input = document.getElementById('ai-prompt-input');
  const submitBtn = document.getElementById('ai-prompt-submit');
  const cardsContainer = document.getElementById('ai-cards-container');
  const placeholder = document.getElementById('ai-placeholder-msg');

  fab.addEventListener('click', () => {
    modal.classList.remove('hidden');
    input.focus();
  });

  closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  document.querySelectorAll('.ai-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.prompt;
      runAISearch(chip.dataset.prompt);
    });
  });

  submitBtn.addEventListener('click', () => {
    const query = input.value.trim();
    if (query) runAISearch(query);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const query = input.value.trim();
      if (query) runAISearch(query);
    }
  });

  async function runAISearch(userQuery) {
    placeholder.innerHTML = `<div class="spinner mx-auto my-4" style="width:32px;height:32px"></div><p class="text-xs text-[var(--primary-light)]">FoodieGPT-6 is finding the best matches for "${userQuery}"...</p>`;
    placeholder.classList.remove('hidden');
    cardsContainer.classList.add('hidden');
    cardsContainer.innerHTML = '';

    try {
      const res = await foodAPI.getAll({ limit: 30 });
      const items = res.data || [];

      // Semantic matching algorithm
      const terms = userQuery.toLowerCase().split(/\s+/).filter(t => t.length > 2);
      const isVegOnly = /veg|vegan|vegetarian|paneer|salad/i.test(userQuery);
      const isSpicy = /spicy|hot|chilli|peri/i.test(userQuery);

      const scored = items.map(item => {
        let score = 0;
        const text = `${item.name} ${item.description} ${item.tags?.join(' ') || ''}`.toLowerCase();
        
        terms.forEach(term => {
          if (text.includes(term)) score += 3;
        });

        if (isVegOnly && item.isVeg) score += 4;
        if (isSpicy && (item.isSpicy || text.includes('spicy') || text.includes('chilli'))) score += 3;

        // Check budget constraints like "under 300"
        const budgetMatch = userQuery.match(/under\s*(\d+)/i);
        if (budgetMatch) {
          const budget = parseInt(budgetMatch[1]);
          if (item.price <= budget) score += 4;
          else score -= 5;
        }

        return { item, score };
      });

      scored.sort((a, b) => b.score - a.score);
      const topPicks = scored.filter(s => s.score > 0).slice(0, 3).map(s => s.item);

      const picksToRender = topPicks.length > 0 ? topPicks : items.slice(0, 3);

      placeholder.classList.add('hidden');
      cardsContainer.classList.remove('hidden');

      cardsContainer.innerHTML = picksToRender.map(dish => `
        <div class="border border-[var(--border-subtle)] rounded-xl p-3 bg-[var(--bg-card)] flex items-center justify-between gap-3 hover:border-[var(--primary)] transition">
          <div class="flex items-center gap-3 min-w-0">
            <img src="${dish.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100'}" class="w-14 h-14 rounded-lg object-cover flex-shrink-0" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100'">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="veg-badge ${dish.isVeg ? 'veg' : 'nonveg'}"></span>
                <h4 class="font-bold text-xs text-[var(--white)] truncate">${dish.name}</h4>
              </div>
              <p class="text-[11px] text-[var(--gray-400)] truncate">${dish.restaurant?.name || 'Restaurant'} · ${dish.description || ''}</p>
              <span class="text-xs font-extrabold text-[var(--primary-light)] mt-0.5 inline-block">${formatPrice(dish.price)}</span>
            </div>
          </div>
          <button class="ai-add-btn btn btn-primary btn-sm flex-shrink-0" data-id="${dish._id}" data-name="${dish.name}">
            + Add
          </button>
        </div>
      `).join('');

      cardsContainer.querySelectorAll('.ai-add-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!isLoggedIn()) {
            showToast('Please log in to add items to cart', 'warning');
            window.location.href = '/frontend/login.html';
            return;
          }
          btn.disabled = true;
          btn.textContent = '...';
          try {
            await cartAPI.add(btn.dataset.id, 1);
            showToast(`Added ${btn.dataset.name} to cart!`, 'success');
            updateCartBadge();
            btn.textContent = '✓ Added';
          } catch (err) {
            showToast(err.message || 'Could not add to cart', 'error');
            btn.disabled = false;
            btn.textContent = '+ Add';
          }
        });
      });

    } catch (err) {
      placeholder.innerHTML = `<p class="text-xs text-red-400">Could not retrieve recommendations. Please try again.</p>`;
    }
  }
}
