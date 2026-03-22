const ensureAdmin = (req, res, next) => {

  if (!req.isAuthenticated()) {
    return res.redirect('/login');
  }

  if (req.user.role !== 'admin') {
    return res.status(403).send("Access Denied ");
  }

  next();
};

module.exports = ensureAdmin;