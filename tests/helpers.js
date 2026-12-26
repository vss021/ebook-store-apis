import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Book } from '../src/modules/books/book.model.js';
import { User } from '../src/modules/users/user.model.js';

export const app = createApp();
export const api = '/api/v1';
export const PASSWORD = 'correct horse';
const passwordHash = bcrypt.hashSync(PASSWORD, 4);

export const newBook = (fields = {}) => ({
  url: 'https://img.test/cover.jpg',
  title: 'Walden',
  author: 'Henry David Thoreau',
  price: 7.5,
  description: 'Two years beside a pond.',
  language: 'English',
  ...fields,
});

export const createBook = (fields) => Book.create(newBook(fields));

export async function signIn(userName = 'reader', role = 'user') {
  const user = await User.create({
    userName, email: `${userName}@shop.test`, password: passwordHash, address: '12 Pond Road', role,
  });
  const agent = request.agent(app);
  await agent.post(`${api}/user/login`).send({ userName, password: PASSWORD }).expect(200);
  return { agent, user };
}

export const signInAdmin = () => signIn('keeper', 'admin');
export const guest = () => request(app);
