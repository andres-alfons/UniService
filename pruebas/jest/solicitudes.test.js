// Módulo 2 · Solicitud de servicios (POST /api/solicitudes y transiciones de estado).
// El cliente es el usuario B y el servicio SERVICIO_A pertenece al usuario A (prestador).
const { api, sesion, mensajeError, SERVICIO_A } = require("./api");

let A, B;
const base = { id_servicio: SERVICIO_A, descripcion: "Necesito ayuda con derivadas parciales", presupuesto: 50000 };
const solicitar = (cambios = {}, token = B.token) => api("POST", "/api/solicitudes", { token, body: { ...base, ...cambios } });
const fecha = (dias) => {
  const d = new Date(Date.now() - 5 * 3600 * 1000 + dias * 86400000); // hora de Colombia
  return d.toISOString().slice(0, 10);
};

beforeAll(async () => { A = await sesion("A"); B = await sesion("B"); });

describe("CP-M2 · Validaciones de POST /api/solicitudes", () => {
  test("descripción de 5 caracteres → 400 (mínimo 10)", async () => {
    const r = await solicitar({ descripcion: "Ayuda" });
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/mínimo 10 caracteres/);
  });
  test("descripción de 2001 caracteres → 400", async () => {
    const r = await solicitar({ descripcion: "D".repeat(2001) });
    expect(r.status).toBe(400);
  });
  test.each([[0], [-1]])("presupuesto %d → 400", async (presupuesto) => {
    const r = await solicitar({ presupuesto });
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/presupuesto/i);
  });
  test("presupuesto 100.000.000 → 400 (observación: el mensaje dice «mayor a 0»)", async () => {
    const r = await solicitar({ presupuesto: 100000000 });
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/presupuesto/i);
  });
  test("fecha deseada de ayer → 400 «no puede estar en el pasado»", async () => {
    const r = await solicitar({ fecha_deseada: fecha(-1) });
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/pasado/);
  });
  test.each([["24:00"], ["9:5"]])("hora %s → 400 «Hora inválida (HH:mm)»", async (hora_deseada) => {
    const r = await solicitar({ hora_deseada });
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/Hora inválida/);
  });
  test("campo adicional no permitido → 400", async () => {
    const r = await solicitar({ campos: { color_favorito: "azul" } });
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/Campos adicionales inválidos/);
  });
  test("servicio inexistente → 404", async () => {
    const r = await solicitar({ id_servicio: 99999999 });
    expect(r.status).toBe(404);
  });
  test("C1 · el prestador solicita su propio servicio → 400", async () => {
    const r = await solicitar({}, A.token);
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/propio servicio/);
  });
});

describe("CP-M2 · Flujo de estados (crea una solicitud y la cancela al final)", () => {
  let id;
  afterAll(async () => { if (id) await api("POST", `/api/solicitudes/${id}/cancelar`, { token: B.token }); });

  test("C5 · solicitud válida con fecha de hoy y hora 23:59 → 201 Pendiente con chat", async () => {
    const r = await solicitar({ fecha_deseada: fecha(0), hora_deseada: "23:59" });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ estado: "Pendiente" });
    expect(r.body.id_chat).toEqual(expect.any(Number));
    id = r.body.id_solicitud;
  });
  test("C2 · segunda solicitud al mismo servicio → 409 «solicitud activa»", async () => {
    const r = await solicitar();
    expect(r.status).toBe(409);
    expect(mensajeError(r)).toMatch(/solicitud activa/);
  });
  test("completar una solicitud Pendiente → 409", async () => {
    const r = await api("POST", `/api/solicitudes/${id}/completar`, { token: A.token });
    expect(r.status).toBe(409);
    expect(mensajeError(r)).toMatch(/pendiente y no admite esta acción/);
  });
  test("rechazar con motivo de 4 caracteres → 400 (mínimo 5)", async () => {
    const r = await api("POST", `/api/solicitudes/${id}/rechazar`, { token: A.token, body: { motivo: "Nop." } });
    expect(r.status).toBe(400);
  });
  test("el cliente cancela su solicitud → 200 Cancelada", async () => {
    const r = await api("POST", `/api/solicitudes/${id}/cancelar`, { token: B.token });
    expect(r.status).toBe(200);
    expect(r.body.estado).toBe("Cancelada");
  });
  test("cancelar otra vez → 409 «está cancelada»", async () => {
    const r = await api("POST", `/api/solicitudes/${id}/cancelar`, { token: B.token });
    expect(r.status).toBe(409);
    id = null;
  });
});
