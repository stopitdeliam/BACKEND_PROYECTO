const { z } = require("zod");
const { idRef } = require("./comunes");

const texto = z.string().trim().min(1, "No puede estar vacío").max(255, "Máximo 255 caracteres").nullable();
const entero = z.number({ error: "Debe ser un número" }).int("Debe ser un entero").min(0, "No puede ser negativo").max(2147483647, "Valor demasiado grande");

const base = z.object({
  nombre: z.string({ error: "El nombre es obligatorio" }).trim().min(3, "Mínimo 3 caracteres").max(255, "Máximo 255 caracteres"),
  marca: texto,
  // Llave foránea de la relación 1:N con Categoria. null = sin categoría.
  categoriaId: idRef.nullable(),
  presentacion: texto,
  precio: z
    .number({ error: "Debe ser un número" })
    .positive("Debe ser mayor a 0")
    .max(9999999999.99, "Valor demasiado grande")
    .refine((n) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6, "Máximo 2 decimales"),
  stock: entero,
  vendidos: entero,
  imagen: texto,
  // Solo texto: z.coerce.date() convertiría null o números en fechas de 1970.
  // Date() reajusta días inexistentes (31 de febrero), por eso se comprueba el calendario aparte.
  fecha: z
    .string({ error: "Fecha inválida" })
    .refine((v) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
      if (!m) return false;
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
    }, "Fecha inválida")
    .pipe(z.coerce.date({ error: "Fecha inválida" })),
});

// Los campos opcionales omitidos en POST/PUT no se envían a Prisma (undefined); stock vale 0 por defecto.
const productoSchema = base.extend({
  marca: texto.optional(),
  categoriaId: idRef.nullable().optional(),
  presentacion: texto.optional(),
  imagen: texto.optional(),
  vendidos: entero.optional(),
  stock: entero.default(0),
});

// Sin defaults: PATCH solo cambia lo que llega.
const productoPatchSchema = base
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Envía al menos un campo");

module.exports = { productoSchema, productoPatchSchema };
