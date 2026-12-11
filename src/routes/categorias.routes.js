const express = require("express");
const createCategoriasController = require("../controllers/categorias.controllers");
const validar = require("../middlewares/validar");
const auth = require("../middlewares/auth");
const permitir = require("../middlewares/permitir");
const { categoriaSchema } = require("../schemas/categoria.schema");

const { parseId } = auth;

// Misma matriz que productos: todos leen, usuario y admin crean, solo admin edita y borra.
function createCategoriasRouter(client) {
  const router = express.Router();
  const ctrl = createCategoriasController(client);

  router.get("/", ctrl.listar);
  router.get("/:id", parseId, ctrl.obtener);
  router.post("/", auth, validar(categoriaSchema), ctrl.crear);
  router.put("/:id", auth, permitir("admin"), parseId, validar(categoriaSchema), ctrl.actualizar);
  router.patch("/:id", auth, permitir("admin"), parseId, validar(categoriaSchema), ctrl.actualizar);
  router.delete("/:id", auth, permitir("admin"), parseId, ctrl.eliminar);
  return router;
}

module.exports = createCategoriasRouter;
