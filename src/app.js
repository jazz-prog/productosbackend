import express from 'express';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import { sanitizeMongoInput } from 'express-v5-mongo-sanitize';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

//Importamos las rutas para usuarios
import authRoutes from './routes/auth.routes.js';

//Importamos las rutas para productos
import productRoutes from './routes/products.routes.js';
import orderRoutes from './routes/order.routes.js';

//Configuramos la lectura de variables de ambiente para la URL del BackEnd
dotenv.config();
console.log('BackEnd ', process.env.BASE_URL_BACKEND);
console.log('FrontEnd ', process.env.BASE_URL_FRONTEND);

const app = express();

app.use(helmet({ //Protege las aplicaciones web de ataques como XSS
    strictTransportSecurity: {
        maxAge: 31536000, //Le indica al navegador que durante el proximo año solo permita conexiones del dominio por https
        includeSubDomains: true, //Que aplique la misma politica en caso de que existan subdominios
    },
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"], //Todo lo que no tenga una directiva propia, imágenes, fuentes, solo se carguen desde el propio dominio
            scriptSrc: ["'self'"], //Bloquea los <scripts> que vengan de otros dominios, solo se permiten del mismo dominio (self)
            objectSrc: ["'none'"], //Prohibe <object> o <embeded> para plugins antiguos que ejecutaban código
            baseUri: ["'self'"], //Impide que se inyecte una etiqueta <base> para cambiar rutas relativas de la página
            frameAncestors: ["'none'"], //Para prevenir ataques con <iframe> de clickjacking
        },
    },
    frameguard: { action: 'deny' }, // X-Frame-Options - Protección antigua contra Clickjacking
    noSniff: true, // X-Content-Type-Options - Protección por ejemplo, para prevenir que una imagen se ejecute como script
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }, //Protección contra carga de recursos externos desde otros dominios
    crossOriginResourcePolicy: { policy: 'cross-origin' }, //Permite que el FrontEnd en otro puerto lea la API
}));

//No permitir el uso de camara, microfono y geolocalización
app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
});

app.use(morgan('dev')); //Imprime a consola las peticiones a Request
app.use(express.json()); //Convierte las peticiones req a JSON
app.use(sanitizeMongoInput); //Sanitizar o limpiar las peticiones de mongodb
app.use(cookieParser()); //Convierte las cookies en un objeto JSON
app.use(cors({ //Para la protección de peticiones externas al backend
    origin: [
        process.env.BASE_URL_BACKEND,
        process.env.BASE_URL_FRONTEND,
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
    credentials: true,
}));
app.use(express.urlencoded({ extended: false }));

//Configuración para prevenir múltiples peticiones al backend
const scanLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // Máximo 100 peticiones por ventana
    message: { error: 'Demasiadas peticiones, intente más tarde' },
    standardHeaders: true, // Devuelve los headers de error
    legacyHeaders: false, // No devolver los headers de error
});
app.use(scanLimiter); //Agregamos el escaneo a la app

// Indicamos que el servidor utilice el objeto authRoutes
app.use('/api/auth', authRoutes);
app.use('/api', authRoutes); // /api/login o /api/register
app.use('/api', productRoutes);
app.use('/api', orderRoutes);

app.get('/', (req, res) => {
    res.json({
        message: 'Bienvenido al API Rest de Productos',
        version: '1.0.0',
        rutasDisponibles: [
            { endpoint: '/api/register', method: 'POST', description: 'Registrar un nuevo usuario' },
            { endpoint: '/api/login', method: 'POST', description: 'Iniciar sesión' },
            { endpoint: '/', method: 'GET', description: 'Ruta inicial de la aplicación' },
        ],
    });
});

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'Productos API se está ejecutando correctamente',
    });
});

export default app;
