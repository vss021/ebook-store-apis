import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { Book } from '../src/modules/books/book.model.js';
import { api, createBook, guest, newBook, signIn, signInAdmin } from './helpers.js';

const titles = (res) => res.body.data.map((book) => book.title);
const list = (query) => guest().get(`${api}/books/get-allbooks`).query(query);

describe('browsing', () => {
  it('searches title and author, and treats regex characters as text', async () => {
    await createBook({ title: 'Emma (annotated)', author: 'Jane Austen' });
    await createBook({ title: 'Dracula', author: 'Bram Stoker' });
    expect(titles(await list({ q: 'austen' }))).toEqual(['Emma (annotated)']);
    expect(titles(await list({ q: '(ann' }))).toEqual(['Emma (annotated)']);
    expect(titles(await list({ q: '.*' }))).toEqual([]);
  });

  it('filters by language and price, sorts and paginates', async () => {
    await createBook({ title: 'A', price: 5, language: 'english ' });
    await createBook({ title: 'B', price: 15, language: 'English' });
    await createBook({ title: 'C', price: 10, language: 'Hindi' });
    expect(titles(await list({ language: 'English', sort: 'price-desc' }))).toEqual(['B', 'A']);
    expect(titles(await list({ minPrice: 6, maxPrice: 12 }))).toEqual(['C']);
    expect(titles(await list({ minPrice: '', maxPrice: '' }))).toHaveLength(3);
    await list({ minPrice: 'abc' }).expect(400);
    const page = await list({ sort: 'title', limit: 2, page: 2 });
    expect(titles(page)).toEqual(['C']);
    expect(page.body.pagination).toEqual({ page: 2, limit: 2, total: 3, pages: 2 });
    expect((await guest().get(`${api}/books/get-languages`)).body.data).toEqual(['English', 'Hindi']);
  });

  it('rejects out-of-range paging and bad filters', async () => {
    await list({ limit: 1000 }).expect(400);
    await list({ sort: 'password' }).expect(400);
    await list({ minPrice: 9, maxPrice: 1 }).expect(400);
  });

  it('returns newest first and a clear 404 or 400 for one book', async () => {
    await createBook({ title: 'Old' });
    const latest = await createBook({ title: 'New' });
    expect(titles(await guest().get(`${api}/books/get-newbooks`))).toEqual(['New', 'Old']);
    await guest().get(`${api}/books/get-book/${latest._id}`).expect(200);
    await guest().get(`${api}/books/get-book/${new mongoose.Types.ObjectId()}`).expect(404);
    await guest().get(`${api}/books/get-book/nope`).expect(400);
  });
});

describe('managing', () => {
  it('is closed to guests and readers', async () => {
    const book = await createBook();
    const { agent } = await signIn();
    for (const [client, status] of [[guest(), 401], [agent, 403]]) {
      await client.post(`${api}/books/add-book`).send(newBook()).expect(status);
      await client.put(`${api}/books/update`).send({ ...newBook(), bookid: book.id }).expect(status);
      await client.delete(`${api}/books/delete/${book.id}`).expect(status);
      await client.delete(`${api}/books/delete`).set('bookid', book.id).expect(status);
    }
    expect(await Book.countDocuments()).toBe(1);
  });

  it('lets an admin add, update and delete', async () => {
    const { agent } = await signInAdmin();
    const added = await agent.post(`${api}/books/add-book`).send(newBook({ price: '12.50' })).expect(201);
    const bookid = added.body.data._id;
    await agent.put(`${api}/books/update`).send({ ...newBook({ title: 'Changed' }), bookid }).expect(200);
    expect((await Book.findById(bookid)).title).toBe('Changed');
    await agent.delete(`${api}/books/delete/${bookid}`).expect(200);
    await agent.delete(`${api}/books/delete/${bookid}`).expect(404);
  });

  it('rejects unsafe image links and bad prices', async () => {
    const { agent } = await signInAdmin();
    for (const url of ['javascript:alert(1)', '//evil.test/x.png', 'cover.jpg']) {
      const res = await agent.post(`${api}/books/add-book`).send(newBook({ url })).expect(400);
      expect(res.body.errors).toHaveProperty('url');
    }
    await agent.post(`${api}/books/add-book`).send(newBook({ price: -1 })).expect(400);
    await agent.post(`${api}/books/add-book`).send(newBook({ price: 1.999 })).expect(400);
    await agent.post(`${api}/books/add-book`).send(newBook({ price: '' })).expect(400);
  });
});
