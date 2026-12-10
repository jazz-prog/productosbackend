import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';

//Instanciar multer para procesar la imagen en memoria
//antes de enviarla a cloudinary
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
    },
}).single('image');

//Middleware para subir la imagen a cloudinary
export const uploadToCloudinary = async (req, res, next) => {
    //Tipos de archivos permitidos para subir a cloudinary
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];

    //Subimos la imagen a la memoria usando multer
    upload(req, res, async (err) => {
        try {
            if (err) {
                if (err.code === 'LIMIT_FILE_SIZE')
                    return res.status(400)
                        .json({ message: ['Tamaño máximo del archivo excedido'] });
                else
                    return res.status(400)
                        .json({ message: ['Error al subir la imagen'] });
            }

            if (!req.file) //Multer no pudo subir la imagen a memoria
                return res.status(400)
                    .json({ message: ['Error no se encontró la imagen'] });

            //Obtenemos el tipo mime del archivo real que envía el cliente
            //de los primeros bytes del archivo, para proteger de una falsificación
            //de imagen
            const realType = await fileTypeFromBuffer(req.file.buffer);

            if (!realType || !allowedMimes.includes(realType.mime)) {
                //Mimetype indica el tipo de imagen que se va a procesar
                //.jpg .png .webp...
                //Si el tipo de imagen no está en los tipos permitidos
                return res.status(400)
                    .json({ message: ['Tipo de archivo no permitido. Solo se permiten imagenes (JPG, PNG, WEBP)'] });
            }

            //Reconstruimos la imagen con sharp, reconstruyendo únicamente los pixeles
            //esto elimina cualquier script oculto dato adicional como metadatos que no
            //forman parte de la imagen
            //Si el archivo no es una imagen válida, se lanza un error
            const cleanImage = await sharp(req.file.buffer, { limitInputPixels: 4096 * 4996 })
                .rotate() //Respeta la orientación de la foto
                .toBuffer();

            //Convertimos la imagen limpia a base64 para
            //poderla almacenar como imagen en Cloudinary
            const base64Image = cleanImage.toString('base64');
            const dataUri = 'data:' + realType.mime + ';base64,' + base64Image;

            if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
                return res.status(400).json({
                    message: ['Faltan las claves de Cloudinary en backend/.env. Pega CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET, guarda el archivo y reinicia el backend.'],
                });
            }

            //Subimos la imagen a Cloudinary
            const uploadResponse = await cloudinary.uploader.upload(dataUri, {
                resource_type: 'image',
                allowed_formats: ['jpg', 'png', 'webp'],
            });

            //Cloudinary retorna en secure_url la versión HTTPS de la url
            req.image = uploadResponse.secure_url;

            //Si no hubo ningún error en el tipo de imagen, reconstruirla o subirla
            //ejecutamos la siguiente función
            next();
        } catch (error) {
            console.log(error);
            return res.status(400)
                .json({ message: [error.message] });
        }
    });
};
