const { tokens, transaction } = require("./helpers");
const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const express = require("express");

const TOKEN = tokens.admin;
const calls = [];

function fakeModel(nombre) {
  return {
    findMany: async () => [{ id: 1 }],
    count: async () => 1,
    findUnique: async ({ where }) => (where.id === 1 ? { id: 1, nombre, contrasenaHash: "secreto", total: "248.00" } : null),
    create: async ({ data }) => { calls.push([nombre, "create", data]); return { id: 5, ...data }; },
    update: async ({ where, data }) => {
      calls.push([nombre, "update", data]);
      if (where.id === 99) throw Object.assign(new Error("x"), { code: "P2025" });
      if (where.id === 98) throw Object.assign(new Error("x"), { code: "P2003" });
      if (where.id === 97) throw Object.assign(new Error("x"), { code: "P2002" });
      return { id: where.id, ...data };
    },
    delete: async ({ where }) => {
      if (where.id === 99) throw Object.assign(new Error("x"), { code: "P2025" });
      if (where.id === 98) throw Object.assign(new Error("x"), { code: "P2003" });
    },
  };
}
const db = new Proxy({}, { get: (_, modelo) => (modelo === "$transaction" ? transaction : fakeModel(modelo)) });

const recursos = [
  ["usuarios", { nombre: "Ana Torres", correo: "ANA@correo.com", contrasena: "ClaveSegura123", rol: "cliente" }],
  ["ventas", { cliente: "Ana Torres", total: 248, metodoPago: "Yape", estadoPago: "Pagado" }],
  ["detalles-venta", { ventaId: 1, productoId: 1, nombre: "Néctar", precioUnitario: 189.9, cantidad: 2 }],
  ["envios", { ventaId: 1, nombreCliente: "Ana Torres", direccion: "Av. Lima 123", ciudad: "Lima", telefono: "987654321", estado: "En camino", fecha: "2026-12-04T09:00:00" }],
  ["recepciones", { fecha: "2026-12-03", proveedor: "Aroma SAC" }],
  ["detalles-recepcion", { recepcionId: 1, productoId: 1, nombre: "Néctar", cantidad: 10, estadoProducto: "Nuevo" }],
  ["carrito", { usuarioId: 1, productoId: 1, cantidad: 1 }],
];

let server;
let base;

before(async () => {
  const app = express();
  app.use(express.json());
  for (const [ruta] of recursos) {
    app.use(`/api/${ruta}`, require(`../src/routes/${ruta === "carrito" ? "carrito" : ruta}.routes`)(db));
  }
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
});

const request = (ruta, path, method, data, token = TOKEN) =>
  fetch(`${base}/${ruta}${path}`, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(data !== undefined ? { "Content-Type": "application/json" } : {}) },
    ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
  });

for (const [ruta, valido] of recursos) {
  test(`/api/${ruta}: solo admin, validación y códigos HTTP`, async () => {
    assert.equal((await request(ruta, "", "GET", undefined, "")).status, 401);
    assert.equal((await request(ruta, "", "GET", undefined, tokens.usuario)).status, 403);
    assert.equal((await request(ruta, "", "POST", valido, tokens.usuario)).status, 403);
    const lista = await request(ruta, "", "GET");
    assert.equal(lista.status, 200);
    assert.deepEqual((await lista.json()).meta, { page: 1, limit: 10, total: 1, totalPages: 1 });
    assert.equal((await request(ruta, "/1", "GET")).status, 200);
    assert.equal((await request(ruta, "/2", "GET")).status, 404);
    assert.equal((await request(ruta, "/abc", "GET")).status, 400);

    const antes = calls.length;
    const vacio = await request(ruta, "", "POST", {});
    assert.equal(vacio.status, 400);
    assert.equal((await vacio.json()).error, "Datos inválidos");
    assert.equal(calls.length, antes);

    assert.equal((await request(ruta, "", "POST", valido)).status, 201);
    assert.equal((await request(ruta, "/1", "PUT", valido)).status, 200);
    assert.equal((await request(ruta, "/1", "PATCH", {})).status, 400);
    assert.equal((await request(ruta, "/99", "PUT", valido)).status, 404);
    assert.equal((await request(ruta, "/98", "PUT", valido)).status, 400);
    assert.equal((await request(ruta, "/97", "PUT", valido)).status, 409);
    assert.equal((await request(ruta, "/1", "DELETE")).status, 204);
    assert.equal((await request(ruta, "/99", "DELETE")).status, 404);
    assert.equal((await request(ruta, "/98", "DELETE")).status, 409);
  });
}

test("usuarios: la contraseña se guarda con hash y no se devuelve", async () => {
  const respuesta = await request("usuarios", "", "POST", recursos[0][1]);
  const cuerpo = await respuesta.json();
  assert.equal(cuerpo.contrasenaHash, undefined);
  assert.equal(cuerpo.contrasena, undefined);
  const guardado = calls.findLast((c) => c[1] === "create" && c[0] === "usuario")[2];
  assert.match(guardado.contrasenaHash, /^\$2[aby]\$10\$/);
  assert.equal(guardado.correo, "ana@correo.com");
  assert.equal(guardado.contrasena, undefined);
  assert.equal((await (await request("usuarios", "/1", "GET")).json()).contrasenaHash, undefined);
  assert.equal((await request("usuarios", "", "POST", { ...recursos[0][1], correo: "no-es-correo" })).status, 400);
  assert.equal((await request("usuarios", "", "POST", { ...recursos[0][1], contrasena: "corta" })).status, 400);
});

test("ventas: total numérico, cantidades positivas y usuarioId opcional", async () => {
  assert.equal((await (await request("ventas", "/1", "GET")).json()).total, 248);
  assert.equal((await request("ventas", "", "POST", { ...recursos[1][1], total: -1 })).status, 400);
  assert.equal((await request("detalles-venta", "", "POST", { ...recursos[2][1], cantidad: 0 })).status, 400);
  assert.equal((await request("ventas", "/1", "PUT", recursos[1][1])).status, 200);
  assert.equal(calls.findLast((c) => c[1] === "update")[2].usuarioId, null);
});

test("los 5 ejemplos de POST de cada tabla son válidos", () => {
  const ejemplos = require("../docs/ejemplos-post");
  const schemas = {
    productos: require("../src/schemas/producto.schema").productoSchema,
    usuarios: require("../src/schemas/usuario.schema").usuarioSchema,
    ventas: require("../src/schemas/venta.schema").ventaSchema,
    "detalles-venta": require("../src/schemas/detalle-venta.schema").detalleVentaSchema,
    envios: require("../src/schemas/envio.schema").envioSchema,
    recepciones: require("../src/schemas/recepcion.schema").recepcionSchema,
    "detalles-recepcion": require("../src/schemas/detalle-recepcion.schema").detalleRecepcionSchema,
    carrito: require("../src/schemas/carrito-item.schema").carritoItemSchema,
  };
  assert.deepEqual(Object.keys(ejemplos).sort(), Object.keys(schemas).sort());
  for (const [tabla, lista] of Object.entries(ejemplos)) {
    assert.equal(lista.length, 5, tabla);
    for (const ejemplo of lista) assert.ok(schemas[tabla].safeParse(ejemplo).success, `${tabla}: ${JSON.stringify(ejemplo)}`);
  }
});
