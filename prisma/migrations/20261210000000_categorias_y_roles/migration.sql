-- Relación 1:N: una categoría tiene muchos productos.

-- CreateTable
CREATE TABLE "Categoria" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "Categoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_nombre_key" ON "Categoria"("nombre");

-- AlterTable
ALTER TABLE "Producto" ADD COLUMN "categoriaId" INTEGER;

-- Conserva los datos: cada texto de "categoria" que ya existía pasa a ser una fila de Categoria.
INSERT INTO "Categoria" ("nombre")
SELECT DISTINCT TRIM("categoria") FROM "Producto"
WHERE "categoria" IS NOT NULL AND TRIM("categoria") <> '';

UPDATE "Producto" AS p
SET "categoriaId" = c."id"
FROM "Categoria" AS c
WHERE TRIM(p."categoria") = c."nombre";

ALTER TABLE "Producto" DROP COLUMN "categoria";

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Todos los usuarios nuevos nacen con rol "usuario".
ALTER TABLE "Usuario" ALTER COLUMN "rol" SET DEFAULT 'usuario';
