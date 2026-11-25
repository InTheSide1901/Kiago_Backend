const express = require('express');
const router = express.Router();
const estadisticasController = require('../controllers/estadisticasController');
const { verifyJWT } = require('../middlewares/authMiddleware');

router.get('/admin', verifyJWT, estadisticasController.getEstadisticasAdmin);

module.exports = router;
