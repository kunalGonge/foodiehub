const mongoose = require('mongoose');

/**
 * Review — one review per user per restaurant.
 * averageRating on the Restaurant document is updated via a static method.
 */
const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [500, 'Review cannot exceed 500 characters'],
    },
  },
  { timestamps: true }
);

// ── Compound index prevents duplicate reviews ─────────────
reviewSchema.index({ user: 1, restaurant: 1 }, { unique: true });
reviewSchema.index({ restaurant: 1, rating: -1 });

/**
 * Recompute and persist averageRating + totalReviews on Restaurant.
 * Called after save and remove hooks.
 */
reviewSchema.statics.recalcRestaurantRating = async function (restaurantId) {
  const Restaurant = require('./Restaurant');
  const stats = await this.aggregate([
    { $match: { restaurant: restaurantId } },
    {
      $group: {
        _id: '$restaurant',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Restaurant.findByIdAndUpdate(restaurantId, {
      averageRating: stats[0].avgRating,
      totalReviews: stats[0].count,
    });
  } else {
    await Restaurant.findByIdAndUpdate(restaurantId, {
      averageRating: 0,
      totalReviews: 0,
    });
  }
};

// Trigger recalculation after save
reviewSchema.post('save', function () {
  this.constructor.recalcRestaurantRating(this.restaurant);
});

// Trigger recalculation after delete
reviewSchema.post('findOneAndDelete', function (doc) {
  if (doc) {
    doc.constructor.recalcRestaurantRating(doc.restaurant);
  }
});

module.exports = mongoose.model('Review', reviewSchema);
