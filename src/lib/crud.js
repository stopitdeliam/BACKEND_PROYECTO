const express = require("express");
const auth = require("../middlewares/auth");
const permitir = require("../middlewares/permitir");
const { paginacion, meta } = require("./paginacion");

const { parseId } = auth;
const validar = require("../middlewares/validar");

// Controlador CRUD genérico: cada tabla lo configura en su propio archivo.
function crearControlador({ client, modelo, etiqueta, decimales = [], ocultar = [], transformar, mensajeEliminar }) {
  const db = () => client || require("./prisma");
  const tabla = () => db()[modelo];

  const salida = (registro) => {
    const copia = { ...registro };
    for (const campo of decimales) if (copia[campo] != null) copia[campo] = Number(copia[campo]);
    for (const campo of ocultar) delete copia[campo];
    return copia;
  };

  function errorPrisma(error, res, next, p2003) {
    if (error.code === "P2025") return res.status(404).json({ error: `${etiqueta} no encontrado.` });
    if (error.code === "P2002") return res.status(409).json({ error: "Ya existe un registro con ese valor único." });
    if (error.code === "P2003") return res.status(p2003.status).json({ error: p2003.error });
    next(error);
  }
  const relacion = { status: 400, error: "Una de las relaciones indicadas no existe." };

  const datos = async (body) => (transformar ? transformar(body) : body);

  return {
    async listar(req, res, next) {
      try {
        const pag = paginacion(req.query);
        const [registros, total] = await db().$transaction([
          tabla().findMany({ skip: pag.skip, take: pag.limit, orderBy: { id: "asc" } }),
          tabla().count(),
        ]);
        res.json({ data: registros.map(salida), meta: meta(pag, total) });
      } catch (error) { next(error); }
    },
    async obtener(req, res, next) {
      try {
        const registro = await tabla().findUnique({ where: { id: req.recursoId } });
        if (!registro) return res.status(404).json({ error: `${etiqueta} no encontrado.` });
        res.json(salida(registro));
      } catch (error) { next(error); }
    },
    async crear(req, res, next) {
      try {
        res.status(201).json(salida(await tabla().create({ data: await datos(req.body) })));
      } catch (error) { errorPrisma(error, res, next, relacion); }
    },
    async actualizar(req, res, next) {
      try {
        const registro = await tabla().update({ where: { id: req.recursoId }, data: await datos(req.body) });
        res.json(salida(registro));
      } catch (error) { errorPrisma(error, res, next, relacion); }
    },
    async eliminar(req, res, next) {
      try {
        await tabla().delete({ where: { id: req.recursoId } });
        res.status(204).end();
      } catch (error) {
        errorPrisma(error, res, next, {
          status: 409,
          error: mensajeEliminar || `${etiqueta} tiene registros asociados y no se puede eliminar.`,
        });
      }
    },
  };
}

// Todas las rutas exigen login y rol admin: estas tablas contienen datos personales y comerciales.
function crearRutas(ctrl, { schema, patchSchema, nullables = [] }) {
  const router = express.Router();
  // PUT reemplaza el registro: los campos opcionales omitidos se restablecen a null.
  const reemplazar = (req, res, next) => {
    for (const campo of nullables) if (!Object.hasOwn(req.body, campo)) req.body[campo] = null;
    next();
  };

  router.use(auth, permitir("admin"));
  router.get("/", ctrl.listar);
  router.get("/:id", parseId, ctrl.obtener);
  router.post("/", validar(schema), ctrl.crear);
  router.put("/:id", parseId, validar(schema), reemplazar, ctrl.actualizar);
  router.patch("/:id", parseId, validar(patchSchema), ctrl.actualizar);
  router.delete("/:id", parseId, ctrl.eliminar);
  return router;
}

module.exports = { crearControlador, crearRutas };
