// Ejemplos de POST (5 por tabla). Los ids de relación (categoriaId, usuarioId, ventaId, productoId, recepcionId)
// deben existir en la base: crea primero categorías, usuarios, productos, ventas y recepciones.
module.exports = {
  productos: [
    { nombre: "Parlante JBL Go 3", precio: 159.9, stock: 12, fecha: "2026-12-03T10:00:00", categoriaId: 1 },
    { nombre: "Mouse inalámbrico", precio: 49.9, stock: 30, fecha: "2026-12-03T10:05:00", marca: "Logitech", categoriaId: 2 },
    { nombre: "Teclado mecánico", precio: 219, stock: 8, fecha: "2026-12-03T10:10:00", marca: "Redragon", presentacion: "60%" },
    { nombre: "Audífonos Bluetooth", precio: 129.5, stock: 15, fecha: "2026-12-03T10:15:00", categoriaId: 1 },
    { nombre: "Cargador USB-C 30W", precio: 59.9, fecha: "2026-12-03T10:20:00" },
  ],
  usuarios: [
    { nombre: "Ana Torres", correo: "ana.torres@correo.com", contrasena: "ClaveSegura123", rol: "usuario" },
    { nombre: "Luis Ramos", correo: "luis.ramos@correo.com", contrasena: "ClaveSegura124", rol: "usuario" },
    { nombre: "María Quispe", correo: "maria.quispe@correo.com", contrasena: "ClaveSegura125", rol: "usuario" },
    { nombre: "Carlos Mendoza", correo: "carlos.mendoza@correo.com", contrasena: "ClaveSegura126", rol: "usuario" },
    { nombre: "Admin Tienda", correo: "admin@tienda.com", contrasena: "AdminSegura127", rol: "admin" },
  ],
  ventas: [
    { usuarioId: 1, cliente: "Ana Torres", total: 189.9, metodoPago: "Yape", estadoPago: "Pagado" },
    { usuarioId: 2, cliente: "Luis Ramos", fecha: "2026-12-03T11:00:00", total: 248, metodoPago: "Tarjeta", estadoPago: "Pagado" },
    { usuarioId: 3, cliente: "María Quispe", total: 310, metodoPago: "Efectivo", estadoPago: "Pendiente" },
    { cliente: "Cliente invitado", total: 275.5, metodoPago: "Yape", estadoPago: "Pagado" },
    { usuarioId: 4, cliente: "Carlos Mendoza", total: 530, metodoPago: "Tarjeta", estadoPago: "Pagado" },
  ],
  "detalles-venta": [
    { ventaId: 1, productoId: 1, nombre: "Néctar de Cairo", precioUnitario: 189.9, cantidad: 1 },
    { ventaId: 2, productoId: 2, nombre: "Rosa Imperial", precioUnitario: 248, cantidad: 1 },
    { ventaId: 3, productoId: 3, nombre: "Bosque Oscuro", precioUnitario: 310, cantidad: 1 },
    { ventaId: 4, productoId: 4, nombre: "Brisa de Cítricos", precioUnitario: 275.5, cantidad: 1 },
    { ventaId: 5, productoId: 5, nombre: "Ámbar Nocturno", precioUnitario: 265, cantidad: 2 },
  ],
  envios: [
    { ventaId: 1, nombreCliente: "Ana Torres", direccion: "Av. Lima 123", ciudad: "Lima", telefono: "987654321", estado: "Pendiente", fecha: "2026-12-04T09:00:00" },
    { ventaId: 2, nombreCliente: "Luis Ramos", direccion: "Jr. Cusco 456", ciudad: "Arequipa", telefono: "987654322", estado: "En camino", fecha: "2026-12-04T10:00:00" },
    { ventaId: 3, nombreCliente: "María Quispe", direccion: "Calle Sol 789", ciudad: "Cusco", telefono: "987654323", estado: "Entregado", fecha: "2026-12-04T11:00:00" },
    { ventaId: 4, nombreCliente: "Cliente invitado", direccion: "Av. Grau 321", ciudad: "Piura", telefono: "987654324", estado: "Pendiente", fecha: "2026-12-05T09:00:00" },
    { ventaId: 5, nombreCliente: "Carlos Mendoza", direccion: "Av. Arequipa 654", ciudad: "Lima", telefono: "987654325", estado: "En camino", fecha: "2026-12-05T10:00:00" },
  ],
  recepciones: [
    { fecha: "2026-12-01T08:00:00", proveedor: "Distribuidora Aroma" },
    { fecha: "2026-12-01T14:00:00", proveedor: "Importaciones Oriente" },
    { fecha: "2026-12-02T09:30:00", proveedor: "Perfumería Mayorista" },
    { fecha: "2026-12-02T15:00:00", proveedor: "Distribuidora Aroma" },
    { fecha: "2026-12-03T08:30:00", proveedor: "Importaciones Oriente" },
  ],
  "detalles-recepcion": [
    { recepcionId: 1, productoId: 1, nombre: "Néctar de Cairo", cantidad: 10, estadoProducto: "Nuevo" },
    { recepcionId: 2, productoId: 2, nombre: "Rosa Imperial", cantidad: 8, estadoProducto: "Nuevo" },
    { recepcionId: 3, productoId: 3, nombre: "Bosque Oscuro", cantidad: 5, estadoProducto: "Dañado" },
    { recepcionId: 4, productoId: 4, nombre: "Brisa de Cítricos", cantidad: 12, estadoProducto: "Nuevo" },
    { recepcionId: 5, productoId: 5, nombre: "Ámbar Nocturno", cantidad: 6, estadoProducto: "Nuevo" },
  ],
  carrito: [
    { usuarioId: 1, productoId: 1, cantidad: 1 },
    { usuarioId: 1, productoId: 2, cantidad: 2 },
    { usuarioId: 2, productoId: 3, cantidad: 1 },
    { usuarioId: 3, productoId: 4, cantidad: 3 },
    { usuarioId: 4, productoId: 5, cantidad: 1 },
  ],
};
