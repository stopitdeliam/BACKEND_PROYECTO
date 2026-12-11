require("dotenv/config");

const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./openapi");
const authRouter = require("./src/routes/auth.routes");
const categoriasRouter = require("./src/routes/categorias.routes");
const productosRouter = require("./src/routes/productos.routes");
const practicaRouter = require("./src/routes/practica.routes");
const rutas = [
  ["/api/usuarios", "./src/routes/usuarios.routes"],
  ["/api/ventas", "./src/routes/ventas.routes"],
  ["/api/detalles-venta", "./src/routes/detalles-venta.routes"],
  ["/api/envios", "./src/routes/envios.routes"],
  ["/api/recepciones", "./src/routes/recepciones.routes"],
  ["/api/detalles-recepcion", "./src/routes/detalles-recepcion.routes"],
  ["/api/carrito", "./src/routes/carrito.routes"],
];
const app = express();
const PORT = process.env.PORT || 3000;

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));
app.use(express.json());
app.use("/api/auth", authRouter());
app.use("/api/categorias", categoriasRouter());
app.use("/api/productos", productosRouter());
app.use("/api/practica", practicaRouter());
for (const [ruta, modulo] of rutas) app.use(ruta, require(modulo)());

app.get("/", (req, res) => {
  res.redirect("/api-docs");
});

app.get("/api/saludo", (req, res) => {
  res.json({ mensaje: "Hola desde mi API" });
});
//NIVEL 1
app.get("/api/yo", (req, res) => {
  res.json({
    nombre: "FREDI",
    carrera: "Ingeniero de software",
  });
});
//NIVEL 2
app.get("/api/edad/:anio", (req, res) => {
  const anioNacimiento = Number(req.params.anio);
  const anioActual = new Date().getFullYear();

  if (
    !/^\d{4}$/.test(req.params.anio) ||
    !Number.isInteger(anioNacimiento) ||
    anioNacimiento < 1900 ||
    anioNacimiento > anioActual
  ) {
    return res.status(400).json({
      error: `El año debe ser un número entre 1900 y ${anioActual}.`,
    });
  }

  res.json({
    anioNacimiento,
    edad: anioActual - anioNacimiento,
    aproximada: true,
  });
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "El cuerpo JSON no es válido." });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "El cuerpo de la solicitud es demasiado grande." });
  }
  console.error("Error en la solicitud:", err);
  res.status(500).json({ error: "Error interno del servidor." });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`API lista en el puerto ${PORT}`));
}

module.exports = app;
