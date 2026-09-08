/**
 * Admin guard — must be used AFTER protect middleware.
 * Rejects non-admin users with 403 Forbidden.
 */
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res
    .status(403)
    .json({ success: false, message: 'Access denied — admins only' });
};

module.exports = { adminOnly };
