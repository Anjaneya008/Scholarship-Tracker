const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { asyncHandler, httpError, publicUser } = require('../utils/helpers');

const signToken = (id) => jwt.sign({ id }, env.jwtSecret, { expiresIn: '7d' });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, profile } = req.body;
  if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
  if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');

  if (await User.findOne({ email: email.toLowerCase() })) {
    throw httpError(409, 'Email already registered');
  }

  const user = await User.create({ name, email, password, profile });
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw httpError(401, 'Invalid email or password');
  }

  res.json({ token: signToken(user._id), user: publicUser(user) });
});