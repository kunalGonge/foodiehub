const Cart = require('../models/Cart');
const FoodItem = require('../models/FoodItem');

// ─────────────────────────────────────────────────────────
// @route   GET /api/cart
// ─────────────────────────────────────────────────────────
const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id })
      .populate('items.foodItem', 'name price image isAvailable')
      .populate('restaurant', 'name image deliveryFee');

    if (!cart) {
      cart = { user: req.user._id, items: [], restaurant: null, subtotal: 0 };
    }

    res.json({ success: true, data: cart });
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────
// @route   POST /api/cart/add
// Body: { foodItemId, quantity }
// ─────────────────────────────────────────────────────────
const addToCart = async (req, res, next) => {
  try {
    const { foodItemId, quantity = 1 } = req.body;

    if (!foodItemId) {
      return res.status(400).json({ success: false, message: 'foodItemId is required' });
    }

    const qty = parseInt(quantity);
    if (isNaN(qty) || qty < 1) {
      return res.status(400).json({ success: false, message: 'Quantity must be at least 1' });
    }

    // Verify food item exists and is available (get authoritative price from DB)
    const foodItem = await FoodItem.findById(foodItemId).populate('restaurant', '_id name image deliveryFee');
    if (!foodItem || !foodItem.isAvailable) {
      return res.status(404).json({ success: false, message: 'Food item not found or unavailable' });
    }

    const price = foodItem.discountedPrice !== null && foodItem.discountedPrice < foodItem.price
      ? foodItem.discountedPrice
      : foodItem.price;

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      // Create new cart
      cart = await Cart.create({
        user: req.user._id,
        restaurant: foodItem.restaurant._id,
        items: [{ foodItem: foodItem._id, restaurant: foodItem.restaurant._id, name: foodItem.name, price, image: foodItem.image, quantity: qty }],
      });
    } else {
      // Enforce single-restaurant rule
      if (cart.restaurant && cart.restaurant.toString() !== foodItem.restaurant._id.toString()) {
        return res.status(400).json({
          success: false,
          message: 'Your cart has items from another restaurant. Clear your cart first.',
        });
      }

      const existingItemIdx = cart.items.findIndex(
        (i) => i.foodItem.toString() === foodItemId
      );

      if (existingItemIdx > -1) {
        cart.items[existingItemIdx].quantity += qty;
      } else {
        cart.restaurant = foodItem.restaurant._id;
        cart.items.push({
          foodItem: foodItem._id,
          restaurant: foodItem.restaurant._id,
          name: foodItem.name,
          price,
          image: foodItem.image,
          quantity: qty,
        });
      }

      await cart.save();
    }

    res.json({ success: true, data: cart });
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────
// @route   PUT /api/cart/item/:foodItemId
// Body: { quantity }
// ─────────────────────────────────────────────────────────
const updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const qty = parseInt(quantity);

    if (isNaN(qty) || qty < 1) {
      return res.status(400).json({ success: false, message: 'Quantity must be at least 1' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

    const item = cart.items.find((i) => i.foodItem.toString() === req.params.foodItemId);
    if (!item) return res.status(404).json({ success: false, message: 'Item not in cart' });

    item.quantity = qty;
    await cart.save();

    res.json({ success: true, data: cart });
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────
// @route   DELETE /api/cart/item/:foodItemId
// ─────────────────────────────────────────────────────────
const removeCartItem = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

    cart.items = cart.items.filter(
      (i) => i.foodItem.toString() !== req.params.foodItemId
    );

    if (cart.items.length === 0) {
      cart.restaurant = null;
    }

    await cart.save();
    res.json({ success: true, data: cart });
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────
// @route   DELETE /api/cart
// ─────────────────────────────────────────────────────────
const clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [], restaurant: null },
      { new: true }
    );
    res.json({ success: true, message: 'Cart cleared' });
  } catch (err) { next(err); }
};

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart };
