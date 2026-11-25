const multer = require('multer');
const express = require('express');

const router = express.Router();
const authController = require('../controllers/authController');
const { verifyJWT } = require('../middlewares/authMiddleware');
const { verificarAuthDuenio } = require('../middlewares/authMiddleware');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

router.put('/perfil/datos', verificarAuthDuenio, authController.actualizarDatos);
router.put('/perfil/password', verificarAuthDuenio, authController.cambiarPassword);
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', verifyJWT, authController.me);
router.get('/mi-actividad', verifyJWT, authController.getMiActividad);
router.put('/perfil', verifyJWT, upload.single('foto_perfil'), authController.updateMiPerfil
);

module.exports = router;