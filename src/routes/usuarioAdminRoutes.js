const express = require('express');
const router = express.Router();
const usuarioAdminController = require('../controllers/usuarioAdminController');
const { verifyJWT } = require('../middlewares/authMiddleware');

router.get('/', verifyJWT, usuarioAdminController.getUsuariosAdmin);
router.get('/:id/detalle', verifyJWT, usuarioAdminController.getDetalleUsuarioAdmin);

module.exports = router;