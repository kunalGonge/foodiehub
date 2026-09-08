const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');

const {
  getRestaurantReviews,
  createReview,
  updateReview,
  deleteReview,
} = require('../controllers/reviewController');

// Public
router.get('/restaurant/:restaurantId', getRestaurantReviews);

// Authenticated
router.post('/', protect, createReview);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);

module.exports = router;
