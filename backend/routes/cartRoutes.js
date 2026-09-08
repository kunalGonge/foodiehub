const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');

const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} = require('../controllers/cartController');

// All cart routes require authentication
router.use(protect);

router.get('/', getCart);
router.post('/add', addToCart);
router.put('/item/:foodItemId', updateCartItem);
router.delete('/item/:foodItemId', removeCartItem);
router.delete('/', clearCart);

module.exports = router;
