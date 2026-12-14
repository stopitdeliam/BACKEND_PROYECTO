# Backend Proyecto API

API REST de una tienda (perfumes y accesorios) hecha con **Node.js, Express 5, Prisma 7 y PostgreSQL en Neon**. Proyecto final del curso Backend Developer Web.

- **Documentación (Swagger):** https://backend-proyecto-3qa9.onrender.com/api-docs
- **Repositorio:** https://github.com/stopitdeliam/BACKEND_PROYECTO

## Qué incluye

| Requisito | Dónde está |
| --- | --- |
| CRUD completo con paginación y filtros | `GET /api/productos?page=1&limit=10&categoriaId=1&nombre=oud&marca=lattafa` → `{ data, meta }` |
| Relación 1:N | Una **Categoría** tiene muchos **Productos** (`categoriaId`). `GET /api/categorias/:id` trae sus productos con `include` |
| JWT + roles | `POST /api/auth/register`, `POST /api/auth/login`, middlewares `auth` y `permitir("admin")`. Contraseñas con bcrypt |
| Swagger | `/api-docs`, con candado, ejemplos, query params y errores 400/401/403/404 |
| Postman | `postman/` con la colección (tests incluidos) y los entornos Local y Render |
| Despliegue | Render + Neon, con variables de entorno y `.env.example` |

## Instalación local

```bash
npm install
cp .env.example .env        # en Windows: copy .env.example .env  → luego llena los valores
npm run migrate             # aplica las migraciones en Neon
npm run seed                # opcional: productos y categorías de ejemplo
npm run dev                 # o npm start → http://localhost:3000/api-docs
npm test                    # pruebas automáticas
```

### Variables de entorno

| Variable | Valor |
| --- | --- |
| `DATABASE_URL` | Connection string **pooled** de Neon (con `-pooler`) |
| `DATABASE_URL_UNPOOLED` | Connection string **direct** de Neon (para migraciones) |
| `JWT_SECRET` | Texto largo y aleatorio; en Render, uno distinto al local |
| `JWT_EXPIRES_IN` | Opcional, por defecto `8h` |

El `.env` real nunca se sube a GitHub; `.env.example` dice qué variables hacen falta.

## Roles y permisos

Todos los usuarios nacen con rol `usuario` al registrarse. **Usuario** lee y crea; **admin** gestiona todo.

| Endpoint (productos y categorías) | Sin token | usuario | admin |
| --- | --- | --- | --- |
| `GET /` · `GET /:id` | 200 | 200 | 200 |
| `POST /` | 401 | 201 | 201 |
| `PUT` · `PATCH /:id` | 401 | 403 | 200 |
| `DELETE /:id` | 401 | 403 | 204 |

Las demás tablas (`/api/usuarios`, `/api/ventas`, `/api/detalles-venta`, `/api/envios`, `/api/recepciones`, `/api/detalles-recepcion`, `/api/carrito`) son **solo admin**, también para GET, porque guardan datos personales.

### Cómo crear un admin

1. Regístrate con `POST /api/auth/register`.
2. En Neon: **Tables → Usuario →** cambia `rol` a `admin` → **Save**.
3. Vuelve a hacer login: el rol viaja dentro del token, el token antiguo sigue diciendo `usuario`.

No existe un endpoint para volverse admin a propósito: los permisos altos se asignan desde la base o por otro admin.

### Usuarios de prueba

| Rol | Correo | Contraseña |
| --- | --- | --- |
| admin | `admin@backend.com` | se entrega en Blackboard |
| usuario | `usuario@backend.com` | se entrega en Blackboard |

## Endpoints principales

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/api/auth/register` | Crea un usuario (rol `usuario`) |
| POST | `/api/auth/login` | Devuelve `{ token, usuario }` |
| GET | `/api/auth/perfil` | Usuario del token |
| GET | `/api/categorias` | Lista paginada (`page`, `limit`, `nombre`) |
| GET | `/api/categorias/:id` | Categoría con sus productos |
| POST · PUT · PATCH · DELETE | `/api/categorias[/:id]` | Según la matriz de permisos |
| GET | `/api/productos` | Lista paginada (`page`, `limit` ≤ 50, `categoriaId`, `nombre`, `marca`) con su categoría |
| GET | `/api/productos/:id` | Producto con su categoría |
| POST · PUT · PATCH · DELETE | `/api/productos[/:id]` | Según la matriz de permisos |

Respuesta del listado:

```json
{ "data": [ { "id": 1, "nombre": "Oud Real", "categoriaId": 3, "categoria": { "id": 3, "nombre": "Hombre" } } ],
  "meta": { "page": 1, "limit": 10, "total": 34, "totalPages": 4 } }
```

Errores: 400 datos inválidos o `categoriaId` que no existe (P2003), 401 sin token, 403 rol sin permiso, 404 no existe, 409 valor repetido o registro con dependientes.

## Postman

1. Importa los tres archivos de `postman/`: la colección y los entornos **Local** y **Render**.
2. En el entorno elegido llena `adminCorreo` y `adminClave` (en *Current value*, no se exporta). En Render cambia `baseUrl` por la URL real.
3. **Run collection** en orden. Los logins guardan solos `tokenUsuario` y `tokenAdmin`; el Register crea un usuario nuevo en cada corrida y al final se borran el producto y la categoría de prueba.

Tests incluidos: login correcto (200) y con clave incorrecta (401), crear sin token (401), datos inválidos (400), crear como usuario (201), categoría inexistente (400), listado paginado con relación (200), página vacía, obtener que no existe (404), editar y borrar como usuario (403) y como admin (200/204).

Si cambias la colección, regenérala con `npm run postman:generate`. Antes de exportar desde Postman, borra los tokens y las contraseñas.

## Despliegue en Render

- **Build Command:** `npm install && npm run build` (equivale a `npx prisma generate && npx prisma migrate deploy`)
- **Start Command:** `npm start`
- **Environment:** `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `JWT_SECRET` (distinto al local)

## Estructura

```
prisma/schema.prisma          modelos y relaciones
prisma/migrations/            historial de migraciones
src/routes/                   rutas por recurso
src/controllers/              lógica de cada recurso
src/schemas/                  validaciones con Zod
src/middlewares/auth.js       verifica el JWT (401)
src/middlewares/permitir.js   revisa el rol (403)
src/lib/paginacion.js         page, limit, skip y meta
openapi.js                    especificación de Swagger
postman/                      colección y entornos
test/                         pruebas con node --test
```
