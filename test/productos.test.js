const { tokens, transaction, levantar, cerrar, cliente } = require("./helpers");
const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const express = require("express");
const createRouter = require("../src/routes/productos.routes");

const calls = [];
const categoria = { id: 1, nombre: "Audio" };
const product = { id: 1, nombre: "Ejemplo", precio: "159.90", stock: 12, categoriaId: 1, categoria, fecha: new Date("2026-12-03T15:00:00Z") };
const db = {
  $transaction: transaction,
  producto: {
    findMany: async (args) => { calls.push(["findMany", args]); return args.skip >= 10 ? [] : [product]; },
    count: async (args) => { calls.push(["count", args]); return 1; },
    findUnique: async (args) => { calls.push(["findUnique", args]); return args.where.id === 1 ? product : null; },
    create: async (args) => {
      calls.push(["create", args]);
      if (args.data.categoriaId === 999) throw Object.assign(new Error("fk"), { code: "P2003" });
      return { id: 2, ...args.data };
    },
    update: async (args) => {
      calls.push(["update", args]);
      if (args.data.categoriaId === 999) throw Object.assign(new Error("fk"), { code: "P2003" });
      if (args.where.id !== 1) throw Object.assign(new Error("not found"), { code: "P2025" });
      return { ...product, ...args.data };
    },
    delete: async (args) => {
      calls.push(["delete", args]);
      if (args.where.id === 1) throw Object.assign(new Error("referenced"), { code: "P2003" });
      if (args.where.id === 3) throw Object.assign(new Error("not found"), { code: "P2025" });
      return product;
    },
  },
};

let server;
let request;
const valido = { nombre: "Casaca", precio: 120, fecha: "2026-12-10", categoriaId: 1 };

before(async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/productos", createRouter(db));
  const s = await levantar(app);
  server = s.server;
  request = cliente(`${s.url}/api/productos`);
});
after(() => cerrar(server));

test("matriz de permisos: sin token 401, usuario 403, admin 200/204", async () => {
  // GET es público
  assert.equal((await request("", "GET")).status, 200);
  assert.equal((await request("/1", "GET")).status, 200);
  // POST: 401 sin token, 201 usuario y admin
  assert.equal((await request("", "POST", valido)).status, 401);
  assert.equal((await request("", "POST", valido, "token-falso")).status, 401);
  assert.equal((await request("", "POST", valido, tokens.usuario)).status, 201);
  assert.equal((await request("", "POST", valido, tokens.admin)).status, 201);
  // PUT · PATCH · DELETE: 401 / 403 / admin
  for (const [method, data, okStatus, path] of [
    ["PUT", valido, 200, "/1"],
    ["PATCH", { stock: 7 }, 200, "/1"],
    ["DELETE", undefined, 204, "/2"],
  ]) {
    assert.equal((await request(path, method, data)).status, 401, method);
    const prohibido = await request(path, method, data, tokens.usuario);
    assert.equal(prohibido.status, 403, method);
    assert.equal((await prohibido.json()).error, "No tienes permiso");
    assert.equal((await request(path, method, data, tokens.admin)).status, okStatus, method);
  }
});

test("listado: { data, meta }, include de la categoría y paginación", async () => {
  const res = await request("?page=1&limit=5", "GET");
  const { data, meta } = await res.json();
  assert.equal(data[0].precio, 159.9);
  assert.deepEqual(data[0].categoria, categoria);
  assert.deepEqual(meta, { page: 1, limit: 5, total: 1, totalPages: 1 });
  const args = calls.findLast((c) => c[0] === "findMany")[1];
  assert.equal(args.skip, 0);
  assert.equal(args.take, 5);
  assert.deepEqual(args.include, { categoria: true });

  await request("?page=3&limit=10", "GET");
  assert.equal(calls.findLast((c) => c[0] === "findMany")[1].skip, 20);
  // nadie puede pedir un millón; valores raros vuelven al default
  await request("?limit=1000000", "GET");
  assert.equal(calls.findLast((c) => c[0] === "findMany")[1].take, 50);
  await request("?page=-4&limit=abc", "GET");
  const raro = calls.findLast((c) => c[0] === "findMany")[1];
  assert.equal(raro.skip, 0);
  assert.equal(raro.take, 10);
  // página que no existe: data vacío, no error
  const vacia = await request("?page=9999", "GET");
  assert.equal(vacia.status, 200);
  assert.deepEqual((await vacia.json()).data, []);
});

