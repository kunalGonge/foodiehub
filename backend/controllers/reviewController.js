const Review = require('../models/Review');

// GET /api/reviews/restaurant/:restaurantId
const getRestaurantReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, parseInt(limit));

    const total = await Review.countDocuments({ restaurant: req.params.restaurantId });
    const reviews = await Review.find({ restaurant: req.params.restaurantId })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    res.json({
      success: true,
      data: reviews,
      pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum), limit: limitNum },
    });
  } catch (err) { next(err); }
};

// POST /api/reviews
const createReview = async (req, res, next) => {
  try {
    const { restaurant, rating, comment } = req.body;

    if (!restaurant || !rating) {
      return res.status(400).json({ success: false, message: 'restaurant and rating are required' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
    }

    // Compound unique index will prevent duplicates, but give a nicer message:
    const existing = await Review.findOne({ user: req.user._id, restaurant });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this restaurant' });
    }

    const review = await Review.create({ user: req.user._id, restaurant, rating, comment });
    await review.populate('user', 'name avatar');

    res.status(201).json({ success: true, data: review });
  } catch (err) { next(err); }
};

// PUT /api/reviews/:id
const updateReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const review = await Review.findById(req.params.id);

    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (rating !== undefined) {
      if (rating < 1 || rating > 5) {
        return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
      }
      review.rating = rating;
    }
    if (comment !== undefined) review.comment = comment;

    await review.save(); // post-save hook recalculates restaurant rating

    res.json({ success: true, data: review });
  } catch (err) { next(err); }
};

// DELETE /api/reviews/:id
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });

    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    await Review.findOneAndDelete({ _id: review._id }); // triggers post hook
    res.json({ success: true, message: 'Review deleted' });
  } catch (err) { next(err); }
};

module.exports = { getRestaurantReviews, createReview, updateReview, deleteReview };
