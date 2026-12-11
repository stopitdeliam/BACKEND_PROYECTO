// Genera la colección de Postman y los entornos Local y Render en postman/.
// Uso: npm run postman:generate   (luego importa los 3 archivos en Postman)
const fs = require("node:fs");
const path = require("node:path");

const json = (value) => ({ mode: "raw", raw: JSON.stringify(value, null, 2), options: { raw: { language: "json" } } });
const bearer = (variable) => ({ type: "bearer", bearer: [{ key: "token", value: `{{${variable}}}`, type: "string" }] });
const noauth = { type: "noauth" };
const script = (lines) => [{ listen: "test", script: { type: "text/javascript", exec: lines } }];
const preScript = (lines) => ({ listen: "prerequest", script: { type: "text/javascript", exec: lines } });
const status = (code, nombre) => [`pm.test(${JSON.stringify(nombre)}, () => {`, `  pm.response.to.have.status(${code});`, "});"];

function req(name, method, url, { auth = noauth, body, tests = [], pre, description } = {}) {
  const item = {
    name,
    request: {
      method,
      auth,
      header: body ? [{ key: "Content-Type", value: "application/json" }] : [],
      url: `{{baseUrl}}${url}`,
      ...(description ? { description } : {}),
      ...(body ? { body: json(body) } : {}),
    },
    event: [...script(tests), ...(pre ? [preScript(pre)] : [])],
    response: [],
  };
  return item;
}

const productoValido = {
  nombre: "Parlante de prueba Postman",
  marca: "JBL",
  precio: 120,
  stock: 5,
  fecha: "2026-12-10",
  categoriaId: "{{categoriaId}}",
};
// Postman reemplaza {{categoriaId}} como texto: lo dejamos sin comillas para que llegue como número.
const productoBody = (extra = {}) => {
  const b = json({ ...productoValido, ...extra });
  b.raw = b.raw.replace('"{{categoriaId}}"', "{{categoriaId}}");
  return b;
};

const auth = [
  req("Register", "POST", "/api/auth/register", {
    description: "Crea un usuario nuevo en cada corrida (correo con timestamp). Siempre nace con rol usuario.",
    pre: [
      "const correo = `postman.${Date.now()}@prueba.com`;",
      "pm.environment.set(\"usuarioCorreo\", correo);",
      "if (!pm.environment.get(\"usuarioClave\")) pm.environment.set(\"usuarioClave\", \"ClavePrueba123\");",
    ],
    body: { nombre: "Usuario Postman", correo: "{{usuarioCorreo}}", contrasena: "{{usuarioClave}}" },
    tests: [
      ...status(201, "Register responde 201"),
      "pm.test(\"Nace con rol usuario y sin contraseña en la respuesta\", () => {",
      "  const u = pm.response.json();",
      "  pm.expect(u.rol).to.eql(\"usuario\");",
      "  pm.expect(u).to.not.have.property(\"contrasenaHash\");",
      "});",
    ],
  }),
  req("Login usuario", "POST", "/api/auth/login", {
    description: "Test 1: login correcto guarda el token en tokenUsuario.",
    body: { correo: "{{usuarioCorreo}}", contrasena: "{{usuarioClave}}" },
    tests: [
      ...status(200, "Login responde 200"),
      "pm.test(\"Devuelve un token\", () => {",
      "  pm.expect(pm.response.json()).to.have.property(\"token\");",
      "});",
      "pm.environment.set(\"tokenUsuario\", pm.response.json().token);",
    ],
  }),
  req("Login admin", "POST", "/api/auth/login", {
    description: "Usa adminCorreo y adminClave del entorno. El admin se crea registrándose y cambiando su rol a admin en Neon.",
    body: { correo: "{{adminCorreo}}", contrasena: "{{adminClave}}" },
    tests: [
      ...status(200, "Login admin responde 200"),
      "pm.test(\"El token es de un admin\", () => {",
      "  pm.expect(pm.response.json().usuario.rol).to.eql(\"admin\");",
      "});",
      "pm.environment.set(\"tokenAdmin\", pm.response.json().token);",
    ],
  }),
  req("Login con clave incorrecta (401)", "POST", "/api/auth/login", {
    description: "Test 2: login con clave incorrecta.",
    body: { correo: "{{usuarioCorreo}}", contrasena: "ClaveIncorrecta999" },
    tests: status(401, "Clave incorrecta: 401"),
  }),
];

