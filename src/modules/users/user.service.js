import bcrypt from 'bcryptjs';
import { ApiError, conflict } from '../../lib/ApiError.js';
import { User } from './user.model.js';

const HASH_ROUNDS = 12;
const caseInsensitive = { locale: 'en', strength: 2 };

export const toPublicUser = (user) => ({
  _id: user._id,
  userName: user.userName,
  email: user.email,
  address: user.address ?? '',
  role: user.role === 'admin' ? 'admin' : 'user',
});

export async function createUser({ userName, email, password, address }, role = 'user') {
  const errors = {};
  if (await User.exists({ userName }).collation(caseInsensitive)) errors.userName = 'This username is taken';
  if (await User.exists({ email }).collation(caseInsensitive)) errors.email = 'This email already has an account';
  if (Object.keys(errors).length) throw conflict('ACCOUNT_EXISTS', Object.values(errors)[0], errors);
  const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
  return User.create({ userName, email, password: passwordHash, address, role });
}

// Compared against when the account does not exist, so that takes as long as a wrong password.
const decoyHash = bcrypt.hash('no such account', HASH_ROUNDS);

export async function verifyLogin({ userName, password }) {
  const user = await User.findOne({ userName }).select('+password +tokenVersion').lean();
  const matches = await bcrypt.compare(password, user?.password ?? (await decoyHash));
  if (!user || !matches) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Username or password is incorrect.');
  return user;
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+password').lean();
  if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
    throw new ApiError(400, 'WRONG_PASSWORD', 'Your current password is incorrect.', {
      currentPassword: 'This is not your current password',
    });
  }
  const password = await bcrypt.hash(newPassword, HASH_ROUNDS);
  return User.findOneAndUpdate(
    { _id: userId, password: user.password },
    { $set: { password }, $inc: { tokenVersion: 1 } },
    { returnDocument: 'after' },
  )
    .select('+tokenVersion')
    .lean()
    .then((updated) => {
      if (!updated) throw conflict('PASSWORD_CHANGED', 'Your password was just changed elsewhere. Sign in again.');
      return updated;
    });
}

export const updateAddress = (userId, address) =>
  User.findByIdAndUpdate(userId, { $set: { address } }, { returnDocument: 'after' }).lean();
