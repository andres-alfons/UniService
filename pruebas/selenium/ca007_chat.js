// CA007 · RF-12 Chat en tiempo real. Cliente y prestador conversan en dos navegadores.
const { WEB, By, Key, crearNavegador, esperarVisible, porTexto, clic, iniciarSesion, captura, paso, ejecutar } = require("./comun");

const SERVICIO_DE_A = process.env.SERVICIO_A || "85"; // el cliente abre el chat desde un servicio del prestador
const MENSAJE_CLIENTE = `Hola, ¿a qué hora nos conectamos? (${new Date().toLocaleTimeString("es-CO")})`;
const RESPUESTA = "A las 3 pm por Meet";

// El prestador abre su bandeja de chats desde el botón flotante y elige la conversación con el cliente.
async function abrirBandeja(driver, nombreCliente) {
  await driver.get(`${WEB}/home`);
  await clic(driver, await esperarVisible(driver, By.css(".boton-chat-flotante"), 60000));
  await clic(driver, await esperarVisible(driver, By.xpath(`//div[contains(@class,"chat-item")][.//*[contains(normalize-space(.), "${nombreCliente}")]]`)));
  return esperarVisible(driver, By.css('[placeholder="Escribe un mensaje..."]'));
}

async function abrirChat(driver, idServicio) {
  await driver.get(`${WEB}/servicio?id=${idServicio}`);
  await clic(driver, await esperarVisible(driver, porTexto("Enviar mensaje", "button"), 60000));
  return esperarVisible(driver, By.css('[placeholder="Escribe un mensaje..."]'));
}

ejecutar("CA007 — Chat en tiempo real", async () => {
  const cliente = await crearNavegador();
  const prestador = await crearNavegador();
  try {
    await iniciarSesion(cliente, "B");
    await iniciarSesion(prestador, "A");
    const campoCliente = await abrirChat(cliente, SERVICIO_DE_A);
    const campoPrestador = await abrirBandeja(prestador, process.env.NOMBRE_B || "SAYD");
    paso("Chat abierto en los dos navegadores");

    await campoCliente.sendKeys(MENSAJE_CLIENTE, Key.ENTER);
    await esperarVisible(prestador, porTexto(MENSAJE_CLIENTE), 15000);
    paso("El mensaje del cliente llegó al prestador al instante");

    await campoPrestador.sendKeys(RESPUESTA, Key.ENTER);
    await esperarVisible(cliente, porTexto(RESPUESTA), 15000);
    paso("La respuesta del prestador llegó al cliente al instante");

    await captura(cliente, "CA007_cliente");
    await captura(prestador, "CA007_prestador");
  } finally {
    await cliente.quit();
    await prestador.quit();
  }
});
