// 5 validaciones con Zod para los POST de práctica (/api/practica/...).
// Cada error dice exactamente qué está mal: campo vacío, tipo de dato incorrecto o valor fuera de rango.
const { z } = require("zod");

// Si el campo no llega → "es obligatorio". Si llega con otro tipo (ej. una letra) → "solo acepta números".
const numero = (campo) =>
  z.number({
    error: (issue) =>
      issue.input === undefined
        ? `El campo ${campo} es obligatorio`
        : `El campo ${campo} solo acepta números (no letras ni texto)`,
  });

// 1. Saludo: nombre obligatorio, solo letras y espacios, de 2 a 50 caracteres.
const saludoSchema = z.object({
  nombre: z
    .string({
      error: (issue) =>
        issue.input === undefined ? "El nombre es obligatorio" : "El nombre solo acepta texto (no números)",
    })
    .trim()
    .min(2, "El nombre debe tener mínimo 2 caracteres")
    .max(50, "El nombre debe tener máximo 50 caracteres")
    .regex(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]+$/, "El nombre solo acepta letras y espacios (sin números ni símbolos)"),
});

// 2. Sumar: a y b obligatorios y numéricos.
const sumarSchema = z.object({
  a: numero("a"),
  b: numero("b"),
});

// 3. IMC: peso entre 1 y 500 kg, altura entre 0.5 y 2.5 m.
const imcSchema = z.object({
  peso: numero("peso").min(1, "El peso mínimo es 1 kg").max(500, "El peso máximo es 500 kg"),
  altura: numero("altura").min(0.5, "La altura mínima es 0.5 m").max(2.5, "La altura máxima es 2.5 m"),
});

// 4. Descuento: precio de 0 a más y porcentaje entero entre 0 y 100.
const descuentoSchema = z.object({
  precio: numero("precio").min(0, "El precio no puede ser negativo"),
  porcentaje: numero("porcentaje")
    .int("El porcentaje solo acepta números enteros (sin decimales)")
    .min(0, "El porcentaje mínimo es 0%")
    .max(100, "El porcentaje máximo es 100%"),
});

// 5. Promedio: lista de 1 a 20 notas, cada una entre 0 y 20.
const promedioSchema = z.object({
  notas: z
    .array(
      z
        .number({ error: "Cada nota solo acepta números (no letras ni texto)" })
        .min(0, "La nota mínima es 0")
        .max(20, "La nota máxima es 20"),
      {
        error: (issue) =>
          issue.input === undefined
            ? "El campo notas es obligatorio"
            : "notas debe ser una lista de números, por ejemplo [14, 16, 12]",
      },
    )
    .min(1, "Envía al menos una nota")
    .max(20, "Máximo 20 notas"),
});

module.exports = { saludoSchema, sumarSchema, imcSchema, descuentoSchema, promedioSchema };
