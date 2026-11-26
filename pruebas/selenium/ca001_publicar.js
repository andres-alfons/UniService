// CA001 · RF-04 Publicar servicio. Un prestador publica un servicio de tutorías.
const { WEB, By, crearNavegador, esperarVisible, porTexto, clic, iniciarSesion, captura, paso, ejecutar } = require("./comun");

const DATOS = {
  titulo: "Tutoría de Cálculo I",
  categoria: "Tutorías",
  descripcion: "Tutorías de cálculo diferencial para estudiantes de primer semestre",
  precio: "30000",
  contacto: "3001234567",
  modalidad: "Virtual",
  disponibilidad: "Entre semana",
};

ejecutar("CA001 — Publicar servicio", async () => {
  const driver = await crearNavegador();
  try {
    await iniciarSesion(driver, "B");
    paso("Sesión iniciada como estudiante");

    await driver.get(`${WEB}/home`);
    await clic(driver, await esperarVisible(driver, By.css(".publicar-card")));
    await esperarVisible(driver, By.id("mp-titulo"));
    paso("Modal «Publicar servicio» abierto");

    await driver.findElement(By.id("mp-titulo")).sendKeys(DATOS.titulo);
    await driver.findElement(By.css("#mp-categoria")).findElement(By.xpath(`option[normalize-space(.)="${DATOS.categoria}"]`)).click();
    await driver.findElement(By.id("mp-desc")).sendKeys(DATOS.descripcion);
    await driver.findElement(By.id("mp-precio")).sendKeys(DATOS.precio);
    await clic(driver, await driver.findElement(porTexto("WhatsApp", "button")));
    await (await esperarVisible(driver, By.css('input[name="contacto"]'))).sendKeys(DATOS.contacto);
    await clic(driver, await driver.findElement(By.css(`input[name="modalidad"][value="${DATOS.modalidad}"]`)));
    await clic(driver, await driver.findElement(By.css(`input[name="disponibilidad"][value="${DATOS.disponibilidad}"]`)));
    paso("Formulario diligenciado con los datos de prueba");
    await captura(driver, "CA001_formulario");

    await clic(driver, await driver.findElement(By.css('button[type="submit"].mp-btn-primary')));
    await esperarVisible(driver, porTexto("Servicio enviado a revisión", "h3"), 60000);
    paso("Mensaje de éxito: «Servicio enviado a revisión» (queda pendiente, no visible al público)");
    await captura(driver, "CA001_exito");
  } finally {
    await driver.quit();
  }
});
