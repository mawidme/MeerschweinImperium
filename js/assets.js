// =============================================================
//  Bilder & Töne
//
//  BILDER: Solange ein Eintrag `null` ist, wird ein Platzhalter (Emoji im
//  gestrichelten Kreis) gezeichnet. Eigene Zeichnung einbinden:
//    1. Bild nach assets/img/ legen (PNG mit transparentem Hintergrund)
//    2. hier den Pfad eintragen, z.B.  gp: 'assets/img/meerschwein.png'
//
//  TÖNE: Gleiches Prinzip mit assets/audio/. Ist kein Ton eingetragen,
//  wird ein einfacher Piepston erzeugt.
// =============================================================

const IMAGES = {
  // Tiere
  gp: null, gp_baby: null,
  chicken: null, rooster: null, chick: null, egg: null,
  cow: null, calf: null, milk: null,
  pig: null, piglet: null,
  fox: null, robber: null,
  // Futter & Dinge
  carrot: null, grain: null, hay: null, pigfeed: null, stale: null, crate: null, basket: null,
  coin: null, hideout: null, house: null,
  // Gebäude & Hilfsmittel
  gpHouse: null, gpStall: null, expand: null, fence: null, carrotBed: null, wheatField: null, feeder: null,
  milker: null, mudbath: null, jail: null, shop: null, restaurant: null, hotel: null, pool: null, playground: null,
  // Deko
  village: null, tree: null, bush: null, oak: null, mushroom: null, rock: null, flower: null, dandelion: null,
  sunflower: null, haybale: null, apple: null, corn: null, puddle: null, well: null, house2: null, house3: null,
  // Neue Gebäude (Iteration 3)
  chickenCoop: null, supermarket: null, animalMarket: null, skatepark: null,
  // Leute im Dorf
  kid: null, kid2: null, person: null, person2: null, swimmer: null, skateboard: null, sheep: null, goat: null,
  // Tiere in der Landschaft
  squirrel: null, bird: null, cat: null, mouse: null, dog: null, butterfly: null, bee: null,
};

const EMOJI = {
  gp: '🐹', gp_baby: '🐹',
  chicken: '🐔', rooster: '🐓', chick: '🐣', egg: '🥚',
  cow: '🐄', calf: '🐮', milk: '🥛',
  pig: '🐖', piglet: '🐷',
  fox: '🦊', robber: '🦹',
  carrot: '🥕', grain: '🌾', hay: '🌿', pigfeed: '🥣', stale: '🤢', crate: '📦', basket: '🧺',
  coin: '🪙', hideout: '⛺', house: '🏠',
  gpHouse: '🛖', gpStall: '🏚️', expand: '↔️', fence: '🚧', carrotBed: '🥕', wheatField: '🌾', feeder: '⏲️',
  milker: '⚙️', mudbath: '🟤', jail: '🏛️', shop: '🏪', restaurant: '🍽️', hotel: '🏨', pool: '🏊', playground: '🛝',
  village: '🏘️', tree: '🌲', bush: '🌳', oak: '🌳', mushroom: '🍄', rock: '🪨', flower: '🌷', dandelion: '🌼',
  sunflower: '🌻', haybale: '🌾', apple: '🍎', corn: '🌽', puddle: '🟤', well: '⛲', house2: '🏡', house3: '🏘️',
  chickenCoop: '🛖', supermarket: '🏬', animalMarket: '🎪', skatepark: '🛹',
  kid: '🧒', kid2: '👧', person: '🚶', person2: '🚶‍♀️', swimmer: '🏊', skateboard: '🛹', sheep: '🐑', goat: '🐐',
  squirrel: '🐿️', bird: '🐦', cat: '🐈', mouse: '🐁', dog: '🐕', butterfly: '🦋', bee: '🐝',
};

/** Bild-Schlüssel für ein Gebäude (alle Futterautomaten/Erweiterungen teilen sich ein Bild). */
function buildingIcon(key) {
  if (key.startsWith('feeder')) return 'feeder';
  if (key.startsWith('expand')) return 'expand';
  return key;
}

const SOUNDS = {
  tap: null, eat: null, coin: null, buy: null, sell: null, error: null,
  fox: null, caught: null, levelup: null, morning: null,
};

// Ersatz-Töne: [Frequenz in Hz, Dauer in Sekunden]
const SYNTH = {
  tap: [[700, 0.05]],
  eat: [[520, 0.05], [780, 0.07]],
  coin: [[880, 0.07], [1320, 0.12]],
  buy: [[523, 0.08], [659, 0.1]],
  sell: [[659, 0.08], [523, 0.1]],
  error: [[180, 0.18]],
  fox: [[320, 0.12], [240, 0.12], [180, 0.2]],
  caught: [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.25]],
  levelup: [[523, 0.12], [659, 0.12], [784, 0.12], [1046, 0.35]],
  morning: [[392, 0.15], [523, 0.15], [659, 0.3]],
};

/** Erzeugt ein Bild-Element (eigene Zeichnung oder Platzhalter). */
function sprite(key, { size = 40, color = null, cls = '' } = {}) {
  const el = document.createElement('div');
  el.className = 'sprite ' + cls;
  el.style.width = el.style.height = size + 'px';
  if (IMAGES[key]) {
    const img = new Image();
    img.src = IMAGES[key];
    img.alt = key;
    img.draggable = false;
    el.append(img);
    if (color) { el.style.setProperty('--fur', color); el.classList.add('tinted'); }
  } else {
    el.classList.add('ph');
    if (color) el.style.background = color;
    const span = document.createElement('span');
    span.textContent = EMOJI[key] || '❓';
    span.style.fontSize = (size * 0.72) + 'px';
    el.append(span);
  }
  return el;
}

/** Emoji/Bild als HTML-Text (für Buttons und Texte). */
function icon(key) {
  if (IMAGES[key]) return `<img class="inline-icon" src="${IMAGES[key]}" alt="">`;
  return EMOJI[key] || '';
}

let audioCtx = null;
const audioCache = {};

function playSound(name) {
  if (typeof S === 'undefined' || !S || !S.sound) return;
  if (SOUNDS[name]) {
    const a = audioCache[name] || (audioCache[name] = new Audio(SOUNDS[name]));
    a.currentTime = 0;
    a.play().catch(() => {});
    return;
  }
  const notes = SYNTH[name];
  if (!notes) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    let t = audioCtx.currentTime;
    for (const [freq, dur] of notes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur);
      t += dur * 0.9;
    }
  } catch (e) { /* kein Audio verfügbar */ }
}
