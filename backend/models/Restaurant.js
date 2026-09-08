const mongoose = require('mongoose');

/**
 * Restaurant — stores all restaurant details.
 * averageRating is denormalised for fast queries; recomputed when reviews change.
 * categories links to Category documents.
 */
const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    cuisineType: {
      type: String,
      trim: true,
      maxlength: [60, 'Cuisine type cannot exceed 60 characters'],
    },
    image: {
      type: String,
      default: '',
    },
    images: [{ type: String }],
    address: {
      street: { type: String, trim: true },
      city: { type: String, trim: true, required: [true, 'City is required'] },
      state: { type: String, trim: true },
      pincode: { type: String, trim: true },
    },
    phone: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    openingHours: {
      open: { type: String, default: '09:00' },
      close: { type: String, default: '22:00' },
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
    deliveryTime: {
      type: Number, // estimated minutes
      default: 30,
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: [0, 'Delivery fee cannot be negative'],
    },
    minOrderAmount: {
      type: Number,
      default: 0,
      min: [0, 'Minimum order cannot be negative'],
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      set: (val) => Math.round(val * 10) / 10, // round to 1 decimal
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
restaurantSchema.index({ name: 'text', cuisineType: 'text', description: 'text' });
restaurantSchema.index({ 'address.city': 1 });
restaurantSchema.index({ categories: 1 });
restaurantSchema.index({ averageRating: -1 });
restaurantSchema.index({ isActive: 1, isFeatured: 1 });

module.exports = mongoose.model('Restaurant', restaurantSchema);
