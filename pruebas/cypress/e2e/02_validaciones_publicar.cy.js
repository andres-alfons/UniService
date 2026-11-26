// Validaciones del formulario de publicación integradas con la interfaz real (CP-M1-07 y CP-M1-09).
describe("Validaciones del formulario «Nuevo servicio»", () => {
  beforeEach(() => {
    cy.intercept("POST", "**/api/servicios").as("crear");
    cy.visitarComo("B", "/home");
    cy.get(".publicar-card").scrollIntoView().click();
    cy.get("#mp-categoria").select("Tutorías");
    cy.get("#mp-desc").type("Tutorías personalizadas de cálculo diferencial");
    cy.get("#mp-precio").type("30000");
    cy.get('input[name="modalidad"][value="Virtual"]').check({ force: true });
    cy.get('input[name="disponibilidad"][value="Entre semana"]').check({ force: true });
  });

  it("título vacío → «Completa todos los campos obligatorios»", () => {
    cy.contains("button.mp-chip", "WhatsApp").click();
    cy.get('input[name="contacto"]').type("3001234567");
    cy.contains('button[type="submit"]', "Publicar servicio").click();
    cy.get(".mp-modal-error").should("contain", "Completa todos los campos obligatorios");
    cy.screenshot("CP-M1-07_titulo_vacio", { capture: "runner" });
  });

  it("título de 4 caracteres → «al menos 5 caracteres»", () => {
    cy.get("#mp-titulo").type("Abcd");
    cy.contains("button.mp-chip", "WhatsApp").click();
    cy.get('input[name="contacto"]').type("3001234567");
    cy.contains('button[type="submit"]', "Publicar servicio").click();
    cy.get(".mp-modal-error").should("contain", "al menos 5 caracteres");
    cy.screenshot("CP-M1-07_titulo_4_caracteres", { capture: "runner" });
  });

  it("teléfono de 8 dígitos → «exactamente 10 dígitos»", () => {
    cy.get("#mp-titulo").type("Tutoría de Cálculo");
    cy.contains("button.mp-chip", "WhatsApp").click();
    cy.get('input[name="contacto"]').type("30012345");
    cy.contains('button[type="submit"]', "Publicar servicio").click();
    cy.get(".mp-modal-error").should("contain", "exactamente 10 dígitos");
    cy.screenshot("CP-M1-09_telefono_8_digitos", { capture: "runner" });
  });

  afterEach(() => {
    // En ningún caso la interfaz debe llamar a la API
    cy.get("@crear.all").should("have.length", 0);
  });
});
