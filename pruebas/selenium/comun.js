// Funciones comunes de los scripts de Selenium (pruebas de aceptación). No usa archivo .config:
// los datos de cada caso están dentro de su script y las credenciales se leen del .env.
const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { Builder, By, until, Key } = require("selenium-webdriver");
const chrome = require("selenium-webdriver/chrome");

const WEB = (process.env.WEB_URL || "https://uni-service-omega.vercel.app").replace(/\/$/, "");
const USUARIOS = {
  A: { correo: process.env.CORREO_A, pass: process.env.PASS_A }, // prestador
  B: { correo: process.env.CORREO_B, pass: process.env.PASS_B }, // cliente
};
const CAPTURAS = path.join(__dirname, "capturas");
fs.mkdirSync(CAPTURAS, { recursive: true });

async function crearNavegador() {
  const opciones = new chrome.Options().excludeSwitches("enable-logging"); // oculta los mensajes internos de Chrome
  const driver = await new Builder().forBrowser("chrome").setChromeOptions(opciones).build(); // Selenium Manager descarga el driver
  await driver.manage().window().setRect({ width: 1366, height: 900 });
  await driver.manage().setTimeouts({ implicit: 0, pageLoad: 120000 });
  return driver;
}

const esperar = (driver, locator, ms = 30000) => driver.wait(until.elementLocated(locator), ms);
// La web usa animaciones «reveal» (opacity: 0 hasta que el elemento entra en pantalla), así que
// se desplaza hasta el elemento y se considera visible cuando tiene tamaño y no está oculto.
const esperarVisible = async (driver, locator, ms = 30000) => {
  const el = await esperar(driver, locator, ms);
  await driver.executeScript("arguments[0].scrollIntoView({block:'center'})", el);
  await driver.wait(() => driver.executeScript(
    "const e=arguments[0],r=e.getBoundingClientRect(),s=getComputedStyle(e);" +
    "return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden';", el), ms,
    `El elemento ${locator} no se hizo visible`);
  return el;
};
// Escribe un valor en un input controlado por React (útil para <input type="time">).
const fijarValor = (driver, el, valor) => driver.executeScript(
  "const e=arguments[0];const set=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set;" +
  "set.call(e,arguments[1]);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));", el, valor);
const porTexto = (texto, etiqueta = "*") => By.xpath(`//${etiqueta}[contains(normalize-space(.), "${texto}")]`);
const clic = async (driver, el) => {
  await driver.executeScript("arguments[0].scrollIntoView({block:'center'})", el);
  await driver.executeScript("arguments[0].click()", el);
};

// Inicia sesión desde la pantalla /login como lo haría un usuario real.
async function iniciarSesion(driver, quien) {
  const { correo, pass } = USUARIOS[quien];
  if (!correo || !pass) throw new Error(`Falta CORREO_${quien} o PASS_${quien} en el archivo .env`);
  await driver.get(`${WEB}/login`);
  await (await esperarVisible(driver, By.id("login-correo"))).sendKeys(correo);
  await (await esperarVisible(driver, By.id("login-pass"))).sendKeys(pass);
  await clic(driver, await esperar(driver, porTexto("Entrar", "button")));
  await driver.wait(until.urlContains("/home"), 60000);
}

async function captura(driver, nombre) {
  const png = await driver.takeScreenshot();
  const ruta = path.join(CAPTURAS, `${nombre}.png`);
  fs.writeFileSync(ruta, png, "base64");
  console.log(`   📸 Captura guardada: selenium/capturas/${nombre}.png`);
}

function paso(texto) { console.log(`   ✔ ${texto}`); }

async function ejecutar(nombre, prueba) {
  console.log(`\n▶ ${nombre}`);
  const inicio = Date.now();
  try {
    await prueba();
    console.log(`✅ ${nombre} — APROBADO (${((Date.now() - inicio) / 1000).toFixed(1)} s)`);
  } catch (e) {
    console.error(`❌ ${nombre} — FALLIDO: ${e.message}`);
    process.exitCode = 1;
  }
}

module.exports = { WEB, By, Key, until, crearNavegador, esperar, esperarVisible, fijarValor, porTexto, clic, iniciarSesion, captura, paso, ejecutar };
