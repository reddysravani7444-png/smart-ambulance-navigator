const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { hashPassword, comparePassword } = require('../utils/auth');

function createToken(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a secret at least 32 characters long.');
  }
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d'
  });
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const user = await User.create({ name, email, password: await hashPassword(password) });
    return res.status(201).json({
      message: 'Account created. Save the token securely; logout removes it from this browser.',
      token: createToken(user),
      user
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password');
    if (!user || !(await comparePassword(req.body.password, user.password))) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }
    return res.json({
      message: 'Signed in successfully.',
      token: createToken(user),
      user: user.toJSON()
    });
  } catch (error) {
    return next(error);
  }
}

function currentUser(req, res) {
  return res.json({ user: req.user });
}

function logout(_req, res) {
  return res.json({ message: 'Logout is handled by deleting the token from the client.' });
}

module.exports = { register, login, currentUser, logout };
