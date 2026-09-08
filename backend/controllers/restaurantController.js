const Restaurant = require('../models/Restaurant');

// ─────────────────────────────────────────────────────────
// @desc    Get all restaurants (search, filter, sort, paginate)
// @route   GET /api/restaurants
// @access  Public
// ─────────────────────────────────────────────────────────
const getRestaurants = async (req, res, next) => {
  try {
    const {
      search,
      category,
      city,
      sort = '-createdAt',
      page = 1,
      limit = 10,
      isOpen,
    } = req.query;

    const query = { isActive: true };

    // Full-text search
    if (search) {
      query.$text = { $search: search };
    }

    // Filter by category
    if (category) {
      query.categories = category;
    }

    // Filter by city
    if (city) {
      query['address.city'] = { $regex: city, $options: 'i' };
    }

    // Filter by open status
    if (isOpen !== undefined) {
      query.isOpen = isOpen === 'true';
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const total = await Restaurant.countDocuments(query);
    const restaurants = await Restaurant.find(query)
      .populate('categories', 'name icon slug')
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .lean();

    res.json({
      success: true,
      data: restaurants,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────
// @desc    Get featured restaurants
// @route   GET /api/restaurants/featured
// @access  Public
// ─────────────────────────────────────────────────────────
const getFeaturedRestaurants = async (req, res, next) => {
  try {
    const restaurants = await Restaurant.find({ isActive: true, isFeatured: true })
      .populate('categories', 'name icon slug')
      .sort({ averageRating: -1 })
      .limit(8)
      .lean();

    res.json({ success: true, data: restaurants });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────
// @desc    Get single restaurant by ID
// @route   GET /api/restaurants/:id
// @access  Public
// ─────────────────────────────────────────────────────────
const getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id)
      .populate('categories', 'name icon slug')
      .lean();

    if (!restaurant || !restaurant.isActive) {
      return res
        .status(404)
        .json({ success: false, message: 'Restaurant not found' });
    }

    res.json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────
// @desc    Create restaurant
// @route   POST /api/restaurants
// @access  Private/Admin
// ─────────────────────────────────────────────────────────
const createRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.create({ ...req.body, owner: req.user._id });
    res.status(201).json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────
// @desc    Update restaurant
// @route   PUT /api/restaurants/:id
// @access  Private/Admin
// ─────────────────────────────────────────────────────────
const updateRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!restaurant) {
      return res
        .status(404)
        .json({ success: false, message: 'Restaurant not found' });
    }

    res.json({ success: true, data: restaurant });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────
// @desc    Soft-delete restaurant (set isActive: false)
// @route   DELETE /api/restaurants/:id
// @access  Private/Admin
// ─────────────────────────────────────────────────────────
const deleteRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!restaurant) {
      return res
        .status(404)
        .json({ success: false, message: 'Restaurant not found' });
    }

    res.json({ success: true, message: 'Restaurant removed' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getRestaurants,
  getFeaturedRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
};
