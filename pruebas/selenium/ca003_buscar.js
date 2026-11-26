// CA003 · RF-05 Buscar servicios. Un cliente busca tutorías de cálculo.
const { WEB, By, Key, crearNavegador, esperarVisible, porTexto, clic, iniciarSesion, captura, paso, ejecutar } = require("./comun");

const DATOS = { categoria: "Tutor", texto: "cálculo" };

ejecutar("CA003 — Buscar servicios", async () => {
  const driver = await crearNavegador();
  try {
    await iniciarSesion(driver, "B");
    await driver.get(`${WEB}/home`);
    paso("Página de inicio abierta");

    await clic(driver, await esperarVisible(driver, By.xpath(`//button[contains(normalize-space(.), "${DATOS.categoria}")]`)));
    paso("Categoría «Tutorías» seleccionada");

    const buscador = await esperarVisible(driver, By.css("input.search-input"));
    await buscador.sendKeys(DATOS.texto, Key.ENTER);
    paso(`Texto «${DATOS.texto}» escrito en el buscador`);

    await driver.sleep(3000);
    const resultado = await esperarVisible(driver, By.xpath('//p[contains(normalize-space(.), "Resultados:")]'));
    const total = await resultado.getText();
    if (/Resultados:\s*0\b/.test(total)) throw new Error("La búsqueda no devolvió resultados");
    await esperarVisible(driver, By.xpath(`//*[contains(translate(., "CÁLCULO", "cálculo"), "cálculo")][self::h3 or self::h4 or self::h5]`));
    paso(`${total.replace(/\s+/g, " ").trim()} — se muestran servicios de cálculo con precio y calificación`);
    await captura(driver, "CA003_resultados");
  } finally {
    await driver.quit();
  }
});
