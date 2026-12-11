const { z } = require("zod");

const MAX_INT = 2147483647;

// Mensaje según el error: campo vacío → "obligatorio"; otro tipo de dato (ej. letra en lugar de número) → mensaje del tipo.
const mensaje = (tipoIncorrecto) => (issue) => (issue.input === undefined ? "Este campo es obligatorio" : tipoIncorrecto);
const soloNumeros = () => z.number({ error: mensaje("Solo se permiten números (no letras ni texto)") });
const soloTexto = () => z.string({ error: mensaje("Solo se permite texto") });
const sinDecimales = "Solo se permiten números enteros (sin decimales)";

const texto = (min = 1, max = 255) =>
  soloTexto().trim().min(min, min === 1 ? "No puede estar vacío" : `Mínimo ${min} caracteres`).max(max, `Máximo ${max} caracteres`);

const idRef = soloNumeros().int(sinDecimales).min(1, "Debe ser mayor a 0").max(MAX_INT, "Valor demasiado grande");

const cantidad = soloNumeros().int(sinDecimales).min(1, "Debe ser al menos 1").max(MAX_INT, "Valor demasiado grande");

const dinero = (permitirCero = false) => {
  const n = soloNumeros();
  return (permitirCero ? n.min(0, "No puede ser negativo") : n.positive("Debe ser mayor a 0"))
    .max(9999999999.99, "Valor demasiado grande")
    .refine((v) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6, "Máximo 2 decimales");
};

// Solo texto: z.coerce.date() convertiría null o números en fechas de 1970.
// Date() reajusta días inexistentes (31 de febrero), por eso se comprueba el calendario aparte.
const fecha = z
  .string({ error: mensaje("La fecha debe ser texto con formato AAAA-MM-DD") })
  .refine((v) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
    if (!m) return false;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  }, "Fecha inválida: usa el formato AAAA-MM-DD con una fecha real")
  .pipe(z.coerce.date({ error: "Fecha inválida" }));

const parcial = (schema) =>
  schema.partial().refine((data) => Object.keys(data).length > 0, "Envía al menos un campo");

module.exports = { mensaje, soloNumeros, soloTexto, sinDecimales, texto, idRef, cantidad, dinero, fecha, parcial };
