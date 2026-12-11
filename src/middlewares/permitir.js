// 403 = sé quién eres, pero tu rol no puede hacerlo. Se usa después de auth.
module.exports = (...roles) => (req, res, next) => {
  if (!req.usuario || !roles.includes(req.usuario.rol)) {
    return res.status(403).json({
      error: "No tienes permiso",
    });
  }
  next();
};
