const env = require('../config/env');
const { httpError } = require('../utils/helpers');

exports.requireAdmin = (req, res, next) => {
  if (!req.user || !env.adminEmails.includes(req.user.email)) {
    return next(httpError(403, 'Admins only'));
  }
  next();
};