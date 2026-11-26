// Comandos compartidos: sesión por API y peticiones autenticadas.
// Las librerías 3D de la página pueden lanzar errores de WebGL que no afectan las pruebas.
Cypress.on("uncaught:exception", () => false);

const sesiones = {};

// Inicia sesión por la API (POST /api/auth/login) y guarda { token, user } del usuario A o B.
Cypress.Commands.add("sesion", (quien) => {
  if (sesiones[quien]) return cy.wrap(sesiones[quien], { log: false });
  // Las credenciales son datos sensibles: se leen con cy.env() (Cypress 16+), no con Cypress.expose().
  const correo = `CORREO_${quien}`;
  const pass = `PASS_${quien}`;
  return cy
    .env([correo, pass], { log: false })
    .then((cred) =>
      cy.request({
        method: "POST",
        url: `${Cypress.expose("API_URL")}/api/auth/login`,
        body: { correo: cred[correo], password: cred[pass] },
        log: false,
      })
    )
    .then(({ body }) => {
      sesiones[quien] = body;
      return body;
    });
});

// Abre una ruta de la web con la sesión del usuario ya guardada en localStorage (igual que el login real).
Cypress.Commands.add("visitarComo", (quien, ruta) => {
  cy.sesion(quien).then(({ token, user }) => {
    cy.visit(ruta, {
      onBeforeLoad(win) {
        win.localStorage.setItem("token", token);
        win.localStorage.setItem("usuarioId", user.id);
        win.localStorage.setItem("usuarioNombre", user.nombre || user.correo);
        win.localStorage.setItem("usuarioRol", user.id_rol);
        win.localStorage.setItem("logueado", "true");
      },
    });
  });
});

// Petición a la API autenticada como el usuario A o B (para verificar la base de datos).
Cypress.Commands.add("api", (quien, method, ruta, body) => {
  return cy.sesion(quien).then(({ token }) =>
    cy.request({
      method,
      url: `${Cypress.expose("API_URL")}${ruta}`,
      headers: { Authorization: `Bearer ${token}` },
      body,
      failOnStatusCode: false,
    })
  );
});
