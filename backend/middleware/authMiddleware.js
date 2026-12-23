const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function authenticate(req, _res, next) {
  const authorization = req.get('authorization') || '';
  if (!authorization.startsWith('Bearer ')) {
    return next(Object.assign(new Error('Authentication required. Sign in to continue.'), { status: 401 }));
  }
  try {
    const payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) return next(Object.assign(new Error('The account for this token no longer exists.'), { status: 401 }));
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(Object.assign(new Error('Invalid or expired token. Please sign in again.'), { status: 401 }));
    }
    return next(error);
  }
}

function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(Object.assign(new Error('You do not have permission to perform this action.'), { status: 403 }));
    }
    return next();
  };
}

function authenticateIfPresent(req, res, next) {
  if (!req.get('authorization')) return next();
  return authenticate(req, res, next);
}

module.exports = { authenticate, authorize, authenticateIfPresent };
