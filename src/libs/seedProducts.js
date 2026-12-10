import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import { connectDB } from '../db.js';
import User from '../models/user.models.js';
import Product from '../models/product.models.js';

dotenv.config();

const imagesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../seeds');

const catalog = [
    { name: 'Audífonos inalámbricos', price: 899, quantity: 12, file: 'audifonos.jpg' },
    { name: 'Teclado mecánico', price: 1299, quantity: 8, file: 'teclado.jpg' },
    { name: 'Mouse inalámbrico', price: 349, quantity: 20, file: 'mouse.jpg' },
    { name: 'Bocina Bluetooth', price: 599, quantity: 10, file: 'bocina.jpg' },
    { name: 'Cargador USB-C', price: 449, quantity: 15, file: 'cargador.jpg' },
    { name: 'Mochila para laptop', price: 799, quantity: 6, file: 'mochila.jpg' },
];

const seedProducts = async () => {
    try {
        cloudinary.config({
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
            api_key: process.env.CLOUDINARY_API_KEY,
            api_secret: process.env.CLOUDINARY_API_SECRET,
        });

        await connectDB();
        if (mongoose.connection.readyState !== 1) {
            console.log('No se pudo conectar a la base de datos');
            process.exit(1);
        }

        const admin = await User.findOne({ email: process.env.SETUP_ADMIN_EMAIL });
        if (!admin) {
            console.log('No existe el administrador. Ejecuta npm run setup primero.');
            process.exit(1);
        }

        for (const item of catalog) {
            const exists = await Product.findOne({ name: item.name });
            if (exists) {
                console.log('Ya existe: ' + item.name);
                continue;
            }

            const uploaded = await cloudinary.uploader.upload(path.join(imagesDir, item.file), {
                folder: 'productos',
            });

            await Product.create({
                name: item.name,
                price: item.price,
                quantity: item.quantity,
                image: uploaded.secure_url,
                user: admin._id,
            });
            console.log('Creado: ' + item.name);
        }

        console.log('Catálogo listo');
        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.log(error);
        console.log('Error al cargar los productos');
        process.exit(1);
    }
};

seedProducts();
