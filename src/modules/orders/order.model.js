import mongoose from 'mongoose';

const { Schema } = mongoose;

export const PLACED = 'Order Placed';
export const CANCELED = 'Canceled';
export const ORDER_STATUSES = [PLACED, 'Out For Delivery', 'Delivered', CANCELED];

/**
 * Spellings the first version stored: some from its schema, others from its admin screen.
 * They are read as the status they mean and never written again, so no migration is needed.
 */
const OLD_SPELLINGS = {
  'Order placed': PLACED,
  'Out For Dellivery': 'Out For Delivery',
  'Out for delivery': 'Out For Delivery',
  Dellivered: 'Delivered',
  Deliverd: 'Delivered',
  Cenceled: CANCELED,
};

export const readStatus = (stored) => OLD_SPELLINGS[stored] ?? stored;
export const storedForms = (status) => [
  status,
  ...Object.keys(OLD_SPELLINGS).filter((old) => OLD_SPELLINGS[old] === status),
];

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    book: { type: Schema.Types.ObjectId, ref: 'Books', required: true },
    status: { type: String, enum: ORDER_STATUSES, default: PLACED },
    // What the reader ordered and the price at that moment. Orders from the first version lack these.
    title: String,
    author: String,
    price: Number,
    url: String,
    checkoutId: { type: String, select: false },
  },
  { timestamps: true },
);

orderSchema.index({ user: 1, _id: -1 });
orderSchema.index({ status: 1, _id: -1 });
orderSchema.index({ book: 1 });
orderSchema.index({ checkoutId: 1 }, { sparse: true });

export const Order = mongoose.model('Order', orderSchema);
