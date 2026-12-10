import User from '../models/user.models.js';
import Role from '../models/roles.models.js';
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createAccessToken } from '../libs/jwt.js';
import { TOKEN_SECRET } from '../config.js';
import dotenv from 'dotenv';

//Configuramos las variables de entorno
dotenv.config();

//Obtenemos el rol del usuario para el registro de usuarios
const roleUser = process.env.SETUP_ROLE_USER;
//Obtenemos el rol de administrador para el login
const roleAdmin = process.env.SETUP_ROLE_ADMIN;

const setTokenCookie = (res, token) => {
    //Verificamos si el token de inicio de sesión lo generamos para el entorno local
    //de desarrollo, o lo generamos para el servidor en la nube
    if (process.env.ENVIRONMENT == 'local') {
        res.cookie('token', token, {
            sameSite: 'lax', //Para indicar que el back y front son locales para desarrollo
            httpOnly: true, //Para que JavaScript del navegador no pueda leerla y no inyecte XSS
        });
    } else { //El back y el front se encuentran en distintos servidores remotos
        res.cookie('token', token, {
            sameSite: 'none', //Para peticiones remotas
            secure: true, //Para activar https en deployment
            httpOnly: true, //Para que JavaScript del navegador no pueda leerla y no inyecte XSS
        });
    } //Fin de if(process.env.ENVIRONMENT)
};

//Función para registrar usuarios
export const register = async (req, res) => {
    const { username, email, password } = req.body;

    try {
        //Validamos que el email no esté registrado en la base de datos
        const userFound = await User.findOne({ email });

        if (userFound) //Ya se encuentra este email registrado en la db
            return res.status(400) //Retornamos error en el registro
                .json({ message: ['El email ya está registrado'] });

        const passwordHash = await bcryptjs.hash(password, 10);

        //Obtenemos el rol por defecto para usuarios
        //Y lo agregamos al usuario para guardarlo en la db con ese rol
        const role = await Role.findOne({ role: roleUser });
        if (!role) //No se encuentra el rol de usuarios inicializado
            return res.status(400) //Retornamos error en el registro
                .json({ message: ['El rol para usuarios no está definido'] });

        const newUser = new User({
            username,
            email,
            password: passwordHash,
            role: role._id,
        });
        const userSaved = await newUser.save();

        //Generamos la cookie de inicio de sesión
        const token = await createAccessToken({ id: userSaved._id });
        setTokenCookie(res, token);

        res.json({
            username: userSaved.username,
            email: userSaved.email,
            isAdmin: false,
        });
    } catch (error) {
        console.log(error);
        res.status(400)
            .json({ message: ['Error al registrar usuario'] });
    }
};

//Función para iniciar sesión
export const login = async (req, res) => {
    const { email, password } = req.body;

    try {
        //Buscamos el email en la bd
        const userFound = await User.findOne({ email });

        if (!userFound) //No se encuentra en la bd
            return res.status(400)
                .json({ message: ['Usuario no encontrado'] });

        //Comparamos el password que envió el usuario con el de la bd
        const isMatch = await bcryptjs.compare(password, userFound.password);
        if (!isMatch) //No coinciden
            return res.status(400)
                .json({ message: ['Password no coincide'] });

        //Existe en la bd y su password es correcto
        //Generamos el token de inicio de sesión y retornamos sus datos
        const token = await createAccessToken({ id: userFound._id });
        setTokenCookie(res, token);

        //Obtenemos el rol del usuario, para comprobar si el usuario
        //que inicia sesión es administrador o usuario regular, además, de verificar
        //que el rol exista en la base de datos
        const role = await Role.findById(userFound.role);
        if (!role) //No se encuentra el rol de usuarios inicializados
            return res.status(400) //Retornamos error en el login
                .json({ message: ['El rol para el usuario no está definido'] });

        //Consultamos si el usuario es administrador o regular
        const roleAdminDB = await Role.findOne({ role: roleAdmin });
        if (!roleAdminDB)
            return res.status(400)
                .json({ message: ['El rol para el usuario no está definido'] });

        let isAdmin = false;
        //Comprobamos si el rol del usuario es igual al rol administrador
        if (roleAdminDB.role === role.role)
            isAdmin = true;

        res.json({
            username: userFound.username,
            email: userFound.email,
            isAdmin: isAdmin,
        });
    } catch (error) {
        console.log(error);
        res.status(400)
            .json({ message: ['Error al iniciar sesión'] });
    }
};

export const logout = (req, res) => {
    res.cookie('token', '', {
        expires: new Date(0),
        httpOnly: true,
        sameSite: process.env.ENVIRONMENT == 'local' ? 'lax' : 'none',
        secure: process.env.ENVIRONMENT != 'local',
    });
    return res.sendStatus(200);
};

//Función para validar el token de inicio de sesión
export const verifyToken = async (req, res) => {
    try {
        const { token } = req.cookies;
        if (!token) //Si el token no existe en las cookies
            return res.status(401)
                .json({ message: ['No autorizado'] });

        const payload = jwt.verify(token, TOKEN_SECRET, { algorithms: ['HS256'] });

        //Buscamos el usuario del token en la base de datos y retornamos también los datos del rol
        const userFound = await User.findById(payload.id)
            .populate('role');

        if (!userFound)
            //Si no se encuentra el usuario que viene en el token
            return res.status(401)
                .json({ message: ['No autorizado'] });

        if (!userFound.role) //No se encuentra el rol del usuario
            return res.status(401)
                .json({ message: ['No autorizado, error en la cuenta, contacta al administrador'] });

        let isAdmin = false;
        //Comprobamos si el rol del usuario es igual al rol administrador
        if (roleAdmin === userFound.role.role)
            isAdmin = true;

        //Retornamos los datos del usuario
        res.json({
            username: userFound.username,
            email: userFound.email,
            isAdmin,
        });
    } catch (error) {
        return res.status(401)
            .json({ message: ['No autorizado'] });
    }
}; //Fin de verifyToken

//Función para perfil del usuario
export const profile = async (req, res) => {
    const userFound = await User.findById(req.user.id);

    if (!userFound) //No se encontró el ID en la BD
        return res.status(400)
            .json({ message: ['Usuario no encontrado'] });

    //Obtenemos el rol del usuario que inició sesión
    //y lo agregamos al return de los datos del usuario
    const role = await Role.findById(userFound.role);
    if (!role) //No se encuentra el rol de usuarios inicializados
        return res.status(400) //Retornamos error al obtener el rol en profile
            .json({ message: ['El rol para el usuario no está definido'] });

    res.json({
        username: userFound.username,
        email: userFound.email,
        role: role.role,
    });
}; //Fin de profile
