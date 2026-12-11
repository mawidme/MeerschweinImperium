// =============================================================
//  Darstellung: Vogelperspektive, Zoom, Overlays, Dialoge, Fuchs-Szene
//  Grundsatz: wenig Text. Infos als Bilder, Erklärungen als Tooltip
//  (Maus: drüberfahren, Touch: lange drücken).
// =============================================================

const $ = (sel) => document.querySelector(sel);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/** Bild-Schlüssel -> HTML; unbekannte Schlüssel werden als Text (Emoji) ausgegeben. */
const ico = (k) => (k in EMOJI || k in IMAGES ? icon(k) : k);

const UI = {
  zoomed: null,       // Schlüssel des herangezoomten Bereichs, oder null
  selected: null,     // ausgewähltes Tier (id)
  menuOpen: false,
  els: {},
  animalEls: new Map(),
  crateEls: {},
  foxRunning: false,
};

function initUI() {
  UI.els = {
    world: $('#world'), content: $('#world-content'), fx: $('#fx-layer'),
    viewport: $('#viewport'), banner: $('#banner'),
    back: $('#btn-back'), menuBtn: $('#btn-menu'), tray: $('#menu-tray'),
    stock: $('#stock-bar'), card: $('#card'),
    modal: $('#modal'), modalBox: $('#modal-box'), toast: $('#toast'), tip: $('#tip'),
    day: $('#hud-day'), money: $('#hud-money'), goal: $('#hud-goal'),
  };
  UI.els.world.style.width = CONFIG.world.w + 'px';
  UI.els.world.style.height = CONFIG.world.h + 'px';

  $('#btn-settings').onclick = showSettings;
  UI.els.back.onclick = () => { playSound('tap'); zoomOut(); };
  UI.els.menuBtn.onclick = () => { playSound('tap'); UI.menuOpen = !UI.menuOpen; renderMenu(); renderCard(); };
  UI.els.tray.addEventListener('click', onActionClick);
  UI.els.stock.addEventListener('click', onActionClick);
  UI.els.card.addEventListener('click', onActionClick);
  document.addEventListener('keydown', onKey);
  initTips();

  new ResizeObserver(() => applyTransform(false)).observe(UI.els.viewport);
  setInterval(wander, 1800);
}

function renderAll() {
  renderHUD();
  renderWorld();
  renderOverlays();
}

function renderOverlays() {
  UI.els.back.classList.toggle('hidden', !UI.zoomed);
  renderStockBar();
  renderCard();
  renderMenu();
}

// =============================================================
//  HUD (oben)
// =============================================================

function renderHUD() {
  UI.els.day.innerHTML = `☀️ ${S.day}`;
  UI.els.money.innerHTML = `${icon('coin')} ${fmtB(S.money)} B`;
  const lv = CONFIG.levels[S.level];
  if (lv.goal) {
    const def = CONFIG.species[lv.goal.sp];
    const n = S.animals.filter((a) => a.sp === lv.goal.sp && isAdult(a)).length;
    const pct = Math.min(100, Math.round((100 * n) / lv.goal.adults));
    const next = Object.values(CONFIG.areas).find((a) => a.level === S.level + 1);
    UI.els.goal.innerHTML = `⭐${S.level} 🎯 ${icon(def.icon)} ${n}/${lv.goal.adults}<span class="mini-bar"><span style="width:${pct}%"></span></span>`;
    UI.els.goal.dataset.tip = `Level ${S.level}. Ziel: ${lv.goal.adults} erwachsene ${def.plural} → ${next ? next.name : ''}`;
  } else {
    UI.els.goal.innerHTML = `⭐${S.level} 🏆`;
    UI.els.goal.dataset.tip = 'Alle Tiere sind da! Baue dein Imperium im Dorf aus.';
  }
}

function bumpMoney() {
  UI.els.money.classList.remove('bump');
  void UI.els.money.offsetWidth;
  UI.els.money.classList.add('bump');
}

// =============================================================
//  Welt
// =============================================================

function seededInside(key, tag, margin = 0.7) {
  const rng = seededRng(hashStr(key + tag) ^ BLOB_SEED);
  for (let i = 0; i < 60; i++) {
    const x = rng() * 2 - 1, y = rng() * 2 - 1;
    if (insideBlob(key, x, y, margin)) return { x, y };
  }
  return { x: 0, y: 0 };
}

const polar = (deg, dist) => ({ x: Math.cos((deg * Math.PI) / 180) * dist, y: Math.sin((deg * Math.PI) / 180) * dist });

function place(el, x, y, size) {
  el.style.left = x - size / 2 + 'px';
  el.style.top = y - size / 2 + 'px';
  return el;
}

function renderWorld() {
  const c = UI.els.content;
  c.innerHTML = '';
  UI.animalEls.clear();
  UI.crateEls = {};

  c.append(roadsSvg());
  for (const key of Object.keys(CONFIG.areas)) c.append(renderPlot(key));

  const house = sprite('house', { size: 90, cls: 'house' });
  house.dataset.tip = 'Bauernhaus';
  c.append(place(house, CONFIG.house.x, CONFIG.house.y, 90));

  for (const coin of S.pending.coins) {
    const el = sprite('coin', { size: 40, cls: 'coin' });
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); doAction(() => actCollectCoin(S, coin.id)); });
    c.append(place(el, coin.x, coin.y, 40));
  }
}

function roadsSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'roads');
  svg.setAttribute('width', CONFIG.world.w);
  svg.setAttribute('height', CONFIG.world.h);
  const h = CONFIG.house;
  let paths = '';
  Object.entries(CONFIG.areas).forEach(([key, ar], i) => {
    const mx = (h.x + ar.x) / 2, my = (h.y + ar.y) / 2;
    const dx = ar.x - h.x, dy = ar.y - h.y, len = Math.hypot(dx, dy) || 1;
    const bend = (i % 2 ? 1 : -1) * 70;
    const cx = mx - (dy / len) * bend, cy = my + (dx / len) * bend;
    const d = `M ${h.x} ${h.y} Q ${cx} ${cy} ${ar.x} ${ar.y}`;
    paths += `<path d="${d}" class="road-edge"/><path d="${d}" class="road"/>`;
  });
  svg.innerHTML = paths;
  return svg;
}

function renderPlot(key) {
  const ar = CONFIG.areas[key];
  const R = ar.r, size = 2.6 * R, c0 = 1.3 * R;
  const Renc = enclosureRadius(S, key);
  const locked = S.level < ar.level;

  const el = document.createElement('div');
  el.className = `plot plot-${key}${locked ? ' locked' : ''}${UI.zoomed === key ? ' active' : ''}`;
  Object.assign(el.style, { left: ar.x - c0 + 'px', top: ar.y - c0 + 'px', width: size + 'px', height: size + 'px' });
  el.dataset.area = key;

  // Boden (+ Fuchs-Zaun)
  let svg = `<svg class="plot-svg" width="${size}" height="${size}">`;
  svg += `<path d="${blobPath(key, c0, c0, Renc)}" fill="${ar.ground}" stroke="${ar.edge}" stroke-width="7" class="ground"/>`;
  if (key === 'gp' && S.buildings.fence) {
    const fp = blobPath(key, c0, c0, Renc * 1.07);
    svg += `<path d="${fp}" class="fence-rail"/><path d="${fp}" class="fence-posts"/>`;
  }
  el.innerHTML = svg + '</svg>';

  // Deko rundherum
  for (const [dk, ang] of ar.deco) {
    const p = polar(ang, Math.min(R * 1.18, Renc + 105));
    const sz = dk === 'puddle' ? 54 : 42;
    const d = sprite(dk, { size: sz, cls: 'deco deco-' + dk });
    el.append(place(d, c0 + p.x, c0 + p.y, sz));
  }

  // Schild
  const sign = document.createElement('div');
  sign.className = 'sign';
  sign.innerHTML = icon(ar.icon);
  sign.dataset.tip = ar.name;
  el.append(place(sign, c0, c0 - Renc - 6, 0));

  if (locked) {
    el.insertAdjacentHTML('beforeend', `<div class="lock" data-tip="${esc(ar.name)}: ab Level ${ar.level}">🔒<small>⭐${ar.level}</small></div>`);
    el.onclick = () => { toast(`🔒 ⭐${ar.level}`); playSound('error'); };
    return el;
  }

  el.onclick = () => {
    if (UI.zoomed !== key) { playSound('tap'); zoomTo(key); }
    else if (UI.selected) { UI.selected = null; markSelected(); renderCard(); }
  };

  renderFields(el, key, c0, Renc);
  if (CONFIG.species[key]) renderAnimalPlot(el, key, c0, Renc);
  if (key === 'forest') renderForest(el, c0, Renc, ar);
  if (key === 'village') renderVillage(el, c0, Renc);
  return el;
}

/** Felder/Beete neben dem Gehege. Freie Plätze werden gestrichelt angedeutet und können angetippt werden. */
function renderFields(el, area, c0, Renc) {
  const ar = CONFIG.areas[area];
  const fieldKey = Object.keys(CONFIG.buildings).find((k) => CONFIG.buildings[k].area === area && CONFIG.buildings[k].place === 'field');
  if (!fieldKey || !ar.fieldAngles) return;
  const b = CONFIG.buildings[fieldKey];
  const owned = S.buildings[fieldKey] || 0;
  const st = buildingStatus(S, fieldKey);
  ar.fieldAngles.slice(0, b.max).forEach((ang, i) => {
    const p = polar(ang, Renc + 58);
    const f = document.createElement('div');
    const isOwned = i < owned;
    if (!isOwned && (i > owned || S.level < b.level)) return; // nur den nächsten freien Platz zeigen
    f.className = `field field-${b.yields.food}${isOwned ? '' : ' ghost'}${!isOwned && !st.can ? ' off' : ''}`;
    f.style.setProperty('--rot', `${(i % 2 ? 1 : -1) * 8}deg`);
    if (isOwned) {
      f.innerHTML = `<span>${icon(b.yields.food).repeat(3)}</span><span>${icon(b.yields.food).repeat(3)}</span>`;
      f.dataset.tip = `${b.name}: ${b.tip}`;
    } else {
      f.innerHTML = `<b>+</b><i>${b.cost} B</i>`;
      f.dataset.tip = `${b.name} kaufen (${b.cost} B): ${b.tip}${st.can ? '' : ' – ' + st.why}`;
      f.addEventListener('click', (e) => {
        e.stopPropagation();
        if (UI.zoomed !== area) { zoomTo(area); return; }
        doAction(() => actBuild(S, fieldKey));
      });
    }
    el.append(place(f, c0 + p.x, c0 + p.y, 0));
  });
}

