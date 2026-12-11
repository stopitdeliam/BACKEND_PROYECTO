// Carrito de una tienda de perfumes: 5 perfumes con nombre, imagen, precio y cantidad.
const rosa = "\x1b[38;5;212m"; // azul
const wolf = "\x1b[38;5;183m"; // marron
const dorado = "\x1b[38;5;220m"; // dorado
const reset = "\x1b[0m";

const productos = [
  { nombre: "Black rose", imagen: "img/rosa-black.jpg", precio: 60, cantidad: 1 },
  { nombre: "wolf pd", imagen: "img/wolf-pd.jpg", precio: 45, cantidad: 2 },
  { nombre: "Ámbar Dorado", imagen: "img/ambar-dorado.jpg", precio: 50, cantidad: 1 },
  { nombre: "lluvia dorada", imagen: "img/lluvia-dorada.jpg", precio: 40, cantidad: 1 },
  { nombre: "Peonía Suave", imagen: "img/peonia-suave.jpg", precio: 40, cantidad: 1 },
];

console.log(`${dorado}✦ fragancias baguette ✦${reset}`);
console.log(`${wolf}Cantidad de productos: ${productos.length}${reset}`);
console.log(`${wolf}Primer producto: ${productos[0].nombre}${reset}`);
console.log(`${wolf}Último producto: ${productos[productos.length - 1].nombre}${reset}`);

let total = 0;
for (let i = 0; i < productos.length; i++) {
  total += productos[i].precio * productos[i].cantidad;
}

console.log(`${rosa}Total a pagar: ${total}${reset}`);
