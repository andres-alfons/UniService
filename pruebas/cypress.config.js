// Configuración de Cypress para las pruebas de integración de extremo a extremo (E2E) de UniService:
// interfaz (Vercel) → API .NET (Render) → PostgreSQL / Supabase Storage / SignalR.
const { defineConfig } = require("cypress");
require("dotenv").config();

module.exports = defineConfig({
  e2e: {
    baseUrl: process.env.WEB_URL || "https://uni-service-omega.vercel.app",
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: "cypress/support/e2e.js",
    viewportWidth: 1366,
    viewportHeight: 768,
    defaultCommandTimeout: 20000,
    requestTimeout: 60000,
    responseTimeout: 60000,
    pageLoadTimeout: 90000,
    video: false,
    screenshotOnRunFailure: true,
    // Cypress 16: valores públicos en "expose" (Cypress.expose) y credenciales en "env" (cy.env).
    expose: {
      API_URL: process.env.API_URL || "https://uniservice-bepk.onrender.com",
      SERVICIO_A: Number(process.env.SERVICIO_A || 85),
      SERVICIO_B: Number(process.env.SERVICIO_B || 89),
    },
    env: {
      CORREO_A: process.env.CORREO_A,
      PASS_A: process.env.PASS_A,
      CORREO_B: process.env.CORREO_B,
      PASS_B: process.env.PASS_B,
    },
  },
});
