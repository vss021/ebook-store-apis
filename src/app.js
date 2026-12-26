import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { errorHandler, routeNotFound } from './middleware/errors.js';
import { apiLimiter, authLimiter, corsPolicy, rejectForeignOrigins } from './middleware/security.js';
import { bookRoutes } from './modules/books/book.routes.js';
import { cartRoutes } from './modules/cart/cart.routes.js';
import { favoriteRoutes } from './modules/favorites/favorite.routes.js';
import { orderRoutes } from './modules/orders/order.routes.js';
import { userRoutes } from './modules/users/user.routes.js';

export function createApp({ authRateLimit } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  app.get('/health', (_req, res) => {
    const databaseUp = mongoose.connection.readyState === 1;
    res.status(databaseUp ? 200 : 503).json({ status: databaseUp ? 'ok' : 'unavailable' });
  });

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(corsPolicy);
  app.use(rejectForeignOrigins);

  const api = express.Router();
  api.use(apiLimiter());
  api.use(express.json({ limit: '50kb' }));
  api.use(cookieParser());
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  api.use('/user', userRoutes(authLimiter(authRateLimit)));
  api.use('/books', bookRoutes);
  api.use('/cart', cartRoutes);
  api.use('/favorite', favoriteRoutes);
  api.use('/order', orderRoutes);
  app.use('/api/v1', api);

  app.use(routeNotFound);
  app.use(errorHandler);
  return app;
}
