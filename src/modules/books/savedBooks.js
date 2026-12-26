import { conflict } from '../../lib/ApiError.js';
import { User } from '../users/user.model.js';
import { booksInOrder, getBook } from './book.service.js';

/** Cart and favourites are both a set of book ids on the user. */
export function savedBooks(field, { max, fullMessage }) {
  return {
    async list(userId) {
      const user = await User.findById(userId).select(field).lean();
      return booksInOrder(user?.[field]);
    },
    /** Returns false when the book was already there. */
    async add(userId, bookId) {
      await getBook(bookId);
      const added = await User.updateOne(
        { _id: userId, [field]: { $ne: bookId }, [`${field}.${max - 1}`]: { $exists: false } },
        { $push: { [field]: bookId } },
      );
      if (added.modifiedCount) return true;
      if (await User.exists({ _id: userId, [field]: bookId })) return false;
      throw conflict('LIST_FULL', fullMessage);
    },
    remove: (userId, bookId) => User.updateOne({ _id: userId }, { $pull: { [field]: bookId } }),
  };
}
