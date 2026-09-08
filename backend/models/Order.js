const mongoose = require('mongoose');

/**
 * Order — created at checkout.
 * Item prices and totals are computed server-side from FoodItem documents.
 * Status progresses through a defined lifecycle.
 */

const ORDER_STATUSES = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

const orderItemSchema = new mongoose.Schema(
  {
    foodItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodItem',
    },
    name: { type: String, required: true },
    price: { type: Number, required: true },   // price at time of order
    image: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const deliveryInfoSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String },
    pincode: { type: String, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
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
    items: [orderItemSchema],
    deliveryInfo: { type: deliveryInfoSchema, required: true },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'PLACED',
    },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES },
        changedAt: { type: Date, default: Date.now },
        note: { type: String },
      },
    ],
    paymentMethod: {
      type: String,
      enum: ['CASH_ON_DELIVERY', 'ONLINE'],
      default: 'CASH_ON_DELIVERY',
    },
    isPaid: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      maxlength: [200, 'Order notes cannot exceed 200 characters'],
    },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, status: 1 });
orderSchema.index({ status: 1 });

// Push initial status into history on create
orderSchema.pre('save', function (next) {
  if (this.isNew) {
    this.statusHistory.push({ status: this.status });
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
