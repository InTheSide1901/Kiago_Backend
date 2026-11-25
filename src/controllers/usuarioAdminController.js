const usuarioAdminService = require('../services/usuarioAdminService');

async function getUsuariosAdmin(req, res) {
  try {
    const usuarios = await usuarioAdminService.getUsuariosAdmin();
    return res.status(200).json({ usuarios });
  } catch (error) {
    console.error('Error al obtener usuarios para admin:', error);
    return res.status(500).json({ message: 'Error interno al cargar usuarios.' });
  }
}

async function getDetalleUsuarioAdmin(req, res) {
  try {
    const usuarioId = Number(req.params.id);
    if (!usuarioId) {
      return res.status(400).json({ message: 'ID de usuario inválido.' });
    }
    const detalle = await usuarioAdminService.getDetalleUsuarioAdmin(usuarioId);
    return res.status(200).json(detalle);
  } catch (error) {
    console.error('Error al obtener detalle de usuario para admin:', error);
    return res.status(500).json({ message: 'Error interno al cargar el detalle del usuario.' });
  }
}

module.exports = {
  getUsuariosAdmin,
  getDetalleUsuarioAdmin,
};