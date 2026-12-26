import { Router } from 'express';
import { authenticateToken, requireAdmin } from '../../middleware/authenticateToken.js';
import { validate } from '../../middleware/validate.js';
import { orderListQuery, orderParams, placeOrderBody, statusBody } from './order.schemas.js';
import { cancelOwnOrder, listAllOrders, listOwnOrders, placeOrder, setOrderStatus } from './order.service.js';

const router = Router();
router.use(authenticateToken);

router.post('/place-order', validate({ body: placeOrderBody }), async (req, res) => {
  const order = await placeOrder(req.user._id, req.valid.body);
  const books = order.count === 1 ? '1 book' : `${order.count} books`;
  res.status(201).json({ message: `Order placed for ${books}. No payment was taken.`, data: order });
});

router.get('/my-orders', validate({ query: orderListQuery }), async (req, res) => {
  const { orders, pagination } = await listOwnOrders(req.user._id, req.valid.query);
  res.json({ message: 'OK', data: orders, pagination });
});

// Shared by the old admin list and the old order history: everyone's for an admin, else only your own.
router.get('/all-order', validate({ query: orderListQuery }), async (req, res) => {
  const { orders, pagination } =
    req.user.role === 'admin'
      ? await listAllOrders(req.valid.query)
      : await listOwnOrders(req.user._id, req.valid.query);
  res.json({ message: 'OK', data: orders, pagination });
});

router.put('/cancel/:id', validate({ params: orderParams }), async (req, res) => {
  await cancelOwnOrder(req.user._id, req.valid.params.id);
  res.json({ message: 'Order canceled.', data: null });
});

router.put(
  '/order-status/:id',
  requireAdmin,
  validate({ params: orderParams, body: statusBody }),
  async (req, res) => {
    const order = await setOrderStatus(req.valid.params.id, req.valid.body.status);
    res.json({ message: `Status set to “${order.status}”.`, data: order });
  },
);

export const orderRoutes = router;
