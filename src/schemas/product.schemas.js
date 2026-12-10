import { z } from 'zod';

export const productSchema = z.object({
    name: z.string('Nombre de producto requerido')
        .trim()
        .min(3, 'El nombre del producto debe tener al menos 3 caracteres'),
    price: z.string('Precio del producto requerido')
        .transform((val) => parseFloat(val))
        .pipe(
            z.number('Precio del producto requerido')
                .positive('El precio debe de ser mayor a 0')
                .refine((val) => !isNaN(val), { error: 'El precio debe ser un número válido' }),
        ),
    quantity: z.string('Cantidad del producto requerida')
        .transform((val) => parseInt(val))
        .pipe(
            z.number()
                .int({ error: 'Cantidad del producto requerida' })
                .min(0, { error: 'La cantidad debe ser mayor o igual a 0' })
                .refine((val) => !isNaN(val), { error: 'La cantidad debe ser un número válido' }),
        ),
});

export const productUpdateSchema = z.object({
    name: z.string('Nombre de producto requerido')
        .trim()
        .min(3, 'El nombre del producto debe tener al menos 3 caracteres'),
    price: z.number('Precio del producto requerido')
        .positive('El número debe ser mayor a 0'),
    quantity: z.number('La cantidad debe ser un número válido')
        .int('La cantidad debe ser un número entero')
        .min(0, 'La cantidad debe ser mayor o igual a 0'),
}); //Fin de productUpdateSchema
