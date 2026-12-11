// 5 validaciones con Zod para los POST de práctica (/api/practica/...).
const { z } = require("zod");

const numero = (nombre) => z.number({ error: `${nombre} debe ser un número` });

// 1. Saludo: nombre obligatorio, solo letras y espacios, de 2 a 50 caracteres.
const saludoSchema = z.object({
  nombre: z
    .string({ error: "El nombre es obligatorio" })
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(50, "Máximo 50 caracteres")
    .regex(/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]+$/, "Solo letras y espacios"),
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
  porcentaje: numero("porcentaje").int("El porcentaje debe ser entero").min(0, "Mínimo 0%").max(100, "Máximo 100%"),
});

// 5. Promedio: lista de 1 a 20 notas, cada una entre 0 y 20.
const promedioSchema = z.object({
  notas: z
    .array(numero("Cada nota").min(0, "La nota mínima es 0").max(20, "La nota máxima es 20"), { error: "notas debe ser una lista" })
    .min(1, "Envía al menos una nota")
    .max(20, "Máximo 20 notas"),
});

module.exports = { saludoSchema, sumarSchema, imcSchema, descuentoSchema, promedioSchema };
