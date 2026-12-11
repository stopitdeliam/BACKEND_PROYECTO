const express = require("express");
const createAuthController = require("../controllers/auth.controllers");
const validar = require("../middlewares/validar");
const auth = require("../middlewares/auth");
const { registerSchema, loginSchema } = require("../schemas/auth.schema");

function createAuthRouter(client) {
  const router = express.Router();
  const ctrl = createAuthController(client);

  router.post("/register", validar(registerSchema), ctrl.register);
  router.post("/login", validar(loginSchema), ctrl.login);
  router.get("/perfil", auth, ctrl.perfil);
  return router;
}

module.exports = createAuthRouter;
