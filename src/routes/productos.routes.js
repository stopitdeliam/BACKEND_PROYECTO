const express = require("express");
const createProductosController = require("../controllers/productos.controllers");
const validar = require("../middlewares/validar");
const auth = require("../middlewares/auth");
const permitir = require("../middlewares/permitir");
const { productoSchema, productoPatchSchema } = require("../schemas/producto.schema");

const { parseId } = auth;
const opcionales = ["marca", "categoriaId", "presentacion", "imagen"];

// PUT reemplaza la ficha: los opcionales omitidos se restablecen a null.
function reemplazarOpcionales(req, res, next) {
  for (const key of opcionales) {
    if (!Object.hasOwn(req.body, key)) req.body[key] = null;
  }
  next();
}

// Matriz de permisos:
// | Endpoint                 | Sin token | usuario | admin |
// | GET /, GET /:id          | 200       | 200     | 200   |
// | POST /                   | 401       | 201     | 201   |
// | PUT · PATCH /:id         | 401       | 403     | 200   |
// | DELETE /:id              | 401       | 403     | 204   |
function createProductosRouter(client) {
  const router = express.Router();
  const ctrl = createProductosController(client);

  router.get("/", ctrl.listar);
  router.get("/:id", parseId, ctrl.obtener);
  router.post("/", auth, validar(productoSchema), ctrl.crear);
  router.put("/:id", auth, permitir("admin"), parseId, validar(productoSchema), reemplazarOpcionales, ctrl.actualizar);
  router.patch("/:id", auth, permitir("admin"), parseId, validar(productoPatchSchema), ctrl.actualizar);
  router.delete("/:id", auth, permitir("admin"), parseId, ctrl.eliminar);
  return router;
}

module.exports = createProductosRouter;