const categorias = [
  req("Crear categoría (usuario)", "POST", "/api/categorias", {
    auth: bearer("tokenUsuario"),
    pre: ["pm.environment.set(\"categoriaNombre\", `Postman ${Date.now()}`);"],
    body: { nombre: "{{categoriaNombre}}" },
    tests: [
      ...status(201, "Crea la categoría: 201"),
      "pm.environment.set(\"categoriaId\", pm.response.json().id);",
    ],
  }),
  req("Listar categorías", "GET", "/api/categorias?page=1&limit=10", {
    tests: [
      ...status(200, "Lista categorías: 200"),
      "pm.test(\"Responde { data, meta }\", () => {",
      "  const { data, meta } = pm.response.json();",
      "  pm.expect(data).to.be.an(\"array\");",
      "  pm.expect(meta).to.have.property(\"totalPages\");",
      "});",
    ],
  }),
  req("Crear producto con categoría inexistente (400)", "POST", "/api/productos", {
    auth: bearer("tokenUsuario"),
    description: "Relación: llave foránea inválida → 400.",
    body: { ...productoValido, categoriaId: 999999 },
    tests: [
      ...status(400, "Categoría inexistente: 400"),
      "pm.test(\"Mensaje claro\", () => {",
      "  pm.expect(pm.response.json().error).to.eql(\"La categoría no existe\");",
      "});",
    ],
  }),
];
categorias[2].request.body = json({ ...productoValido, categoriaId: 999999 });

const productos = [
  req("Crear sin token (401)", "POST", "/api/productos", {
    description: "Test 3.",
    tests: status(401, "Sin token: 401"),
  }),
  req("Crear con datos inválidos (400)", "POST", "/api/productos", {
    auth: bearer("tokenUsuario"),
    description: "Test 4.",
    body: { nombre: "", precio: -5 },
    tests: [
      ...status(400, "Datos inválidos: 400"),
      "pm.test(\"Trae los detalles de validación\", () => {",
      "  pm.expect(pm.response.json().detalles).to.be.an(\"array\").that.is.not.empty;",
      "});",
    ],
  }),
  req("Crear como usuario (201)", "POST", "/api/productos", {
    auth: bearer("tokenUsuario"),
    description: "Test 5.",
    tests: [
      ...status(201, "Crea el producto: 201"),
      "pm.test(\"Guarda su categoría\", () => {",
      "  pm.expect(pm.response.json().categoriaId).to.eql(Number(pm.environment.get(\"categoriaId\")));",
      "});",
      "pm.environment.set(\"productoId\", pm.response.json().id);",
    ],
  }),
  req("Listar paginado con relación", "GET", "/api/productos?page=1&limit=5&categoriaId={{categoriaId}}&nombre=postman", {
    description: "Test 9: paginación + 2 filtros + include de la categoría.",
    tests: [
      ...status(200, "Lista paginada: 200"),
      "pm.test(\"Lista paginada con meta\", () => {",
      "  const { data, meta } = pm.response.json();",
      "  pm.expect(data).to.be.an(\"array\");",
      "  pm.expect(data.length).to.be.at.most(5);",
      "  pm.expect(meta).to.have.property(\"total\");",
      "});",
      "pm.test(\"Cada producto trae su categoría\", () => {",
      "  const { data } = pm.response.json();",
      "  pm.expect(data.length).to.be.above(0);",
      "  pm.expect(data[0].categoria.id).to.eql(Number(pm.environment.get(\"categoriaId\")));",
      "});",
    ],
  }),
  req("Página que no existe → data vacío", "GET", "/api/productos?page=9999&limit=10", {
    tests: [
      ...status(200, "Página inexistente: 200, no error"),
      "pm.test(\"data viene vacío\", () => {",
      "  pm.expect(pm.response.json().data).to.be.an(\"array\").that.is.empty;",
      "});",
    ],
  }),
  req("Obtener categoría con sus productos (include)", "GET", "/api/categorias/{{categoriaId}}", {
    tests: [
      ...status(200, "Obtiene la categoría: 200"),
      "pm.test(\"Incluye sus productos\", () => {",
      "  const productos = pm.response.json().productos;",
      "  pm.expect(productos).to.be.an(\"array\");",
      "  pm.expect(productos.map((p) => p.id)).to.include(Number(pm.environment.get(\"productoId\")));",
      "});",
    ],
  }),
  req("Obtener uno", "GET", "/api/productos/{{productoId}}", {
    tests: [
      ...status(200, "Obtiene el producto: 200"),
      "pm.test(\"Trae su categoría\", () => {",
      "  pm.expect(pm.response.json()).to.have.property(\"categoria\");",
      "});",
    ],
  }),
  req("Obtener uno que no existe (404)", "GET", "/api/productos/9999999", {
    description: "Test 8.",
    tests: status(404, "No existe: 404"),
  }),
  req("Editar como usuario (403)", "PATCH", "/api/productos/{{productoId}}", {
    auth: bearer("tokenUsuario"),
    body: { stock: 7 },
    tests: status(403, "Usuario no puede editar: 403"),
  }),
  req("Editar como admin (200)", "PATCH", "/api/productos/{{productoId}}", {
    auth: bearer("tokenAdmin"),
    body: { stock: 7 },
    tests: [
      ...status(200, "Admin edita: 200"),
      "pm.test(\"Cambió el stock\", () => {",
      "  pm.expect(pm.response.json().stock).to.eql(7);",
      "});",
    ],
  }),
  req("Borrar como usuario (403)", "DELETE", "/api/productos/{{productoId}}", {
    auth: bearer("tokenUsuario"),
    description: "Test 6.",
    tests: status(403, "Usuario no puede borrar: 403"),
  }),
  req("Borrar como admin (204)", "DELETE", "/api/productos/{{productoId}}", {
    auth: bearer("tokenAdmin"),
    description: "Test 7.",
    tests: status(204, "Admin borra: 204"),
  }),
  req("Borrar la categoría de prueba como admin (204)", "DELETE", "/api/categorias/{{categoriaId}}", {
    auth: bearer("tokenAdmin"),
    description: "Limpieza: deja la base como estaba.",
    tests: status(204, "Admin borra la categoría: 204"),
  }),
];
for (const i of [0, 2]) {
  productos[i].request.body = productoBody();
  productos[i].request.header = [{ key: "Content-Type", value: "application/json" }];
}

