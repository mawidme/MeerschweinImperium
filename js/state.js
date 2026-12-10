// =============================================================
//  Spielstand: Erstellen, Speichern, Laden, Hilfsfunktionen
// =============================================================

const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const chance = (p) => Math.random() < p;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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

function priceDefs() {
  const defs = {};
  for (const [k, sp] of Object.entries(CONFIG.species)) defs[k] = sp.price;
  for (const [k, pr] of Object.entries(CONFIG.products)) defs[k] = pr.price;
  return defs;
}

function newGame() {
  const s = {
    v: 1,
    day: 0,
    money: 0,
    level: 1,
    lastDate: gameDateStr(),
    testMode: CONFIG.testModeDefault,
    sound: true,
    nextId: 1,
    animals: [],
    eggs: [],
    milk: 0,
    troughs: { gp: [], chicken: [], cow: [], pig: [] },  // [{day, n}]
    buildings: {},
    prices: {},
    prevPrices: {},
    pending: { fox: null, coins: [], hideout: null },
    thievesJailed: false,
    foxRestUntil: 0,
  };
  for (const [k, p] of Object.entries(priceDefs())) { s.prices[k] = p.start; s.prevPrices[k] = p.start; }
  startLevel(s, 1);
  return s;
}

// ---------- Tiere ----------

function randomPos() { return { x: 0.1 + Math.random() * 0.8, y: 0.32 + Math.random() * 0.58 }; }

function makeAnimal(s, sp, { adult = false, sex = null } = {}) {
  const def = CONFIG.species[sp];
  return {
    id: s.nextId++,
    sp,
    sex: sex || (chance(0.5) ? 'f' : 'm'),
    age: adult ? CONFIG.growDays : 0,
    color: pick(def.colors),
    name: pick(CONFIG.names),
    unfed: 0,
    fed: true,
    preg: null,
    ...randomPos(),
  };
}

const isAdult = (a) => a.age >= CONFIG.growDays;
const animalsOf = (s, sp) => s.animals.filter((a) => a.sp === sp);

function animalLabel(a) {
  const l = CONFIG.species[a.sp].labels;
  return isAdult(a) ? l[a.sex] : l.baby;
}

// ---------- Futter ----------

function addFood(s, sp, n) {
  const t = s.troughs[sp];
  const last = t[t.length - 1];
  if (last && last.day === s.day) last.n += n; else t.push({ day: s.day, n });
}

/** Frisch = wird in der nächsten Nacht noch gefressen. */
function isFreshAt(entry, day) { return day - entry.day <= CONFIG.freshDays; }

function foodStats(s, sp) {
  let fresh = 0, stale = 0;
  for (const e of s.troughs[sp]) {
    if (isFreshAt(e, s.day + 1)) fresh += e.n; else stale += e.n;
  }
  return { fresh, stale };
}

function staleTotal(s) {
  let n = 0;
  for (const sp of Object.keys(s.troughs)) n += foodStats(s, sp).stale;
  return n;
}

// ---------- Geld & Preise ----------

function popularity(s) {
  let p = 1;
  for (const [k, b] of Object.entries(CONFIG.buildings)) if (b.popularity && s.buildings[k]) p += b.popularity;
  return p;
}

function animalPrice(s, a) {
  const def = CONFIG.species[a.sp];
  if (!isAdult(a)) return def.babyPrice;
  return s.prices[a.sp] + (a.sp === 'pig' && s.buildings.mudbath ? 1 : 0);
}

function productPrice(s, key) {
  return s.prices[key] + (s.buildings.shop ? 1 : 0);
}

function dailyIncome(s) {
  const p = popularity(s);
  return (s.buildings.restaurant ? p : 0) + (s.buildings.hotel ? 2 * p : 0);
}
