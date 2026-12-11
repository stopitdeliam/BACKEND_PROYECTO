const { z } = require("zod");
const { texto, parcial, soloTexto } = require("./comunes");

const usuarioSchema = z.object({
  nombre: texto(3),
  correo: soloTexto().trim().toLowerCase().max(255, "Máximo 255 caracteres").email("Correo inválido"),
  contrasena: soloTexto().min(8, "Mínimo 8 caracteres").max(128, "Máximo 128 caracteres"),
  rol: texto(3, 30).toLowerCase(),
});

module.exports = { usuarioSchema, usuarioPatchSchema: parcial(usuarioSchema) };
