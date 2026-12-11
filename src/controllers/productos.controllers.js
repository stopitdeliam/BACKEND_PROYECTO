const { paginacion, meta, idQuery } = require("../lib/paginacion");

function createProductosController(client) {
  const database = () => client || require("../lib/prisma");

  // precio es Decimal en la base; la API lo expone como número.
  const salida = (p) => ({ ...p, precio: p.precio == null ? null : Number(p.precio) });

  function errorPrisma(err, res, next, onP2003) {
    if (err.code === "P2025") return res.status(404).json({ error: "Producto no encontrado." });
    if (err.code === "P2002") return res.status(409).json({ error: "Ya existe un registro con ese valor único." });
    // P2003: la llave foránea apunta a un registro que no existe → error del cliente.
    if (err.code === "P2003") return res.status(onP2003.status).json({ error: onP2003.error });
    next(err);
  }
  const categoriaInexistente = { status: 400, error: "La categoría no existe" };

  // GET /api/productos?page=1&limit=10&categoriaId=1&nombre=polo&marca=jbl
  async function listar(req, res, next) {
    try {
      const pag = paginacion(req.query);
      const { nombre, marca } = req.query;
      const categoriaId = idQuery(req.query.categoriaId);
      if (categoriaId === null) {
        return res.status(400).json({ error: "categoriaId debe ser un entero positivo." });
      }

      const where = {
        ...(categoriaId && { categoriaId }),
        ...(nombre && { nombre: { contains: String(nombre), mode: "insensitive" } }),
        ...(marca && { marca: { contains: String(marca), mode: "insensitive" } }),
      };

      // $transaction: la lista y el total salen del mismo momento.
      const [data, total] = await database().$transaction([
        database().producto.findMany({
          where, skip: pag.skip, take: pag.limit,
          orderBy: { id: "asc" },
          include: { categoria: true },
        }),
        database().producto.count({ where }),
      ]);
      res.json({ data: data.map(salida), meta: meta(pag, total) });
    } catch (err) { next(err); }
  }

  async function obtener(req, res, next) {
    try {
      const producto = await database().producto.findUnique({
        where: { id: req.recursoId },
        include: { categoria: true },
      });
      if (!producto) return res.status(404).json({ error: "Producto no encontrado." });
      res.json(salida(producto));
    } catch (err) { next(err); }
  }

  async function crear(req, res, next) {
    try {
      const nuevo = await database().producto.create({ data: req.body, include: { categoria: true } });
      res.status(201).json(salida(nuevo));
    } catch (err) { errorPrisma(err, res, next, categoriaInexistente); }
  }

  async function actualizar(req, res, next) {
    try {
      const producto = await database().producto.update({
        where: { id: req.recursoId },
        data: req.body,
        include: { categoria: true },
      });
      res.json(salida(producto));
    } catch (err) { errorPrisma(err, res, next, categoriaInexistente); }
  }

  async function eliminar(req, res, next) {
    try {
      await database().producto.delete({ where: { id: req.recursoId } });
      res.status(204).end();
    } catch (err) {
      errorPrisma(err, res, next, { status: 409, error: "El producto tiene registros asociados y no se puede eliminar." });
    }
  }

  return { listar, obtener, crear, actualizar, eliminar };
}

module.exports = createProductosController;