// Práctica: cada POST se prueba con datos válidos (201) y con datos inválidos (400)
// para mostrar las 5 validaciones Zod de src/schemas/practica.schema.js.
const validacion = (campo, mensaje) => [
  ...status(400, "Datos inválidos: 400"),
  `pm.test(${JSON.stringify(`Zod rechaza ${campo}: ${mensaje}`)}, () => {`,
  "  const res = pm.response.json();",
  "  pm.expect(res.error).to.eql(\"Datos inválidos\");",
  `  pm.expect(res.detalles[0]).to.eql({ campo: ${JSON.stringify(campo)}, mensaje: ${JSON.stringify(mensaje)} });`,
  "});",
];
const practica = [
  req("1. Saludo válido (201)", "POST", "/api/practica/saludo", {
    body: { nombre: "Dan" },
    tests: [...status(201, "Saludo: 201"), "pm.test(\"Devuelve el mensaje\", () => pm.expect(pm.response.json().mensaje).to.include(\"Dan\"));"],
  }),
  req("1. Saludo con números (400)", "POST", "/api/practica/saludo", {
    description: "Validación 1: el nombre solo acepta letras y espacios.",
    body: { nombre: "Dan123" },
    tests: validacion("nombre", "El nombre solo acepta letras y espacios (sin números ni símbolos)"),
  }),
  req("2. Sumar válido (201)", "POST", "/api/practica/sumar", {
    body: { a: 15, b: 27 },
    tests: [...status(201, "Sumar: 201"), "pm.test(\"15 + 27 = 42\", () => pm.expect(pm.response.json().resultado).to.eql(42));"],
  }),
  req("2. Sumar con una letra (400)", "POST", "/api/practica/sumar", {
    description: "Validación 2: a y b solo aceptan números. Si escribes una letra, avisa que solo se permiten números.",
    body: { a: "abc", b: 2 },
    tests: validacion("a", "El campo a solo acepta números (no letras ni texto)"),
  }),
  req("2. Sumar sin b (400)", "POST", "/api/practica/sumar", {
    description: "Validación 2: si falta un campo, avisa que es obligatorio.",
    body: { a: 5 },
    tests: validacion("b", "El campo b es obligatorio"),
  }),
  req("3. IMC válido (201)", "POST", "/api/practica/imc", {
    body: { peso: 70, altura: 1.75 },
    tests: [...status(201, "IMC: 201"), "pm.test(\"Categoría Normal\", () => pm.expect(pm.response.json().categoria).to.eql(\"Normal\"));"],
  }),
  req("3. IMC con altura 3 m (400)", "POST", "/api/practica/imc", {
    description: "Validación 3: peso de 1 a 500 kg y altura de 0.5 a 2.5 m.",
    body: { peso: 70, altura: 3 },
    tests: validacion("altura", "La altura máxima es 2.5 m"),
  }),
  req("3. IMC con peso en letras (400)", "POST", "/api/practica/imc", {
    description: "Validación 3: el peso solo acepta números.",
    body: { peso: "setenta", altura: 1.75 },
    tests: validacion("peso", "El campo peso solo acepta números (no letras ni texto)"),
  }),
  req("4. Descuento válido (201)", "POST", "/api/practica/descuento", {
    body: { precio: 250, porcentaje: 20 },
    tests: [...status(201, "Descuento: 201"), "pm.test(\"Precio final 200\", () => pm.expect(pm.response.json().precioFinal).to.eql(200));"],
  }),
  req("4. Descuento de 150% (400)", "POST", "/api/practica/descuento", {
    description: "Validación 4: precio no negativo y porcentaje entero de 0 a 100.",
    body: { precio: 100, porcentaje: 150 },
    tests: validacion("porcentaje", "El porcentaje máximo es 100%"),
  }),
  req("4. Descuento con decimales (400)", "POST", "/api/practica/descuento", {
    description: "Validación 4: el porcentaje solo acepta números enteros.",
    body: { precio: 100, porcentaje: 12.5 },
    tests: validacion("porcentaje", "El porcentaje solo acepta números enteros (sin decimales)"),
  }),
  req("5. Promedio válido (201)", "POST", "/api/practica/promedio", {
    body: { notas: [14, 16, 12, 18] },
    tests: [...status(201, "Promedio: 201"), "pm.test(\"Promedio 15\", () => pm.expect(pm.response.json().promedio).to.eql(15));"],
  }),
  req("5. Promedio con nota 25 (400)", "POST", "/api/practica/promedio", {
    description: "Validación 5: de 1 a 20 notas, cada una entre 0 y 20.",
    body: { notas: [15, 25] },
    tests: validacion("notas.1", "La nota máxima es 20"),
  }),
  req("5. Promedio con una letra (400)", "POST", "/api/practica/promedio", {
    description: "Validación 5: cada nota solo acepta números.",
    body: { notas: [14, "a"] },
    tests: validacion("notas.1", "Cada nota solo acepta números (no letras ni texto)"),
  }),
];

