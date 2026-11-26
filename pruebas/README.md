# Pruebas de UniService

| Tipo de prueba | Herramienta | Carpeta / archivo |
|---|---|---|
| Unitarias | Jest | `jest/` |
| Integración (E2E) | Cypress | `cypress.config.js`, `cypress/e2e/` |
| Aceptación | Selenium WebDriver | `selenium/` (sin .config; los datos van en cada script) |
| Rendimiento | Apache JMeter | `jmeter/UniService_carga.jmx` |

## 1. Preparación (una sola vez)

```powershell
cd pruebas
npm install
copy .env.example .env      # y llena CORREO_A, PASS_A, CORREO_B, PASS_B
```

- **Usuario A** = prestador (andress Aguilar), dueño del servicio `SERVICIO_A` (85).
- **Usuario B** = cliente (SAYD BARRERA GOMEZ), dueño del servicio `SERVICIO_B` (89).
- Si Render está dormido, la primera prueba tarda ~1 minuto: es normal.

## 2. Jest — pruebas unitarias

```powershell
npm test                    # todas
npm run test:servicios      # Módulo 1
npm run test:solicitudes    # Módulo 2
npm run test:chat           # Módulo 3
npm run test:helpers        # funciones del frontend
```
Las pruebas que crean datos (servicios y solicitudes) los eliminan o cancelan al final.

## 3. Cypress — pruebas de integración E2E

```powershell
npx cypress open            # interfaz gráfica: E2E Testing → Chrome → elegir el spec
npx cypress run             # todo en consola
```

## 4. Selenium — pruebas de aceptación

```powershell
npm run selenium:ca001      # Publicar servicio
npm run selenium:ca003      # Buscar servicios
npm run selenium:ca004      # Solicitar servicio (CA004) y sin presupuesto (CA005)
npm run selenium:ca007      # Chat en tiempo real (abre dos navegadores)
```
Las capturas quedan en `selenium/capturas/`.

## 5. JMeter — rendimiento

Abrir `jmeter/UniService_carga.jmx` en JMeter (requiere Java) y pulsar ▶. O por consola:

```powershell
jmeter -n -t jmeter\UniService_carga.jmx -Jusuarios=50 -Jrampa=30 -Jbucles=10 -l jmeter\resultados\resultados.jtl -e -o jmeter\resultados\reporte
```
