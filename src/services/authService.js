const path = require('path');
const { PutObjectCommand } = require('@aws-sdk/client-s3');
const { s3Client, BUCKET_NAME } = require('../config/s3');
const authRepository = require('../repositories/authRepository');

const S3_BUCKET = BUCKET_NAME || 'pruebaubicacion-332625613852-us-east-1-an';
const S3_REGION = process.env.AWS_REGION || 'us-east-1';



const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/s3');
const { authRepoDuenio, findUserById } = require('../repositories/authRepository');

const FOTO_PERFIL_DEFAULT = 'https://pruebaubicacion-332625613852-us-east-1-an.s3.us-east-1.amazonaws.com/foto_default/Default_pfp.jpg';

async function registrarUsuario(data) {
    const { nombre, apellido, email, password, telefono, rol_id, foto_perfil } = data;

    const usuarioExistente = await authRepository.findUserByEmail(email);
    if (usuarioExistente) {
        throw new Error('CORREO_REGISTRADO');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Roles: 1(admin) 2(dueño) 3(turista) cualquier otro valor se considera turista.
    const rolesValidos = [1, 2, 3];
    const idRol = rolesValidos.includes(Number(rol_id)) ? Number(rol_id) : 3;

    const fotoAsignada = (foto_perfil && foto_perfil.trim()) || FOTO_PERFIL_DEFAULT;

    const insertId = await authRepository.createUser(
        idRol,
        nombre,
        apellido,
        email,
        passwordHash,
        telefono,
        fotoAsignada
    );

    const nuevoUsuario = {
        id: insertId,
        rol_id: idRol,
        nombre,
        apellido,
        email,
        telefono: telefono || null,
        foto_perfil: fotoAsignada
    };

    const token = jwt.sign(
        { id: nuevoUsuario.id, email: nuevoUsuario.email, rol_id: nuevoUsuario.rol_id, nombre: nuevoUsuario.nombre },
        JWT_SECRET,
        { expiresIn: '8h' }
    );

    return { token, usuario: nuevoUsuario };
}

async function loginUsuario(email, password) {
    const usuario = await authRepository.findUserByEmail(email);
    if (!usuario) {
        throw new Error('CREDENCIALES_INVALIDAS');
    }

    const isMatch = await bcrypt.compare(password, usuario.password_hash);
    if (!isMatch) {
        throw new Error('CREDENCIALES_INVALIDAS');
    }

    const userData = {
        id: usuario.id,
        rol_id: usuario.rol_id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        telefono: usuario.telefono,
        foto_perfil: usuario.foto_perfil,
        created_at: usuario.created_at
    };

    const token = jwt.sign(
        { id: userData.id, email: userData.email, rol_id: userData.rol_id, nombre: userData.nombre },
        JWT_SECRET,
        { expiresIn: '8h' }
    );

    return { token, usuario: userData };
}

async function obtenerPerfil(userId) {
    const usuario = await authRepository.findUserById(userId);
    if (!usuario) {
        throw new Error('USUARIO_NO_ENCONTRADO');
    }
    return usuario;
}

async function actualizarPerfil(id, datos) {
    const actualizado = await authRepoDuenio.actualizarDatosPersonales(id, datos);
    if (!actualizado) {
        throw new Error('No se pudo actualizar el perfil o el usuario no es dueño.');
    }
    return { mensaje: 'Datos personales actualizados correctamente.' };
}

async function cambiarPassword(id, { passActual, passNueva }) {
    const usuario = await authRepoDuenio.obtenerPorId(id); // Valida rol_id = 2
    if (!usuario) {
        throw new Error('Usuario no encontrado o no autorizado.');
    }

    const passwordValida = await bcrypt.compare(passActual, usuario.password_hash);
    if (!passwordValida) {
        throw new Error('La contraseña actual es incorrecta.');
    }

    const salt = await bcrypt.genSalt(10);
    const nuevoHash = await bcrypt.hash(passNueva, salt);

    await authRepoDuenio.actualizarPassword(id, nuevoHash);
    return { mensaje: 'Contraseña actualizada correctamente.' };
}
async function getActividadTurista(usuarioId) {
  return authRepository.obtenerActividadTurista(usuarioId);
}
async function actualizarPerfil(usuarioId, datos, file) {
  const payload = {
    nombre: datos.nombre?.trim(),
    apellido: datos.apellido?.trim(),
    telefono:
      datos.telefono === undefined
        ? undefined
        : String(datos.telefono).trim() || null,
  };

  if (file) {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const key = `perfiles/usuario-${usuarioId}-${Date.now()}${ext}`;

    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype || 'image/jpeg',
      })
    );

    payload.fotoPerfil = `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${key}`;
  }

  return authRepository.actualizarPerfilUsuario(usuarioId, payload);
}
module.exports = {
    registrarUsuario,
    loginUsuario,
    obtenerPerfil,
    actualizarPerfil,
    cambiarPassword,
    getActividadTurista,
    authRepoDuenio
};