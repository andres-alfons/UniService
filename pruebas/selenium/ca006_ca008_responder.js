// CA006 · RF-10 Responder solicitud: el prestador acepta la solicitud que creó CA004.
// CA008 · RF-10/RF-11 Completar y calificar: el prestador la completa y el cliente califica con 5 estrellas.
const { WEB, By, crearNavegador, esperarVisible, porTexto, clic, iniciarSesion, captura, paso, ejecutar } = require("./comun");

const ID = process.env.SERVICIO_TUTORIA || process.env.SERVICIO_A || "85"; // mismo servicio de CA004
const CLIENTE = process.env.NOMBRE_B || "SAYD";
const DATOS = { contraoferta: "45000", estrellas: 5, comentario: "Excelente tutoría, muy clara (prueba de aceptación CA008)" };

// Tarjeta de la solicitud recibida del cliente que tenga el botón indicado.
const tarjeta = (boton) => By.xpath(`//div[contains(@class,"solicitud-card")][.//p[contains(@class,"solicitud-subtitle")][contains(., "${CLIENTE}")]][.//button[contains(normalize-space(.), "${boton}")]]`);

async function abrirRecibidas(driver) {
  await driver.get(`${WEB}/home`);
  await clic(driver, await esperarVisible(driver, By.css(".nav-solicitudes-btn"), 60000));
  await clic(driver, await esperarVisible(driver, By.xpath('//button[contains(@class,"ms-tab")][contains(normalize-space(.),"Recibidas")]')));
}

(async () => {
  let aceptada = false;
  await ejecutar("CA006 — Responder (aceptar) solicitud", async () => {
    const driver = await crearNavegador();
    try {
      await iniciarSesion(driver, "A");
      await abrirRecibidas(driver);
      const card = await esperarVisible(driver, tarjeta("Aceptar"), 60000);
      paso(`Solicitud pendiente de ${CLIENTE} en «Recibidas»`);
      await captura(driver, "CA006_recibida");
      await clic(driver, await card.findElement(By.xpath('.//button[contains(normalize-space(.),"Aceptar")]')));
      await (await esperarVisible(driver, By.css(".modal-rechazo-input"))).sendKeys(DATOS.contraoferta);
      await clic(driver, await esperarVisible(driver, porTexto("Confirmar aceptación", "button")));
      await esperarVisible(driver, tarjeta("Marcar como completado"), 60000);
      paso(`Solicitud aceptada con contraoferta de $${DATOS.contraoferta}; estado Aceptada`);
      await captura(driver, "CA006_aceptada");
      aceptada = true;
    } finally {
      await driver.quit();
    }
  });

  await ejecutar("CA008 — Completar y calificar", async () => {
    if (!aceptada) throw new Error("CA006 no aceptó la solicitud; no se puede completar");
    const prestador = await crearNavegador();
    try {
      await iniciarSesion(prestador, "A");
      await abrirRecibidas(prestador);
      const card = await esperarVisible(prestador, tarjeta("Marcar como completado"), 60000);
      await clic(prestador, await card.findElement(By.xpath('.//button[contains(normalize-space(.),"Marcar como completado")]')));
      await esperarVisible(prestador, porTexto("Servicio completado. El cliente puede calificar."), 60000);
      paso("El prestador marcó la solicitud como completada");
      await captura(prestador, "CA008_completada");
    } finally {
      await prestador.quit();
    }

    const cliente = await crearNavegador();
    try {
      await iniciarSesion(cliente, "B");
      await cliente.get(`${WEB}/servicio?id=${ID}`);
      await cliente.sleep(3000);
      let esperado = "¡Reseña enviada!";
      if ((await cliente.findElements(porTexto("Ya calificaste este servicio"))).length) {
        await clic(cliente, await esperarVisible(cliente, porTexto("Editar", "button")));
        esperado = "¡Reseña actualizada!";
        paso("El cliente ya tenía una reseña en este servicio: se edita");
      }
      const estrella = await esperarVisible(cliente, By.xpath(`(//div[contains(@class,"seccion-info")]//span[normalize-space(.)="★"])[${DATOS.estrellas}]`), 60000);
      await clic(cliente, estrella);
      const texto = await cliente.findElement(By.css('textarea[placeholder="Cuéntanos tu experiencia... (opcional)"]'));
      await texto.clear();
      await texto.sendKeys(DATOS.comentario);
      paso(`${DATOS.estrellas} estrellas y comentario`);
      await captura(cliente, "CA008_calificacion");
      await clic(cliente, await esperarVisible(cliente, By.xpath('//button[contains(normalize-space(.),"Publicar reseña") or contains(normalize-space(.),"Guardar cambios")]')));
      await esperarVisible(cliente, porTexto(esperado), 60000);
      paso(`Mensaje «${esperado}»; la reseña aparece en el servicio`);
      await captura(cliente, "CA008_resena");
    } finally {
      await cliente.quit();
    }
  });
})();
