import mongoose from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { Book } from '../src/modules/books/book.model.js';
import { Order } from '../src/modules/orders/order.model.js';
import { User } from '../src/modules/users/user.model.js';
import { api, createBook, guest, signIn, signInAdmin } from './helpers.js';

const addToCart = (agent, book) => agent.put(`${api}/cart/add`).send({ bookid: book.id }).expect(200);
const cartOf = async (agent) => (await agent.get(`${api}/cart/cart-data`).expect(200)).body.data;
const placeOrder = (agent, body = {}) => agent.post(`${api}/order/place-order`).send(body);
const orderFor = (user, book, fields) => Order.create({ user: user._id, book: book._id, title: book.title, price: book.price, ...fields });

describe('cart and favourites', () => {
  it('need a session, and hold each book once', async () => {
    const book = await createBook();
    await guest().put(`${api}/cart/add`).send({ bookid: book.id }).expect(401);
    await guest().get(`${api}/favorite/get`).expect(401);
    const { agent } = await signIn();
    for (const [add, get, remove] of [
      ['cart/add', 'cart/cart-data', `cart/remove/${book.id}`],
      ['favorite/add', 'favorite/get', 'favorite/remove'],
    ]) {
      await agent.put(`${api}/${add}`).send({ bookid: book.id }).expect(200);
      expect((await agent.put(`${api}/${add}`).send({ bookid: book.id }).expect(200)).body.data.added).toBe(false);
      expect((await agent.get(`${api}/${get}`)).body.data).toHaveLength(1);
      await agent.put(`${api}/${remove}`).send({ bookid: book.id }).expect(200);
      expect((await agent.get(`${api}/${get}`)).body.data).toHaveLength(0);
    }
    await agent.put(`${api}/cart/add`).send({ bookid: String(new mongoose.Types.ObjectId()) }).expect(404);
  });
});

describe('placing an order', () => {
  it('uses the server cart and price, snapshots them and empties the cart', async () => {
    const { agent, user } = await signIn();
    const book = await createBook({ price: 20 });
    await addToCart(agent, book);
    await placeOrder(agent, { order: [{ _id: book.id, price: 0.01 }] }).expect(201);
    await Book.updateOne({ _id: book._id }, { price: 99, title: 'Renamed' });
    const [order] = await Order.find({ user: user._id }).lean();
    expect(order).toMatchObject({ price: 20, title: 'Walden', status: 'Order Placed' });
    expect(await cartOf(agent)).toEqual([]);
    expect((await placeOrder(agent).expect(409)).body.code).toBe('CART_EMPTY');
  });

  it('places one order when submitted several times at once', async () => {
    const { agent } = await signIn();
    await addToCart(agent, await createBook({ title: 'A' }));
    await addToCart(agent, await createBook({ title: 'B' }));
    const statuses = (await Promise.all([1, 2, 3, 4].map(() => placeOrder(agent)))).map((res) => res.status).sort();
    expect(statuses).toEqual([201, 409, 409, 409]);
    expect(await Order.countDocuments()).toBe(2);
  });

  it('stops when the total is not the one the reader saw', async () => {
    const { agent } = await signIn();
    const book = await createBook({ price: 10 });
    await addToCart(agent, book);
    await Book.updateOne({ _id: book._id }, { price: 12 });
    expect((await placeOrder(agent, { expectedTotal: 10 }).expect(409)).body.code).toBe('CART_CHANGED');
    await placeOrder(agent, { expectedTotal: 12 }).expect(201);
  });

  it('gives the cart back when saving the orders fails', async () => {
    const { agent } = await signIn();
    await addToCart(agent, await createBook());
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failure = vi.spyOn(Order, 'insertMany').mockRejectedValueOnce(new Error('disk full at /secret'));
    const res = await placeOrder(agent).expect(500);
    expect(res.text).not.toContain('secret');
    failure.mockRestore();
    log.mockRestore();
    expect(await cartOf(agent)).toHaveLength(1);
  });
});

