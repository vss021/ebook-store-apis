import mongoose from 'mongoose';
import { env } from './env.js';
import { Book } from '../modules/books/book.model.js';
import { Order } from '../modules/orders/order.model.js';
import { User } from '../modules/users/user.model.js';

mongoose.set('strictQuery', true);

export async function connectDatabase(dbName = env.MONGO_DB_NAME) {
  await mongoose.connect(env.MONGO_URL, { dbName, serverSelectionTimeoutMS: 10_000, autoIndex: false });
  // An older database can hold duplicates that block a unique index. Say so and keep serving.
  for (const model of [User, Book, Order]) {
    try {
      await model.createIndexes();
    } catch (error) {
      console.warn(`Could not build every index on "${model.collection.name}": ${error.codeName ?? error.name}`);
    }
  }
}

export const disconnectDatabase = () => mongoose.disconnect();