function renderAnimalPlot(el, sp, c0, Renc) {
  const def = CONFIG.species[sp];
  const food = CONFIG.foods[def.food];

  // Häuser, Ställe, Suhle im Gehege
  for (const [k, b] of Object.entries(CONFIG.buildings)) {
    if (b.area !== sp || b.place !== 'inside') continue;
    for (let i = 0; i < (S.buildings[k] || 0); i++) {
      const p = seededInside(sp, k + i, 0.65);
      const sz = k === 'gpStall' ? 66 : k === 'mudbath' ? 80 : 46;
      const h = sprite(buildingIcon(k), { size: sz, cls: 'building' + (k === 'mudbath' ? ' puddle' : '') });
      h.dataset.tip = `${b.name}: ${b.tip}`;
      el.append(place(h, c0 + p.x * Renc, c0 + p.y * Renc, sz));
    }
  }

  // Futterkiste (antippen = Futter kaufen)
  const cp = polar(215, Renc * 0.55);
  const fs = foodStats(S, sp);
  const crate = sprite('crate', { size: 52, cls: 'crate' });
  crate.insertAdjacentHTML('beforeend', `<b class="crate-count">${icon(food.icon)}${fs.fresh}</b>` +
    (fs.stale ? `<b class="crate-stale">${icon('stale')}${fs.stale}</b>` : ''));
  crate.dataset.tip = food.buyable
    ? `Futtervorrat: ${fs.fresh} ${food.name}${fs.stale ? `, ${fs.stale} gammelig` : ''}. Antippen: +${food.perBuy} ${food.name} für 1 B`
    : `Futtervorrat: ${fs.fresh} ${food.name}. Körner wachsen auf dem Weizenfeld.`;
  crate.addEventListener('click', (e) => {
    e.stopPropagation();
    if (UI.zoomed !== sp) { zoomTo(sp); return; }
    doAction(() => actBuyFood(S, sp));
  });
  UI.crateEls[sp] = crate;
  el.append(place(crate, c0 + cp.x, c0 + cp.y, 52));

  // Maschinen neben der Kiste
  let mi = 0;
  for (const [k, b] of Object.entries(CONFIG.buildings)) {
    if (b.area !== sp || b.place !== 'machine' || !S.buildings[k]) continue;
    const p = polar(245 + mi++ * 25, Renc * 0.6);
    const m = sprite(buildingIcon(k), { size: 38, cls: 'building' });
    m.dataset.tip = `${b.name}: ${b.tip}`;
    el.append(place(m, c0 + p.x, c0 + p.y, 38));
  }

  // Eier (antippen = 1 Ei verkaufen)
  if (sp === 'chicken') {
    for (const egg of S.eggs.slice(0, 60)) {
      const e = sprite('egg', { size: 16, cls: 'egg' });
      e.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (UI.zoomed !== 'chicken') { zoomTo('chicken'); return; }
        doAction(() => actSellEggs(S, false));
      });
      el.append(place(e, c0 + egg.x * Renc, c0 + egg.y * Renc, 16));
    }
  }
  // Milchkannen (antippen = 1 Milch verkaufen)
  if (sp === 'cow' && S.milk) {
    const p = polar(325, Renc * 0.55);
    const m = sprite('milk', { size: 44, cls: 'crate' });
    m.insertAdjacentHTML('beforeend', `<b class="crate-count">×${S.milk}</b>`);
    m.dataset.tip = `${S.milk} Kannen Milch. Antippen: 1 verkaufen (+${fmtB(productPrice(S, 'milk'))} B)`;
    m.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (UI.zoomed !== 'cow') { zoomTo('cow'); return; }
      doAction(() => actSellMilk(S, false));
    });
    el.append(place(m, c0 + p.x, c0 + p.y, 44));
  }

  for (const a of animalsOf(S, sp).slice(0, 120)) el.append(animalEl(a));
}

function renderForest(el, c0, Renc, ar) {
  for (let i = 0; i < 8; i++) {
    const p = seededInside('forest', 'tree' + i, 0.85);
    const t = sprite('tree', { size: 64, cls: 'deco' });
    el.append(place(t, c0 + p.x * Renc, c0 + p.y * Renc, 64));
  }
  if (S.pending.hideout) {
    const hp = hideoutPos();
    const h = sprite('hideout', { size: 90, cls: 'hideout' + (S.pending.coins.length ? ' hidden-ish' : ' found') });
    h.dataset.tip = 'Räuberversteck?';
    h.addEventListener('click', (e) => {
      e.stopPropagation();
      if (UI.zoomed !== 'forest') { zoomTo('forest'); return; }
      doAction(() => actSearchHideout(S));
    });
    el.append(place(h, hp.x - (ar.x - c0), hp.y - (ar.y - c0), 90));
  }
}

const VILLAGE_SLOTS = [[-0.45, -0.35], [0.15, -0.5], [0.5, -0.05], [-0.55, 0.25], [-0.05, 0.12], [0.4, 0.45], [-0.2, 0.55]];

function renderVillage(el, c0, Renc) {
  const keys = Object.keys(CONFIG.buildings).filter((k) => CONFIG.buildings[k].place === 'village');
  keys.forEach((k, i) => {
    if (!S.buildings[k]) return;
    const b = CONFIG.buildings[k];
    const [ux, uy] = VILLAGE_SLOTS[i % VILLAGE_SLOTS.length];
    const sz = 84;
    const bEl = sprite(k, { size: sz, cls: 'building village-building' });
    bEl.dataset.tip = `${b.name}: ${b.tip}`;
    if (k === 'jail') {
      // Räuber schauen durchs vergitterte Fenster
      const win = document.createElement('div');
      win.className = 'jail-window' + (S.thievesJailed ? ' occupied' : '');
      if (S.thievesJailed) {
        win.innerHTML = `<span class="robber">${icon('robber')}</span><span class="robber r2">${icon('robber')}</span>`;
        bEl.dataset.tip = 'Gefängnis: Die Räuber sitzen hinter Gittern!';
      }
      bEl.append(win);
    }
    el.append(place(bEl, c0 + ux * Renc, c0 + uy * Renc, sz));
  });
}

// ---------------- Tiere ----------------

function animalSize(a) {
  const def = CONFIG.species[a.sp];
  const scale = isAdult(a) ? 1 : def.babyScale + (1 - def.babyScale) * (a.age / a.grow);
  return def.sizePx * scale;
}

function animalKey(a) {
  const def = CONFIG.species[a.sp];
  if (!isAdult(a)) return def.babyIcon;
  return a.sex === 'm' && def.maleIcon ? def.maleIcon : def.icon;
}

function badgeFor(a) {
  if (a.sick) return '🤒';
  if (!a.fedToday) return EMOJI[CONFIG.foods[CONFIG.species[a.sp].food].icon];
  if (a.preg) return '💗';
  return '';
}

function animalEl(a) {
  const size = animalSize(a);
  const el = sprite(animalKey(a), { size, color: a.color, cls: 'animal' });
  el.dataset.id = a.id;
  updateAnimalEl(el, a);
  positionAnimal(el, a);
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (UI.zoomed !== a.sp) { zoomTo(a.sp); return; }
    selectAnimal(a.id, true);
  });
  UI.animalEls.set(a.id, el);
  return el;
}

function updateAnimalEl(el, a) {
  const b = badgeFor(a);
  if (b) el.dataset.badge = b; else delete el.dataset.badge;
  el.classList.toggle('hungry', !a.fedToday);
  el.classList.toggle('sick', !!a.sick);
  el.classList.toggle('selected', UI.selected === a.id);
}

function positionAnimal(el, a) {
  const ar = CONFIG.areas[a.sp];
  const c0 = 1.3 * ar.r, R = enclosureRadius(S, a.sp);
  place(el, c0 + a.x * R, c0 + a.y * R, parseFloat(el.style.width));
}

function animalWorldPos(a) {
  const ar = CONFIG.areas[a.sp];
  const R = enclosureRadius(S, a.sp);
  return { x: ar.x + a.x * R, y: ar.y + a.y * R };
}

function markSelected() {
  for (const [id, el] of UI.animalEls) el.classList.toggle('selected', id === UI.selected);
}

function selectAnimal(id, feed) {
  UI.selected = id;
  if (UI.menuOpen) { UI.menuOpen = false; renderMenu(); }
  markSelected();
  if (feed) feedAnimal(id); else playSound('tap');
  renderCard();
}

function feedAnimal(id) {
  const r = actFeed(S, id);
  const a = S.animals.find((x) => x.id === id);
  if (r.ok) {
    playSound('eat');
    feedFx(a);
    const el = UI.animalEls.get(id);
    if (el) updateAnimalEl(el, a);
    refreshCrate(a.sp);
    saveGame(S);
    renderStockBar();
  } else if (r.noFood) {
    playSound('error');
    toast(r.msg);
    const c = UI.crateEls[a.sp];
    if (c) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
  } else {
    playSound('tap');
  }
  renderCard();
}

function refreshCrate(sp) {
  const c = UI.crateEls[sp];
  if (!c) return;
  const fs = foodStats(S, sp);
  const food = CONFIG.foods[CONFIG.species[sp].food];
  c.querySelector('.crate-count').innerHTML = `${icon(food.icon)}${fs.fresh}`;
  const st = c.querySelector('.crate-stale');
  if (st) st.innerHTML = `${icon('stale')}${fs.stale}`;
}

function feedFx(a) {
  const p = animalWorldPos(a);
  const food = CONFIG.foods[CONFIG.species[a.sp].food];
  const fx = document.createElement('div');
  fx.className = 'feed-fx';
  fx.innerHTML = `${icon(food.icon)}❤️`;
  fx.style.left = p.x + 'px';
  fx.style.top = p.y + 'px';
  UI.els.fx.append(fx);
  setTimeout(() => fx.remove(), 900);
}

/** Tiere laufen ein bisschen herum (bleiben im Gehege). */
function wander() {
  if (document.hidden || !S) return;
  for (const a of S.animals) {
    if (Math.random() > 0.25) continue;
    const el = UI.animalEls.get(a.id);
    if (!el) continue;
    const dx = (Math.random() - 0.5) * 0.25, dy = (Math.random() - 0.5) * 0.25;
    if (!insideBlob(a.sp, a.x + dx, a.y + dy, 0.78)) continue;
    a.x += dx;
    a.y += dy;
    el.classList.toggle('flip', dx > 0);
    positionAnimal(el, a);
  }
}

// =============================================================
//  Zoom
// =============================================================

function zoomTo(key) {
  UI.zoomed = key;
  UI.selected = null;
  UI.menuOpen = false;
  document.querySelectorAll('.plot').forEach((p) => p.classList.toggle('active', p.dataset.area === key));
  markSelected();
  renderOverlays();
  applyTransform(true);
}

function zoomOut() {
  UI.zoomed = null;
  UI.selected = null;
  UI.menuOpen = false;
  document.querySelectorAll('.plot').forEach((p) => p.classList.remove('active'));
  markSelected();
  renderOverlays();
  applyTransform(true);
}

function applyTransform(animate = true) {
  const vp = UI.els.viewport.getBoundingClientRect();
  if (!vp.width || !vp.height) return;
  let r = { x: 0, y: 0, w: CONFIG.world.w, h: CONFIG.world.h };
  if (UI.zoomed) {
    const a = CONFIG.areas[UI.zoomed];
    // Ausschnitt passt sich der Gehegegrösse an (Gehege + Felder + etwas Deko)
    const half = a.enclosure ? Math.min(a.r * 1.3, enclosureRadius(S, UI.zoomed) + 135) : a.r * 1.2;
    r = { x: a.x - half, y: a.y - half, w: half * 2, h: half * 2 };
  }
  const s = Math.min(vp.width / r.w, vp.height / r.h);
  const tx = (vp.width - r.w * s) / 2 - r.x * s;
  const ty = (vp.height - r.h * s) / 2 - r.y * s;
  UI.els.world.style.transition = animate ? 'transform .6s ease' : 'none';
  UI.els.world.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
}

