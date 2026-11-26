// I-01 / I-02 / I-03 · Publicar un servicio desde la interfaz:
// ModalPublicarServicio → ServiciosController.Crear → PostgreSQL → SubirImagenes → Supabase Storage.
describe("I-01 / I-02 · Publicar servicio con imagen (interfaz → API → BD)", () => {
  let idServicio;

  after(() => {
    if (idServicio) cy.api("B", "DELETE", `/api/servicios/${idServicio}`); // limpieza
  });

  it("publica desde el modal y el servicio queda pendiente con su imagen", () => {
    cy.intercept("POST", "**/api/servicios").as("crear");
    cy.intercept("POST", "**/api/servicios/*/imagenes").as("imagenes");

    cy.visitarComo("B", "/home");
    cy.get(".publicar-card").scrollIntoView().click();

    cy.get("#mp-titulo").type("Tutoría de Cálculo (Cypress)");
    cy.get("#mp-categoria").select("Tutorías");
    cy.get("#mp-desc").type("Tutorías personalizadas de cálculo diferencial e integral");
    cy.get("#mp-precio").type("30000");
    cy.get('input[type="file"]').selectFile("cypress/fixtures/imagen.png", { force: true });
    cy.contains("button.mp-chip", "WhatsApp").click();
    cy.get('input[name="contacto"]').type("3001234567");
    cy.get('input[name="modalidad"][value="Virtual"]').check({ force: true });
    cy.get('input[name="disponibilidad"][value="Entre semana"]').check({ force: true });
    cy.contains('button[type="submit"]', "Publicar servicio").click();

    // I-01: la API crea el servicio en estado pendiente
    cy.wait("@crear").then(({ response }) => {
      expect(response.statusCode).to.eq(201);
      expect(response.body.estado).to.eq("pendiente");
      idServicio = response.body.id_servicio;
    });
    // I-02: la imagen se sube a Supabase Storage
    cy.wait("@imagenes").its("response.statusCode").should("eq", 200);
    cy.contains("Servicio enviado a revisión").should("be.visible");
    cy.screenshot("I-01_I-02_servicio_publicado", { capture: "runner" });

    // Verificación en la base de datos (GET /api/servicios/mios)
    cy.then(() =>
      cy.api("B", "GET", "/api/servicios/mios").then(({ body }) => {
        const servicio = body.find((s) => s.id_servicio === idServicio);
        expect(servicio, "servicio guardado en BD").to.exist;
        expect(servicio.estado).to.eq("pendiente");
        expect(servicio.num_imagenes).to.eq(1);
      })
    );
  });

  it("no aparece en el catálogo público mientras está pendiente", () => {
    cy.request(`${Cypress.expose("API_URL")}/api/servicios?pagina=1&por_pagina=50&orden=recientes`).then(({ body }) => {
      const lista = Array.isArray(body) ? body : body.servicios || body.items || [];
      expect(lista.map((s) => s.id_servicio)).not.to.include(idServicio);
    });
    cy.screenshot("I-01_no_visible_en_catalogo", { capture: "runner" });
  });
});
