const db = require('../config/database');

async function obtenerEstadisticasAdmin() {
    const [[turistasRes]] = await db.query(
        'SELECT COUNT(*) AS total FROM usuarios WHERE rol_id = 3'
    );
    const [[duenosRes]] = await db.query(
        'SELECT COUNT(*) AS total FROM usuarios WHERE rol_id = 2'
    );
    const [[localesRes]] = await db.query(
        'SELECT COUNT(*) AS total FROM locales'
    );
    const [[comentariosRes]] = await db.query(
        'SELECT COUNT(*) AS total FROM resenas'
    );

    const [lugaresPopulares] = await db.query(`
        SELECT
            l.id AS lugarId,
            l.nombre AS titulo,
            COALESCE(c.nombre, 'Sin categoría') AS categoria,
            COUNT(r.id) AS comentarios,
            ROUND(COALESCE(AVG(r.puntuacion), 0), 1) AS promedioCalificacion
        FROM locales l
        LEFT JOIN categorias c ON l.categoria_id = c.id
        LEFT JOIN resenas r ON l.id = r.local_id
        GROUP BY l.id, l.nombre, c.nombre
        ORDER BY comentarios DESC, promedioCalificacion DESC
        LIMIT 3
    `);

    const [localesCon10Mas] = await db.query(`
        SELECT
            l.id AS lugarId,
            l.nombre AS titulo,
            COUNT(r.id) AS comentarios,
            ROUND(AVG(r.puntuacion), 1) AS estrellas
        FROM locales l
        INNER JOIN resenas r ON l.id = r.local_id
        GROUP BY l.id, l.nombre
        HAVING COUNT(r.id) >= 10
        ORDER BY estrellas DESC, comentarios DESC
    `);

    let mejorCalificado = null;
    let peorCalificado = null;

    if (localesCon10Mas.length >= 2) {
        mejorCalificado = localesCon10Mas[0];
        peorCalificado = localesCon10Mas[localesCon10Mas.length - 1];
    } else {
        const [[mejorGeneral]] = await db.query(`
            SELECT
                l.id AS lugarId,
                l.nombre AS titulo,
                COUNT(r.id) AS comentarios,
                ROUND(AVG(r.puntuacion), 1) AS estrellas
            FROM locales l
            INNER JOIN resenas r ON l.id = r.local_id
            GROUP BY l.id, l.nombre
            ORDER BY estrellas DESC, comentarios DESC
            LIMIT 1
        `);
        mejorCalificado = mejorGeneral || null;
        peorCalificado = null;
    }

    const [actividadRows] = await db.query(`
        SELECT
            sl.id,
            sl.estado,
            sl.nombre AS lugarTitulo,
            COALESCE(sl.updated_at, sl.created_at) AS creadoEn
        FROM solicitudes_locales sl
        WHERE LOWER(sl.estado) IN ('aprobado', 'rechazado', 'aprovado')
        ORDER BY COALESCE(sl.updated_at, sl.created_at) DESC
        LIMIT 20
    `);

    const actividad = actividadRows.map((row) => {
        const estadoNorm = String(row.estado || '').toLowerCase();
        const esAprobado = estadoNorm === 'aprobado' || estadoNorm === 'aprovado';
        return {
            id: row.id,
            estado: esAprobado ? 'aprobado' : 'rechazado',
            descripcion: esAprobado ? 'Local aprobado' : 'Local rechazado',
            lugarTitulo: row.lugarTitulo,
            creadoEn: row.creadoEn,
        };
    });

    return {
        trafico: {
            turistasRegistrados: Number(turistasRes.total) || 0,
            duenosRegistrados: Number(duenosRes.total) || 0,
            totalLocales: Number(localesRes.total) || 0,
            totalComentarios: Number(comentariosRes.total) || 0,
            mejorCalificado: mejorCalificado
                ? {
                      lugarId: mejorCalificado.lugarId,
                      titulo: mejorCalificado.titulo,
                      comentarios: Number(mejorCalificado.comentarios) || 0,
                      estrellas: Number(mejorCalificado.estrellas) || 0,
                  }
                : null,
            peorCalificado: peorCalificado
                ? {
                      lugarId: peorCalificado.lugarId,
                      titulo: peorCalificado.titulo,
                      comentarios: Number(peorCalificado.comentarios) || 0,
                      estrellas: Number(peorCalificado.estrellas) || 0,
                  }
                : null,
        },
        lugaresPopulares: lugaresPopulares.map((item) => ({
            lugarId: item.lugarId,
            titulo: item.titulo,
            categoria: item.categoria,
            comentarios: Number(item.comentarios) || 0,
            promedioCalificacion: Number(item.promedioCalificacion) || 0,
        })),
        actividad,
    };
}

module.exports = {
    obtenerEstadisticasAdmin,
};