// 5 endpoints POST de práctica: validan el JSON con Zod (src/schemas/practica.schema.js)
// y responden un cálculo. No usan la base de datos.
const express = require("express");
const validar = require("../middlewares/validar");
const {
  saludoSchema,
  sumarSchema,
  imcSchema,
  descuentoSchema,
  promedioSchema,
} = require("../schemas/practica.schema");

const redondear = (valor) => Math.round(valor * 100) / 100;

module.exports = () => {
  const router = express.Router();

  // 1. Saludo personalizado
  router.post("/saludo", validar(saludoSchema), (req, res) => {
    res.status(201).json({ mensaje: `Hola, ${req.body.nombre}. Bienvenido a mi API.` });
  });

  // 2. Suma de dos números
  router.post("/sumar", validar(sumarSchema), (req, res) => {
    const { a, b } = req.body;
    res.status(201).json({ a, b, resultado: redondear(a + b) });
  });

  // 3. Índice de masa corporal
  router.post("/imc", validar(imcSchema), (req, res) => {
    const { peso, altura } = req.body;
    const imc = redondear(peso / (altura * altura));
    const categoria = imc < 18.5 ? "Bajo peso" : imc < 25 ? "Normal" : imc < 30 ? "Sobrepeso" : "Obesidad";
    res.status(201).json({ peso, altura, imc, categoria });
  });

  // 4. Precio con descuento
  router.post("/descuento", validar(descuentoSchema), (req, res) => {
    const { precio, porcentaje } = req.body;
    const descuento = redondear((precio * porcentaje) / 100);
    res.status(201).json({ precio, porcentaje, descuento, precioFinal: redondear(precio - descuento) });
  });

  // 5. Promedio de notas
  router.post("/promedio", validar(promedioSchema), (req, res) => {
    const { notas } = req.body;
    const promedio = redondear(notas.reduce((total, n) => total + n, 0) / notas.length);
    res.status(201).json({ notas, promedio, notaMayor: Math.max(...notas), notaMenor: Math.min(...notas) });
  });

  return router;
};
