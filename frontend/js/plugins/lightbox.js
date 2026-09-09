/**
 * lightbox.js — Food Dish Image Lightbox & Zoom Plugin for FoodieHub
 * High-definition interactive modal for inspecting culinary dishes, viewing ingredients,
 * and ordering directly from the photography preview.
 */

import { sound } from './sound.js';

export class DishLightbox {
  constructor() {
    this.modal = null;
    this._createDOM();
    this._bindGlobalEvents();
  }

  _createDOM() {
    let existing = document.getElementById('fh-dish-lightbox');
    if (existing) {
      this.modal = existing;
      return;
    }

    this.modal = document.createElement('div');
    this.modal.id = 'fh-dish-lightbox';
    this.modal.className = 'dish-lightbox-backdrop hidden';
    this.modal.innerHTML = `
      <div class="dish-lightbox-modal">
        <button class="dish-lightbox-close" id="dishLightboxClose" aria-label="Close Preview">✕</button>
        
        <div class="dish-lightbox-media">
          <img id="dishLightboxImg" src="" alt="Dish Preview" />
          <div class="dish-lightbox-tag" id="dishLightboxDiet"></div>
        </div>

        <div class="dish-lightbox-info">
          <div class="dish-lightbox-header">
            <h3 id="dishLightboxTitle">Dish Name</h3>
            <span class="dish-lightbox-price" id="dishLightboxPrice">₹0.00</span>
          </div>
          
          <div class="dish-lightbox-rating" id="dishLightboxRating">★ 4.8 (240+ orders)</div>
          <p class="dish-lightbox-desc" id="dishLightboxDesc">Deliciously prepared food.</p>
          
          <div class="dish-lightbox-actions">
            <button class="btn btn-primary btn-lg" id="dishLightboxAddBtn">
              🛒 Add to Cart
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(this.modal);

    this.closeBtn = this.modal.querySelector('#dishLightboxClose');
    this.img = this.modal.querySelector('#dishLightboxImg');
    this.title = this.modal.querySelector('#dishLightboxTitle');
    this.price = this.modal.querySelector('#dishLightboxPrice');
    this.desc = this.modal.querySelector('#dishLightboxDesc');
    this.rating = this.modal.querySelector('#dishLightboxRating');
    this.diet = this.modal.querySelector('#dishLightboxDiet');
    this.addBtn = this.modal.querySelector('#dishLightboxAddBtn');
  }

  _bindGlobalEvents() {
    this.closeBtn.addEventListener('click', () => this.close());
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modal.classList.contains('hidden')) {
        this.close();
      }
    });
  }

  /**
   * Open the lightbox preview
   */
  open({
    image,
    name,
    price,
    description,
    isVeg = true,
    rating = '4.8',
    onAdd = null
  }) {
    sound.playClick();
    this.img.src = image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800';
    this.img.alt = name;
    this.title.textContent = name;
    this.price.textContent = typeof price === 'number' ? `₹${price.toFixed(2)}` : price;
    this.desc.textContent = description || 'Carefully prepared by master chefs using premium, locally-sourced ingredients.';
    this.rating.textContent = `★ ${rating} • Highly recommended`;
    
    this.diet.textContent = isVeg ? '🌱 Pure Veg' : '🍗 Non-Veg';
    this.diet.className = `dish-lightbox-tag ${isVeg ? 'veg' : 'nonveg'}`;

    // Remove old Add to Cart click listeners
    const newAddBtn = this.addBtn.cloneNode(true);
    this.addBtn.parentNode.replaceChild(newAddBtn, this.addBtn);
    this.addBtn = newAddBtn;

    this.addBtn.addEventListener('click', () => {
      sound.playCartAdd();
      if (typeof onAdd === 'function') {
        onAdd();
      }
      this.close();
    });

    this.modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  /**
   * Automatically bind to all dishes in container
   */
  attach(selector = '.food-card, .menu-item-card') {
    document.querySelectorAll(selector).forEach((card) => {
      const img = card.querySelector('img');
      if (!img || img.dataset.lightboxBound) return;
      img.dataset.lightboxBound = 'true';
      img.style.cursor = 'zoom-in';

      img.addEventListener('click', (e) => {
        e.stopPropagation();
        const name = card.querySelector('.food-title, .food-name, h4, h3')?.textContent?.trim() || 'Delicious Dish';
        const price = card.querySelector('.food-price, .price')?.textContent?.trim() || '₹299';
        const desc = card.querySelector('.food-desc, p')?.textContent?.trim() || '';
        const isVeg = !card.querySelector('.non-veg-badge, .badge-nonveg');
        const addBtn = card.querySelector('.btn-add-to-cart, .btn-primary');

        this.open({
          image: img.src,
          name,
          price,
          description: desc,
          isVeg,
          onAdd: () => {
            if (addBtn) addBtn.click();
          }
        });
      });
    });
  }
}

export const dishLightbox = new DishLightbox();
export default dishLightbox;
