const { verificarToken } = require("../lib/jwt");

// 401 = no sé quién eres. Si el token es válido, deja el usuario en req.usuario.
function auth(req, res, next) {
  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ error: "La autenticación no está configurada (JWT_SECRET)." });
  }
  const match = /^Bearer ([^\s]+)$/i.exec(req.get("authorization") || "");
  if (!match) return res.status(401).json({ error: "Token ausente. Inicia sesión." });
  try {
    const { id, rol, correo } = verificarToken(match[1]);
    req.usuario = { id, rol, correo };
    next();
  } catch {
    return res.status(401).json({ error: "Token inválido o vencido." });
  }
}

function parseId(req, res, next) {
  const id = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id) || id > 2147483647) {
    return res.status(400).json({ error: "El id debe ser un entero positivo válido." });
  }
  req.recursoId = id;
  next();
}

module.exports = auth;
module.exports.auth = auth;
module.exports.parseId = parseId;
