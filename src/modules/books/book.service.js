import { notFound } from '../../lib/ApiError.js';
import { escapeRegex, paginationOf } from '../../lib/validation.js';
import { Order } from '../orders/order.model.js';
import { User } from '../users/user.model.js';
import { Book } from './book.model.js';

export const BOOK_FIELDS = 'url title author price description language';
const RECENT_LIMIT = 8;

// Ids grow with time, so sorting on _id also works for books saved without createdAt.
const SORTS = {
  newest: { _id: -1 },
  'price-asc': { price: 1, _id: -1 },
  'price-desc': { price: -1, _id: -1 },
  title: { title: 1, _id: -1 },
};

export async function listBooks({ page, limit, q, language, minPrice, maxPrice, sort }) {
  const filter = {};
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: pattern }, { author: pattern }];
  }
  if (language) filter.language = new RegExp(`^\\s*${escapeRegex(language)}\\s*$`, 'i');
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {
      ...(minPrice !== undefined && { $gte: minPrice }),
      ...(maxPrice !== undefined && { $lte: maxPrice }),
    };
  }
  const [books, total] = await Promise.all([
    Book.find(filter)
      .select(BOOK_FIELDS)
      .sort(SORTS[sort])
      .collation({ locale: 'en', strength: 2 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Book.countDocuments(filter),
  ]);
  return { books, pagination: paginationOf(page, limit, total) };
}

export const recentBooks = () => Book.find().select(BOOK_FIELDS).sort(SORTS.newest).limit(RECENT_LIMIT).lean();

/** Languages are free text, so "english" and "English " count as one. */
export async function listLanguages() {
  const stored = await Book.distinct('language');
  const byKey = new Map();
  for (const value of stored) {
    const name = String(value ?? '').trim();
    if (name && !byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name[0].toUpperCase() + name.slice(1));
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}

export async function getBook(id) {
  const book = await Book.findById(id).select(BOOK_FIELDS).lean();
  if (!book) throw notFound('This book is no longer in the store.');
  return book;
}

export const addBook = (fields) => Book.create(fields);

/** Orders placed before snapshots existed get the book's details before those change or vanish. */
const snapshotOldOrders = ({ _id, title, author, price, url }) =>
  Order.updateMany({ book: _id, title: { $exists: false } }, { $set: { title, author, price, url } });

export async function updateBook(id, fields) {
  await snapshotOldOrders(await getBook(id));
  const book = await Book.findByIdAndUpdate(id, { $set: fields }, { returnDocument: 'after', runValidators: true })
    .select(BOOK_FIELDS)
    .lean();
  if (!book) throw notFound('This book is no longer in the store.');
  return book;
}

export async function deleteBook(id) {
  await snapshotOldOrders(await getBook(id));
  await Book.deleteOne({ _id: id });
  await User.updateMany({ $or: [{ cart: id }, { favoriteItems: id }] }, { $pull: { cart: id, favoriteItems: id } });
}

/** Resolves saved ids to books in saved order and skips any that were deleted. */
export async function booksInOrder(ids = []) {
  const books = await Book.find({ _id: { $in: ids } }).select(BOOK_FIELDS).lean();
  const byId = new Map(books.map((book) => [String(book._id), book]));
  return ids.map((id) => byId.get(String(id))).filter(Boolean);
}
