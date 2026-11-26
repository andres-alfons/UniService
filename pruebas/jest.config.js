const path = require("path");

module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/jest"],
  testTimeout: 90000, // Render (plan gratuito) puede tardar en despertar
  verbose: true,
  transform: { "\\.[jt]sx?$": ["babel-jest", { configFile: path.join(__dirname, "babel.config.js") }] },
};
