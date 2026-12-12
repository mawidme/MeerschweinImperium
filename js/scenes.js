// =============================================================
//  Leben im Dorf und in der Landschaft
//  - Tageszeit (echte Uhrzeit) bestimmt, wie viele Leute unterwegs sind
//  - Gebäude-Szenen: Kinder auf der Rutsche, Skater, Einkäufer, Gäste, Schwimmer
//  - Tiere: Eichhörnchen in Bäumen, Schmetterlinge & Bienen bei Blumen,
//    Vögel am Himmel, Katzen jagen Mäuse, Hunde jagen Katzen
// =============================================================

let HOUR_OVERRIDE = null; // zum Testen: ?hour=22

function timePhase() {
  const h = HOUR_OVERRIDE ?? new Date().getHours();
  for (const [ph, [a, b]] of Object.entries(CONFIG.dayTime)) if (h >= a && h < b) return ph;
  return 'night';
}

// Wie viele Leute pro Tageszeit (bei Stufe 1; jede weitere Stufe +50 %)
const CROWD = {
  playground:   { morning: 2, day: 3, evening: 1, night: 0 },
  skatepark:    { morning: 1, day: 2, evening: 2, night: 0 },
  supermarket:  { morning: 2, day: 2, evening: 1, night: 0 },
  animalMarket: { morning: 2, day: 1, evening: 0, night: 0 },
  shop:         { morning: 1, day: 2, evening: 1, night: 0 },
  restaurant:   { morning: 0, day: 2, evening: 3, night: 1 },
  hotel:        { morning: 1, day: 1, evening: 1, night: 0 },
  pool:         { morning: 1, day: 3, evening: 1, night: 0 },
};

function crowdSize(k, lvl) {
  const c = CROWD[k];
  if (!c) return 0;
  const base = c[timePhase()];
  return base ? Math.round(base * (1 + 0.5 * (lvl - 1))) : 0;
}

function div(cls, html = '') {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  return el;
}

/** Ein Gebäude im Dorf mit Leuten darin/davor. Gibt ein Element mit Grösse `size` zurück. */
function villageScene(k, lvl) {
  const size = 78 + 8 * (lvl - 1);
  const wrap = div(`scene scene-${k}`);
  wrap.style.width = wrap.style.height = size + 'px';
  const n = crowdSize(k, lvl);
  const ph = timePhase();
  const person = (key, cls, i) => {
    const p = sprite(key, { size: 22, cls: 'person ' + cls });
    p.style.animationDelay = `${-i * 1.7}s`;
    p.style.setProperty('--row', i % 3);
    return p;
  };
  const walkers = ['person', 'person2', 'kid', 'kid2'];

  if (k === 'skatepark') {
    wrap.append(div('halfpipe'));
    for (let i = 0; i < n; i++) {
      const r = person(i % 2 ? 'kid2' : 'kid', 'skater', i);
      r.append(sprite('skateboard', { size: 16, cls: 'board' }));
      wrap.append(r);
    }
  } else if (k === 'pool') {
    wrap.append(div('pool-water'));
    for (let i = 0; i < n; i++) wrap.append(person('swimmer', 'swimmer', i));
  } else {
    wrap.append(sprite(k, { size: size * 0.82, cls: 'scene-base' }));
    if (k === 'playground') for (let i = 0; i < n; i++) wrap.append(person(i % 2 ? 'kid2' : 'kid', 'slider', i));
    if (k === 'restaurant') for (let i = 0; i < n; i++) wrap.append(person(i % 2 ? 'person2' : 'person', 'diner', i));
    if (['supermarket', 'shop', 'hotel', 'animalMarket'].includes(k)) {
      for (let i = 0; i < n; i++) wrap.append(person(walkers[i % walkers.length], 'walker', i));
    }
    if (k === 'animalMarket') {
      wrap.append(sprite('sheep', { size: 20, cls: 'person market-animal' }));
      wrap.append(sprite('goat', { size: 20, cls: 'person market-animal m2' }));
    }
    if ((k === 'hotel' || k === 'restaurant') && (ph === 'evening' || ph === 'night')) wrap.append(div('lights'));
  }
  if (lvl > 1) wrap.append(div('lvl', `★${lvl}`));
  return wrap;
}

// ---------------- Tiere bei der Deko ----------------