// =============================================================
//  Overlays: Vorrats-Leiste, Tier-Karte, Menü
// =============================================================

/** Kachel-Button. Gesperrte Kacheln bleiben antippbar (für den Tooltip), lösen aber nichts aus. */
function tile(action, arg, inner, { badge = '', cost = '', tip = '', off = false, cls = '' } = {}) {
  return `<button class="tile ${cls}${off ? ' off' : ''}" data-action="${action}" data-arg="${arg ?? ''}" data-tip="${esc(tip)}">
    ${inner}${badge !== '' ? `<b class="badge">${badge}</b>` : ''}${cost !== '' ? `<i class="cost">${cost}</i>` : ''}</button>`;
}

function renderStockBar() {
  const k = UI.zoomed;
  const bar = UI.els.stock;
  if (!k) { bar.innerHTML = ''; return; }
  let h = '';
  if (CONFIG.species[k]) {
    const def = CONFIG.species[k];
    const food = CONFIG.foods[def.food];
    const list = animalsOf(S, k);
    const hungry = list.filter((a) => !a.fedToday).length;
    const sick = list.filter((a) => a.sick).length;
    const fs = foodStats(S, k);
    const used = spaceUsed(S, k), cap = capacity(S, k);
    const pct = Math.min(100, Math.round((100 * used) / cap));
    h += `<span class="pill" data-tip="Futtervorrat: ${fs.fresh} frische ${food.name}">${icon(food.icon)} ${fs.fresh}</span>`;
    if (fs.stale) h += `<span class="pill bad" data-tip="${fs.stale} gammelige Portionen. Das fressen nur noch Schweine.">${icon('stale')} ${fs.stale}</span>`;
    h += `<span class="pill${hungry ? ' bad' : ' good'}" data-tip="${hungry ? `${hungry} Tiere haben heute noch nichts gefressen. Tippe sie an!` : 'Alle sind satt!'}">${hungry ? `😟 ${hungry}` : '😋'}</span>`;
    if (sick) h += `<span class="pill bad" data-tip="${sick} Tiere sind krank, weil es zu eng ist.">🤒 ${sick}</span>`;
    h += `<span class="pill${used > cap ? ' bad' : ''}" data-tip="Platz: ${fmtB(used)} von ${cap} belegt. Babys brauchen halb so viel. Zu eng → Tiere werden krank!">🏠<span class="mini-bar${used > cap ? ' full' : ''}"><span style="width:${pct}%"></span></span></span>`;
    if (k === 'chicken' && S.eggs.length) h += `<span class="pill" data-tip="${S.eggs.length} Eier. Antippen zum Verkaufen, sonst schlüpfen sie morgen.">${icon('egg')} ${S.eggs.length}</span>`;
  } else if (k === 'village') {
    const arrow = (p) => (S.prices[p] > S.prevPrices[p] ? '⬆️' : S.prices[p] < S.prevPrices[p] ? '⬇️' : '');
    for (const [sp, def] of Object.entries(CONFIG.species)) {
      if (S.level >= CONFIG.areas[sp].level) h += `<span class="pill" data-tip="Heutiger Preis für ein erwachsenes Tier (${def.name})">${icon(def.icon)} ${fmtB(S.prices[sp])}${arrow(sp)}</span>`;
    }
    if (S.level >= 2) h += `<span class="pill" data-tip="Preis pro Ei">${icon('egg')} ${fmtB(productPrice(S, 'egg'))}</span>`;
    if (S.level >= 3) {
      h += `<span class="pill" data-tip="Preis pro Kanne Milch">${icon('milk')} ${fmtB(productPrice(S, 'milk'))}${arrow('milk')}</span>`;
      h += `<span class="pill" data-tip="Beliebtheit: macht Restaurant und Hotel reicher">⭐ ${popularity(S)}</span>`;
      h += `<span class="pill" data-tip="Einnahmen pro Tag">${icon('coin')}/☀️ ${dailyIncome(S)}</span>`;
    }
  } else if (k === 'forest') {
    if (S.thievesJailed) h += `<span class="pill good" data-tip="Die Räuber sitzen im Gefängnis">${icon('robber')}→${icon('jail')}</span>`;
    else if (S.pending.hideout) h += `<span class="pill bad" data-tip="Sammle die Münzen und finde das Versteck!">${icon('coin')} ${S.pending.coins.length} → ${icon('hideout')}</span>`;
  }
  bar.innerHTML = h;
}

function renderCard() {
  const card = UI.els.card;
  const a = S.animals.find((x) => x.id === UI.selected);
  if (!a || UI.zoomed !== a.sp || UI.menuOpen) { card.innerHTML = ''; card.classList.add('hidden'); return; }
  const def = CONFIG.species[a.sp];
  const food = CONFIG.foods[def.food];
  let dots = '';
  if (isAdult(a)) dots = '⭐';
  else for (let i = 0; i < a.grow; i++) dots += i < a.age ? '●' : '○';
  const sellOk = canSellSpecies(S, a.sp) && !a.preg;
  card.classList.remove('hidden');
  card.innerHTML = `
    ${tile('prev', '', '◀', { tip: 'Vorheriges Tier (Pfeiltaste ←)', cls: 'small' })}
    <div class="card-pic" style="background:${a.color}" data-tip="${esc(animalLabel(a))}">${icon(animalKey(a))}</div>
    <div class="card-info">
      <b>${esc(a.name)}</b>
      <div class="card-status">
        <span data-tip="${a.sex === 'f' ? 'weiblich' : 'männlich'}">${a.sex === 'f' ? '♀' : '♂'}</span>
        <span data-tip="${isAdult(a) ? 'erwachsen' : `wächst noch: ${a.age} von ${a.grow} Tagen`}">${dots}</span>
        <span data-tip="${a.fedToday ? 'satt' : 'hungrig'}">${a.fedToday ? '😋' : '😟'}</span>
        ${a.sick ? '<span data-tip="krank – zu wenig Platz">🤒</span>' : ''}
        ${a.preg ? '<span data-tip="bekommt bald Babys">💗</span>' : ''}
      </div>
    </div>
    ${tile('feed', a.id, icon(food.icon), { tip: a.fedToday ? 'Schon satt' : `Füttern (1 ${food.name}) – Leertaste`, off: a.fedToday, cls: 'small' })}
    ${tile('sellSelected', a.id, icon('coin'), { cost: `+${fmtB(animalPrice(S, a))}`, tip: sellOk ? 'Verkaufen' : a.preg ? 'Mütter werden nicht verkauft' : `Mindestens ${def.minKeep} ${def.plural} behalten`, off: !sellOk, cls: 'small' })}
    ${tile('next', '', '▶', { tip: 'Nächstes Tier (Pfeiltaste →)', cls: 'small' })}
    ${tile('deselect', '', '✖', { tip: 'Schliessen (Esc)', cls: 'small' })}`;
}

