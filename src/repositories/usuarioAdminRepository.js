const db = require('../config/database');

async function obtenerUsuariosAdmin() {
  const [rows] = await db.query(`
    SELECT
      u.id,
      u.rol_id,
      CASE
        WHEN u.rol_id = 2 THEN 'Dueño'
        WHEN u.rol_id = 3 THEN 'Turista'
        ELSE 'Administrador'
      END AS rol_nombre,
      u.nombre,
      u.apellido,
      u.email,
      u.telefono,
      u.foto_perfil,
      u.created_at,
      COUNT(DISTINCT l.id) AS total_locales,
      COUNT(DISTINCT r.id) AS total_resenas
    FROM usuarios u
    LEFT JOIN locales l ON l.usuario_id = u.id
    LEFT JOIN resenas r ON r.usuario_id = u.id
    WHERE u.rol_id IN (2, 3)
    GROUP BY
      u.id,
      u.rol_id,
      u.nombre,
      u.apellido,
      u.email,
      u.telefono,
      u.foto_perfil,
      u.created_at
    ORDER BY u.created_at DESC, u.id DESC
  `);

  return rows.map((row) => ({
    id: row.id,
    rol_id: Number(row.rol_id),
    rol_nombre: row.rol_nombre,
    nombre: row.nombre,
    apellido: row.apellido,
    email: row.email,
    telefono: row.telefono || null,
    foto_perfil: row.foto_perfil || null,
    created_at: row.created_at,
    total_locales: Number(row.total_locales) || 0,
    total_resenas: Number(row.total_resenas) || 0,
  }));
}

async function obtenerDetalleUsuarioAdmin(usuarioId) {
  const [locales] = await db.query(
    `
      SELECT
        l.id,
        l.nombre,
        TRIM(CONCAT(COALESCE(d.calle, ''), ' ', COALESCE(CAST(d.altura AS CHAR), ''))) AS direccion,
        l.created_at,
        COALESCE(c.nombre, 'Sin categoría') AS categoria
      FROM locales l
      LEFT JOIN direcciones d ON l.direccion_id = d.id
      LEFT JOIN categorias c ON l.categoria_id = c.id
      WHERE l.usuario_id = ?
      ORDER BY l.created_at DESC
    `,
    [usuarioId]
  );

  const [solicitudes] = await db.query(
    `
      SELECT
        sl.id,
        sl.nombre,
        sl.estado,
        sl.created_at,
        sl.updated_at,
        COALESCE(c.nombre, 'Sin categoría') AS categoria
      FROM solicitudes_locales sl
      LEFT JOIN categorias c ON sl.categoria_id = c.id
      WHERE sl.usuario_id = ?
      ORDER BY COALESCE(sl.updated_at, sl.created_at) DESC
    `,
    [usuarioId]
  );

  return { locales, solicitudes };
}

module.exports = {
  obtenerUsuariosAdmin,
  obtenerDetalleUsuarioAdmin,
};