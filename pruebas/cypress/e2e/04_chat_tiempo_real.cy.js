// I-07 / I-09 / I-10 · Mensajería en tiempo real: API → ChatHub (SignalR) → ChatWindow del otro usuario.
describe("I-09 · Un mensaje enviado por A aparece en la ventana de B sin recargar", () => {
  it("B abre el chat con A y recibe el mensaje en tiempo real", () => {
    const texto = `Hola desde Cypress ${Date.now()}`;

    // B (cliente) abre el detalle del servicio aprobado de A y pulsa «Enviar mensaje» (abre el chat con A)
    cy.visitarComo("B", `/servicio?id=${Cypress.expose("SERVICIO_A")}`);
    cy.contains("button", "Enviar mensaje").click();
    cy.get('[placeholder="Escribe un mensaje..."]').should("be.visible");

    // A (prestador) envía el mensaje por la API, como si estuviera en otro navegador
    cy.sesion("B").then(({ user }) =>
      cy.api("A", "POST", "/api/chat/iniciar", { id_usuario: user.id }).then(({ body }) =>
        cy.api("A", "POST", `/api/chat/${body.id_chat}/mensajes`, { mensaje: texto }).its("status").should("eq", 200)
      )
    );

    // El mensaje aparece en la ventana de B sin recargar (evento RecibirMensaje de SignalR)
    cy.contains(texto, { timeout: 15000 }).should("be.visible");
    cy.screenshot("I-09_mensaje_tiempo_real", { capture: "runner" });
  });

  it("I-10 · mis-chats informa no leídos y al marcar como leído quedan en 0", () => {
    cy.sesion("B").then(({ user }) =>
      cy.api("A", "POST", "/api/chat/iniciar", { id_usuario: user.id }).then(({ body }) => {
        const idChat = body.id_chat;
        cy.api("A", "PUT", `/api/chat/${idChat}/leido`).its("status").should("eq", 200);
        cy.api("A", "GET", "/api/chat/mis-chats").then(({ body: chats }) => {
          const chat = chats.find((c) => c.id_chat === idChat);
          expect(chat.no_leidos).to.eq(0);
          expect(chat.otro).to.have.property("en_linea");
        });
        cy.screenshot("I-10_no_leidos", { capture: "runner" });
      })
    );
  });
});
