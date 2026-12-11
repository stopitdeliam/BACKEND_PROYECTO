// Inserta 5 productos de prueba con su categoría (no los duplica si ya existen).
// Uso: npm run seed:5
require("dotenv/config");

const prisma = require("../src/lib/prisma");

const productos = [
  { nombre: "Aqua Marina", marca: "Versace", categoria: "Hombre", presentacion: "100 ml", precio: 229.9, stock: 10, vendidos: 15 },
  { nombre: "Flor de Loto", marca: "Lancôme", categoria: "Mujer", presentacion: "75 ml", precio: 289, stock: 7, vendidos: 21 },
  { nombre: "Madera Blanca", marca: "Hugo Boss", categoria: "Hombre", presentacion: "100 ml", precio: 199.5, stock: 15, vendidos: 33 },
  { nombre: "Jazmín Dorado", marca: "Gucci", categoria: "Mujer", presentacion: "50 ml", precio: 315, stock: 5, vendidos: 12 },
  { nombre: "Té Verde Fresco", marca: "Elizabeth Arden", categoria: "Unisex", presentacion: "100 ml", precio: 149.9, stock: 20, vendidos: 40 },
];

async function main() {
  const existentes = await prisma.producto.findMany({
    where: { nombre: { in: productos.map((p) => p.nombre) } },
    select: { nombre: true },
  });
  const yaEstan = new Set(existentes.map((p) => p.nombre));

  // Crea las categorías que falten y guarda su id.
  const categoriaIds = {};
  for (const nombre of new Set(productos.map((p) => p.categoria))) {
    const cat = await prisma.categoria.upsert({ where: { nombre }, update: {}, create: { nombre } });
    categoriaIds[nombre] = cat.id;
  }

  const nuevos = productos
    .filter((p) => !yaEstan.has(p.nombre))
    .map(({ categoria, ...p }) => ({ ...p, categoriaId: categoriaIds[categoria], fecha: new Date() }));

  if (nuevos.length > 0) await prisma.producto.createMany({ data: nuevos });
  console.log(`Productos de prueba agregados: ${nuevos.length} (ya existían: ${yaEstan.size})`);
}

main()
  .catch((error) => {
    console.error("No se pudieron agregar los productos de prueba:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
