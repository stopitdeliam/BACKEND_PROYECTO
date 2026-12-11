const jwt = require("jsonwebtoken");

// Secreto solo para los tests: nunca se usa fuera de node --test.
process.env.JWT_SECRET = process.env.JWT_SECRET_TEST || "secreto-solo-para-tests";

const token = (rol, id = rol === "admin" ? 1 : 2) =>
  jwt.sign({ id, rol, correo: `${rol}@prueba.com` }, process.env.JWT_SECRET, { expiresIn: "1h" });

const tokens = { admin: token("admin"), usuario: token("usuario") };

// Simula prisma.$transaction([...]) para los mocks.
const transaction = async (ops) => Promise.all(ops);

async function levantar(app) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}

const cerrar = (server) => new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));

function cliente(base) {
  return (path, method = "GET", data, tok) =>
    fetch(base + path, {
      method,
      headers: {
        ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
        ...(data !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
    });
}

module.exports = { token, tokens, transaction, levantar, cerrar, cliente };
