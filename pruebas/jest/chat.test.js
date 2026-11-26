// Módulo 3 · Chat en tiempo real (POST /api/chat/iniciar, mensajes y presencia).
const { api, sesion, mensajeError } = require("./api");

let A, B, idChat;
beforeAll(async () => { A = await sesion("A"); B = await sesion("B"); });

describe("CP-M3 · Iniciar chat (camino básico de IniciarChat)", () => {
  test("C1 · chatear consigo mismo → 400", async () => {
    const r = await api("POST", "/api/chat/iniciar", { token: B.token, body: { id_usuario: B.id } });
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/contigo mismo/);
  });
  test("usuario inexistente → 404 «Usuario no encontrado»", async () => {
    const r = await api("POST", "/api/chat/iniciar", { token: B.token, body: { id_usuario: 99999999 } });
    expect(r.status).toBe(404);
  });
  test("C2/C3 · iniciar dos veces con el mismo usuario devuelve el mismo id_chat", async () => {
    const r1 = await api("POST", "/api/chat/iniciar", { token: B.token, body: { id_usuario: A.id } });
    const r2 = await api("POST", "/api/chat/iniciar", { token: B.token, body: { id_usuario: A.id } });
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r2.body.id_chat).toBe(r1.body.id_chat);
    idChat = r1.body.id_chat;
  });
  test("el orden de los usuarios no importa (A→B = B→A)", async () => {
    const r = await api("POST", "/api/chat/iniciar", { token: A.token, body: { id_usuario: B.id } });
    expect(r.body.id_chat).toBe(idChat);
  });
});

describe("CP-M3 · Enviar mensajes (1 a 2000 caracteres)", () => {
  const enviar = (mensaje, chat = idChat) => api("POST", `/api/chat/${chat}/mensajes`, { token: B.token, body: { mensaje } });

  test.each([
    ["vacío", ""],
    ["solo espacios", "     "],
    ["de 2001 caracteres (VL)", "M".repeat(2001)],
  ])("mensaje %s → 400", async (_, mensaje) => {
    const r = await enviar(mensaje);
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/entre 1 y 2000 caracteres/);
  });
  test("chat inexistente → 404", async () => {
    const r = await enviar("Hola", 99999999);
    expect(r.status).toBe(404);
  });
  test("mensaje válido → 200 y queda guardado como texto", async () => {
    const r = await enviar("Mensaje de prueba automática (Jest)");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ id_chat: idChat, tipo: "texto" });
  });
});

describe("CP-M3 · Lista de chats y presencia", () => {
  test("GET /api/chat/mis-chats trae el otro usuario con en_linea y no_leidos", async () => {
    const r = await api("GET", "/api/chat/mis-chats", { token: A.token });
    expect(r.status).toBe(200);
    const chat = r.body.find((c) => c.id_chat === idChat);
    expect(chat).toBeDefined();
    expect(typeof chat.otro.en_linea).toBe("boolean");
    expect(chat.no_leidos).toBeGreaterThanOrEqual(1); // el mensaje de B aún no se ha leído
  });
  test("PUT /api/chat/{id}/leido deja los no leídos en 0", async () => {
    const r = await api("PUT", `/api/chat/${idChat}/leido`, { token: A.token });
    expect(r.status).toBe(200);
    const lista = await api("GET", "/api/chat/mis-chats", { token: A.token });
    expect(lista.body.find((c) => c.id_chat === idChat).no_leidos).toBe(0);
  });
});
