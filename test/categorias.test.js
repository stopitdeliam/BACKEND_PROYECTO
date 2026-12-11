const { tokens, transaction, levantar, cerrar, cliente } = require("./helpers");
const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const express = require("express");
const createRouter = require("../src/routes/categorias.routes");

const calls = [];
const db = {
  $transaction: transaction,
  categoria: {
    findMany: async (args) => { calls.push(["findMany", args]); return [{ id: 1, nombre: "Ropa", _count: { productos: 2 } }]; },
    count: async () => 1,
    findUnique: async (args) => {
      calls.push(["findUnique", args]);
      return args.where.id === 1
        ? { id: 1, nombre: "Ropa", productos: [{ id: 1, nombre: "Polo", precio: "30.00" }, { id: 3, nombre: "Casaca", precio: "120.00" }] }
        : null;
    },
    create: async ({ data }) => {
      if (data.nombre === "Repetida") throw Object.assign(new Error("dup"), { code: "P2002" });
      return { id: 2, ...data };
    },
    update: async ({ where, data }) => {
      if (where.id !== 1) throw Object.assign(new Error("nf"), { code: "P2025" });
      return { id: 1, ...data };
    },
    delete: async ({ where }) => {
      if (where.id === 1) throw Object.assign(new Error("fk"), { code: "P2003" });
      if (where.id === 9) throw Object.assign(new Error("nf"), { code: "P2025" });
    },
  },
};

let server;
let request;
before(async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/categorias", createRouter(db));
  const s = await levantar(app);
  server = s.server;
  request = cliente(`${s.url}/api/categorias`);
});
after(() => cerrar(server));

test("GET /:id trae sus productos con include", async () => {
  const res = await request("/1");
  assert.equal(res.status, 200);
  const cat = await res.json();
  assert.deepEqual(cat.productos.map((p) => p.nombre), ["Polo", "Casaca"]);
  assert.equal(cat.productos[1].precio, 120);
  assert.ok(calls.findLast((c) => c[0] === "findUnique")[1].include.productos);
  assert.equal((await request("/5")).status, 404);
});

test("listado paginado con filtro por nombre", async () => {
  const { data, meta } = await (await request("?nombre=rop&limit=5")).json();
  assert.equal(data[0]._count.productos, 2);
  assert.equal(meta.limit, 5);
  assert.deepEqual(calls.findLast((c) => c[0] === "findMany")[1].where, { nombre: { contains: "rop", mode: "insensitive" } });
});

test("permisos y errores", async () => {
  assert.equal((await request("", "POST", { nombre: "Calzado" })).status, 401);
  assert.equal((await request("", "POST", { nombre: "Calzado" }, tokens.usuario)).status, 201);
  assert.equal((await request("", "POST", { nombre: "" }, tokens.usuario)).status, 400);
  assert.equal((await request("", "POST", { nombre: "Repetida" }, tokens.usuario)).status, 409);
  assert.equal((await request("/1", "PUT", { nombre: "Ropa nueva" }, tokens.usuario)).status, 403);
  assert.equal((await request("/1", "PUT", { nombre: "Ropa nueva" }, tokens.admin)).status, 200);
  assert.equal((await request("/2", "DELETE", undefined, tokens.usuario)).status, 403);
  assert.equal((await request("/2", "DELETE", undefined, tokens.admin)).status, 204);
  assert.equal((await request("/1", "DELETE", undefined, tokens.admin)).status, 409);
  assert.equal((await request("/9", "DELETE", undefined, tokens.admin)).status, 404);
});
