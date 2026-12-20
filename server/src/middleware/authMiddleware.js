const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { asyncHandler, httpError } = require('../utils/helpers');

exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null;
  if (!token) throw httpError(401, 'Not logged in');

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch {
    throw httpError(401, 'Invalid or expired token');
  }

  const user = await User.findById(decoded.id);
  if (!user) throw httpError(401, 'User no longer exists');

  req.user = user;
  next();
});