const FoodItem = require('../models/FoodItem');

// GET /api/foods  — search, filter by restaurant/category, paginate
const getFoods = async (req, res, next) => {
  try {
    const { search, restaurant, category, isVeg, sort = '-createdAt', page = 1, limit = 20 } = req.query;

    const query = { isAvailable: true };
    if (search) query.$text = { $search: search };
    if (restaurant) query.restaurant = restaurant;
    if (category) query.category = category;
    if (isVeg !== undefined) query.isVeg = isVeg === 'true';

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const total = await FoodItem.countDocuments(query);
    const foods = await FoodItem.find(query)
      .populate('restaurant', 'name address.city')
      .populate('category', 'name icon')
      .sort(sort)
      .skip(skip)
      .limit(limitNum)
      .lean();

    res.json({
      success: true,
      data: foods,
      pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum), limit: limitNum },
    });
  } catch (err) { next(err); }
};

// GET /api/foods/:id
const getFoodById = async (req, res, next) => {
  try {
    const food = await FoodItem.findById(req.params.id)
      .populate('restaurant', 'name address deliveryFee deliveryTime')
      .populate('category', 'name icon');

    if (!food || !food.isAvailable) {
      return res.status(404).json({ success: false, message: 'Food item not found' });
    }
    res.json({ success: true, data: food });
  } catch (err) { next(err); }
};

// POST /api/foods   Admin
const createFood = async (req, res, next) => {
  try {
    const food = await FoodItem.create(req.body);
    res.status(201).json({ success: true, data: food });
  } catch (err) { next(err); }
};

// PUT /api/foods/:id   Admin
const updateFood = async (req, res, next) => {
  try {
    const food = await FoodItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true,
    });
    if (!food) return res.status(404).json({ success: false, message: 'Food item not found' });
    res.json({ success: true, data: food });
  } catch (err) { next(err); }
};

// DELETE /api/foods/:id   Admin (soft delete)
const deleteFood = async (req, res, next) => {
  try {
    const food = await FoodItem.findByIdAndUpdate(
      req.params.id, { isAvailable: false }, { new: true }
    );
    if (!food) return res.status(404).json({ success: false, message: 'Food item not found' });
    res.json({ success: true, message: 'Food item removed' });
  } catch (err) { next(err); }
};

module.exports = { getFoods, getFoodById, createFood, updateFood, deleteFood };
