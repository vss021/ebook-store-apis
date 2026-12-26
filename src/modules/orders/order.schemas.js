import { z } from 'zod';
import { objectId, pageQuery } from '../../lib/validation.js';
import { ORDER_STATUSES } from './order.model.js';

const status = z.enum(ORDER_STATUSES, { error: 'Choose one of the listed statuses' });

export const orderParams = z.object({ id: objectId });
export const statusBody = z.object({ status });
export const orderListQuery = z.object({ ...pageQuery(20, 100), status: status.optional() });

/** Books and prices are never read from the client. The total only proves what the reader saw. */
export const placeOrderBody = z.object({ expectedTotal: z.number().min(0).optional() });
