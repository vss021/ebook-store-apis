import { randomUUID } from 'node:crypto';
import { conflict, notFound } from '../../lib/ApiError.js';
import { paginationOf } from '../../lib/validation.js';
import { booksInOrder } from '../books/book.service.js';
import { User } from '../users/user.model.js';
import { CANCELED, Order, PLACED, readStatus, storedForms } from './order.model.js';

const inCents = (books) => books.reduce((sum, book) => sum + Math.round(book.price * 100), 0);

const toOrder = ({ _id, status, createdAt, book, title, author, price, url, user }, withUser) => ({
  _id,
  status: readStatus(status),
  // The first version stored no order date.
  createdAt: createdAt ?? _id.getTimestamp(),
  bookId: book?._id ?? null,
  title: title ?? book?.title ?? null,
  author: author ?? book?.author ?? null,
  price: price ?? book?.price ?? null,
  url: url ?? book?.url ?? null,
  ...(withUser && { user: user ? { userName: user.userName, email: user.email, address: user.address } : null }),
});

/**
 * Emptying the cart is the lock: it only succeeds while the cart is exactly the one priced here,
 * so of two simultaneous submits one wins and the other gets a 409. No replica set needed.
 */
export async function placeOrder(userId, { expectedTotal }) {
  const { cart = [] } = (await User.findById(userId).select('cart').lean()) ?? {};
  const books = await booksInOrder(cart);
  if (!books.length) throw conflict('CART_EMPTY', 'Your cart is empty.');
  if (expectedTotal !== undefined && Math.round(expectedTotal * 100) !== inCents(books)) {
    throw conflict('CART_CHANGED', 'A price or a book in your cart changed. Check the new total and order again.');
  }

  const claimed = await User.updateOne({ _id: userId, cart }, { $set: { cart: [] } });
  if (!claimed.modifiedCount) {
    throw conflict('CART_CHANGED', 'Your cart just changed or was already ordered. Check it before ordering again.');
  }

  const checkoutId = randomUUID();
  try {
    const orders = await Order.insertMany(
      books.map(({ _id, title, author, price, url }) => ({
        user: userId, book: _id, title, author, price, url, checkoutId, status: PLACED,
      })),
    );
    return { count: orders.length, total: inCents(books) / 100 };
  } catch (error) {
    await Order.deleteMany({ checkoutId });
    await User.updateOne({ _id: userId }, { $addToSet: { cart: { $each: cart } } });
    throw error;
  }
}

async function listOrders(filter, { page, limit, status }, withUser) {
  const where = { ...filter, ...(status && { status: { $in: storedForms(status) } }) };
  const query = Order.find(where)
    .sort({ _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('book', 'title author price url');
  // Only what is needed to deliver the book.
  if (withUser) query.populate('user', 'userName email address');
  const [orders, total] = await Promise.all([query.lean(), Order.countDocuments(where)]);
  return { orders: orders.map((order) => toOrder(order, withUser)), pagination: paginationOf(page, limit, total) };
}

export const listOwnOrders = (userId, query) => listOrders({ user: userId }, query, false);
export const listAllOrders = (query) => listOrders({}, query, true);

export async function cancelOwnOrder(userId, orderId) {
  const result = await Order.updateOne(
    { _id: orderId, user: userId, status: { $in: storedForms(PLACED) } },
    { $set: { status: CANCELED } },
  );
  if (result.modifiedCount) return;
  const order = await Order.findOne({ _id: orderId, user: userId }).select('status').lean();
  if (!order) throw notFound('This order does not exist.');
  throw conflict('NOT_CANCELABLE', `This order can no longer be canceled. Its status is “${readStatus(order.status)}”.`);
}

/** Canceled is final, so an admin cannot revive an order its reader has just canceled. */
export async function setOrderStatus(orderId, status) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: { $nin: storedForms(CANCELED) } },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  ).lean();
  if (order) return { _id: order._id, status: order.status };
  if (await Order.exists({ _id: orderId })) {
    throw conflict('ORDER_CANCELED', 'This order was canceled, so its status is final.');
  }
  throw notFound('This order does not exist.');
}

