const Order = require('../models/Order');
const Cart = require('../models/Cart');
const FoodItem = require('../models/FoodItem');
const Restaurant = require('../models/Restaurant');

// ─────────────────────────────────────────────────────────
// @route   POST /api/orders
// Body: { deliveryInfo, paymentMethod, notes }
// Prices are always re-verified from DB — never trust the client
// ─────────────────────────────────────────────────────────
const createOrder = async (req, res, next) => {
  try {
    const rawDelivery = req.body.deliveryInfo || req.body.deliveryAddress;
    const rawPayment = req.body.paymentMethod;
    const paymentMethod = (rawPayment === 'COD' || !rawPayment || rawPayment === 'CASH_ON_DELIVERY') ? 'CASH_ON_DELIVERY' : rawPayment;
    const { notes } = req.body;

    const name = rawDelivery?.name || rawDelivery?.fullName;
    if (!rawDelivery || !name || !rawDelivery.phone || !rawDelivery.street || !rawDelivery.city || !rawDelivery.pincode) {
      return res.status(400).json({ success: false, message: 'Delivery information is incomplete' });
    }

    const deliveryInfo = {
      name,
      phone: rawDelivery.phone,
      street: rawDelivery.street,
      city: rawDelivery.city,
      state: rawDelivery.state || '',
      pincode: rawDelivery.pincode,
    };

    // Load the user's cart
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.foodItem');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    // Re-verify prices server-side
    const verifiedItems = [];
    let subtotal = 0;

    for (const cartItem of cart.items) {
      const food = await FoodItem.findById(cartItem.foodItem._id);
      if (!food || !food.isAvailable) {
        return res.status(400).json({
          success: false,
          message: `"${cartItem.name}" is no longer available`,
        });
      }
      const price = food.discountedPrice !== null && food.discountedPrice < food.price
        ? food.discountedPrice
        : food.price;

      verifiedItems.push({
        foodItem: food._id,
        name: food.name,
        price,
        image: food.image,
        quantity: cartItem.quantity,
      });
      subtotal += price * cartItem.quantity;
    }

    // Get delivery fee from restaurant
    const restaurant = await Restaurant.findById(cart.restaurant);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    const deliveryFee = restaurant.deliveryFee || 0;
    const totalAmount = subtotal + deliveryFee;

    // Create the order
    const order = await Order.create({
      user: req.user._id,
      restaurant: cart.restaurant,
      items: verifiedItems,
      deliveryInfo,
      subtotal,
      deliveryFee,
      totalAmount,
      paymentMethod,
      notes,
    });

    // Clear cart after successful order
    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [], restaurant: null }
    );

    res.status(201).json({ success: true, data: order });
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────
// @route   GET /api/orders/my
// ─────────────────────────────────────────────────────────
const getMyOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, parseInt(limit));

    const total = await Order.countDocuments({ user: req.user._id });
    const orders = await Order.find({ user: req.user._id })
      .populate('restaurant', 'name image')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    res.json({
      success: true,
      data: orders,
      pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum), limit: limitNum },
    });
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────
// @route   GET /api/orders/:id
// Users can only access their own orders
// ─────────────────────────────────────────────────────────
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('restaurant', 'name image phone')
      .populate('user', 'name email');

    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    // IDOR protection: non-admins can only see their own orders
    if (req.user.role !== 'admin' && order.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: order });
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────
// @route   PUT /api/orders/:id/cancel
// ─────────────────────────────────────────────────────────
const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // Only PLACED orders can be cancelled by users
    if (!['PLACED'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled at status: ${order.status}`,
      });
    }

    order.status = 'CANCELLED';
    order.statusHistory.push({ status: 'CANCELLED', note: 'Cancelled by customer' });
    await order.save();

    res.json({ success: true, data: order });
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────
// @route   GET /api/orders   Admin
// ─────────────────────────────────────────────────────────
const getAllOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { status } : {};
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('user', 'name email')
      .populate('restaurant', 'name')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    res.json({
      success: true,
      data: orders,
      pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum), limit: limitNum },
    });
  } catch (err) { next(err); }
};

// ─────────────────────────────────────────────────────────
// @route   PUT /api/orders/:id/status   Admin
// Body: { status, note }
// ─────────────────────────────────────────────────────────
const updateOrderStatus = async (req, res, next) => {
  try {
    const VALID = ['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];
    const { status, note } = req.body;

    if (!VALID.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status: ${status}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    order.status = status;
    order.statusHistory.push({ status, note: note || '' });
    if (status === 'DELIVERED') order.isPaid = true;

    await order.save();
    res.json({ success: true, data: order });
  } catch (err) { next(err); }
};

module.exports = { createOrder, getMyOrders, getOrderById, cancelOrder, getAllOrders, updateOrderStatus };
