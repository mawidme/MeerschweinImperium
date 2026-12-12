// =============================================================
//  Spielstand: Erstellen, Speichern, Laden, Geometrie, Hilfsfunktionen
// =============================================================

const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const chance = (p) => Math.random() < p;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Text sicher in HTML einsetzen. */
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Batzen schön anzeigen */
const fmtB = (n) => (Math.round(n * 10) / 10).toString();

/** Spieltag als 'YYYY-MM-DD'. Der Tag wechselt erst um CONFIG.dayStartsAtHour Uhr. */
function gameDateStr(now = new Date()) {
  const d = new Date(now.getTime() - CONFIG.dayStartsAtHour * 3600 * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysBetween(a, b) {
  return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
}

function saveGame(s) {
  try { localStorage.setItem(CONFIG.saveKey, JSON.stringify(s)); } catch (e) { console.warn('Speichern fehlgeschlagen', e); }
}
function loadGame() {
  try { const raw = localStorage.getItem(CONFIG.saveKey); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
function deleteGame() { localStorage.removeItem(CONFIG.saveKey); }

/** Ältere Spielstände an die aktuelle Version anpassen. */
function migrateGame(s) {
  s.kidMode = !!s.kidMode;
  s.money = Math.floor(s.money);                // seit Iteration 3 nur ganze Batzen
  for (const [k, p] of Object.entries(priceDefs())) {
    s.prices[k] = clamp(Math.round(s.prices[k] ?? p.start), p.min, p.max);
    s.prevPrices[k] = s.prices[k];
  }
  for (const k of Object.keys(s.buildings)) if (!CONFIG.buildings[k]) delete s.buildings[k];
  return s;
}

function priceDefs() {
  const defs = {};
  for (const [k, sp] of Object.entries(CONFIG.species)) defs[k] = sp.price;
  for (const [k, pr] of Object.entries(CONFIG.products)) defs[k] = pr.price;
  return defs;
}

function newGame() {
  const s = {
    v: 2,
    seed: rand(1, 1e9),       // bestimmt die Form der Bereiche
    day: 0,
    money: 0,
    level: 1,
    lastDate: gameDateStr(),
    testMode: CONFIG.testModeDefault,
    kidMode: false,           // Kleinkind-Modus: nur Bilder, kein Text
    sound: true,
    nextId: 1,
    animals: [],
    eggs: [],
    milk: 0,
    stock: { gp: [], chicken: [], cow: [], pig: [] },  // Futtervorrat: [{day, n}]
    buildings: {},
    prices: {},
    prevPrices: {},
    pending: { fox: null, coins: [], hideout: null },
    thievesJailed: false,
    foxRestUntil: 0,
  };
  for (const [k, p] of Object.entries(priceDefs())) { s.prices[k] = p.start; s.prevPrices[k] = p.start; }
  BLOB_SEED = s.seed;
  startLevel(s, 1);
  return s;
}

// =============================================================
//  Geometrie: unregelmässige Flecken (Blobs)
//  Punkte liegen in "Einheits-Koordinaten" (Radius ~1 um den Mittelpunkt).
// =============================================================

function seededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

let BLOB_SEED = 1;           // wird beim Laden/Neustart auf s.seed gesetzt
const blobCache = {};
function blobPoints(key) {
  const ck = key + ':' + BLOB_SEED;
  if (blobCache[ck]) return blobCache[ck];
  const rng = seededRng(hashStr(key) ^ BLOB_SEED);
  const n = 11;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.4;
    const rad = 0.78 + rng() * 0.22;
    pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
  }
  return (blobCache[ck] = pts);
}

function pointInPoly(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Liegt der Einheits-Punkt gut innerhalb des Flecks (mit Abstand zum Rand)? */
function insideBlob(key, x, y, margin = 0.8) {
  return pointInPoly(blobPoints(key), x / margin, y / margin);
}

function randomInside(key, margin = 0.78) {
  for (let i = 0; i < 50; i++) {
    const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1;
    if (insideBlob(key, x, y, margin)) return { x, y };
  }
  return { x: 0, y: 0 };
}

/** Radius des Geheges in Welt-Pixeln (wächst mit Erweiterungen). */
function enclosureRadius(s, key) {
  const ar = CONFIG.areas[key];
  if (!ar.enclosure) return ar.r * 0.95;
  const scale = Math.min(1, ar.baseScale + ar.growScale * (s.buildings['expand_' + key] || 0));
  return ar.r * 0.82 * scale;
}

/** Glatter, geschlossener SVG-Pfad durch die Blob-Punkte (Catmull-Rom). */
function blobPath(key, cx, cy, R) {
  const p = blobPoints(key).map(([x, y]) => [cx + x * R, cy + y * R]);
  const n = p.length;
  let d = `M ${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + ' Z';
}

function hideoutPos() {
  const f = CONFIG.areas.forest;
  return { x: f.x + f.r * 0.3, y: f.y + f.r * 0.25 };
}

// =============================================================
//  Tiere
// =============================================================

function makeAnimal(s, sp, { adult = false, sex = null } = {}) {
  const def = CONFIG.species[sp];
  const grow = rand(...def.grow);
  return {
    id: s.nextId++,
    sp,
    sex: sex || (chance(0.5) ? 'f' : 'm'),
    age: adult ? grow : 0,
    grow,
    color: pick(def.colors),
    name: pick(CONFIG.names),
    fedToday: false,
    fedLast: true,
    unfed: 0,
    sick: 0,      // Nächte krank (0 = gesund)
    preg: null,
    ...randomInside(sp),
  };
}

const isAdult = (a) => a.age >= a.grow;
const animalsOf = (s, sp) => s.animals.filter((a) => a.sp === sp);

function animalLabel(a) {
  const l = CONFIG.species[a.sp].labels;
  return isAdult(a) ? l[a.sex] : l.baby;
}

// ---------- Platz ----------

function capacity(s, sp) {
  const def = CONFIG.species[sp];
  let cap = def.space.base + def.space.perExpansion * (s.buildings['expand_' + sp] || 0);
  for (const [k, b] of Object.entries(CONFIG.buildings)) {
    if (b.area === sp && b.space && s.buildings[k]) cap += b.space * s.buildings[k];
  }
  return cap;
}

function spaceUsed(s, sp) {
  return animalsOf(s, sp).reduce((sum, a) => sum + (isAdult(a) ? 1 : 0.5), 0);
}

// ---------- Futtervorrat ----------

function addFood(s, sp, n) {
  const t = s.stock[sp];
  const last = t[t.length - 1];
  if (last && last.day === s.day) last.n += n; else t.push({ day: s.day, n });
}

const isFresh = (entry, day) => day - entry.day <= CONFIG.freshDays;

function foodStats(s, sp) {
  let fresh = 0, stale = 0;
  for (const e of s.stock[sp]) {
    if (isFresh(e, s.day)) fresh += e.n; else stale += e.n;
  }
  return { fresh, stale };
}

function staleTotal(s) {
  let n = 0;
  for (const sp of Object.keys(s.stock)) n += foodStats(s, sp).stale;
  return n;
}

/** Ein Tier frisst 1 Portion aus dem Vorrat. Schweine nehmen zuerst Gammelfutter von allen. */
function takeFood(s, a) {
  const takeFrom = (list, fresh) => {
    for (const e of list) if (e.n > 0 && isFresh(e, s.day) === fresh) { e.n--; return true; }
    return false;
  };
  if (CONFIG.species[a.sp].eatsStale) {
    for (const sp of Object.keys(s.stock)) if (takeFrom(s.stock[sp], false)) return true;
  }
  return takeFrom(s.stock[a.sp], true);
}

// ---------- Geld & Preise ----------

/** Stufe bzw. Anzahl eines Gebäudes (0 = nicht gebaut). */
const bLevel = (s, k) => s.buildings[k] || 0;

/** Preis für das nächste Exemplar / die nächste Stufe. */
function buildingCost(s, k) {
  const b = CONFIG.buildings[k];
  return Math.ceil(b.cost * Math.pow(CONFIG.costGrowth, bLevel(s, k)));
}

function popularity(s) {
  let p = 1;
  for (const [k, b] of Object.entries(CONFIG.buildings)) if (b.popularity) p += b.popularity * bLevel(s, k);
  return p;
}

/** Portionen pro Futter-Einkauf (Supermarkt gibt mehr). */
function foodPerBuy(s, foodKey) {
  return CONFIG.foods[foodKey].perBuy + CONFIG.buildings.supermarket.foodBonus * bLevel(s, 'supermarket');
}

function animalPrice(s, a) {
  const def = CONFIG.species[a.sp];
  const bonus = CONFIG.buildings.animalMarket.sellBonus * bLevel(s, 'animalMarket');
  if (!isAdult(a)) return def.babyPrice + bonus;
  return s.prices[a.sp] + bonus + (a.sp === 'pig' ? bLevel(s, 'mudbath') : 0);
}

/** Kaufpreis für ein erwachsenes Tier auf dem Tiermarkt. */
function animalBuyPrice(s, sp) {
  return s.prices[sp] + 1;
}

/** Preis pro Verkaufseinheit (Eier: pro Schachtel, Milch: pro Kanne). */
function productPrice(s, key) {
  return s.prices[key] + CONFIG.buildings.shop.productBonus * bLevel(s, 'shop');
}

function dailyIncome(s) {
  const half = Math.floor(popularity(s) / 2);
  const r = bLevel(s, 'restaurant'), h = bLevel(s, 'hotel');
  return (r ? r + half : 0) + (h ? 2 * h + half : 0);
}
