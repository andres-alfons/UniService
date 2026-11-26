// Permite que Jest importe los módulos ES del frontend (frontend/src/utils/helpers.js).
module.exports = { presets: [["@babel/preset-env", { targets: { node: "current" } }]] };