/** Hängt kleine Tiere an Deko-Elemente (Plot-Koordinaten). */
function decoCritters(el, dk, x, y) {
  if (timePhase() === 'night') return;
  if (['flower', 'sunflower', 'dandelion'].includes(dk) && Math.random() < 0.7) {
    const key = Math.random() < 0.5 ? 'butterfly' : 'bee';
    const c = sprite(key, { size: 16, cls: 'critter flutter' });
    c.style.animationDelay = `${-Math.random() * 5}s`;
    el.append(place(c, x, y - 14, 16));
  }
  if (['tree', 'oak'].includes(dk) && Math.random() < 0.5) {
    const sq = sprite('squirrel', { size: 18, cls: 'critter squirrel' });
    sq.style.animationDelay = `${-Math.random() * 9}s`;
    el.append(place(sq, x + 10, y + 4, 18));
  }
}

// ---------------- Vögel & Verfolgungsjagden ----------------

/** Sichtbarer Ausschnitt der Welt (Welt-Koordinaten). */
function visibleWorldRect() {
  const vp = UI.els.viewport.getBoundingClientRect();
  const c = UI.cam;
  return { x: -c.tx / c.s, y: -c.ty / c.s, w: vp.width / c.s, h: vp.height / c.s };
}

function runAcross(key, size, from, to, ms, delay = 0, cls = '') {
  const el = sprite(key, { size, cls: 'critter runner ' + cls });
  el.style.pointerEvents = 'none';
  const flip = to.x > from.x ? -1 : 1; // Emojis schauen nach links
  UI.els.fx.append(el);
  const anim = el.animate([
    { transform: `translate(${from.x}px, ${from.y}px) scaleX(${flip})` },
    { transform: `translate(${to.x}px, ${to.y}px) scaleX(${flip})` },
  ], { duration: ms, delay, easing: 'linear', fill: 'both' });
  anim.onfinish = () => el.remove();
}

function spawnBird() {
  const r = visibleWorldRect();
  const leftToRight = Math.random() < 0.5;
  const y0 = r.y + r.h * (0.1 + Math.random() * 0.4);
  const from = { x: leftToRight ? r.x - 40 : r.x + r.w + 40, y: y0 };
  const to = { x: leftToRight ? r.x + r.w + 40 : r.x - 40, y: y0 + (Math.random() - 0.5) * r.h * 0.3 };
  const size = Math.max(18, 26 / UI.cam.s);
  const n = Math.random() < 0.4 ? 3 : 1; // manchmal ein kleiner Schwarm
  for (let i = 0; i < n; i++) {
    runAcross('bird', size, { x: from.x - i * size, y: from.y + i * size * 0.6 }, { x: to.x - i * size, y: to.y + i * size * 0.6 }, 7000 + Math.random() * 3000, i * 150, 'bird');
  }
}

function spawnChase() {
  const r = visibleWorldRect();
  const leftToRight = Math.random() < 0.5;
  const from = { x: leftToRight ? r.x - 40 : r.x + r.w + 40, y: r.y + r.h * (0.3 + Math.random() * 0.5) };
  const to = { x: leftToRight ? r.x + r.w + 40 : r.x - 40, y: r.y + r.h * (0.3 + Math.random() * 0.5) };
  const size = Math.max(16, 22 / UI.cam.s);
  const ms = 3500;
  const lag = 700;
  if (Math.random() < 0.6) {
    runAcross('mouse', size * 0.8, from, to, ms);
    runAcross('cat', size * 1.2, from, to, ms, lag);
    if (Math.random() < 0.5) runAcross('dog', size * 1.4, from, to, ms, lag * 2);
  } else {
    runAcross('cat', size * 1.2, from, to, ms * 0.9);
    runAcross('dog', size * 1.4, from, to, ms * 0.9, lag);
  }
}

function initAmbient() {
  const alive = () => !document.hidden && S && timePhase() !== 'night' && UI.els.modal.classList.contains('hidden');
  setInterval(() => { if (alive() && Math.random() < 0.8) spawnBird(); }, CONFIG.ambient.birdEvery);
  setInterval(() => { if (alive() && Math.random() < 0.8) spawnChase(); }, CONFIG.ambient.chaseEvery);
  setInterval(updateSky, 60 * 1000);
}

/** Abenddämmerung / Nacht über die Landschaft legen. */
function updateSky() {
  const sky = document.getElementById('sky');
  if (sky) sky.className = 'sky-' + timePhase();
}
