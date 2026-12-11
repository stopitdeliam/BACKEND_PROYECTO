const { paginacion, meta } = require("../lib/paginacion");

function createCategoriasController(client) {
  const database = () => client || require("../lib/prisma");
  const precio = (p) => ({ ...p, precio: p.precio == null ? null : Number(p.precio) });

  function errorPrisma(err, res, next) {
    if (err.code === "P2025") return res.status(404).json({ error: "Categoría no encontrada." });
    if (err.code === "P2002") return res.status(409).json({ error: "Ya existe una categoría con ese nombre." });
    if (err.code === "P2003") return res.status(409).json({ error: "La categoría tiene productos y no se puede eliminar." });
    next(err);
  }

  // GET /api/categorias?page=1&limit=10&nombre=rop
  async function listar(req, res, next) {
    try {
      const pag = paginacion(req.query);
      const { nombre } = req.query;
      const where = {
        ...(nombre && { nombre: { contains: String(nombre), mode: "insensitive" } }),
      };
      const [data, total] = await database().$transaction([
        database().categoria.findMany({
          where, skip: pag.skip, take: pag.limit,
          orderBy: { id: "asc" },
          include: { _count: { select: { productos: true } } },
        }),
        database().categoria.count({ where }),
      ]);
      res.json({ data, meta: meta(pag, total) });
    } catch (err) { next(err); }
  }

  // GET /api/categorias/:id → la categoría con sus productos (include).
  async function obtener(req, res, next) {
    try {
      const categoria = await database().categoria.findUnique({
        where: { id: req.recursoId },
        include: { productos: { orderBy: { id: "asc" } } },
      });
      if (!categoria) return res.status(404).json({ error: "Categoría no encontrada." });
      res.json({ ...categoria, productos: categoria.productos.map(precio) });
    } catch (err) { next(err); }
  }

  async function crear(req, res, next) {
    try {
      res.status(201).json(await database().categoria.create({ data: req.body }));
    } catch (err) { errorPrisma(err, res, next); }
  }

  async function actualizar(req, res, next) {
    try {
      res.json(await database().categoria.update({ where: { id: req.recursoId }, data: req.body }));
    } catch (err) { errorPrisma(err, res, next); }
  }

  async function eliminar(req, res, next) {
    try {
      await database().categoria.delete({ where: { id: req.recursoId } });
      res.status(204).end();
    } catch (err) { errorPrisma(err, res, next); }
  }

  return { listar, obtener, crear, actualizar, eliminar };
}

module.exports = createCategoriasController;