describe('order lists', () => {
  it('show a reader only their own orders, and an admin everyone’s with delivery details only', async () => {
    const reader = await signIn();
    const other = await signIn('other');
    const admin = await signInAdmin();
    const book = await createBook();
    await orderFor(reader.user, book);
    await orderFor(other.user, book);
    for (const path of ['all-order', 'my-orders']) {
      const own = await reader.agent.get(`${api}/order/${path}`).expect(200);
      expect(own.body.data).toHaveLength(1);
      expect(own.body.data[0]).not.toHaveProperty('user');
    }
    const all = await admin.agent.get(`${api}/order/all-order`).expect(200);
    expect(all.body.data).toHaveLength(2);
    expect(Object.keys(all.body.data[0].user).sort()).toEqual(['address', 'email', 'userName']);
    await guest().get(`${api}/order/all-order`).expect(401);
  });

  it('survive a deleted book in carts, favourites and old orders without a snapshot', async () => {
    const { agent, user } = await signIn();
    const admin = await signInAdmin();
    const book = await createBook({ title: 'Going' });
    const vanished = new mongoose.Types.ObjectId();
    await addToCart(agent, book);
    await agent.put(`${api}/favorite/add`).send({ bookid: book.id }).expect(200);
    await Order.collection.insertMany([
      { user: user._id, book: book._id, status: 'Order Placed' },
      { user: user._id, book: vanished, status: 'Cenceled' },
    ]);
    await admin.agent.delete(`${api}/books/delete/${book.id}`).expect(200);
    expect(await cartOf(agent)).toEqual([]);
    expect((await agent.get(`${api}/favorite/get`)).body.data).toEqual([]);
    const { data } = (await agent.get(`${api}/order/my-orders`).expect(200)).body;
    expect(data[1]).toMatchObject({ title: 'Going', price: 7.5, bookId: null });
    expect(data[0]).toMatchObject({ title: null, status: 'Canceled' });
  });

  it('finds old status spellings under the correct status', async () => {
    const { user } = await signIn();
    const admin = await signInAdmin();
    await Order.collection.insertOne({ user: user._id, book: new mongoose.Types.ObjectId(), status: 'Dellivered' });
    const res = await admin.agent.get(`${api}/order/all-order`).query({ status: 'Delivered' }).expect(200);
    expect(res.body.data[0].status).toBe('Delivered');
  });
});

describe('canceling and status', () => {
  it('lets a reader cancel only their own order, only while it is placed', async () => {
    const reader = await signIn();
    const other = await signIn('other');
    const book = await createBook();
    const placed = await orderFor(reader.user, book);
    const shipped = await orderFor(reader.user, book, { status: 'Out For Delivery' });
    await other.agent.put(`${api}/order/cancel/${placed.id}`).expect(404);
    await reader.agent.put(`${api}/order/cancel/${shipped.id}`).expect(409);
    await reader.agent.put(`${api}/order/cancel/${placed.id}`).expect(200);
    await reader.agent.put(`${api}/order/cancel/${placed.id}`).expect(409);
    expect((await Order.findById(placed.id)).status).toBe('Canceled');
    const old = await Order.collection.insertOne({ user: reader.user._id, book: book._id, status: 'Order placed' });
    await reader.agent.put(`${api}/order/cancel/${old.insertedId}`).expect(200);
  });

  it('lets only an admin set a listed status, and never revive a canceled order', async () => {
    const reader = await signIn();
    const admin = await signInAdmin();
    const order = await orderFor(reader.user, await createBook());
    const setStatus = (agent, status) => agent.put(`${api}/order/order-status/${order.id}`).send({ status });
    await setStatus(reader.agent, 'Delivered').expect(403);
    await setStatus(admin.agent, 'Deliverd').expect(400);
    await setStatus(admin.agent, 'Out For Delivery').expect(200);
    await setStatus(admin.agent, 'Canceled').expect(200);
    await setStatus(admin.agent, 'Delivered').expect(409);
  });
});

describe('app', () => {
  it('answers health, unknown paths and broken JSON in one format', async () => {
    await guest().get('/health').expect(200, { status: 'ok' });
    expect((await guest().get('/nope').expect(404)).body.code).toBe('NOT_FOUND');
    const broken = await guest().post(`${api}/user/login`).type('json').send('{"a":').expect(400);
    expect(broken.body.code).toBe('INVALID_JSON');
    expect(await User.countDocuments()).toBe(0);
  });
});
