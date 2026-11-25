const estadisticasService = require('../services/estadisticasService');

async function getEstadisticasAdmin(req, res) {
    try {
        const estadisticas = await estadisticasService.getEstadisticasAdmin();
        return res.status(200).json(estadisticas);
    } catch (error) {
        console.error('Error al obtener estadísticas del administrador:', error);
        return res.status(500).json({ message: 'Error interno al cargar las estadísticas.' });
    }
}

module.exports = {
    getEstadisticasAdmin,
};