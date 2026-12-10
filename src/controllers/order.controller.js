import Product from '../models/product.models.js';
import Orders from '../models/order.models.js';

const STATUSES = ['received', 'confirmed', 'cancelled', 'delivered'];

export const createOrder = async (req, res) => {
    try {
        const CONST_IVA = 0.16;
        const { items, payment } = req.body;
        const productIds = items.map((item) => item.productId);
        const products = await Product.find({ _id: { $in: productIds } });
        const productsById = new Map(products.map((prod) => [prod._id.toString(), prod]));

        const orderItems = [];
        for (const item of items) {
            const product = productsById.get(item.productId);
            if (!product) {
                return res.status(400)
                    .json({ message: ['Producto ' + item.productId + ' no encontrado en la base de datos'] });
            }
            if (product.quantity < item.quantity) {
                return res.status(400)
                    .json({ message: ['No hay suficiente stock en existencia para el producto ' + product.name] });
            }
            orderItems.push({
                productId: product._id,
                name: product.name,
                quantity: item.quantity,
                price: product.price,
            });
        }

        const subTotal = Number(orderItems.reduce((acc, item) => acc + item.price * item.quantity, 0).toFixed(2));
        const iva = Number((subTotal * CONST_IVA).toFixed(2));
        const total = Number((subTotal + iva).toFixed(2));
        const totalProducts = orderItems.reduce((acc, item) => acc + item.quantity, 0);

        for (const item of orderItems) {
            const result = await Product.updateOne(
                { _id: item.productId, quantity: { $gte: item.quantity } },
                { $inc: { quantity: -item.quantity } },
            );
            if (result.modifiedCount === 0) {
                return res.status(500)
                    .json({ message: ['No hay suficiente stock en existencia para el producto ' + item.name] });
            }
        }

        const order = await Orders.create({
            user: req.user.id,
            items: orderItems,
            subTotal,
            iva,
            total,
            totalProducts,
            payment,
            status: 'received',
        });
        res.json(order);
    } catch (error) {
        console.log(error);
        res.status(400)
            .json({ message: ['Error al crear la orden'] });
    }
};

export const updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!STATUSES.includes(status)) {
            return res.status(400)
                .json({ message: ['Error al actualizar la orden'] });
        }

        const dbOrder = await Orders.findById(id);
        if (!dbOrder) {
            return res.status(400)
                .json({ message: ['Error al actualizar la orden, orden no encontrada'] });
        }

        if (dbOrder.status === 'cancelled' && status !== 'cancelled') {
            return res.status(400)
                .json({ message: ['Error al actualizar la orden, no se puede cambiar el estado de una orden cancelada'] });
        }

        const order = await Orders.findByIdAndUpdate(id, { status }, { new: true });
        if (!order) {
            return res.status(400)
                .json({ message: ['Error al actualizar la orden, orden no encontrada'] });
        }

        if (status === 'cancelled' && dbOrder.status !== 'cancelled') {
            await Promise.all(order.items.map(async (item) => {
                const productId = item.productId?._id || item.productId;
                await Product.findByIdAndUpdate(productId, {
                    $inc: { quantity: item.quantity },
                });
            }));
        }

        res.json(order);
    } catch (error) {
        console.log(error);
        res.status(400)
            .json({ message: ['Error al actualizar la orden'] });
    }
};

const orderQuery = () => Orders.find()
    .sort({ createdAt: -1 })
    .populate({
        path: 'items.productId',
        model: 'Product',
        select: 'image',
    });

export const getAllOrders = async (req, res) => {
    try {
        const orders = await orderQuery();
        res.json(orders);
    } catch (error) {
        console.log(error);
        res.status(400)
            .json({ message: ['Error al obtener todas las ordenes'] });
    }
};

export const getUserOrders = async (req, res) => {
    try {
        const orders = await Orders.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .populate({
                path: 'items.productId',
                model: 'Product',
                select: 'image',
            });
        res.json(orders);
    } catch (error) {
        console.log(error);
        res.status(400)
            .json({ message: ['Error al obtener todas las ordenes'] });
    }
};

export const getOrderById = async (req, res) => {
    try {
        const order = await Orders.findById(req.params.id)
            .populate({
                path: 'items.productId',
                model: 'Product',
                select: 'image',
            });
        if (!order) {
            return res.status(404)
                .json({ message: ['Error no se encontró la orden'] });
        }
        res.json(order);
    } catch (error) {
        console.log(error);
        res.status(400)
            .json({ message: ['Error al obtener la orden'] });
    }
};

export const deleteOrder = async (req, res) => {
    try {
        const order = await Orders.findById(req.params.id);
        if (!order) {
            return res.status(404)
                .json({ message: ['Error no se encontró la orden para eliminar'] });
        }
        if (order.status !== 'cancelled') {
            return res.status(400)
                .json({ message: ['Error, solo se pueden eliminar ordenes canceladas'] });
        }
        await Orders.findByIdAndDelete(req.params.id);
        res.json(order);
    } catch (error) {
        console.log(error);
        res.status(400)
            .json({ message: ['Error al obtener la orden'] });
    }
};
