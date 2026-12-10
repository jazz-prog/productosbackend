import { Router } from 'express';
import { authRequired } from '../middlewares/validateToken.js';
import { isAdmin } from '../middlewares/isAdmin.js';
import {
    createOrder,
    updateOrderStatus,
    getAllOrders,
    getUserOrders,
    getOrderById,
    deleteOrder,
} from '../controllers/order.controller.js';
import { validateSchema } from '../middlewares/validateSchema.js';
import { orderSchema } from '../schemas/order.schema.js';
import { validateId } from '../middlewares/validateId.js';

const router = Router();

router.post('/order', authRequired, validateSchema(orderSchema), createOrder);
router.put('/order/:id', authRequired, validateId(), updateOrderStatus);
router.get('/order', authRequired, isAdmin, getAllOrders);
router.get('/order/getuserorders', authRequired, getUserOrders);
router.get('/order/:id', authRequired, validateId(), getOrderById);
router.delete('/order/:id', authRequired, isAdmin, validateId(), deleteOrder);

export default router;
