import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    title: { type: String, required: true, trim: true, index: true },
    author: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0, index: true },
    description: { type: String, required: true },
    language: { type: String, required: true, trim: true, index: true },
  },
  { timestamps: true },
);

export const Book = mongoose.model('Books', bookSchema);
