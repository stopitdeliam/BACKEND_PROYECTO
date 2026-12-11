const { z } = require("zod");
const { texto } = require("./comunes");

const correo = z.string({ error: "El correo es obligatorio" }).trim().toLowerCase().max(255, "Máximo 255 caracteres").email("Correo inválido");

// Sin campo rol: todos nacen como "usuario". Los permisos altos se asignan desde la base o por un admin.
const registerSchema = z.object({
  nombre: texto(3),
  correo,
  contrasena: z.string({ error: "La contraseña es obligatoria" }).min(8, "Mínimo 8 caracteres").max(72, "Máximo 72 caracteres"),
});

const loginSchema = z.object({
  correo,
  contrasena: z.string({ error: "La contraseña es obligatoria" }).min(1, "La contraseña es obligatoria"),
});

module.exports = { registerSchema, loginSchema };
