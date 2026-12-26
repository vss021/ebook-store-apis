import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    userName: { type: String, required: true, trim: true, unique: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    password: { type: String, required: true, select: false },
    address: { type: String, default: '' },
    avatar: { type: String },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    cart: { type: [{ type: Schema.Types.ObjectId, ref: 'Books' }], index: true },
    favoriteItems: { type: [{ type: Schema.Types.ObjectId, ref: 'Books' }], index: true },
    // Written by the first version of the app. Orders are now found through Order.user.
    orders: { type: [{ type: Schema.Types.ObjectId, ref: 'Order' }], select: false },
    tokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);
