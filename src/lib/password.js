const bcrypt = require("bcryptjs");
const { scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");

const derivar = promisify(scrypt);
const RONDAS = 10;

// Las contraseñas nuevas se guardan con bcrypt.
async function hashContrasena(contrasena) {
  return bcrypt.hash(contrasena, RONDAS);
}

// Acepta bcrypt y también los hashes scrypt de usuarios creados antes del cambio.
async function verificarContrasena(contrasena, guardado = "") {
  if (guardado.startsWith("$2")) return bcrypt.compare(contrasena, guardado);
  const [alg, sal, hash] = guardado.split("$");
  if (alg !== "scrypt" || !sal || !hash) return false;
  const calculado = await derivar(contrasena, Buffer.from(sal, "hex"), 64);
  const esperado = Buffer.from(hash, "hex");
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}

module.exports = { hashContrasena, verificarContrasena };
