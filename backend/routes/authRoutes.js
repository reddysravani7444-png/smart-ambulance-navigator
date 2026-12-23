const express = require('express');
const { body } = require('express-validator');
const { register, login, currentUser, logout } = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/errorMiddleware');

const router = express.Router();
router.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('A valid email is required.').normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 128 }).withMessage('Password must be 8–128 characters.')
], validateRequest, register);
router.post('/login', [
  body('email').trim().isEmail().withMessage('A valid email is required.').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Password is required.')
], validateRequest, login);
router.get('/me', authenticate, currentUser);
router.post('/logout', authenticate, logout);

module.exports = router;
