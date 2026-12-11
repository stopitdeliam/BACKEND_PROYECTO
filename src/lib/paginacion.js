// page=1 → skip 0; page=2 → skip 10... Math.min(50, …): nadie puede pedir un millón.
function paginacion(query) {
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  const limit = Math.min(50, Math.max(1, Math.floor(Number(query.limit)) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

const meta = ({ page, limit }, total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });

// Convierte un filtro numérico de la URL; devuelve null si no es un id válido.
function idQuery(valor) {
  if (valor === undefined || valor === "") return undefined;
  return /^[1-9]\d{0,9}$/.test(String(valor)) && Number(valor) <= 2147483647 ? Number(valor) : null;
}

module.exports = { paginacion, meta, idQuery };
