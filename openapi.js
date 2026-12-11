module.exports = {
  openapi: "3.0.3",
  servers: [{ url: "/", description: "API en el mismo servidor que Swagger" }],
  info: {
    title: "Mi primera API en Express",
    version: "1.0.0",
    description: "Backend Developer Web",
  },
  paths: {
    "/api/saludo": {
      get: {
        tags: ["General"],
        summary: "Devuelve un saludo",
        responses: {
          "200": {
            description: "Saludo devuelto correctamente",
            content: {
              "application/json": {
                example: { mensaje: "Hola desde mi API" },
                schema: {
                  type: "object",
                  properties: {
                    mensaje: {
                      type: "string",
                      example: "Hola desde mi API",
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    //NIVEL 1
    "/api/yo": {
      get: {
        tags: ["General"],
        summary: "Devuelve mi nombre y carrera",
        responses: {
          "200": {
            description: "Datos personales devueltos correctamente",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    nombre: {
                      type: "string",
                      example: "FREDI",
                    },
                    carrera: {
                      type: "string",
                      example: "Ingeniero de software",
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    //NIVEL2
    "/api/edad/{anio}": {
      get: {
        tags: ["General"],
        summary: "Calcula una edad aproximada a partir del año de nacimiento",
        parameters: [
          {
            name: "anio",
            in: "path",
            required: true,
            description: "Año de nacimiento, entre 1900 y el año actual",
            schema: {
              type: "integer",
              example: 2000,
            },
          },
        ],
        responses: {
          "200": {
            description: "Edad aproximada calculada correctamente",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    anioNacimiento: {
                      type: "integer",
                      example: 2000,
                    },
                    edad: {
                      type: "integer",
                      example: 26,
                    },
                    aproximada: {
                      type: "boolean",
                      example: true,
                    },
                  },
                },
              },
            },
          },
          "400": {
            description: "El año de nacimiento no es válido",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    error: {
                      type: "string",
                      example: "El año debe ser un número entre 1900 y 2026.",
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

// ─── Piezas reutilizables ──────────────────────────────────────────────────
const jsonResponse = (description, schema, example) => ({
  description,
  content: { "application/json": { schema, ...(example !== undefined ? { example } : {}) } },
});
const errorSchema = (example) => ({ type: "object", properties: { error: { type: "string", example } } });
const errores = {
  400: jsonResponse("Datos inválidos", {
    type: "object",
    properties: {
      error: { type: "string", example: "Datos inválidos" },
      detalles: {
        type: "array",
        items: {
          type: "object",
          properties: {
            campo: { type: "string", example: "nombre" },
            mensaje: { type: "string", example: "Mínimo 3 caracteres" },
          },
        },
      },
    },
  }),
  401: jsonResponse("Sin token o token inválido (no sé quién eres)", errorSchema("Token ausente. Inicia sesión.")),
  403: jsonResponse("Tu rol no puede hacer esta operación", errorSchema("No tienes permiso")),
  404: (que) => jsonResponse(`${que} no encontrado`, errorSchema(`${que} no encontrado.`)),
  409: (desc) => jsonResponse(desc, errorSchema(desc)),
};
const idParameter = {
  name: "id",
  in: "path",
  required: true,
  description: "Id numérico del registro",
  schema: { type: "integer", minimum: 1, maximum: 2147483647, example: 1 },
};
const q = (name, description, schema) => ({ name, in: "query", required: false, description, schema });
const pageParams = [
  q("page", "Número de página (desde 1). Por defecto 1.", { type: "integer", minimum: 1, default: 1, example: 1 }),
  q("limit", "Registros por página. Por defecto 10, máximo 50.", { type: "integer", minimum: 1, maximum: 50, default: 10, example: 10 }),
];
const metaSchema = {
  type: "object",
  properties: {
    page: { type: "integer", example: 1 },
    limit: { type: "integer", example: 10 },
    total: { type: "integer", example: 34 },
    totalPages: { type: "integer", example: 4 },
  },
};
const paginado = (items) => ({ type: "object", properties: { data: { type: "array", items }, meta: metaSchema } });
const conToken = { security: [{ bearerAuth: [] }] };
const ejemplosPost = require("./docs/ejemplos-post");
const ejemplos = (clave) =>
  Object.fromEntries(ejemplosPost[clave].map((value, i) => [`ejemplo${i + 1}`, { summary: `Ejemplo ${i + 1}`, value }]));
const body = (schema, clave, example) => ({
  required: true,
  content: {
    "application/json": {
      schema,
      ...(clave ? { examples: ejemplos(clave) } : {}),
      ...(example !== undefined ? { example } : {}),
    },
  },
});

module.exports.info.title = "Backend Proyecto API";
module.exports.info.description = [
  "API del proyecto final (Backend Developer Web).",
  "",
  "**Cómo autenticarte:** registra un usuario en `POST /api/auth/register`, haz login en `POST /api/auth/login`, copia el `token` y pégalo en el botón **Authorize** (arriba a la derecha).",
  "",
  "**Roles:** `usuario` lee y crea; `admin` gestiona todo.",
  "",
  "| Endpoint de productos y categorías | Sin token | usuario | admin |",
  "| --- | --- | --- | --- |",
  "| GET (listar / obtener) | 200 | 200 | 200 |",
  "| POST | 401 | 201 | 201 |",
  "| PUT · PATCH | 401 | 403 | 200 |",
  "| DELETE | 401 | 403 | 204 |",
  "",
  "Las demás tablas (usuarios, ventas, envíos, recepciones, carrito) son **solo admin**.",
].join("\n");
module.exports.tags = [
  { name: "Auth", description: "Registro, login y perfil con JWT" },
  { name: "Categorías", description: "Recurso relacionado: una categoría tiene muchos productos (1:N)" },
  { name: "Productos", description: "Recurso principal, con paginación, filtros y su categoría" },
  { name: "Usuarios", description: "Solo admin" },
  { name: "Ventas", description: "Solo admin" },
  { name: "Detalles de venta", description: "Solo admin" },
  { name: "Envíos", description: "Solo admin" },
  { name: "Recepciones", description: "Solo admin" },
  { name: "Detalles de recepción", description: "Solo admin" },
  { name: "Carrito", description: "Solo admin" },
  { name: "General", description: "Ejercicios de las primeras semanas" },
  { name: "Práctica", description: "5 POST de práctica: reciben JSON y responden un cálculo (sin base de datos)" },
];
module.exports.components = {
  securitySchemes: {
    bearerAuth: {
      type: "http",
      scheme: "bearer",
      bearerFormat: "JWT",
      description: "Token que devuelve POST /api/auth/login. El rol viaja dentro del token.",
    },
  },
};

// ─── Auth ──────────────────────────────────────────────────────────────────
const usuarioPublico = {
  type: "object",
  properties: {
    id: { type: "integer", example: 7 },
    nombre: { type: "string", example: "Ana Torres" },
    correo: { type: "string", example: "ana@correo.com" },
    rol: { type: "string", enum: ["usuario", "admin"], example: "usuario" },
  },
};
module.exports.paths["/api/auth/register"] = {
  post: {
    tags: ["Auth"],
    summary: "Registra un usuario (siempre con rol usuario)",
    description: "Público. Todos nacen como `usuario`; un admin se asigna cambiando el rol en la base y volviendo a hacer login.",
    requestBody: body(
      {
        type: "object",
        required: ["nombre", "correo", "contrasena"],
        properties: {
          nombre: { type: "string", minLength: 3, example: "Ana Torres" },
          correo: { type: "string", format: "email", example: "ana@correo.com" },
          contrasena: { type: "string", minLength: 8, maxLength: 72, writeOnly: true, example: "ClaveSegura123" },
        },
      },
      undefined,
      { nombre: "Ana Torres", correo: "ana@correo.com", contrasena: "ClaveSegura123" },
    ),
    responses: {
      201: jsonResponse("Usuario creado (sin la contraseña)", usuarioPublico),
      400: errores[400],
      409: errores[409]("Ya existe un usuario con ese correo."),
    },
  },
};
module.exports.paths["/api/auth/login"] = {
  post: {
    tags: ["Auth"],
    summary: "Inicia sesión y devuelve el token JWT",
    description: "Público. Copia el `token` en **Authorize**. Vence en 8 horas.",
    requestBody: body(
      {
        type: "object",
        required: ["correo", "contrasena"],
        properties: {
          correo: { type: "string", format: "email", example: "ana@correo.com" },
          contrasena: { type: "string", writeOnly: true, example: "ClaveSegura123" },
        },
      },
      undefined,
      { correo: "ana@correo.com", contrasena: "ClaveSegura123" },
    ),
    responses: {
      200: jsonResponse("Login correcto", {
        type: "object",
        properties: {
          token: { type: "string", example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." },
          usuario: usuarioPublico,
        },
      }),
      400: errores[400],
      401: jsonResponse("Correo o contraseña incorrectos", errorSchema("Correo o contraseña incorrectos.")),
    },
  },
};
module.exports.paths["/api/auth/perfil"] = {
  get: {
    tags: ["Auth"],
    summary: "Devuelve el usuario del token",
    description: "Requiere token (cualquier rol).",
    ...conToken,
    responses: { 200: jsonResponse("Usuario autenticado", usuarioPublico), 401: errores[401] },
  },
};

// ─── Categorías ────────────────────────────────────────────────────────────
const categoriaSchema = {
  type: "object",
  properties: { id: { type: "integer", example: 1 }, nombre: { type: "string", example: "Audio" } },
};
const categoriaInput = {
  type: "object",
  required: ["nombre"],
  properties: { nombre: { type: "string", minLength: 2, maxLength: 100, example: "Audio" } },
};

// ─── Productos ─────────────────────────────────────────────────────────────
const productProperties = {
  nombre: { type: "string", minLength: 3, maxLength: 255, example: "Parlante JBL Go 3" },
  marca: { type: "string", nullable: true, example: "JBL" },
  categoriaId: { type: "integer", minimum: 1, nullable: true, example: 1, description: "Llave foránea: id de una categoría existente. Si no existe → 400." },
  presentacion: { type: "string", nullable: true, example: "Unidad" },
  precio: { type: "number", exclusiveMinimum: true, minimum: 0, example: 159.9, description: "Mayor a 0, hasta 2 decimales." },
  stock: { type: "integer", minimum: 0, maximum: 2147483647, default: 0, example: 12 },
  vendidos: { type: "integer", minimum: 0, maximum: 2147483647, example: 0 },
  imagen: { type: "string", nullable: true, example: "https://ejemplo.com/jbl-go3.jpg" },
  fecha: { type: "string", format: "date-time", description: "Fecha ISO 8601. Se guarda en UTC.", example: "2026-12-10T10:00:00" },
};
const productSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    ...productProperties,
    precio: { type: "number", nullable: true, example: 159.9 },
    createdAt: { type: "string", format: "date-time" },
    categoria: { ...categoriaSchema, nullable: true },
  },
};
const productInput = (required = []) => ({
  type: "object",
  properties: productProperties,
  ...(required.length ? { required } : {}),
});
const productoEjemplo = { nombre: "Parlante JBL Go 3", marca: "JBL", precio: 159.9, stock: 12, fecha: "2026-12-10", categoriaId: 1 };

module.exports.paths["/api/categorias"] = {
  get: {
    tags: ["Categorías"],
    summary: "Lista categorías paginadas",
    description: "Público. Cada categoría trae `_count.productos`.",
    parameters: [...pageParams, q("nombre", "Busca dentro del nombre (sin distinguir mayúsculas)", { type: "string", example: "aud" })],
    responses: {
      200: jsonResponse("Página de categorías", paginado({
        ...categoriaSchema,
        properties: { ...categoriaSchema.properties, _count: { type: "object", properties: { productos: { type: "integer", example: 3 } } } },
      })),
    },
  },
  post: {
    tags: ["Categorías"],
    summary: "Crea una categoría",
    description: "Roles: **usuario** y **admin**.",
    ...conToken,
    requestBody: body(categoriaInput, undefined, { nombre: "Audio" }),
    responses: {
      201: jsonResponse("Categoría creada", categoriaSchema),
      400: errores[400],
      401: errores[401],
      409: errores[409]("Ya existe una categoría con ese nombre."),
    },
  },
};
module.exports.paths["/api/categorias/{id}"] = {
  parameters: [idParameter],
  get: {
    tags: ["Categorías"],
    summary: "Obtiene una categoría con sus productos (include)",
    description: "Público.",
    responses: {
      200: jsonResponse(
        "Categoría con productos",
        { ...categoriaSchema, properties: { ...categoriaSchema.properties, productos: { type: "array", items: productSchema } } },
        { id: 1, nombre: "Audio", productos: [{ id: 1, nombre: "Parlante JBL Go 3", precio: 159.9, categoriaId: 1 }] },
      ),
      400: errores[400],
      404: errores[404]("Categoría"),
    },
  },
  put: {
    tags: ["Categorías"],
    summary: "Renombra una categoría",
    description: "Rol: solo **admin**.",
    ...conToken,
    requestBody: body(categoriaInput, undefined, { nombre: "Audio y sonido" }),
    responses: {
      200: jsonResponse("Categoría actualizada", categoriaSchema),
      400: errores[400], 401: errores[401], 403: errores[403], 404: errores[404]("Categoría"),
      409: errores[409]("Ya existe una categoría con ese nombre."),
    },
  },
  patch: {
    tags: ["Categorías"],
    summary: "Actualiza una categoría",
    description: "Rol: solo **admin**.",
    ...conToken,
    requestBody: body(categoriaInput, undefined, { nombre: "Audio y sonido" }),
    responses: {
      200: jsonResponse("Categoría actualizada", categoriaSchema),
      400: errores[400], 401: errores[401], 403: errores[403], 404: errores[404]("Categoría"),
      409: errores[409]("Ya existe una categoría con ese nombre."),
    },
  },
  delete: {
    tags: ["Categorías"],
    summary: "Elimina una categoría sin productos",
    description: "Rol: solo **admin**.",
    ...conToken,
    responses: {
      204: { description: "Categoría eliminada" },
      400: errores[400], 401: errores[401], 403: errores[403], 404: errores[404]("Categoría"),
      409: errores[409]("La categoría tiene productos y no se puede eliminar."),
    },
  },
};

module.exports.paths["/api/productos"] = {
  get: {
    tags: ["Productos"],
    summary: "Lista productos paginados con filtros",
    description: "Público. Cada producto trae su `categoria` (include). Una página que no existe devuelve `data: []`.",
    parameters: [
      ...pageParams,
      q("categoriaId", "Filtra por categoría (relación)", { type: "integer", minimum: 1, example: 1 }),
      q("nombre", "Busca dentro del nombre (sin distinguir mayúsculas)", { type: "string", example: "parlante" }),
      q("marca", "Busca dentro de la marca (sin distinguir mayúsculas)", { type: "string", example: "jbl" }),
    ],
    responses: {
      200: jsonResponse("Página de productos", paginado(productSchema), {
        data: [{ id: 1, nombre: "Parlante JBL Go 3", marca: "JBL", precio: 159.9, stock: 12, categoriaId: 1, categoria: { id: 1, nombre: "Audio" } }],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      }),
      400: jsonResponse("Filtro inválido", errorSchema("categoriaId debe ser un entero positivo.")),
    },
  },
  post: {
    tags: ["Productos"],
    summary: "Crea un producto (con su categoría)",
    description: "Roles: **usuario** y **admin**. Si `categoriaId` no existe responde 400.",
    ...conToken,
    requestBody: body(productInput(["nombre", "precio", "fecha"]), "productos"),
    responses: {
      201: jsonResponse("Producto creado", productSchema),
      400: jsonResponse("Datos inválidos o la categoría no existe", errorSchema("La categoría no existe")),
      401: errores[401],
    },
  },
};
module.exports.paths["/api/productos/{id}"] = {
  parameters: [idParameter],
  get: {
    tags: ["Productos"],
    summary: "Obtiene un producto con su categoría",
    description: "Público.",
    responses: { 200: jsonResponse("Producto", productSchema), 400: errores[400], 404: errores[404]("Producto") },
  },
  put: {
    tags: ["Productos"],
    summary: "Reemplaza los datos editables de un producto",
    description: "Rol: solo **admin**. Envía el registro completo: los opcionales omitidos (marca, categoriaId, presentacion, imagen) se restablecen a null; stock omitido vale 0.",
    ...conToken,
    requestBody: body(productInput(["nombre", "precio", "fecha"]), undefined, productoEjemplo),
    responses: {
      200: jsonResponse("Producto actualizado", productSchema),
      400: jsonResponse("Datos inválidos o la categoría no existe", errorSchema("La categoría no existe")),
      401: errores[401], 403: errores[403], 404: errores[404]("Producto"),
    },
  },
  patch: {
    tags: ["Productos"],
    summary: "Actualiza campos de un producto",
    description: "Rol: solo **admin**. Envía únicamente lo que cambia, por ejemplo `{ \"stock\": 7 }`.",
    ...conToken,
    requestBody: body(productInput(), undefined, { stock: 7, categoriaId: 1 }),
    responses: {
      200: jsonResponse("Producto actualizado", productSchema),
      400: jsonResponse("Datos inválidos o la categoría no existe", errorSchema("La categoría no existe")),
      401: errores[401], 403: errores[403], 404: errores[404]("Producto"),
    },
  },
  delete: {
    tags: ["Productos"],
    summary: "Elimina un producto sin registros asociados",
    description: "Rol: solo **admin**.",
    ...conToken,
    responses: {
      204: { description: "Producto eliminado" },
      400: errores[400], 401: errores[401], 403: errores[403], 404: errores[404]("Producto"),
      409: errores[409]("El producto tiene registros asociados y no se puede eliminar."),
    },
  },
};

// ─── Tablas restantes: solo admin ──────────────────────────────────────────
const str = (example, extra = {}) => ({ type: "string", example, ...extra });
const int = (example) => ({ type: "integer", minimum: 1, example });
const num = (example) => ({ type: "number", example });
const date = (example) => ({ type: "string", format: "date-time", example });
const recursos = [
  {
    tag: "Usuarios", path: "/api/usuarios", singular: "usuario", required: ["nombre", "correo", "contrasena", "rol"],
    input: { nombre: str("Ana Torres"), correo: str("ana@correo.com", { format: "email" }), contrasena: str("ClaveSegura123", { minLength: 8, writeOnly: true }), rol: str("usuario", { description: "usuario o admin" }) },
    output: { nombre: str("Ana Torres"), correo: str("ana@correo.com"), rol: str("usuario") },
    nota: "La contraseña se guarda con bcrypt y nunca se devuelve. Un admin puede asignar el rol.",
  },
  {
    tag: "Ventas", path: "/api/ventas", singular: "venta", required: ["cliente", "total", "metodoPago", "estadoPago"],
    input: { usuarioId: { ...int(1), nullable: true }, cliente: str("Ana Torres"), fecha: date("2026-12-03T10:00:00"), total: num(248), metodoPago: str("Yape"), estadoPago: str("Pagado") },
  },
  {
    tag: "Detalles de venta", path: "/api/detalles-venta", singular: "detalle de venta", required: ["ventaId", "productoId", "nombre", "precioUnitario", "cantidad"],
    input: { ventaId: int(1), productoId: int(1), nombre: str("Néctar de Cairo"), precioUnitario: num(189.9), cantidad: int(2) },
  },
  {
    tag: "Envíos", path: "/api/envios", singular: "envío", required: ["ventaId", "nombreCliente", "direccion", "ciudad", "telefono", "estado", "fecha"],
    input: { ventaId: int(1), nombreCliente: str("Ana Torres"), direccion: str("Av. Lima 123"), ciudad: str("Lima"), telefono: str("987654321"), estado: str("En camino"), fecha: date("2026-12-04T09:00:00") },
  },
  {
    tag: "Recepciones", path: "/api/recepciones", singular: "recepción", required: ["fecha", "proveedor"],
    input: { fecha: date("2026-12-03T08:00:00"), proveedor: str("Distribuidora Aroma") },
  },
  {
    tag: "Detalles de recepción", path: "/api/detalles-recepcion", singular: "detalle de recepción", required: ["recepcionId", "productoId", "nombre", "cantidad", "estadoProducto"],
    input: { recepcionId: int(1), productoId: int(1), nombre: str("Néctar de Cairo"), cantidad: int(10), estadoProducto: str("Nuevo") },
  },
  {
    tag: "Carrito", path: "/api/carrito", singular: "ítem del carrito", required: ["usuarioId", "productoId", "cantidad"],
    input: { usuarioId: int(1), productoId: int(1), cantidad: int(1) },
  },
];
const soloAdmin = { ...conToken, description: "Rol: solo **admin**." };
const authErr = { 401: errores[401], 403: errores[403] };
for (const r of recursos) {
  const entrada = { type: "object", properties: r.input };
  const salida = { type: "object", properties: { id: { type: "integer", example: 1 }, ...(r.output || r.input) } };
  const nombre = `${r.singular[0].toUpperCase()}${r.singular.slice(1)}`;
  const conflicto = errores[409]("Valor único repetido o registros asociados");
  const relacion = jsonResponse("Datos inválidos o una relación no existe", errorSchema("Una de las relaciones indicadas no existe."));
  const writeBody = (required, clave) => body({ ...entrada, ...(required ? { required: r.required } : {}) }, clave);
  const desc = r.nota ? { description: `Rol: solo **admin**. ${r.nota}` } : {};
  module.exports.paths[r.path] = {
    get: { tags: [r.tag], summary: `Lista ${r.tag.toLowerCase()} (paginado)`, ...soloAdmin, parameters: pageParams, responses: { 200: jsonResponse("Página", paginado(salida)), ...authErr } },
    post: {
      tags: [r.tag], summary: `Crea ${r.singular}`, ...soloAdmin, ...desc,
      requestBody: writeBody(true, r.path.replace("/api/", "")),
      responses: { 201: jsonResponse("Creado", salida), 400: relacion, ...authErr, 409: conflicto },
    },
  };
  module.exports.paths[`${r.path}/{id}`] = {
    parameters: [idParameter],
    get: { tags: [r.tag], summary: `Obtiene ${r.singular}`, ...soloAdmin, responses: { 200: jsonResponse("Registro", salida), 400: errores[400], ...authErr, 404: errores[404](nombre) } },
    put: { tags: [r.tag], summary: `Reemplaza ${r.singular}`, ...soloAdmin, ...desc, requestBody: writeBody(true), responses: { 200: jsonResponse("Actualizado", salida), 400: relacion, ...authErr, 404: errores[404](nombre), 409: conflicto } },
    patch: { tags: [r.tag], summary: `Actualiza campos de ${r.singular}`, ...soloAdmin, requestBody: writeBody(false), responses: { 200: jsonResponse("Actualizado", salida), 400: relacion, ...authErr, 404: errores[404](nombre), 409: conflicto } },
    delete: { tags: [r.tag], summary: `Elimina ${r.singular}`, ...soloAdmin, responses: { 204: { description: "Eliminado" }, 400: errores[400], ...authErr, 404: errores[404](nombre), 409: conflicto } },
  };
}

// ─── Práctica: 5 POST ──────────────────────────────────────────────────────
const practicaError = {
  description: "Datos inválidos (validación con Zod)",
  content: {
    "application/json": {
      example: { error: "Datos inválidos", detalles: [{ campo: "a", mensaje: "El campo a solo acepta números (no letras ni texto)" }] },
    },
  },
};
const practicaPost = (summary, propiedades, required, ejemploRespuesta) => ({
  post: {
    tags: ["Práctica"],
    summary,
    requestBody: {
      required: true,
      content: { "application/json": { schema: { type: "object", required, properties: propiedades } } },
    },
    responses: {
      201: { description: "Resultado", content: { "application/json": { example: ejemploRespuesta } } },
      400: practicaError,
    },
  },
});
const numPractica = (example, extra = {}) => ({ type: "number", example, ...extra });
module.exports.paths["/api/practica/saludo"] = practicaPost(
  "Devuelve un saludo personalizado",
  { nombre: { type: "string", example: "Dan", minLength: 2, maxLength: 50 } },
  ["nombre"],
  { mensaje: "Hola, Dan. Bienvenido a mi API." },
);
module.exports.paths["/api/practica/sumar"] = practicaPost(
  "Suma dos números",
  { a: numPractica(15), b: numPractica(27) },
  ["a", "b"],
  { a: 15, b: 27, resultado: 42 },
);
module.exports.paths["/api/practica/imc"] = practicaPost(
  "Calcula el índice de masa corporal (IMC)",
  { peso: numPractica(70, { description: "Peso en kg", minimum: 1, maximum: 500 }), altura: numPractica(1.75, { description: "Altura en metros", minimum: 0.5, maximum: 2.5 }) },
  ["peso", "altura"],
  { peso: 70, altura: 1.75, imc: 22.86, categoria: "Normal" },
);
module.exports.paths["/api/practica/descuento"] = practicaPost(
  "Calcula el precio final con descuento",
  { precio: numPractica(250, { minimum: 0 }), porcentaje: { type: "integer", example: 20, minimum: 0, maximum: 100 } },
  ["precio", "porcentaje"],
  { precio: 250, porcentaje: 20, descuento: 50, precioFinal: 200 },
);
module.exports.paths["/api/practica/promedio"] = practicaPost(
  "Calcula el promedio de una lista de notas (0 a 20)",
  { notas: { type: "array", items: { type: "number", minimum: 0, maximum: 20 }, minItems: 1, maxItems: 20, example: [14, 16, 12, 18] } },
  ["notas"],
  { notas: [14, 16, 12, 18], promedio: 15, notaMayor: 18, notaMenor: 12 },
);
