import { z } from 'zod';

const cartItemSchema = z.object({
    productId: z.string('El id del producto es requerido')
        .regex(/^[0-9a-fA-F]{24}$/, 'El id de producto no es válido'),
    quantity: z.number('La cantidad debe ser un número válido')
        .int('La cantidad debe ser un número entero')
        .min(1, 'La cantidad debe ser mayor a 0'),
});

const cardDetailSchema = z.object({
    cardNumber: z.string('Terminación de tarjeta requerida')
        .trim()
        .regex(/^\d{4}$/, 'Terminación de tarjeta inválido'),
});

const shippingAddressSchema = z.object({
    address: z.string('La dirección es requerida')
        .trim()
        .min(5, 'La dirección debe tener al menos 5 caracteres'),
    name: z.string('El nombre es requerido')
        .trim()
        .min(3, 'El nombre debe tener al menos 3 caracteres'),
    phone: z.string('El teléfono es requerido')
        .trim()
        .min(7, 'El teléfono debe tener al menos 7 caracteres')
        .max(20, 'El teléfono no puede exceder 20 caracteres')
        .regex(/^[\d\s+\-()]{7,20}$/, 'Número de teléfono inválido'),
});

const paymentMethodSchema = z.discriminatedUnion('paymentMethod', [
    z.object({
        paymentMethod: z.literal('card'),
        cardDetails: cardDetailSchema,
        shippingAddress: shippingAddressSchema,
    }),
    z.object({
        paymentMethod: z.literal('pickup'),
        userName: z.string('El nombre es requerido')
            .trim()
            .min(3, 'El nombre debe tener al menos 3 caracteres'),
    }),
]);

export const orderSchema = z.object({
    items: z.array(cartItemSchema)
        .min(1, 'La orden debe tener al menos un producto'),
    payment: paymentMethodSchema,
    status: z.enum(['received', 'confirmed', 'cancelled', 'delivered']).default('received'),
});
