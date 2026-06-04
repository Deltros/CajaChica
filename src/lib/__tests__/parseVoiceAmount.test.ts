import { describe, it, expect } from "vitest";
import { parseVoiceAmount } from "../parseVoiceAmount";

// Helpers para test legible
function amount(raw: string) { return parseVoiceAmount(raw).amount; }
function desc(raw: string)   { return parseVoiceAmount(raw).description; }

describe("parseVoiceAmount — dígitos", () => {
  it("número simple",                () => expect(amount("5000")).toBe(5_000));
  it("separador de miles con punto", () => expect(amount("5.000")).toBe(5_000));
  it("separador de miles con coma",  () => expect(amount("5,000")).toBe(5_000));
  it("con signo dólar",              () => expect(amount("$5000")).toBe(5_000));
  it("$5.000",                       () => expect(amount("$5.000")).toBe(5_000));
  it("$435,000",                     () => expect(amount("$435,000")).toBe(435_000));
  it("millón con separador",         () => expect(amount("1.500.000")).toBe(1_500_000));
});

describe("parseVoiceAmount — palabras", () => {
  it("mil",                          () => expect(amount("mil")).toBe(1_000));
  it("cinco mil",                    () => expect(amount("cinco mil")).toBe(5_000));
  it("diez mil",                     () => expect(amount("diez mil")).toBe(10_000));
  it("veinte mil",                   () => expect(amount("veinte mil")).toBe(20_000));
  it("treinta y cinco mil",          () => expect(amount("treinta y cinco mil")).toBe(35_000));
  it("cien",                         () => expect(amount("cien")).toBe(100));
  it("ciento veinte",                () => expect(amount("ciento veinte")).toBe(120));
  it("mil quinientos",               () => expect(amount("mil quinientos")).toBe(1_500));
  it("dos mil quinientos",           () => expect(amount("dos mil quinientos")).toBe(2_500));
  it("tres mil doscientos cincuenta",() => expect(amount("tres mil doscientos cincuenta")).toBe(3_250));
  it("un millón",                    () => expect(amount("un millón")).toBe(1_000_000));
  it("dos millones",                 () => expect(amount("dos millones")).toBe(2_000_000));
});

describe("parseVoiceAmount — palabras + dígitos mezclados", () => {
  it("un millón 548,392",            () => expect(amount("un millón 548,392")).toBe(1_548_392));
  it("un millón 548392",             () => expect(amount("un millón 548392")).toBe(1_548_392));
  it("dos millones 300.000",         () => expect(amount("dos millones 300.000")).toBe(2_300_000));
});

describe("parseVoiceAmount — con noise words", () => {
  it("cinco mil pesos",              () => expect(amount("cinco mil pesos")).toBe(5_000));
  it("$5000 pesos",                  () => expect(amount("$5000 pesos")).toBe(5_000));
});

describe("parseVoiceAmount — extracción de descripción", () => {
  it("café cinco mil",               () => expect(desc("café cinco mil")).toBe("café"));
  it("almuerzo veinte mil pesos",    () => expect(desc("almuerzo veinte mil pesos")).toBe("almuerzo"));
  it("café $5000",                   () => expect(desc("café $5000")).toBe("café"));
  it("435,000 prueba",               () => expect(desc("435,000 prueba")).toBe("prueba"));
  it("un millón 548,392 café Marley",() => expect(desc("un millón 548,392 café Marley")).toBe("café Marley"));
  it("supermercado tres mil doscientos cincuenta", () =>
    expect(desc("supermercado tres mil doscientos cincuenta")).toBe("supermercado"));
});

describe("parseVoiceAmount — sin número", () => {
  it("texto sin número → amount null",    () => expect(amount("hola probando de nuevo")).toBeNull());
  it("texto sin número → desc completa",  () => expect(desc("hola probando de nuevo")).toBe("hola probando de nuevo"));
  it("string vacío",                      () => expect(amount("")).toBeNull());
});

describe("parseVoiceAmount — selecciona el número de mayor valor", () => {
  it("un café mil — elige mil (1000) sobre un (1)", () =>
    expect(amount("un café mil")).toBe(1_000));
  it("descripción queda correcta",                   () =>
    expect(desc("un café mil")).toBe("un café"));
});
