// Prisma 7: la URL de la base se configura aquí y no en schema.prisma.
import "dotenv/config";
import { defineConfig } from "prisma/config";

// Las migraciones usan la conexión directa de Neon (sin "-pooler"); la app usa DATABASE_URL (pooled).
const url =
  process.env["DATABASE_URL_UNPOOLED"] ||
  (process.env["DATABASE_URL"] ?? "").replace("-pooler.", ".");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url,
  },
});
