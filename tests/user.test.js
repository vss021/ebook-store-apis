import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/modules/users/user.model.js';
import { PASSWORD, api, guest, signIn } from './helpers.js';

const account = { userName: 'asha', email: 'Asha@Shop.test', password: 'long enough', address: '1 Library Lane' };

describe('sign-up', () => {
  it('creates a user, ignores a role in the body and never returns the password', async () => {
    const res = await guest().post(`${api}/user/sign-up`).send({ ...account, role: 'admin', tokenVersion: 9 }).expect(201);
    expect(res.body.data).toMatchObject({ userName: 'asha', email: 'asha@shop.test', role: 'user' });
    expect(res.text).not.toMatch(/password"|\$2/);
    const saved = await User.findOne({ userName: 'asha' }).select('+password').lean();
    expect(saved.role).toBe('user');
    expect(saved.password).toMatch(/^\$2/);
  });

  it('reports each invalid field', async () => {
    const res = await guest().post(`${api}/user/sign-up`).send({ userName: 'a', email: 'x', password: '1', address: '' }).expect(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(['address', 'email', 'password', 'userName']);
  });

  it('rejects a username that differs only in case', async () => {
    await guest().post(`${api}/user/sign-up`).send(account).expect(201);
    const res = await guest().post(`${api}/user/sign-up`).send({ ...account, userName: 'ASHA', email: 'b@shop.test' }).expect(409);
    expect(res.body.errors).toHaveProperty('userName');
  });
});

describe('session', () => {
  it('sets an httpOnly cookie, keeps the token out of the body and restores through getuser', async () => {
    await guest().post(`${api}/user/sign-up`).send(account).expect(201);
    const agent = request.agent(createApp());
    const login = await agent.post(`${api}/user/login`).send({ userName: 'asha', password: account.password }).expect(200);
    expect(login.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Lax/i);
    expect(login.body).not.toHaveProperty('token');
    const me = await agent.get(`${api}/user/getuser`).expect(200);
    expect(me.body.data.userName).toBe('asha');
    await agent.post(`${api}/user/logout`).expect(200);
    await agent.get(`${api}/user/getuser`).expect(401);
  });

  it('gives the same answer for a wrong password and an unknown user', async () => {
    await signIn('asha');
    const wrong = await guest().post(`${api}/user/login`).send({ userName: 'asha', password: 'nope' }).expect(401);
    const unknown = await guest().post(`${api}/user/login`).send({ userName: 'nobody', password: 'nope' }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('does not accept query operators as credentials', async () => {
    await signIn('asha');
    await guest().post(`${api}/user/login`).send({ userName: { $ne: null }, password: { $ne: null } }).expect(400);
  });

  it('ignores the id header and bearer token the old client sent', async () => {
    const { user } = await signIn();
    await guest().get(`${api}/user/getuser`).set({ id: String(user._id), authorization: 'Bearer x' }).expect(401);
  });

  it('refuses a state change from another site', async () => {
    const { agent } = await signIn();
    await agent.put(`${api}/user/update-address`).set('Origin', 'https://evil.test').send({ address: 'Somewhere else' }).expect(403);
    await agent.put(`${api}/user/update-address`).set('Origin', 'http://shop.test').send({ address: 'Somewhere else' }).expect(200);
  });

  it('limits repeated login attempts', async () => {
    const limited = createApp({ authRateLimit: 2 });
    const attempt = () => request(limited).post(`${api}/user/login`).send({ userName: 'x', password: 'y' });
    await attempt().expect(401);
    await attempt().expect(401);
    expect((await attempt().expect(429)).body.code).toBe('RATE_LIMITED');
  });
});

describe('profile', () => {
  it('updates only the address', async () => {
    const { agent, user } = await signIn();
    await agent.put(`${api}/user/update-address`).send({ address: '9 New Street', role: 'admin', email: 'x@y.z' }).expect(200);
    expect(await User.findById(user._id).lean()).toMatchObject({ address: '9 New Street', role: 'user', email: 'reader@shop.test' });
  });

  it('changes the password, keeps this session and ends the others', async () => {
    const { agent } = await signIn();
    const other = request.agent(createApp());
    await other.post(`${api}/user/login`).send({ userName: 'reader', password: PASSWORD }).expect(200);
    await agent.put(`${api}/user/change-password`).send({ currentPassword: 'wrong', newPassword: 'brand new one' }).expect(400);
    await agent.put(`${api}/user/change-password`).send({ currentPassword: PASSWORD, newPassword: 'brand new one' }).expect(200);
    await agent.get(`${api}/user/getuser`).expect(200);
    await other.get(`${api}/user/getuser`).expect(401);
    await guest().post(`${api}/user/login`).send({ userName: 'reader', password: 'brand new one' }).expect(200);
  });
});
