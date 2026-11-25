const estadisticasRepository = require('../repositories/estadisticasRepository');

async function getEstadisticasAdmin() {
    return estadisticasRepository.obtenerEstadisticasAdmin();
}

module.exports = {
    getEstadisticasAdmin,
};