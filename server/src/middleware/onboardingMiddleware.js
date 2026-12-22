// Everything except the sign-up questions, login and logout needs a finished profile
exports.requireOnboarded = (req, res, next) => {
  if (!req.user.onboarded) {
    return res.status(403).json({
      code: 'ONBOARDING_REQUIRED',
      message: 'Please answer the sign-up questions first.',
    });
  }
  next();
};