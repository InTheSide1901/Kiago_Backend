const db = require('../config/database');



const FOTO_PERFIL_DEFAULT = 'https://pruebaubicacion-332625613852-us-east-1-an.s3.us-east-1.amazonaws.com/foto_default/Default_pfp.jpg';

async function findUserByEmail(email) {
    const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    return rows[0];
}

async function findUserById(id) {
    const [rows] = await db.query(`
        SELECT id, rol_id, nombre, apellido, email, telefono, foto_perfil, created_at 
        FROM usuarios 
        WHERE id = ?
    `, [id]);
    return rows[0];
}

async function createUser(rolId, nombre, apellido, email, passwordHash, telefono, fotoPerfil = FOTO_PERFIL_DEFAULT) {
    const [result] = await db.query(
        'INSERT INTO usuarios (rol_id, nombre, apellido, email, password_hash, telefono, foto_perfil, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
        [rolId, nombre, apellido, email, passwordHash, telefono || null, fotoPerfil || FOTO_PERFIL_DEFAULT]
    );
    return result.insertId;
}

class AuthRepository {
    async obtenerPorId(id) {
        const [rows] = await db.query('SELECT * FROM usuarios WHERE id = ? AND rol_id = 2', [id]);
        return rows[0];
    }

    async actualizarDatosPersonales(id, { nombre, apellido, email, telefono }) {
        const query = `
            UPDATE usuarios 
            SET nombre = ?, apellido = ?, email = ?, telefono = ? 
            WHERE id = ? AND rol_id = 2
        `;
        const [result] = await db.query(query, [nombre, apellido, email, telefono, id]);
        return result.affectedRows > 0;
    }

    async actualizarPassword(id, nuevoPasswordHash) {
        const query = `
            UPDATE usuarios 
            SET password_hash = ? 
            WHERE id = ? AND rol_id = 2
        `;
        const [result] = await db.query(query, [nuevoPasswordHash, id]);
        return result.affectedRows > 0;
    }
    
}
async function obtenerActividadTurista(usuarioId) {
  const [[favRes]] = await db.query(
    'SELECT COUNT(*) AS total FROM favoritos WHERE usuario_id = ?',
    [usuarioId]
  );

  const [[resRes]] = await db.query(
    'SELECT COUNT(*) AS total FROM resenas WHERE usuario_id = ?',
    [usuarioId]
  );

  const [[solRes]] = await db.query(
    'SELECT COUNT(*) AS total FROM solicitudes_locales WHERE usuario_id = ?',
    [usuarioId]
  );

  const [ultimasResenas] = await db.query(
    `
      SELECT
        r.id,
        r.puntuacion,
        r.comentario,
        r.created_at,
        l.nombre AS local_nombre
      FROM resenas r
      INNER JOIN locales l ON r.local_id = l.id
      WHERE r.usuario_id = ?
      ORDER BY r.created_at DESC
      LIMIT 5
    `,
    [usuarioId]
  );

  const [ultimasSolicitudes] = await db.query(
    `
      SELECT
        id,
        nombre,
        estado,
        created_at
      FROM solicitudes_locales
      WHERE usuario_id = ?
      ORDER BY created_at DESC
      LIMIT 5
    `,
    [usuarioId]
  );

  return {
    resumen: {
      favoritos: Number(favRes.total) || 0,
      resenas: Number(resRes.total) || 0,
      solicitudes: Number(solRes.total) || 0,
    },
    ultimasResenas,
    ultimasSolicitudes,
  };
}
async function actualizarPerfilUsuario(usuarioId, { nombre, apellido, telefono, fotoPerfil }) {
  const campos = [];
  const valores = [];

  if (nombre !== undefined) {
    campos.push('nombre = ?');
    valores.push(nombre);
  }
  if (apellido !== undefined) {
    campos.push('apellido = ?');
    valores.push(apellido);
  }
  if (telefono !== undefined) {
    campos.push('telefono = ?');
    valores.push(telefono);
  }
  if (fotoPerfil !== undefined) {
    campos.push('foto_perfil = ?');
    valores.push(fotoPerfil);
  }

  if (campos.length > 0) {
    valores.push(usuarioId);
    await db.query(
      `UPDATE usuarios SET ${campos.join(', ')} WHERE id = ?`,
      valores
    );
  }

  const [[usuarioActualizado]] = await db.query(
    `
      SELECT id, rol_id, nombre, apellido, email, telefono, foto_perfil, created_at
      FROM usuarios
      WHERE id = ?
    `,
    [usuarioId]
  );

  return usuarioActualizado;
}
module.exports = {
    findUserByEmail,
    findUserById,
    createUser,
    obtenerActividadTurista,
    actualizarPerfilUsuario,
    authRepoDuenio: new AuthRepository()
};