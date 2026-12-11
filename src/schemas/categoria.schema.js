const { z } = require("zod");
const { texto } = require("./comunes");

const categoriaSchema = z.object({
  nombre: texto(2, 100),
});

module.exports = { categoriaSchema };
