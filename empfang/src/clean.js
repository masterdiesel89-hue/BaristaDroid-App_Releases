// Prüft einen eingesandten Datensatz. Übrig bleiben nur bekannte Felder mit Kennungen aus dem App-Katalog und gerundeten Zahlen.
const PROCESS = ['gewaschen', 'natural', 'honey', 'gemischt', 'anaerob', 'unbekannt'];
const RANGE = { roast: [1, 5], arabica: [0, 100], um: [-600, 600], tempC: [80, 100], ratio: [0.8, 6], timeS: [5, 120], doseG: [5, 30], rating: [3, 5] };
const id = (x) => typeof x === 'string' && /^[a-z0-9-]{2,80}$/.test(x) && !x.startsWith('eigen-');
const inR = (x, [a, b]) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
export function clean(r) {
  if (!r || typeof r !== 'object' || !id(r.machineRef) || !id(r.grinderRef) || !(r.beanRef === null || id(r.beanRef)) || !PROCESS.includes(r.process)) return null;
  const o = { machineRef: r.machineRef, grinderRef: r.grinderRef, beanRef: r.beanRef, process: r.process };
  for (const [k, lim] of Object.entries(RANGE)) { if (!inR(r[k], lim)) return null; o[k] = Math.round(r[k] * 100) / 100; }
  if (inR(r.gh, [0, 1000]) && inR(r.kh, [0, 1000])) { o.gh = Math.round(r.gh); o.kh = Math.round(r.kh); }
  if (r.help === true) o.help = true;
  return o;
}