function renderMenu() {
  const tray = UI.els.tray;
  UI.els.menuBtn.classList.toggle('open', UI.menuOpen);
  tray.classList.toggle('hidden', !UI.menuOpen);
  if (!UI.menuOpen) { tray.innerHTML = ''; return; }
  const k = UI.zoomed;
  let h = '';
  if (!k) {
    if (S.testMode) h += tile('nextDay', '', '☀️', { tip: 'Nächster Tag (Testmodus)' });
    h += tile('help', '', '❓', { tip: 'So geht das Spiel' });
    h += tile('settings', '', '⚙️', { tip: 'Einstellungen' });
  } else if (CONFIG.species[k]) {
    const def = CONFIG.species[k];
    const food = CONFIG.foods[def.food];
    const sellable = canSellSpecies(S, k);
    if (food.buyable) h += tile('buyFood', k, icon(food.icon), { badge: `+${food.perBuy}`, cost: '1 B', tip: `${food.name} kaufen: +${food.perBuy} für 1 B`, off: S.money < 1 });
    const baby = pickForSale(S, k, false), adult = pickForSale(S, k, true);
    if (baby) h += tile('sellBaby', k, icon(def.babyIcon), { cost: `+${def.babyPrice}`, tip: sellable ? `${def.labels.baby} verkaufen` : `Mindestens ${def.minKeep} ${def.plural} behalten`, off: !sellable, cls: 'sell' });
    if (adult) h += tile('sellAdult', k, icon(def.icon), { cost: `+${fmtB(animalPrice(S, adult))}`, tip: sellable ? 'Erwachsenes Tier verkaufen' : `Mindestens ${def.minKeep} ${def.plural} behalten`, off: !sellable, cls: 'sell' });
    if (k === 'chicken' && S.eggs.length) {
      const p = productPrice(S, 'egg');
      h += tile('sellAllEggs', '', icon('basket'), { badge: `${icon('egg')}${S.eggs.length}`, cost: `+${fmtB(S.eggs.length * p)}`, tip: `Alle Eier verkaufen (${fmtB(p)} B pro Ei)`, cls: 'sell' });
    }
    if (k === 'cow' && S.milk) {
      const p = productPrice(S, 'milk');
      h += tile('sellAllMilk', '', icon('milk'), { badge: `×${S.milk}`, cost: `+${fmtB(S.milk * p)}`, tip: 'Alle Milch verkaufen', cls: 'sell' });
    }
    h += '<span class="tray-sep"></span>' + buildTiles(k);
  } else {
    h += buildTiles(k);
  }
  tray.innerHTML = h || `<span class="pill">🌲</span>`;
}

function buildTiles(area) {
  let h = '';
  for (const [k, b] of Object.entries(CONFIG.buildings)) {
    if (b.area !== area || S.level < b.level) continue;
    const st = buildingStatus(S, k);
    const owned = S.buildings[k] || 0;
    h += tile('build', k, icon(buildingIcon(k)), {
      badge: b.max > 1 ? `${owned}/${b.max}` : owned ? '✅' : '',
      cost: owned >= b.max ? '' : `${b.cost} B`,
      tip: `${b.name}: ${b.tip}${st.can ? '' : ` (${st.why})`}`,
      off: !st.can,
    });
  }
  return h;
}

function onActionClick(e) {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  e.stopPropagation();
  const { action, arg } = b.dataset;
  if (b.classList.contains('off')) {
    playSound('error');
    showTip(b, 1800);
    return;
  }
  switch (action) {
    case 'nextDay': nextDayNow(); return;
    case 'help': showWelcome(); return;
    case 'settings': showSettings(); return;
    case 'prev': cycleAnimal(-1); return;
    case 'next': cycleAnimal(1); return;
    case 'deselect': UI.selected = null; markSelected(); renderCard(); return;
    case 'feed': feedAnimal(Number(arg)); return;
    case 'buyFood': return doAction(() => actBuyFood(S, arg));
    case 'sellBaby': return doAction(() => actSellOne(S, arg, false));
    case 'sellAdult': return doAction(() => actSellOne(S, arg, true));
    case 'sellSelected': UI.selected = null; return doAction(() => actSellAnimal(S, Number(arg)));
    case 'sellAllEggs': return doAction(() => actSellEggs(S, true));
    case 'sellAllMilk': return doAction(() => actSellMilk(S, true));
    case 'build': return doAction(() => actBuild(S, arg));
  }
}

