// Utilidades compartidas por las pruebas de Jest: llamadas a la API y sesión de los usuarios A y B.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const API = (process.env.API_URL || "https://uniservice-bepk.onrender.com").replace(/\/$/, "");
const SERVICIO_A = Number(process.env.SERVICIO_A || 85); // servicio aprobado del usuario A (prestador)
const SERVICIO_B = Number(process.env.SERVICIO_B || 89); // servicio del usuario B

async function api(metodo, ruta, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(API + ruta, { method: metodo, headers, body: payload });
  const texto = await res.text();
  let json = null;
  try { json = texto ? JSON.parse(texto) : null; } catch { /* respuesta sin JSON */ }
  return { status: res.status, body: json, texto };
}

const sesiones = {};
// Inicia sesión una vez por archivo de prueba y devuelve { token, id, nombre }.
async function sesion(quien) {
  if (sesiones[quien]) return sesiones[quien];
  const correo = process.env[`CORREO_${quien}`];
  const password = process.env[`PASS_${quien}`];
  if (!correo || !password) throw new Error(`Falta CORREO_${quien} o PASS_${quien} en el archivo .env`);
  const r = await api("POST", "/api/auth/login", { body: { correo, password } });
  if (r.status !== 200) throw new Error(`No se pudo iniciar sesión con el usuario ${quien} (HTTP ${r.status}).`);
  sesiones[quien] = { token: r.body.token, id: r.body.user.id, nombre: r.body.user.nombre };
  return sesiones[quien];
}

// Une el mensaje de error, venga de las validaciones del DTO (detalles) o de la lógica del controlador.
function mensajeError(r) {
  if (!r.body) return r.texto;
  if (Array.isArray(r.body.detalles)) return r.body.detalles.map((d) => d.error).join(" | ");
  return r.body.error;
}

module.exports = { api, sesion, mensajeError, API, SERVICIO_A, SERVICIO_B };
