const { tokens, levantar, cerrar, cliente } = require("./helpers");
const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const createRouter = require("../src/routes/auth.routes");
const { hashContrasena } = require("../src/lib/password");

const usuarios = [];
const db = {
  usuario: {
    create: async ({ data }) => {
      if (usuarios.some((u) => u.correo === data.correo)) throw Object.assign(new Error("dup"), { code: "P2002" });
      const u = { id: usuarios.length + 1, ...data };
      usuarios.push(u);
      return u;
    },
    findUnique: async ({ where }) => usuarios.find((u) => (where.id ? u.id === where.id : u.correo === where.correo)) || null,
  },
};

let server;
let request;
before(async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/auth", createRouter(db));
  const s = await levantar(app);
  server = s.server;
  request = cliente(`${s.url}/api/auth`);
});
after(() => cerrar(server));

test("register: siempre nace como usuario, guarda bcrypt y no devuelve el hash", async () => {
  const res = await request("/register", "POST", { nombre: "Ana Torres", correo: "ANA@correo.com", contrasena: "ClaveSegura123", rol: "admin" });
  assert.equal(res.status, 201);
  const u = await res.json();
  assert.equal(u.rol, "usuario");
  assert.equal(u.correo, "ana@correo.com");
  assert.equal(u.contrasenaHash, undefined);
  assert.match(usuarios[0].contrasenaHash, /^\$2[aby]\$10\$/);
  assert.equal((await request("/register", "POST", { nombre: "Ana", correo: "ana@correo.com", contrasena: "ClaveSegura123" })).status, 409);
  assert.equal((await request("/register", "POST", { nombre: "Ana", correo: "no-es-correo", contrasena: "corta" })).status, 400);
});

test("login: 200 con token que lleva el rol; 401 con clave incorrecta", async () => {
  const ok = await request("/login", "POST", { correo: "ana@correo.com", contrasena: "ClaveSegura123" });
  assert.equal(ok.status, 200);
  const { token, usuario } = await ok.json();
  assert.equal(jwt.verify(token, process.env.JWT_SECRET).rol, "usuario");
  assert.equal(usuario.contrasenaHash, undefined);

  assert.equal((await request("/login", "POST", { correo: "ana@correo.com", contrasena: "Incorrecta123" })).status, 401);
  assert.equal((await request("/login", "POST", { correo: "nadie@correo.com", contrasena: "ClaveSegura123" })).status, 401);
  assert.equal((await request("/login", "POST", {})).status, 400);

  // perfil con el token recibido
  const perfil = await request("/perfil", "GET", undefined, token);
  assert.equal((await perfil.json()).correo, "ana@correo.com");
  assert.equal((await request("/perfil")).status, 401);
});

test("login acepta usuarios antiguos guardados con scrypt", async () => {
  const { randomBytes, scryptSync } = require("node:crypto");
  const sal = randomBytes(16);
  usuarios.push({ id: 50, nombre: "Antiguo", correo: "viejo@correo.com", rol: "admin", contrasenaHash: `scrypt$${sal.toString("hex")}$${scryptSync("ClaveVieja123", sal, 64).toString("hex")}` });
  const res = await request("/login", "POST", { correo: "viejo@correo.com", contrasena: "ClaveVieja123" });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).usuario.rol, "admin");
  assert.ok(await hashContrasena("x12345678"));
  assert.ok(tokens.admin);
});

test("token vencido o firmado con otro secreto: 401", async () => {
  const vencido = jwt.sign({ id: 1, rol: "admin" }, process.env.JWT_SECRET, { expiresIn: -10 });
  const otro = jwt.sign({ id: 1, rol: "admin" }, "otro-secreto");
  assert.equal((await request("/perfil", "GET", undefined, vencido)).status, 401);
  assert.equal((await request("/perfil", "GET", undefined, otro)).status, 401);
});
