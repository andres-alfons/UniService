// CA002 · RF-16/RF-17 Aprobar servicio. El administrador aprueba el servicio que dejó pendiente CA001.
const { WEB, By, crearNavegador, esperar, esperarVisible, porTexto, clic, captura, paso, ejecutar } = require("./comun");
const { until } = require("selenium-webdriver");

const TITULO = "Tutoría de Cálculo I"; // servicio publicado en CA001
const PROVEEDOR = process.env.NOMBRE_B || "SAYD"; // CA001 lo publica el usuario B
const ADMIN = { correo: process.env.CORREO_ADMIN, pass: process.env.PASS_ADMIN, clave: process.env.CLAVE_ADMIN };

ejecutar("CA002 — Aprobar servicio", async () => {
  if (!ADMIN.correo || !ADMIN.pass || !ADMIN.clave) throw new Error("Falta CORREO_ADMIN, PASS_ADMIN o CLAVE_ADMIN en el archivo .env");
  const driver = await crearNavegador();
  try {
    await driver.get(`${WEB}/login`);
    await (await esperarVisible(driver, By.id("login-correo"))).sendKeys(ADMIN.correo);
    await (await esperarVisible(driver, By.id("login-pass"))).sendKeys(ADMIN.pass);
    await clic(driver, await esperar(driver, porTexto("Entrar", "button")));
    await driver.wait(until.urlContains("/admin-dashboard"), 60000);
    const clave = await esperarVisible(driver, By.css('input[placeholder="Contraseña de administrador"]'), 60000);
    await clave.sendKeys(ADMIN.clave, "\n");
    paso("Sesión de administrador y contraseña de administrador verificadas");

    await clic(driver, await esperarVisible(driver, By.xpath('//button[contains(@class,"admin-nav__btn")][contains(normalize-space(.),"Pendientes")]'), 60000));
    // Fila del servicio de CA001: mismo título y proveedor; si hay varias, la más reciente (ID mayor).
    const xp = `//tr[.//p[contains(@class,"admin-table__service-name")][normalize-space(.)="${TITULO}"]][.//td[contains(@class,"admin-table__provider")][contains(., "${PROVEEDOR}")]]`;
    await esperarVisible(driver, By.xpath(xp), 60000);
    let fila = null, id = "", mayor = -1;
    for (const f of await driver.findElements(By.xpath(xp))) {
      const t = (await f.findElement(By.css(".admin-table__id")).getText()).trim(); // «ID #NN»
      const n = parseInt(t.replace(/\D/g, ""), 10);
      if (n > mayor) { mayor = n; fila = f; id = t; }
    }
    paso(`Servicio «${TITULO}» de ${PROVEEDOR} (${id}) en la lista de pendientes`);
    await captura(driver, "CA002_pendientes");

    await clic(driver, await fila.findElement(By.css(".admin-btn-action--approve")));
    await clic(driver, await esperarVisible(driver, By.xpath('//div[@class="admin-modal-actions"]//button[normalize-space(.)="Confirmar"]')));
    await esperarVisible(driver, porTexto("Servicio aprobado", "h3"), 60000);
    paso("Mensaje «Servicio aprobado» (el proveedor recibe un correo)");
    await captura(driver, "CA002_aprobado");
    await clic(driver, await esperarVisible(driver, porTexto("Entendido", "button")));
    await driver.sleep(2000);
    const sigue = await driver.findElements(By.xpath(`//p[contains(@class,"admin-table__id")][normalize-space(.)="${id}"]`));
    if (sigue.length) throw new Error(`El servicio ${id} sigue en pendientes`);
    paso(`El servicio ${id} ya no aparece en pendientes (quedó publicado en el catálogo)`);
  } finally {
    await driver.quit();
  }
});
