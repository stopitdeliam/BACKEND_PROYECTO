const { hashContrasena, verificarContrasena } = require("../lib/password");
const { firmarToken } = require("../lib/jwt");

const publico = ({ contrasenaHash, ...u }) => u;

function createAuthController(client) {
  const database = () => client || require("../lib/prisma");

  async function register(req, res, next) {
    try {
      const { nombre, correo, contrasena } = req.body;
      const usuario = await database().usuario.create({
        data: { nombre, correo, contrasenaHash: await hashContrasena(contrasena), rol: "usuario" },
      });
      res.status(201).json(publico(usuario));
    } catch (err) {
      if (err.code === "P2002") return res.status(409).json({ error: "Ya existe un usuario con ese correo." });
      next(err);
    }
  }

  async function login(req, res, next) {
    try {
      const { correo, contrasena } = req.body;
      const usuario = await database().usuario.findUnique({ where: { correo } });
      // Mismo mensaje si el correo no existe o la clave es incorrecta: no revela qué correos están registrados.
      if (!usuario || !(await verificarContrasena(contrasena, usuario.contrasenaHash))) {
        return res.status(401).json({ error: "Correo o contraseña incorrectos." });
      }
      res.json({ token: firmarToken(usuario), usuario: publico(usuario) });
    } catch (err) {
      if (err.code === "SIN_JWT_SECRET") return res.status(503).json({ error: "La autenticación no está configurada (JWT_SECRET)." });
      next(err);
    }
  }

  async function perfil(req, res, next) {
    try {
      const usuario = await database().usuario.findUnique({ where: { id: req.usuario.id } });
      if (!usuario) return res.status(404).json({ error: "Usuario no encontrado." });
      res.json(publico(usuario));
    } catch (err) { next(err); }
  }

  return { register, login, perfil };
}

module.exports = createAuthController;