test("filtros: categoriaId, nombre y marca arman el where", async () => {
  await request("", "GET");
  assert.deepEqual(calls.findLast((c) => c[0] === "findMany")[1].where, {});
  await request("?categoriaId=1&nombre=polo&marca=jbl", "GET");
  assert.deepEqual(calls.findLast((c) => c[0] === "findMany")[1].where, {
    categoriaId: 1,
    nombre: { contains: "polo", mode: "insensitive" },
    marca: { contains: "jbl", mode: "insensitive" },
  });
  assert.deepEqual(calls.findLast((c) => c[0] === "count")[1].where.categoriaId, 1);
  assert.equal((await request("?categoriaId=abc", "GET")).status, 400);
});

test("relación: categoriaId inexistente responde 400", async () => {
  const res = await request("", "POST", { ...valido, categoriaId: 999 }, tokens.usuario);
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, "La categoría no existe");
  assert.equal((await request("/1", "PATCH", { categoriaId: 999 }, tokens.admin)).status, 400);
  assert.equal((await request("", "POST", { ...valido, categoriaId: "uno" }, tokens.usuario)).status, 400);
});

test("obtener: include de categoría, id inválido 400 y 404", async () => {
  const res = await request("/1", "GET");
  assert.deepEqual((await res.json()).categoria, categoria);
  assert.deepEqual(calls.findLast((c) => c[0] === "findUnique")[1].include, { categoria: true });
  assert.equal((await request("/2", "GET")).status, 404);
  assert.equal((await request("/1e2", "GET")).status, 400);
});

test("crear convierte la fecha, aplica stock 0 por defecto y devuelve 201", async () => {
  const response = await request("", "POST", {
    nombre: "Parlante JBL Go 3", precio: 159.9, fecha: "2026-12-03T10:00:00-05:00", createdAt: "2020-01-01",
  }, tokens.usuario);
  assert.equal(response.status, 201);
  const data = calls.at(-1)[1].data;
  assert.deepEqual(Object.keys(data).sort(), ["fecha", "nombre", "precio", "stock"]);
  assert.equal(data.stock, 0);
  assert.equal(data.fecha.toISOString(), "2026-12-03T15:00:00.000Z");
  assert.equal((await response.json()).precio, 159.9);
});

test("rechaza datos inválidos con 400 y detalles antes de escribir", async () => {
  for (const data of [
    { nombre: "", precio: -50, stock: 3, fecha: "2026-12-03" },
    { nombre: "Mouse", precio: "barato" },
    { nombre: "Mouse", precio: 10, fecha: null },
    { nombre: "Mouse", precio: 10, fecha: "2026-02-31T10:00:00Z" },
    { nombre: "Mouse", precio: 10, fecha: "2026-12-03", stock: -1 },
    { nombre: "Mouse", precio: 1.999, fecha: "2026-12-03" },
    { nombre: "Mouse", fecha: "2026-12-03" },
  ]) {
    const count = calls.length;
    const response = await request("", "POST", data, tokens.usuario);
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.error, "Datos inválidos");
    assert.ok(body.detalles.length > 0);
    assert.equal(calls.length, count);
  }
});

test("PUT reemplaza (opcionales a null) y PATCH cambia solo lo enviado", async () => {
  assert.equal((await request("/1", "PUT", { stock: 3 }, tokens.admin)).status, 400);
  assert.equal((await request("/1", "PUT", { nombre: "Nuevo", precio: 3.5, stock: 3, fecha: "2026-12-03" }, tokens.admin)).status, 200);
  assert.equal(calls.at(-1)[1].data.marca, null);
  assert.equal(calls.at(-1)[1].data.categoriaId, null);
  assert.equal((await request("/1", "PATCH", { stock: 7 }, tokens.admin)).status, 200);
  assert.deepEqual(calls.at(-1)[1].data, { stock: 7 });
  assert.equal((await request("/1", "PATCH", {}, tokens.admin)).status, 400);
  assert.equal((await request("/2", "PATCH", { stock: 7 }, tokens.admin)).status, 404);
});

test("DELETE respeta registros asociados y detecta productos inexistentes", async () => {
  assert.equal((await request("/1", "DELETE", undefined, tokens.admin)).status, 409);
  assert.equal((await request("/3", "DELETE", undefined, tokens.admin)).status, 404);
  assert.equal((await request("/2", "DELETE", undefined, tokens.admin)).status, 204);
});
