const mongoose = require('mongoose');

/**
 * FoodItem — individual menu item belonging to a restaurant.
 * Price is stored server-side; never trust client-sent prices.
 */
const foodItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Food item name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountedPrice: {
      type: Number,
      min: [0, 'Discounted price cannot be negative'],
      default: null,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: [true, 'Restaurant is required'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
    },
    image: {
      type: String,
      default: '',
    },
    isVeg: {
      type: Boolean,
      default: false,
    },
    isSpicy: {
      type: Boolean,
      default: false,
    },
    ingredients: [{ type: String, trim: true }],
    tags: [{ type: String, lowercase: true, trim: true }],
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    preparationTime: {
      type: Number, // minutes
      default: 15,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
foodItemSchema.index({ name: 'text', description: 'text', tags: 'text' });
foodItemSchema.index({ restaurant: 1 });
foodItemSchema.index({ category: 1 });
foodItemSchema.index({ price: 1 });
foodItemSchema.index({ isAvailable: 1 });

// Virtual: effective price (discount if present)
foodItemSchema.virtual('effectivePrice').get(function () {
  return this.discountedPrice !== null && this.discountedPrice < this.price
    ? this.discountedPrice
    : this.price;
});

module.exports = mongoose.model('FoodItem', foodItemSchema);