const collection = {
  info: {
    name: "Backend Proyecto API",
    description: [
      "Colección del proyecto final. Ejecútala en orden con el Runner.",
      "",
      "Antes de correrla: elige el entorno (Local o Render) y llena adminCorreo y adminClave con tu usuario admin.",
      "Los tokens se guardan solos en tokenUsuario y tokenAdmin al hacer login.",
    ].join("\n"),
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  item: [
    { name: "Auth", item: auth },
    { name: "Categorías", item: categorias },
    { name: "Productos", item: productos },
    { name: "Práctica (validaciones Zod)", item: practica },
  ],
};

const entorno = (nombre, baseUrl) => ({
  name: nombre,
  values: [
    { key: "baseUrl", value: baseUrl, type: "default", enabled: true },
    { key: "adminCorreo", value: "", type: "default", enabled: true },
    { key: "adminClave", value: "", type: "secret", enabled: true },
    { key: "usuarioClave", value: "ClavePrueba123", type: "secret", enabled: true },
    { key: "usuarioCorreo", value: "", type: "default", enabled: true },
    { key: "tokenUsuario", value: "", type: "secret", enabled: true },
    { key: "tokenAdmin", value: "", type: "secret", enabled: true },
    { key: "categoriaId", value: "", type: "default", enabled: true },
    { key: "categoriaNombre", value: "", type: "default", enabled: true },
    { key: "productoId", value: "", type: "default", enabled: true },
  ],
  _postman_variable_scope: "environment",
});

const dir = path.join(__dirname, "..", "postman");
fs.mkdirSync(dir, { recursive: true });
const escribir = (archivo, data) => fs.writeFileSync(path.join(dir, archivo), `${JSON.stringify(data, null, 2)}\n`);
escribir("backend-proyecto.postman_collection.json", collection);
escribir("Local.postman_environment.json", entorno("Local", "http://localhost:3000"));
escribir("Render.postman_environment.json", entorno("Render", "https://TU-API.onrender.com"));
console.log("Colección y entornos generados en postman/");
