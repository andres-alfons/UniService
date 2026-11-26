// Pruebas unitarias de funciones puras del frontend (frontend/src/utils/helpers.js).
import { formatPrecio, calcularEstrellas, iniciales, formatearFecha } from "../../frontend/src/utils/helpers.js";

describe("Funciones utilitarias del frontend (helpers.js)", () => {
  describe("formatPrecio(precio, unidad)", () => {
    test("precio por hora", () => expect(formatPrecio(30000, "hora")).toBe("$30.000 /hora"));
    test("precio por mes", () => expect(formatPrecio(400000, "mes")).toBe("$400.000 /mes"));
    test("precio por proyecto", () => expect(formatPrecio(80000, "proyecto")).toBe("$80.000 /proyecto"));
    test("unidad desconocida: solo el valor", () => expect(formatPrecio(1000, "dia")).toBe("$1.000"));
    test("precio vacío se muestra como $0", () => expect(formatPrecio(null, "hora")).toBe("$0 /hora"));
  });

  describe("calcularEstrellas(resenas)", () => {
    test("sin reseñas → 0.0", () => expect(calcularEstrellas([])).toEqual({ promNum: 0, prom: "0.0", num: 0 }));
    test("no es arreglo → 0.0", () => expect(calcularEstrellas(null).prom).toBe("0.0"));
    test("promedio de 5 y 4 → 4.5", () => expect(calcularEstrellas([5, 4])).toMatchObject({ prom: "4.5", num: 2 }));
    test("acepta objetos { estrellas }", () => expect(calcularEstrellas([{ estrellas: 5 }]).prom).toBe("5.0"));
    test("límite superior: nunca pasa de 5", () => expect(calcularEstrellas([9, 9]).promNum).toBe(5));
    test("límite inferior: nunca baja de 0", () => expect(calcularEstrellas([-3]).promNum).toBe(0));
  });

  describe("iniciales(nombre)", () => {
    test("nombre y apellido", () => expect(iniciales("andress Aguilar")).toBe("AA"));
    test("tres palabras → solo 2 letras", () => expect(iniciales("Sayd Barrera Gomez")).toBe("SB"));
    test("nombre vacío → ?", () => expect(iniciales("")).toBe("?"));
  });

  describe("formatearFecha(fechaISO)", () => {
    test("fecha ISO válida en español", () => expect(formatearFecha("2026-10-22T05:55:41Z")).toMatch(/22.*octubre.*2026/));
    test("fecha vacía → —", () => expect(formatearFecha(null)).toBe("—"));
    test("formato inválido → —", () => expect(formatearFecha("22/10/2026")).toBe("—"));
  });
});