/** Mit Pfeiltasten / ◀ ▶ durch die Tiere der gleichen Sorte blättern. */
function cycleAnimal(dir) {
  const sp = UI.zoomed;
  if (!CONFIG.species[sp]) return;
  const list = animalsOf(S, sp).filter((a) => UI.animalEls.has(a.id));
  if (!list.length) return;
  let i = list.findIndex((a) => a.id === UI.selected);
  i = i < 0 ? 0 : (i + dir + list.length) % list.length;
  selectAnimal(list[i].id, false);
}

function onKey(e) {
  if (!UI.els.modal.classList.contains('hidden')) {
    if (e.key === 'Enter' || e.key === 'Escape') { const b = UI.els.modalBox.querySelector('.modal-buttons button'); if (b) b.click(); }
    return;
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { cycleAnimal(1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { cycleAnimal(-1); e.preventDefault(); }
  else if ((e.key === ' ' || e.key === 'Enter') && UI.selected) { feedAnimal(UI.selected); e.preventDefault(); }
  else if (e.key === 'Escape') {
    if (UI.selected) { UI.selected = null; markSelected(); renderCard(); }
    else if (UI.zoomed) zoomOut();
  }
}

/** Führt eine Aktion aus, speichert und zeichnet neu. */
function doAction(fn) {
  const before = S.money;
  const r = fn();
  if (!r) return;
  if (r.msg) toast(r.msg);
  playSound(r.ok ? r.sound || 'tap' : 'error');
  if (!r.ok) return;
  saveGame(S);
  renderAll();
  if (S.money !== before) bumpMoney();
}

// =============================================================
//  Tooltips: Maus = drüberfahren, Touch = lange drücken
// =============================================================

let tipTimer = null, tipHide = null, tipEl = null, suppressClick = false;

function initTips() {
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest('[data-tip]');
    if (t && t !== tipEl) { clearTimeout(tipTimer); tipTimer = setTimeout(() => showTip(t), 350); }
  });
  document.addEventListener('pointerout', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest('[data-tip]');
    if (t && !t.contains(e.relatedTarget)) { clearTimeout(tipTimer); hideTip(); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const t = e.target.closest('[data-tip]');
    clearTimeout(tipTimer);
    if (!t) return;
    tipTimer = setTimeout(() => { showTip(t, 2500); suppressClick = true; }, 450);
  });
  const cancel = () => clearTimeout(tipTimer);
  document.addEventListener('pointerup', cancel);
  document.addEventListener('pointercancel', cancel);
  document.addEventListener('click', (e) => {
    if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); }
  }, true);
}

function showTip(el, autoHideMs = 0) {
  const text = el.dataset.tip;
  if (!text) return;
  const tip = UI.els.tip;
  tipEl = el;
  tip.textContent = text;
  tip.classList.add('show');
  const r = el.getBoundingClientRect();
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = r.left + r.width / 2 - tw / 2;
  let y = r.top - th - 8;
  if (y < 4) y = r.bottom + 8;
  x = clamp(x, 4, window.innerWidth - tw - 4);
  tip.style.left = x + 'px';
  tip.style.top = y + 'px';
  clearTimeout(tipHide);
  if (autoHideMs) tipHide = setTimeout(hideTip, autoHideMs);
}

function hideTip() {
  tipEl = null;
  UI.els.tip.classList.remove('show');
}

// =============================================================
//  Dialoge
// =============================================================

function showModal(html, buttons = [{ label: '✔️' }]) {
  const box = UI.els.modalBox;
  box.innerHTML = html + '<p class="caption"></p><div class="modal-buttons"></div>';
  const bar = box.querySelector('.modal-buttons');
  for (const b of buttons) {
    const el = document.createElement('button');
    el.className = 'big ' + (b.cls || 'green');
    el.innerHTML = b.label;
    if (b.tip) el.dataset.tip = b.tip;
    el.onclick = () => { hideTip(); closeModal(); b.onClick && b.onClick(); };
    bar.append(el);
  }
  // Antippen einer Info-Kachel zeigt ihren Text unten an (für Touch ohne Hover).
  box.querySelectorAll('.rtile, .rule').forEach((t) => {
    t.addEventListener('click', () => { box.querySelector('.caption').textContent = t.dataset.tip || ''; });
  });
  UI.els.modal.classList.remove('hidden');
}
function closeModal() { UI.els.modal.classList.add('hidden'); }

function showWelcome() {
  const mom = S.animals.find((a) => a.sp === 'gp') || { name: '' };
  const rule = (tip, html) => `<div class="rule" data-tip="${esc(tip)}">${html}</div>`;
  showModal(`<h2 class="center">${icon('gp')}👑 Meerschwein-Imperium</h2>
    <div class="rules">
      ${rule(`Das ist ${mom.name}. Sie bekommt bald Babys!`, `${icon('gp')}💗 → ${icon('gp_baby')}${icon('gp_baby')}${icon('gp_baby')}`)}
      ${rule('Hungrige Tiere zeigen eine Möhre. Tippe sie an, dann fressen sie. Jedes Tier braucht 1 Möhre pro Tag.', `👆${icon('gp')}<sup>${icon('carrot')}</sup> → 😋`)}
      ${rule('Tippe auf die Kiste: 1 B = 5 Möhren.', `👆${icon('crate')} = ${icon('coin')}1 → ${icon('carrot')}×5`)}
      ${rule('Zwei Nächte ohne Futter, dann verhungert ein Tier.', `${icon('gp')}😟😟 → 💀`)}
      ${rule('Zu viele Tiere auf zu wenig Platz werden krank. Kaufe Häuschen oder vergrössere das Gehege.', `${icon('gp')}${icon('gp')}${icon('gp')} > 🏠 → 🤒`)}
      ${rule('Verkaufe Tiere für Batzen. 10 Meerschweinchen musst du behalten.', `${icon('gp')} → ${icon('coin')}`)}
      ${rule('Hast du 10 erwachsene Meerschweinchen, öffnet sich der Hühnerhof!', `🎯 ${icon('gp')}×10 → ${icon('chicken')}`)}
      ${rule('Unten links ist die Werkzeugkiste: Kaufen, Verkaufen, Bauen.', '🧰 → 🔨')}
    </div>
    <p class="hint center">${S.testMode ? '🧪 Neu laden = neuer Tag' : '🌙 Morgen früh geht es weiter'}</p>`,
  [{ label: '▶️', tip: "Los geht's!" }]);
}

