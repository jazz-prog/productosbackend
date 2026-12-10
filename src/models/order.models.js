import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    items: [
        {
            productId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Product',
            },
            name: {
                type: String,
                required: true,
            },
            price: {
                type: Number,
                required: true,
            },
            quantity: {
                type: Number,
                required: true,
                min: 1,
            },
        },
    ],
    subTotal: {
        type: Number,
        required: true,
    },
    iva: {
        type: Number,
        required: true,
    },
    total: {
        type: Number,
        required: true,
    },
    totalProducts: {
        type: Number,
        required: true,
    },
    payment: {
        paymentMethod: {
            type: String,
            required: true,
            enum: ['card', 'pickup', 'transfer', 'cash'],
            default: 'card',
        },
        cardDetails: {
            cardNumber: {
                type: String,
                trim: true,
                required: function requiredCard() {
                    return this.payment.paymentMethod === 'card';
                },
            },
        },
        shippingAddress: {
            address: {
                type: String,
                required: function requiredAddress() {
                    return this.payment.paymentMethod === 'card';
                },
                trim: true,
            },
            name: {
                type: String,
                required: function requiredName() {
                    return this.payment.paymentMethod === 'card';
                },
                trim: true,
            },
            phone: {
                type: String,
                required: function requiredPhone() {
                    return this.payment.paymentMethod === 'card';
                },
                trim: true,
                validate: {
                    validator: (value) => /^[\d\s+\-()]{7,20}$/.test(value || ''),
                    message: 'no es un número de teléfono válido',
                },
            },
        },
        userName: {
            type: String,
            trim: true,
            required: function requiredPickupName() {
                return this.payment.paymentMethod === 'pickup';
            },
        },
    },
    status: {
        type: String,
        enum: ['received', 'confirmed', 'cancelled', 'delivered'],
        default: 'received',
    },
}, { timestamps: true });

export default mongoose.model('Orders', OrderSchema);
