const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

const {
  register,
  login,
  getMe,
  updateProfile,
  getAllUsers,
} = require('../controllers/authController');

// POST /api/auth/register
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  login
);

// GET /api/auth/me   (protected)
router.get('/me', protect, getMe);

// PUT /api/auth/me   (protected)
router.put('/me', protect, updateProfile);

// GET /api/auth/users (admin only)
router.get('/users', protect, adminOnly, getAllUsers);

module.exports = router;
