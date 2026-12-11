const { z } = require("zod");
const { texto, idRef, fecha, parcial, soloTexto } = require("./comunes");

const envioSchema = z.object({
  ventaId: idRef,
  nombreCliente: texto(3),
  direccion: texto(5),
  ciudad: texto(2, 100),
  telefono: soloTexto().trim().regex(/^\+?\d{7,15}$/, "El teléfono solo acepta números (7 a 15 dígitos)"),
  estado: texto(3, 50),
  fecha,
});

module.exports = { envioSchema, envioPatchSchema: parcial(envioSchema) };
