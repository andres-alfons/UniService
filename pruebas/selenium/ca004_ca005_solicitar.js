// CA004 · RF-07/08/09 Solicitar servicio con el formulario dinámico (Tutorías).
// CA005 · RF-07 Validación: envío de la solicitud sin presupuesto.
const { WEB, By, crearNavegador, esperarVisible, esperar, fijarValor, porTexto, clic, iniciarSesion, captura, paso, ejecutar } = require("./comun");

const SERVICIO_TUTORIA = process.env.SERVICIO_TUTORIA || ""; // id de un servicio de Tutorías de A (si se deja vacío se usa SERVICIO_A)
const ID = SERVICIO_TUTORIA || process.env.SERVICIO_A || "85";
const DATOS = { descripcion: "Derivadas parciales", hora: "15:00", presupuesto: "50000" };

async function abrirFormulario(driver) {
  await driver.get(`${WEB}/servicio?id=${ID}`);
  await esperarVisible(driver, By.css('textarea[name="descripcion"]'), 60000);
  await driver.sleep(1500);
  if ((await driver.findElements(porTexto("Cancelar solicitud", "button"))).length)
    throw new Error(`El cliente ya tiene una solicitud activa en el servicio ${ID}; cancélala o completa antes de repetir la prueba`);
}

// Fecha y hora propias de Tutorías (si el servicio es de esa categoría)
async function llenarFechaHora(driver) {
  const fechas = await driver.findElements(By.css('input[placeholder="Selecciona una fecha"]'));
  if (fechas.length) {
    await clic(driver, fechas[0]);
    await clic(driver, await esperar(driver, By.css(".react-datepicker__day:not(.react-datepicker__day--disabled):not(.react-datepicker__day--outside-month)")));
  }
  const horas = await driver.findElements(By.css('input[type="time"]'));
  if (horas.length) await fijarValor(driver, horas[0], DATOS.hora);
}

(async () => {
  await ejecutar("CA005 — Solicitud sin presupuesto", async () => {
    const driver = await crearNavegador();
    try {
      await iniciarSesion(driver, "B");
      await abrirFormulario(driver);
      paso("Formulario de solicitud abierto");
      await driver.findElement(By.css('textarea[name="descripcion"]')).sendKeys(DATOS.descripcion);
      await llenarFechaHora(driver);
      paso("Descripción, fecha y hora diligenciadas; presupuesto vacío");
      await clic(driver, await driver.findElement(porTexto("Enviar solicitud", "button")));
      await esperarVisible(driver, porTexto("Presupuesto (COP)' es obligatorio"), 15000);
      paso("Mensaje de campo obligatorio; no se crea la solicitud");
      await captura(driver, "CA005_sin_presupuesto");
    } finally {
      await driver.quit();
    }
  });

  await ejecutar("CA004 — Solicitar servicio", async () => {
    const driver = await crearNavegador();
    try {
      await iniciarSesion(driver, "B");
      await abrirFormulario(driver);
      paso("Sesión como cliente y detalle del servicio abierto");
      await driver.findElement(By.css('textarea[name="descripcion"]')).sendKeys(DATOS.descripcion);
      await llenarFechaHora(driver);
      await driver.findElement(By.css('input[name="presupuesto"]')).sendKeys(DATOS.presupuesto);
      paso("Formulario de la tutoría diligenciado");
      await captura(driver, "CA004_formulario");
      await clic(driver, await driver.findElement(porTexto("Enviar solicitud", "button")));
      await esperarVisible(driver, porTexto("Solicitud enviada"), 60000);
      paso("Mensaje «Solicitud enviada» (el prestador recibe correo y mensaje de sistema)");
      await captura(driver, "CA004_enviada");
    } finally {
      await driver.quit();
    }
  });
})();