function showMorning(reports) {
  playSound(reports.some((r) => r.log.some((e) => e.levelUp)) ? 'levelup' : 'morning');
  let h = '';
  for (const r of reports) {
    h += `<h2 class="center">☀️ ${r.day}</h2><div class="report-grid">`;
    for (const e of r.log) {
      h += `<div class="rtile${e.bad ? ' bad' : ''}${e.big ? ' big' : ''}" data-tip="${esc(e.text)}">
        <div class="ricon">${ico(e.icon)}${e.sub ? `<span class="rsub">${icon(CONFIG.species[e.sub] ? CONFIG.species[e.sub].icon : e.sub)}</span>` : ''}</div>
        <div class="rlabel">${e.label || ''}</div></div>`;
    }
    h += '</div>';
  }
  showModal(h, [{ label: '▶️', tip: "Los geht's!", onClick: afterMorning }]);
}

function afterMorning() {
  if (S.pending.fox) setTimeout(startFoxScene, 300);
}

function showSettings() {
  showModal(`<h2>⚙️</h2>
    <label class="setting"><input type="checkbox" id="set-test" ${S.testMode ? 'checked' : ''}> 🧪 Testmodus (neu laden = neuer Tag)</label>
    <label class="setting"><input type="checkbox" id="set-sound" ${S.sound ? 'checked' : ''}> 🔊 Töne</label>
    <p class="hint">Ohne Testmodus beginnt jeden Morgen um ${CONFIG.dayStartsAtHour} Uhr ein neuer Tag.</p>`,
  [
    { label: '✔️', tip: 'Fertig' },
    { label: '☀️', cls: 'blue', tip: 'Nächster Tag', onClick: nextDayNow },
    { label: '🗑️', cls: 'red', tip: 'Neues Spiel', onClick: confirmReset },
  ]);
  $('#set-test').onchange = (e) => { S.testMode = e.target.checked; S.lastDate = gameDateStr(); saveGame(S); renderMenu(); };
  $('#set-sound').onchange = (e) => { S.sound = e.target.checked; saveGame(S); };
}

function confirmReset() {
  showModal('<h2 class="center">🗑️ ?</h2><p class="center">Alles löschen und neu anfangen?</p>', [
    { label: '❌', cls: 'green', tip: 'Nein' },
    { label: '🗑️', cls: 'red', tip: 'Ja, neu starten', onClick: () => { deleteGame(); location.reload(); } },
  ]);
}

let toastTimer = null;
function toast(msg) {
  const t = UI.els.toast;
  t.innerHTML = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2000);
}

function banner(html) {
  UI.els.banner.innerHTML = html || '';
  UI.els.banner.classList.toggle('show', !!html);
}

// =============================================================
//  Fuchs-Szene
// =============================================================

function startFoxScene() {
  const f = S.pending.fox;
  if (!f || UI.foxRunning) return;
  zoomTo(f.area);
  setTimeout(() => runFox(f), 900);
}

function runFox(f) {
  UI.foxRunning = true;
  playSound('fox');
  banner(`👆 ${icon('fox')} !`);
  const ar = CONFIG.areas[f.area];
  const R = enclosureRadius(S, f.area);
  const size = 60;
  const el = sprite('fox', { size, cls: 'fox' });
  el.append(sprite(animalKey(f.animal), { size: 24, color: f.animal.color, cls: 'fox-loot' }));
  UI.els.fx.append(el);

  // Zickzack-Weg quer durchs Gehege
  const pts = [{ x: ar.x - R - 80, y: ar.y + (Math.random() - 0.5) * R }];
  for (let i = 0; i < 5; i++) {
    const p = randomInside(f.area, 0.85);
    pts.push({ x: ar.x + p.x * R, y: ar.y + p.y * R });
  }
  pts.push({ x: ar.x + R + 80, y: ar.y + (Math.random() - 0.5) * R });
  const t0 = performance.now();
  let done = false;

  const finish = (caught) => {
    if (done) return;
    done = true;
    UI.foxRunning = false;
    banner('');
    S.pending.fox = null;
    if (caught) {
      const a = f.animal;
      Object.assign(a, randomInside(a.sp));
      S.animals.push(a);
      S.foxRestUntil = S.day + CONFIG.fox.restAfterCatch;
      playSound('caught');
      toast(`🎉 ${icon('fox')}❌ → ${icon(animalKey(a))} ${esc(a.name)} ❤️`);
      el.classList.add('caught');
      setTimeout(() => el.remove(), 800);
    } else {
      toast(`😢 ${icon('fox')}💨 ${icon(animalKey(f.animal))}`);
      el.remove();
    }
    saveGame(S);
    renderAll();
  };

  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); finish(true); });

  const step = (now) => {
    if (done) return;
    const t = Math.min(1, (now - t0) / CONFIG.fox.runMs);
    const seg = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(seg));
    const k = seg - i;
    const x = pts[i].x + (pts[i + 1].x - pts[i].x) * k;
    const y = pts[i].y + (pts[i + 1].y - pts[i].y) * k + Math.sin(now / 60) * 4;
    place(el, x, y, size);
    el.classList.toggle('flip', pts[i + 1].x > pts[i].x);
    if (t >= 1) finish(false); else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
