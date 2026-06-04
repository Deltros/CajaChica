// Spanish spoken number → CLP amount extractor

const WORD_TO_NUM: Record<string, number> = {
  cero: 0,
  un: 1, uno: 1, una: 1,
  dos: 2, tres: 3, cuatro: 4, cinco: 5,
  seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15,
  dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20,
  veintiuno: 21, veintiun: 21,
  veintidos: 22, veintitres: 23, veinticuatro: 24,
  veinticinco: 25, veintiseis: 26, veintisiete: 27,
  veintiocho: 28, veintinueve: 29,
  treinta: 30, cuarenta: 40, cincuenta: 50,
  sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100,
  doscientos: 200, doscientas: 200,
  trescientos: 300, trescientas: 300,
  cuatrocientos: 400, cuatrocientas: 400,
  quinientos: 500, quinientas: 500,
  seiscientos: 600, seiscientas: 600,
  setecientos: 700, setecientas: 700,
  ochocientos: 800, ochocientas: 800,
  novecientos: 900, novecientas: 900,
  mil: 1_000,
  millon: 1_000_000, millones: 1_000_000,
};

const NOISE  = new Set(["pesos", "peso", "clp"]);
const BRIDGE = new Set(["y"]);

function normalize(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    // Colapsar separadores de miles ANTES de limpiar puntuación:
    // "435,000" → "435000",  "1.500.000" → "1500000",  "$435,000" → "$435000"
    .replace(/(?<!\d)(\d{1,3}(?:[,.]\d{3})+)(?!\d)/g, (m) => m.replace(/[,.]/g, ""))
    .replace(/[.,;:!?¿¡]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// True para tokens que son palabras numéricas o cifras (con o sin $)
function isNumericToken(t: string): boolean {
  return t in WORD_TO_NUM || /^\$?\d+$/.test(t);
}

// Evalúa un span de tokens que puede mezclar palabras y cifras:
//   "un millón 548392" → 1_548_392
//   "cinco mil"        → 5_000
//   "548392"           → 548_392
function evalSpan(tokens: string[]): number | null {
  let total = 0;
  let current = 0;

  for (const t of tokens) {
    if (BRIDGE.has(t) || NOISE.has(t)) continue;

    // Cifra numérica
    if (/^\$?\d+$/.test(t)) {
      const dv = parseInt(t.replace(/^\$/, ""), 10);
      if (isNaN(dv)) continue;
      // Tras un multiplicador (mil/millón) ya procesado: sumar al total
      // Sin multiplicador: acumular en current (como una palabra numérica normal)
      if (total > 0) total += dv;
      else current += dv;
      continue;
    }

    // Palabra numérica
    const val = WORD_TO_NUM[t];
    if (val === undefined) return null;

    if (val >= 1_000_000) {
      total += (current || 1) * val;
      current = 0;
    } else if (val === 1_000) {
      total += (current || 1) * 1_000;
      current = 0;
    } else {
      current += val;
    }
  }

  total += current;
  return total > 0 ? total : null;
}

function trimDescription(desc: string): string {
  return desc
    .replace(/^(de|del|en|a|por|para|el|la|los|las)\s+/i, "")
    .replace(/\s+(de|del|en|a|por|para|el|la|los|las)$/i, "")
    .trim();
}

export function parseVoiceAmount(raw: string): {
  amount: number | null;
  description: string;
} {
  const norm = normalize(raw);
  if (!norm) return { amount: null, description: "" };

  // Tokens normalizados para detectar números; tokens originales para la descripción.
  // La normalización preserva el número de tokens para texto de reconocimiento de voz.
  const normTokens = norm.split(" ");
  const rawTokens  = raw.trim().split(/\s+/);
  const descTokens = rawTokens.length === normTokens.length ? rawTokens : normTokens;

  function isNoise(raw: string) { return NOISE.has(raw.toLowerCase()); }

  // Buscar el span numérico de mayor valor (palabras + cifras mezcladas)
  let bestStart = -1;
  let bestEnd   = -1;
  let bestValue = 0;

  let i = 0;
  while (i < normTokens.length) {
    if (!isNumericToken(normTokens[i])) { i++; continue; }

    const runStart = i;

    // Extender span mientras el token sea numérico, bridge o noise
    while (
      i < normTokens.length &&
      (isNumericToken(normTokens[i]) || BRIDGE.has(normTokens[i]) || NOISE.has(normTokens[i]))
    ) {
      i++;
    }

    // Recortar bridge/noise al final del span antes de evaluar
    let runEnd = i;
    while (runEnd > runStart && (BRIDGE.has(normTokens[runEnd - 1]) || NOISE.has(normTokens[runEnd - 1]))) {
      runEnd--;
    }

    const value = evalSpan(normTokens.slice(runStart, runEnd));
    if (value !== null && value > bestValue) {
      bestValue = value;
      bestStart = runStart;
      // Incluir noise inmediatamente siguiente en el span consumido
      let trailingEnd = runEnd;
      while (trailingEnd < normTokens.length && NOISE.has(normTokens[trailingEnd])) trailingEnd++;
      bestEnd = trailingEnd;
    }
  }

  if (bestStart !== -1) {
    const desc = trimDescription(
      [...descTokens.slice(0, bestStart), ...descTokens.slice(bestEnd)]
        .filter((t) => !isNoise(t))
        .join(" ")
    );
    return { amount: bestValue, description: desc };
  }

  return {
    amount: null,
    description: descTokens.filter((t) => !isNoise(t)).join(" ").trim() || raw.trim(),
  };
}
