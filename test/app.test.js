require("./helpers");
const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const app = require("../index");
const openapi = require("../openapi");
const openapiJson = require("../openapi.json");
const postmanCollection = require("../postman/backend-proyecto.postman_collection.json");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("root redirects to Swagger docs", async () => {
  const response = await fetch(baseUrl, { redirect: "manual" });

  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "/api-docs");
});

test("Swagger UI targets the API server serving the docs", async () => {
  const response = await fetch(`${baseUrl}/api-docs/`);

  assert.equal(response.status, 200);
  assert.match(await response.text(), /swagger-ui-init\.js/);
  assert.equal(openapi.servers[0].url, "/");
});

test("greeting endpoint returns the documented example", async () => {
  const response = await fetch(`${baseUrl}/api/saludo`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { mensaje: "Hola desde mi API" });
  assert.deepEqual(
    openapi.paths["/api/saludo"].get.responses["200"].content["application/json"].example,
    { mensaje: "Hola desde mi API" },
  );
});

test("personal information endpoint returns expected fields", async () => {
  const response = await fetch(`${baseUrl}/api/yo`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    nombre: "FREDI",
    carrera: "Ingeniero de software",
  });
});

test("age endpoint accepts a valid birth year", async () => {
  const response = await fetch(`${baseUrl}/api/edad/2000`);
  const currentYear = new Date().getFullYear();

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    anioNacimiento: 2000,
    edad: currentYear - 2000,
    aproximada: true,
  });
});

test("age endpoint rejects invalid years", async () => {
  const response = await fetch(`${baseUrl}/api/edad/1800`);

  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /1900/);
});

