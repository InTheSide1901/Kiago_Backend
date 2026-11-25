const usuarioAdminRepository = require('../repositories/usuarioAdminRepository');

async function getUsuariosAdmin() {
  return usuarioAdminRepository.obtenerUsuariosAdmin();
}

async function getDetalleUsuarioAdmin(usuarioId) {
  return usuarioAdminRepository.obtenerDetalleUsuarioAdmin(usuarioId);
}

module.exports = {
  getUsuariosAdmin,
  getDetalleUsuarioAdmin,
};