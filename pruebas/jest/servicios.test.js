// Módulo 1 · Publicación de servicios con moderación (POST /api/servicios y POST /api/servicios/{id}/imagenes).
// Casos de CP-M1: clases de equivalencia (CE), valores límite (VL) y reglas del controlador.
const { api, sesion, mensajeError } = require("./api");

const base = {
  titulo: "Tutoría de Cálculo I",
  descripcion: "Tutorías personalizadas de cálculo diferencial",
  id_categoria: 1,
  precio: 30000,
  unidad_precio: "hora",
  modalidad: "presencial",
  disponibilidad: "siempre",
  contacto: "3001234567",
};
const creados = [];
let B;

const crear = (cambios = {}, token = B.token) => api("POST", "/api/servicios", { token, body: { ...base, ...cambios } });

function formulario(archivos) {
  const fd = new FormData();
  for (const { nombre, tipo, bytes } of archivos) fd.append("imagenes", new Blob([bytes], { type: tipo }), nombre);
  return fd;
}
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

beforeAll(async () => { B = await sesion("B"); });
afterAll(async () => {
  // Limpieza: elimina los servicios que crearon las pruebas válidas.
  for (const id of creados) await api("DELETE", `/api/servicios/${id}`, { token: B.token });
});

describe("CP-M1 · POST /api/servicios", () => {
  test("Sin sesión → 401 Unauthorized", async () => {
    const r = await api("POST", "/api/servicios", { body: base });
    expect(r.status).toBe(401);
  });

  describe("Título (5 a 100 caracteres)", () => {
    test.each([
      ["vacío", ""],
      ["de 4 caracteres (VL)", "Abcd"],
      ["de 101 caracteres (VL)", "A".repeat(101)],
    ])("título %s → 400", async (_, titulo) => {
      const r = await crear({ titulo });
      if (r.status === 201) creados.push(r.body.id_servicio);
      expect(r.status).toBe(400);
      // Observación: con el título vacío la API responde el mensaje por defecto en inglés («The titulo field is required.»)
      expect(mensajeError(r)).toMatch(/t[íi]tulo/i);
    });
  });

  describe("Descripción (20 a 2000 caracteres)", () => {
    test.each([
      ["de 19 caracteres (VL)", "Clases de cálculo 1"],
      ["de 2001 caracteres (VL)", "D".repeat(2001)],
    ])("descripción %s → 400", async (_, descripcion) => {
      const r = await crear({ descripcion });
      expect(r.status).toBe(400);
      expect(mensajeError(r)).toMatch(/descripción/i);
    });
  });

  describe("Precio (1.000 a 99.999.999)", () => {
    test.each([[999], [100000000]])("precio %d → 400", async (precio) => {
      const r = await crear({ precio });
      expect(r.status).toBe(400);
      expect(mensajeError(r)).toMatch(/precio debe estar entre \$1\.000 y \$99\.999\.999/);
    });
  });

  describe("Otros campos", () => {
    test("categoría sin elegir (0) → 400", async () => {
      const r = await crear({ id_categoria: 0 });
      expect(r.status).toBe(400);
      expect(mensajeError(r)).toMatch(/categoría/i);
    });
    test("modalidad no permitida → 400", async () => {
      const r = await crear({ modalidad: "remota" });
      expect(r.status).toBe(400);
      expect(mensajeError(r)).toMatch(/Modalidad inválida/);
    });
    test("contacto de 4 caracteres → 400", async () => {
      const r = await crear({ contacto: "3001" });
      expect(r.status).toBe(400);
      expect(mensajeError(r)).toMatch(/contacto/i);
    });
    // DEFECTO corregido: [Range(-90, 90)] usaba límites enteros y .NET convertía 90,1 a 90, así que la API lo aceptaba.
    // Corrección aplicada en ServiciosDTOs.cs: [Range(typeof(decimal), "-90", "90")] (y lo mismo para la longitud).
    test("latitud fuera de rango (90,1) → 400", async () => {
      const r = await crear({ ubicacion_lat: 90.1, ubicacion_lng: -73.25 });
      if (r.status === 201) creados.push(r.body.id_servicio); // limpieza si el defecto sigue presente
      expect(r.status).toBe(400);
      expect(mensajeError(r)).toMatch(/Latitud inválida/);
    });
    test("longitud fuera de rango (180,1) → 400", async () => {
      const r = await crear({ ubicacion_lat: 10.46, ubicacion_lng: 180.1 });
      if (r.status === 201) creados.push(r.body.id_servicio);
      expect(r.status).toBe(400);
      expect(mensajeError(r)).toMatch(/Longitud inválida/);
    });
    test("latitud sin longitud → 400", async () => {
      const r = await crear({ ubicacion_lat: 10.46 });
      expect(r.status).toBe(400);
      expect(mensajeError(r)).toMatch(/latitud y longitud/);
    });
  });

  describe("Casos válidos (se eliminan al terminar)", () => {
    test("valores mínimos: título 5, descripción 20, precio 1000 → 201 pendiente", async () => {
      const r = await crear({ titulo: "Clase", descripcion: "Clases de cálculo 12", precio: 1000 });
      expect(r.status).toBe(201);
      expect(r.body).toMatchObject({ estado: "pendiente" });
      creados.push(r.body.id_servicio);
    });
    test("valores máximos: título 100, descripción 2000, precio 99.999.999 → 201 pendiente", async () => {
      const r = await crear({ titulo: "A".repeat(100), descripcion: "D".repeat(2000), precio: 99999999 });
      expect(r.status).toBe(201);
      expect(r.body.estado).toBe("pendiente");
      creados.push(r.body.id_servicio);
    });
  });
});

describe("CP-M1-10 · POST /api/servicios/{id}/imagenes", () => {
  const subir = (archivos) => api("POST", `/api/servicios/${creados[0]}/imagenes`, { token: B.token, form: formulario(archivos) });

  test("0 archivos → 400 «Envía entre 1 y 5 imágenes»", async () => {
    const r = await subir([]);
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/entre 1 y 5 imágenes/);
  });
  test("6 archivos → 400 «Envía entre 1 y 5 imágenes»", async () => {
    const r = await subir(Array.from({ length: 6 }, (_, i) => ({ nombre: `img${i}.png`, tipo: "image/png", bytes: PNG })));
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/entre 1 y 5 imágenes/);
  });
  test("archivo .gif → 400 «Sólo se permiten imágenes JPG, PNG o WebP»", async () => {
    const r = await subir([{ nombre: "animacion.gif", tipo: "image/gif", bytes: GIF }]);
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/JPG, PNG o WebP/);
  });
  test("archivo de 5 MB + 1 byte → 400 «Cada imagen debe pesar menos de 5 MB»", async () => {
    const r = await subir([{ nombre: "grande.png", tipo: "image/png", bytes: Buffer.alloc(5 * 1024 * 1024 + 1) }]);
    expect(r.status).toBe(400);
    expect(mensajeError(r)).toMatch(/menos de 5 MB/);
  });
  test("1 imagen PNG válida → 200", async () => {
    const r = await subir([{ nombre: "valida.png", tipo: "image/png", bytes: PNG }]);
    expect(r.status).toBe(200);
  });
});
