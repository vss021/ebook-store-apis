import { Router } from 'express';
import { endSession, startSession } from '../../lib/session.js';
import { authenticateToken } from '../../middleware/authenticateToken.js';
import { validate } from '../../middleware/validate.js';
import { addressBody, changePasswordBody, loginBody, signUpBody } from './user.schemas.js';
import { changePassword, createUser, toPublicUser, updateAddress, verifyLogin } from './user.service.js';

export function userRoutes(authLimiter) {
  const router = Router();

  router.post('/sign-up', authLimiter, validate({ body: signUpBody }), async (req, res) => {
    const user = await createUser(req.valid.body);
    res.status(201).json({ message: 'Account created. Sign in to start reading.', data: toPublicUser(user) });
  });

  router.post('/login', authLimiter, validate({ body: loginBody }), async (req, res) => {
    const user = await verifyLogin(req.valid.body);
    startSession(res, user);
    res.json({ message: `Welcome back, ${user.userName}.`, data: toPublicUser(user) });
  });

  router.post('/logout', (_req, res) => {
    endSession(res);
    res.json({ message: 'You are signed out.', data: null });
  });

  router.get('/getuser', authenticateToken, (req, res) => {
    res.json({ message: 'OK', data: toPublicUser(req.user) });
  });

  router.put('/update-address', authenticateToken, validate({ body: addressBody }), async (req, res) => {
    const user = await updateAddress(req.user._id, req.valid.body.address);
    res.json({ message: 'Address saved.', data: toPublicUser(user) });
  });

  router.put(
    '/change-password',
    authLimiter,
    authenticateToken,
    validate({ body: changePasswordBody }),
    async (req, res) => {
      const user = await changePassword(req.user._id, req.valid.body);
      startSession(res, user);
      res.json({ message: 'Password changed. Other devices are signed out.', data: null });
    },
  );

  return router;
}
