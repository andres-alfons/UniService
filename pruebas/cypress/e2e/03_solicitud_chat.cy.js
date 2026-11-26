// I-05 a I-08 y hilos H-01 / H-03 · Enviar una solicitud desde el detalle del servicio:
// FormularioSolicitud → SolicitudesController → PostgreSQL (solicitudes, chats, mensajes) → SignalR → correo.
describe("I-05 / I-06 · Solicitud con chat y mensaje de sistema", () => {
  let solicitud;

  after(() => {
    if (solicitud) cy.api("B", "POST", `/api/solicitudes/${solicitud.id_solicitud}/cancelar`); // limpieza
  });

  it("H-01 · el cliente envía la solicitud y se crean solicitud, chat y mensaje de sistema", () => {
    cy.intercept("POST", "**/api/solicitudes").as("solicitar");
    cy.visitarComo("B", `/servicio?id=${Cypress.expose("SERVICIO_A")}`);

    cy.get('textarea[name="descripcion"]').type("Necesito ayuda con c++ para parciales (Cypress)");
    cy.get('input[name="presupuesto"]').type("50000");
    cy.contains("button", "Enviar solicitud").click();

    cy.wait("@solicitar").then(({ response }) => {
      expect(response.statusCode).to.eq(201);
      expect(response.body.estado).to.eq("Pendiente");
      solicitud = response.body;
    });
    cy.contains("Solicitud enviada").should("be.visible");

    // I-06: el prestador (A) tiene el mensaje de sistema en el chat creado
    cy.then(() =>
      cy.api("A", "GET", `/api/chat/${solicitud.id_chat}/mensajes`).then(({ status, body }) => {
        expect(status).to.eq(200);
        const lista = Array.isArray(body) ? body : body.mensajes || [];
        const sistema = lista.filter((m) => m.tipo === "sistema");
        expect(sistema.length, "mensajes de sistema").to.be.greaterThan(0);
        expect(sistema[sistema.length - 1].mensaje).to.contain("Nueva solicitud");
      })
    );

    // I-05: la solicitud quedó registrada como Pendiente para el prestador
    cy.then(() =>
      cy.api("A", "GET", "/api/solicitudes/recibidas").then(({ body }) => {
        const fila = body.find((s) => s.id_solicitud === solicitud.id_solicitud);
        expect(fila, "solicitud en BD").to.exist;
        expect(fila.estado).to.eq("Pendiente");
      })
    );
    cy.screenshot("H-01_I-05_I-06_solicitud_chat", { capture: "runner" });
  });

  it("H-03 · una segunda solicitud al mismo servicio responde 409", () => {
    cy.api("B", "POST", "/api/solicitudes", {
      id_servicio: Cypress.expose("SERVICIO_A"),
      descripcion: "Segunda solicitud de prueba",
      presupuesto: 50000,
    }).then(({ status, body }) => {
      expect(status).to.eq(409);
      expect(body.error).to.contain("solicitud activa");
    });
    cy.visitarComo("B", `/servicio?id=${Cypress.expose("SERVICIO_A")}`);
    cy.contains("solicitud pendiente").should("be.visible");
    cy.screenshot("H-03_solicitud_duplicada_409", { capture: "runner" });
  });
});
