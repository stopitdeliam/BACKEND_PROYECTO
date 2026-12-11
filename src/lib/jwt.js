const jwt = require("jsonwebtoken");

const EXPIRA = process.env.JWT_EXPIRES_IN || "8h";

function secreto() {
  const s = process.env.JWT_SECRET;
  if (!s) throw Object.assign(new Error("JWT_SECRET no está configurado"), { code: "SIN_JWT_SECRET" });
  return s;
}

// El rol viaja dentro del token: si cambias el rol en la base, hay que volver a hacer login.
const firmarToken = (usuario) =>
  jwt.sign({ id: usuario.id, rol: usuario.rol, correo: usuario.correo }, secreto(), { expiresIn: EXPIRA });

const verificarToken = (token) => jwt.verify(token, secreto());

module.exports = { firmarToken, verificarToken };
