const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const { validateRegister, validateLogin } = require('./auth.validation');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');

router.post('/register', validate(validateRegister), authController.register);
router.post('/login', validate(validateLogin), authController.login);
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, authController.updateMe);

module.exports = router;