test("auth, categorías y productos están montados; escribir exige token", async () => {
  const invalidId = await fetch(`${baseUrl}/api/productos/invalido`);
  const unauthorized = await fetch(`${baseUrl}/api/productos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  const categoria = await fetch(`${baseUrl}/api/categorias`, { method: "POST" });
  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(invalidId.status, 400);
  assert.equal(unauthorized.status, 401);
  assert.equal(categoria.status, 401);
  assert.equal(login.status, 400);
});

test("Swagger JSON export stays in sync and routes are unique", () => {
  assert.deepEqual(openapiJson, openapi);

  const paths = Object.keys(openapi.paths);
  assert.equal(new Set(paths).size, paths.length);
  assert.deepEqual(paths.sort(), [
    "/api/auth/login",
    "/api/auth/perfil",
    "/api/auth/register",
    "/api/carrito",
    "/api/carrito/{id}",
    "/api/categorias",
    "/api/categorias/{id}",
    "/api/detalles-recepcion",
    "/api/detalles-recepcion/{id}",
    "/api/detalles-venta",
    "/api/detalles-venta/{id}",
    "/api/edad/{anio}",
    "/api/envios",
    "/api/envios/{id}",
    "/api/practica/descuento",
    "/api/practica/imc",
    "/api/practica/promedio",
    "/api/practica/saludo",
    "/api/practica/sumar",
    "/api/productos",
    "/api/productos/{id}",
    "/api/recepciones",
    "/api/recepciones/{id}",
    "/api/saludo",
    "/api/usuarios",
    "/api/usuarios/{id}",
    "/api/ventas",
    "/api/ventas/{id}",
    "/api/yo",
  ]);
});

test("Swagger: toda ruta protegida tiene candado y documenta 401", () => {
  for (const [route, pathItem] of Object.entries(openapi.paths)) {
    for (const [method, op] of Object.entries(pathItem)) {
      if (!["get", "post", "put", "patch", "delete"].includes(method)) continue;
      if (op.security?.length) assert.ok(op.responses[401], `${method} ${route}`);
      if (["put", "patch", "delete"].includes(method) && route.startsWith("/api/") && !route.startsWith("/api/auth"))
        assert.ok(op.responses[403], `${method} ${route} debe documentar 403`);
    }
  }
  const params = openapi.paths["/api/productos"].get.parameters.map((p) => `${p.in}:${p.name}`);
  assert.deepEqual(params, ["query:page", "query:limit", "query:categoriaId", "query:nombre", "query:marca"]);
});

test("Postman: colección con los 9 tests mínimos y entornos sin tokens ni claves", () => {
  const requests = postmanCollection.item.flatMap((folder) => folder.item);
  assert.deepEqual(postmanCollection.item.map((f) => f.name), ["Auth", "Categorías", "Productos", "Práctica (validaciones Zod)"]);
  const tests = requests.flatMap((r) => r.event.filter((e) => e.listen === "test").flatMap((e) => e.script.exec)).join("\n");
  for (const code of [200, 201, 204, 400, 401, 403, 404]) assert.match(tests, new RegExp(`have.status\\(${code}\\)`));
  assert.match(tests, /pm.environment.set\("tokenUsuario"/);
  assert.match(tests, /pm.environment.set\("tokenAdmin"/);
  for (const r of requests) assert.match(r.request.url, /^\{\{baseUrl\}\}\/api\//);

  for (const nombre of ["Local", "Render"]) {
    const env = require(`../postman/${nombre}.postman_environment.json`);
    const valor = (k) => env.values.find((v) => v.key === k).value;
    assert.equal(valor("tokenUsuario"), "");
    assert.equal(valor("tokenAdmin"), "");
    assert.equal(valor("adminClave"), "");
  }
  assert.equal(JSON.stringify(postmanCollection).includes("postgresql://"), false);
});

test("5 POST de práctica responden 201 y validan datos", async () => {
  const post = (ruta, body) =>
    fetch(`${baseUrl}/api/practica/${ruta}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

  const saludo = await post("saludo", { nombre: "Dan" });
  assert.equal(saludo.status, 201);
  assert.equal((await saludo.json()).mensaje, "Hola, Dan. Bienvenido a mi API.");
  assert.equal((await (await post("sumar", { a: 15, b: 27 })).json()).resultado, 42);
  assert.deepEqual(await (await post("imc", { peso: 70, altura: 1.75 })).json(), { peso: 70, altura: 1.75, imc: 22.86, categoria: "Normal" });
  assert.equal((await (await post("descuento", { precio: 250, porcentaje: 20 })).json()).precioFinal, 200);
  assert.equal((await (await post("promedio", { notas: [14, 16, 12, 18] })).json()).promedio, 15);
  assert.equal((await post("sumar", { a: "x", b: 1 })).status, 400);
  assert.equal((await post("promedio", { notas: [] })).status, 400);
});

test("las 5 validaciones del schema de práctica rechazan datos inválidos", async () => {
  const post = (ruta, body) =>
    fetch(`${baseUrl}/api/practica/${ruta}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const casos = [
    ["saludo", { nombre: "Dan123" }, "nombre", "El nombre solo acepta letras y espacios (sin números ni símbolos)"],
    ["saludo", { nombre: 123 }, "nombre", "El nombre solo acepta texto (no números)"],
    ["saludo", {}, "nombre", "El nombre es obligatorio"],
    ["sumar", { a: "abc", b: 2 }, "a", "El campo a solo acepta números (no letras ni texto)"],
    ["sumar", { a: 5 }, "b", "El campo b es obligatorio"],
    ["imc", { peso: "setenta", altura: 1.7 }, "peso", "El campo peso solo acepta números (no letras ni texto)"],
    ["imc", { peso: 70, altura: 3 }, "altura", "La altura máxima es 2.5 m"],
    ["descuento", { precio: 100, porcentaje: 12.5 }, "porcentaje", "El porcentaje solo acepta números enteros (sin decimales)"],
    ["descuento", { precio: 100, porcentaje: 150 }, "porcentaje", "El porcentaje máximo es 100%"],
    ["promedio", { notas: [14, "a"] }, "notas.1", "Cada nota solo acepta números (no letras ni texto)"],
    ["promedio", { notas: [15, 25] }, "notas.1", "La nota máxima es 20"],
  ];
  for (const [ruta, body, campo, mensaje] of casos) {
    const respuesta = await post(ruta, body);
    assert.equal(respuesta.status, 400, ruta);
    const datos = await respuesta.json();
    assert.equal(datos.error, "Datos inválidos");
    assert.deepEqual(datos.detalles[0], { campo, mensaje }, ruta);
  }
});
