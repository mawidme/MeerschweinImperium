// =============================================================
//  Darstellung: Vogelperspektive, Zoom, Panel, Dialoge, Fuchs-Szene
// =============================================================

const $ = (sel) => document.querySelector(sel);

const UI = {
  zoomed: null,       // Schlüssel des herangezoomten Bereichs, oder null
  selected: null,     // ausgewähltes Tier (id)
  els: {},
  animalEls: new Map(),
  foxRunning: false,
};

function initUI() {
  UI.els = {
    world: $('#world'), content: $('#world-content'), fx: $('#fx-layer'),
    viewport: $('#viewport'), panel: $('#panel'), banner: $('#banner'),
    modal: $('#modal'), modalBox: $('#modal-box'), toast: $('#toast'),
    day: $('#hud-day'), money: $('#hud-money'), level: $('#hud-level'),
  };
  UI.els.world.style.width = CONFIG.world.w + 'px';
  UI.els.world.style.height = CONFIG.world.h + 'px';
  $('#btn-settings').onclick = showSettings;
  UI.els.panel.addEventListener('click', onPanelClick);
  new ResizeObserver(() => applyTransform(true)).observe(UI.els.viewport);
  setInterval(wander, 1800);
}

function renderAll() {
  renderHUD();
  renderWorld();
  renderPanel();
}

function renderHUD() {
  UI.els.day.textContent = `📅 Tag ${S.day}`;
  UI.els.money.innerHTML = `${icon('coin')} ${S.money}`;
  UI.els.level.textContent = `⭐ Level ${S.level}`;
}

function bumpMoney() {
  UI.els.money.classList.remove('bump');
  void UI.els.money.offsetWidth;
  UI.els.money.classList.add('bump');
}

// ---------------- Welt ----------------

function box(cls, r) {
  const el = document.createElement('div');
  el.className = cls;
  Object.assign(el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
  return el;
}

function renderWorld() {
  const c = UI.els.content;
  c.innerHTML = '';
  UI.animalEls.clear();

  // Wege zwischen den Bereichen
  c.append(box('road', { x: 0, y: 470, w: CONFIG.world.w, h: 60 }));
  c.append(box('road', { x: 505, y: 0, w: 60, h: CONFIG.world.h }));
  c.append(box('road', { x: 1035, y: 0, w: 60, h: CONFIG.world.h }));

  for (const key of Object.keys(CONFIG.areas)) c.append(renderArea(key));

  const house = sprite('house', { size: 90, cls: 'house' });
  house.style.left = CONFIG.house.x - 45 + 'px';
  house.style.top = CONFIG.house.y - 45 + 'px';
  c.append(house);

  // Münzspur der Diebe
  for (const coin of S.pending.coins) {
    const el = sprite('coin', { size: 40, cls: 'coin' });
    el.style.left = coin.x - 20 + 'px';
    el.style.top = coin.y - 20 + 'px';
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); doAction(() => actCollectCoin(S, coin.id)); });
    c.append(el);
  }
}

function renderArea(key) {
  const ar = CONFIG.areas[key];
  const locked = S.level < ar.level;
  const el = box(`area area-${key}${locked ? ' locked' : ''}${UI.zoomed === key ? ' active' : ''}`, ar);
  el.dataset.area = key;
  el.innerHTML = `<div class="area-label">${ar.icon} ${ar.name}</div>`;

  if (locked) {
    el.insertAdjacentHTML('beforeend', `<div class="lock">🔒<small>ab Level ${ar.level}</small></div>`);
    el.onclick = () => { toast(`🔒 ${ar.name}: ab Level ${ar.level}`); playSound('error'); };
    return el;
  }

  el.onclick = () => {
    if (UI.zoomed !== key) { playSound('tap'); zoomTo(key); }
    else if (UI.selected) { UI.selected = null; markSelected(); renderPanel(); }
  };

  // Gebaute Dinge in diesem Bereich
  const built = Object.keys(CONFIG.buildings).filter((b) => CONFIG.buildings[b].area === key && S.buildings[b]);
  built.forEach((b, i) => {
    const big = key === 'village';
    const sz = big ? 84 : 44;
    const sp = sprite(b, { size: sz, cls: 'building' });
    if (big) { sp.style.left = 30 + (i % 4) * 105 + 'px'; sp.style.top = 90 + Math.floor(i / 4) * 120 + 'px'; }
    else { sp.style.right = 14 + i * 50 + 'px'; sp.style.top = 12 + 'px'; }
    sp.title = CONFIG.buildings[b].name;
    el.append(sp);
  });

  if (CONFIG.species[key]) renderAnimalArea(el, key, ar);
  if (key === 'forest') renderForest(el, ar);
  if (key === 'village' && !built.length) {
    el.insertAdjacentHTML('beforeend', '<div class="area-hint">Hier kannst du bauen 🔨</div>');
  }
  return el;
}

function renderAnimalArea(el, sp, ar) {
  const def = CONFIG.species[sp];
  // Futterplatz
  const fs = foodStats(S, sp);
  const trough = document.createElement('div');
  trough.className = 'trough';
  trough.innerHTML = `<span>${icon(CONFIG.foods[def.food].icon)} ${fs.fresh}</span>` +
    (fs.stale ? `<span class="stale">${icon('stale')} ${fs.stale}</span>` : '');
  el.append(trough);

  if (sp === 'chicken') {
    for (const egg of S.eggs.slice(0, 60)) {
      const e = sprite('egg', { size: 18, cls: 'egg' });
      e.style.left = egg.x * ar.w + 'px';
      e.style.top = egg.y * ar.h + 'px';
      el.append(e);
    }
  }
  if (sp === 'cow' && S.milk) {
    const m = document.createElement('div');
    m.className = 'trough milk';
    m.innerHTML = `${icon('milk')} ${S.milk}`;
    el.append(m);
  }

  const list = animalsOf(S, sp);
  for (const a of list.slice(0, 120)) el.append(animalEl(a, ar));
  if (list.length > 120) el.insertAdjacentHTML('beforeend', `<div class="area-hint">+${list.length - 120} weitere</div>`);
}

function animalSize(a) {
  const def = CONFIG.species[a.sp];
  const scale = isAdult(a) ? 1 : def.babyScale + (1 - def.babyScale) * (a.age / CONFIG.growDays);
  return def.sizePx * scale;
}

function animalKey(a) {
  const def = CONFIG.species[a.sp];
  if (!isAdult(a)) return def.babyIcon;
  return a.sex === 'm' && def.maleIcon ? def.maleIcon : def.icon;
}

function animalEl(a, ar) {
  const size = animalSize(a);
  const el = sprite(animalKey(a), { size, color: a.color, cls: 'animal' });
  if (a.unfed > 0) el.classList.add('hungry');
  else if (a.preg) el.classList.add('pregnant');
  if (UI.selected === a.id) el.classList.add('selected');
  el.dataset.id = a.id;
  positionAnimal(el, a, ar);
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (UI.zoomed !== a.sp) { zoomTo(a.sp); return; }
    playSound('tap');
    UI.selected = a.id;
    markSelected();
    renderPanel();
  });
  UI.animalEls.set(a.id, el);
  return el;
}

function positionAnimal(el, a, ar = CONFIG.areas[a.sp]) {
  const size = parseFloat(el.style.width);
  el.style.left = a.x * ar.w - size / 2 + 'px';
  el.style.top = a.y * ar.h - size / 2 + 'px';
}

function markSelected() {
  for (const [id, el] of UI.animalEls) el.classList.toggle('selected', id === UI.selected);
}

/** Tiere laufen ein bisschen herum. */
function wander() {
  if (document.hidden || !S) return;
  for (const a of S.animals) {
    if (Math.random() > 0.25) continue;
    const el = UI.animalEls.get(a.id);
    if (!el) continue;
    const dx = (Math.random() - 0.5) * 0.2;
    a.x = clamp(a.x + dx, 0.08, 0.92);
    a.y = clamp(a.y + (Math.random() - 0.5) * 0.2, 0.32, 0.92);
    el.classList.toggle('flip', dx > 0);
    positionAnimal(el, a);
  }
}

function renderForest(el, ar) {
  const trees = [[0.1, 0.4], [0.3, 0.3], [0.5, 0.45], [0.2, 0.75], [0.45, 0.8], [0.85, 0.35], [0.9, 0.85], [0.6, 0.2]];
  for (const [x, y] of trees) {
    const t = sprite('tree', { size: 70, cls: 'tree' });
    t.style.left = x * ar.w - 35 + 'px';
    t.style.top = y * ar.h - 35 + 'px';
    el.append(t);
  }
  if (S.pending.hideout) {
    const h = sprite('hideout', { size: 90, cls: 'hideout' + (S.pending.coins.length ? ' hidden-ish' : ' found') });
    h.style.left = ar.w * 0.72 - 45 + 'px';
    h.style.top = ar.h * 0.62 - 45 + 'px';
    h.addEventListener('click', (e) => {
      e.stopPropagation();
      if (UI.zoomed !== 'forest') { zoomTo('forest'); return; }
      doAction(() => actSearchHideout(S));
    });
    el.append(h);
  }
}

// ---------------- Zoom ----------------

function zoomTo(key) {
  UI.zoomed = key;
  UI.selected = null;
  document.querySelectorAll('.area').forEach((a) => a.classList.toggle('active', a.dataset.area === key));
  renderPanel();
  applyTransform(true);
}

function zoomOut() {
  UI.zoomed = null;
  UI.selected = null;
  document.querySelectorAll('.area').forEach((a) => a.classList.remove('active'));
  markSelected();
  renderPanel();
  applyTransform(true);
}

function applyTransform(animate = true) {
  const vp = UI.els.viewport.getBoundingClientRect();
  if (!vp.width || !vp.height) return;
  let r = { x: 0, y: 0, w: CONFIG.world.w, h: CONFIG.world.h };
  if (UI.zoomed) { const a = CONFIG.areas[UI.zoomed]; r = { x: a.x - 12, y: a.y - 12, w: a.w + 24, h: a.h + 24 }; }
  const s = Math.min(vp.width / r.w, vp.height / r.h);
  const tx = (vp.width - r.w * s) / 2 - r.x * s;
  const ty = (vp.height - r.h * s) / 2 - r.y * s;
  UI.els.world.style.transition = animate ? 'transform .6s ease' : 'none';
  UI.els.world.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
}

// ---------------- Panel (unten) ----------------

function btn(action, arg, label, { disabled = false, cls = '' } = {}) {
  return `<button class="big ${cls}" data-action="${action}" data-arg="${arg ?? ''}" ${disabled ? 'disabled' : ''}>${label}</button>`;
}
const chip = (html, cls = '') => `<span class="chip ${cls}">${html}</span>`;

function renderPanel() {
  const p = UI.els.panel;
  const k = UI.zoomed;
  if (!k) p.innerHTML = overviewPanel();
  else if (CONFIG.species[k]) p.innerHTML = speciesPanel(k);
  else if (k === 'village') p.innerHTML = villagePanel();
  else if (k === 'forest') p.innerHTML = forestPanel();
}

function panelHead(key) {
  const ar = CONFIG.areas[key];
  return `<div class="panel-head">${btn('back', '', '⬅️ Übersicht', { cls: 'blue small' })}<h2>${ar.icon} ${ar.name}</h2></div>`;
}

function overviewPanel() {
  const lv = CONFIG.levels[S.level];
  let h = '<div class="panel-head"><h2>🗺️ Dein Bauernhof</h2></div>';
  if (lv.goal) {
    const def = CONFIG.species[lv.goal.sp];
    const n = S.animals.filter((a) => a.sp === lv.goal.sp && isAdult(a)).length;
    const pct = Math.min(100, Math.round((100 * n) / lv.goal.adults));
    h += `<p class="goal">🎯 Ziel: ${lv.goal.adults} erwachsene ${def.plural} (${n}/${lv.goal.adults}), dann öffnet sich der ${lv.next}.</p>
      <div class="progress"><div style="width:${pct}%"></div></div>`;
  } else {
    h += '<p class="goal">🏆 Alle Tiere sind da! Baue dein Imperium im Dorf weiter aus.</p>';
  }
  h += '<p class="hint">👆 Tippe auf einen Bereich, um hineinzuzoomen.</p>';
  if (S.pending.coins.length) h += '<p class="warn">🪙 Diebe haben Münzen verloren. Tippe sie an und folge der Spur in den Wald!</p>';
  h += S.testMode
    ? `<p class="hint">🧪 Testmodus: Neu laden = neuer Tag. ${btn('nextDay', '', '☀️ Nächster Tag', { cls: 'small' })}</p>`
    : '<p class="hint">🌙 Morgen früh schaust du wieder rein. Dann ist ein neuer Tag!</p>';
  return h;
}

function speciesPanel(sp) {
  const def = CONFIG.species[sp];
  const food = CONFIG.foods[def.food];
  const list = animalsOf(S, sp);
  const adults = list.filter(isAdult).length;
  const babies = list.length - adults;
  const hungry = list.filter((a) => a.unfed > 0).length;
  const fs = foodStats(S, sp);
  const extraStale = def.eatsStale ? staleTotal(S) - fs.stale : 0;
  const usable = fs.fresh + (def.eatsStale ? fs.stale + extraStale : 0);
  const sellable = canSellSpecies(S, sp);

  let h = panelHead(sp);
  h += '<div class="chips">' +
    chip(`${icon(def.icon)} ${adults} erwachsen`) +
    (babies ? chip(`🍼 ${babies} ${def.labels.baby}${babies === 1 ? '' : 's'}`) : '') +
    (hungry ? chip(`😟 ${hungry} hungrig`, 'bad') : '') +
    chip(`${icon(food.icon)} ${fs.fresh} frisch`) +
    (fs.stale ? chip(`${icon('stale')} ${fs.stale} gammelig`, 'bad') : '') +
    (def.eatsStale && extraStale ? chip(`${icon('stale')} ${extraStale} Reste von den anderen`) : '') +
    chip(`🍽️ braucht ${list.length} pro Nacht`) +
    '</div>';
  if (list.length && usable < list.length) {
    h += `<p class="warn">⚠️ Das Futter reicht heute Nacht nicht! Es fehlen ${list.length - usable} Portionen.</p>`;
  }
  if (def.eatsStale) h += '<p class="hint">🐖 Schweine fressen auch gammeliges Futter von den anderen Tieren.</p>';

  h += '<div class="actions">';
  h += btn('buyFood', sp, `${icon(food.icon)} +${food.perBuy} ${food.name} kaufen (1 ${icon('coin')})`, { disabled: S.money < 1, cls: 'green' });
  if (babies) h += btn('sellBaby', sp, `🍼 ${def.labels.baby} verkaufen (+${def.babyPrice} ${icon('coin')})`, { disabled: !sellable || !pickForSale(S, sp, false) });
  if (adults) h += btn('sellAdult', sp, `${icon(def.icon)} Erwachsenes verkaufen (+${S.prices[sp] + (sp === 'pig' && S.buildings.mudbath ? 1 : 0)} ${icon('coin')})`, { disabled: !sellable || !pickForSale(S, sp, true) });
  if (sp === 'chicken') {
    const p = productPrice(S, 'egg');
    h += btn('sellEgg', '', `${icon('egg')} 1 Ei verkaufen (+${p})`, { disabled: !S.eggs.length });
    h += btn('sellAllEggs', '', `${icon('egg')} Alle ${S.eggs.length} Eier verkaufen (+${S.eggs.length * p})`, { disabled: !S.eggs.length });
  }
  if (sp === 'cow') {
    const p = productPrice(S, 'milk');
    h += btn('sellMilk', '', `${icon('milk')} 1 Milch verkaufen (+${p})`, { disabled: !S.milk });
    h += btn('sellAllMilk', '', `${icon('milk')} Alle ${S.milk} verkaufen (+${S.milk * p})`, { disabled: !S.milk });
  }
  h += '</div>';
  if (list.length && !sellable) h += `<p class="hint">ℹ️ Du musst mindestens ${def.minKeep} ${def.plural} behalten.</p>`;
  if (sp === 'chicken' && S.eggs.length) h += '<p class="hint">🥚 Eier, die du nicht verkaufst, schlüpfen morgen (wenn ein Hahn da ist).</p>';

  h += selectedCard();
  h += buildingsSection(sp);
  return h;
}

function selectedCard() {
  const a = S.animals.find((x) => x.id === UI.selected);
  if (!a) return '<p class="hint">👆 Tippe ein Tier an, um es dir genauer anzuschauen.</p>';
  const state = a.unfed > 0 ? `😟 hungrig (${a.unfed} Nacht ohne Futter)` : '😊 satt';
  const preg = a.preg ? '<br>💗 bekommt bald Babys' : '';
  const age = isAdult(a) ? `${a.age} Tage alt` : `${a.age} ${a.age === 1 ? 'Tag' : 'Tage'} alt, wächst noch`;
  return `<div class="card">
    <div class="card-icon" style="background:${a.color}">${icon(animalKey(a))}</div>
    <div><b>${a.name}</b>, ${animalLabel(a)}<br>${age}<br>${state}${preg}</div>
    <div class="card-actions">
      ${btn('sellSelected', a.id, `Verkaufen (+${animalPrice(S, a)} ${icon('coin')})`, { disabled: !canSellSpecies(S, a.sp) || !!a.preg, cls: 'red small' })}
      ${btn('deselect', '', '✖️', { cls: 'small' })}
    </div></div>`;
}

function buildingsSection(area) {
  const keys = Object.keys(CONFIG.buildings).filter((k) => CONFIG.buildings[k].area === area);
  if (!keys.length) return '';
  let h = '<h3>🔨 Bauen & Kaufen</h3><div class="build-list">';
  for (const k of keys) {
    const b = CONFIG.buildings[k];
    const st = buildingStatus(S, k);
    const owned = S.buildings[k] || 0;
    h += `<div class="build ${st.can ? '' : 'off'}">
      ${btn('build', k, `${icon(k)} ${b.name} (${b.cost} ${icon('coin')})`, { disabled: !st.can, cls: 'small' })}
      <span class="desc">${b.desc}${owned && b.max > 1 ? ` (hast du ${owned}×)` : ''}${st.why ? ` <i>${st.why}</i>` : ''}</span>
    </div>`;
  }
  return h + '</div>';
}

function villagePanel() {
  let h = panelHead('village');
  const arrow = (k) => (S.prices[k] > S.prevPrices[k] ? '⬆️' : S.prices[k] < S.prevPrices[k] ? '⬇️' : '➡️');
  h += '<h3>📈 Marktpreise heute</h3><div class="chips">';
  for (const [k, sp] of Object.entries(CONFIG.species)) {
    if (S.level >= CONFIG.areas[k].level) h += chip(`${icon(sp.icon)} ${S.prices[k]} ${arrow(k)}`);
  }
  if (S.level >= 2) h += chip(`${icon('egg')} ${productPrice(S, 'egg')} ${arrow('egg')}`);
  if (S.level >= 3) h += chip(`${icon('milk')} ${productPrice(S, 'milk')} ${arrow('milk')}`);
  h += '</div><p class="hint">Preise für erwachsene Tiere ändern sich jeden Tag. Babys bringen immer 1 Batzen. Futter kostet immer 1 Batzen, Häuser 2.</p>';
  if (S.level >= 3) h += `<div class="chips">${chip(`⭐ Beliebtheit ${popularity(S)}`)}${chip(`${icon('coin')} ${dailyIncome(S)} pro Tag`)}</div>`;
  if (S.thievesJailed) h += '<p class="hint">👮 Die Räuber sitzen im Gefängnis. Dein Geld ist sicher!</p>';
  h += buildingsSection('village');
  return h;
}

function forestPanel() {
  let h = panelHead('forest');
  if (S.thievesJailed) h += '<p>👮 Die Räuber sitzen im Gefängnis. Im Wald ist es jetzt ruhig.</p>';
  else if (S.pending.hideout) {
    h += S.pending.coins.length
      ? `<p class="warn">🪙 Es liegen noch ${S.pending.coins.length} Münzen auf der Spur. Sammle sie ein (Übersicht)!</p>`
      : '<p class="warn">⛺ Die Spur endet hier! Tippe auf das Versteck der Räuber!</p>';
  } else h += '<p>🌲 Ein dunkler Wald. Manchmal verstecken sich hier Räuber …</p>';
  return h;
}

function onPanelClick(e) {
  const b = e.target.closest('[data-action]');
  if (!b || b.disabled) return;
  const { action, arg } = b.dataset;
  switch (action) {
    case 'back': playSound('tap'); zoomOut(); return;
    case 'deselect': UI.selected = null; markSelected(); renderPanel(); return;
    case 'nextDay': nextDayNow(); return;
    case 'buyFood': return doAction(() => actBuyFood(S, arg));
    case 'sellBaby': return doAction(() => actSellOne(S, arg, false));
    case 'sellAdult': return doAction(() => actSellOne(S, arg, true));
    case 'sellSelected': UI.selected = null; return doAction(() => actSellAnimal(S, Number(arg)));
    case 'sellEgg': return doAction(() => actSellEggs(S, false));
    case 'sellAllEggs': return doAction(() => actSellEggs(S, true));
    case 'sellMilk': return doAction(() => actSellMilk(S, false));
    case 'sellAllMilk': return doAction(() => actSellMilk(S, true));
    case 'build': return doAction(() => actBuild(S, arg));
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

// ---------------- Dialoge ----------------

function showModal(html, buttons = [{ label: 'OK' }]) {
  const box = UI.els.modalBox;
  box.innerHTML = html + '<div class="modal-buttons"></div>';
  const bar = box.querySelector('.modal-buttons');
  for (const b of buttons) {
    const el = document.createElement('button');
    el.className = 'big ' + (b.cls || 'green');
    el.textContent = b.label;
    el.onclick = () => { closeModal(); b.onClick && b.onClick(); };
    bar.append(el);
  }
  UI.els.modal.classList.remove('hidden');
}
function closeModal() { UI.els.modal.classList.add('hidden'); }

function showWelcome() {
  const mom = S.animals[0];
  showModal(`<h2>🐹 Willkommen im Meerschwein-Imperium!</h2>
    <p>Das ist <b>${mom.name}</b>. Sie bekommt bald Babys!</p>
    <p>🥕 Du hast 10 Möhren. Jedes Tier frisst jede Nacht eine.</p>
    <p>🪙 Reicht das Futter nicht, kannst du Tiere verkaufen und neues Futter kaufen. 10 Meerschweinchen musst du aber behalten.</p>
    <p>🎯 Wenn du 10 erwachsene Meerschweinchen hast, öffnet sich der Hühnerhof!</p>
    <p class="hint">${S.testMode ? '🧪 Testmodus: Jedes Mal, wenn du die Seite neu lädst, beginnt ein neuer Tag.' : '🌙 Schau morgen früh wieder rein!'}</p>`,
  [{ label: "Los geht's!" }]);
}

function showMorning(reports) {
  playSound('morning');
  let h = '<h2>☀️ Guten Morgen!</h2>';
  for (const r of reports) {
    h += `<h3>Tag ${r.day}</h3><ul class="report">`;
    for (const e of r.log) h += `<li class="${e.big ? 'big' : ''}"><span>${e.icon}</span> ${e.text}</li>`;
    h += '</ul>';
  }
  showModal(h, [{ label: "Los geht's!", onClick: afterMorning }]);
}

function afterMorning() {
  if (S.pending.fox) setTimeout(startFoxScene, 300);
}

function showSettings() {
  showModal(`<h2>⚙️ Einstellungen</h2>
    <label class="setting"><input type="checkbox" id="set-test" ${S.testMode ? 'checked' : ''}> 🧪 Testmodus (Neu laden = neuer Tag)</label>
    <label class="setting"><input type="checkbox" id="set-sound" ${S.sound ? 'checked' : ''}> 🔊 Töne</label>
    <p class="hint">Ohne Testmodus beginnt jeden Morgen um ${CONFIG.dayStartsAtHour} Uhr ein neuer Tag.</p>`,
  [
    { label: '✔️ Fertig' },
    { label: '☀️ Nächster Tag', cls: 'blue', onClick: nextDayNow },
    { label: '🗑️ Neues Spiel', cls: 'red', onClick: confirmReset },
  ]);
  $('#set-test').onchange = (e) => { S.testMode = e.target.checked; S.lastDate = gameDateStr(); saveGame(S); renderPanel(); };
  $('#set-sound').onchange = (e) => { S.sound = e.target.checked; saveGame(S); };
}

function confirmReset() {
  showModal('<h2>🗑️ Wirklich neu anfangen?</h2><p>Alle Tiere und Batzen sind dann weg.</p>', [
    { label: 'Nein', cls: 'green' },
    { label: 'Ja, neu starten', cls: 'red', onClick: () => { deleteGame(); location.reload(); } },
  ]);
}

let toastTimer = null;
function toast(msg) {
  const t = UI.els.toast;
  t.innerHTML = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

function banner(text) {
  UI.els.banner.textContent = text || '';
  UI.els.banner.classList.toggle('show', !!text);
}

// ---------------- Fuchs-Szene ----------------

function startFoxScene() {
  const f = S.pending.fox;
  if (!f || UI.foxRunning) return;
  zoomTo(f.area);
  setTimeout(() => runFox(f), 900);
}

function runFox(f) {
  UI.foxRunning = true;
  playSound('fox');
  banner('🦊 Schnell! Tippe auf den Fuchs!');
  const ar = CONFIG.areas[f.area];
  const size = 60;
  const el = sprite('fox', { size, cls: 'fox' });
  const loot = sprite(animalKey(f.animal), { size: 24, color: f.animal.color, cls: 'fox-loot' });
  el.append(loot);
  UI.els.fx.append(el);

  // Zickzack-Weg quer durch den Bereich
  const pts = [{ x: ar.x - 60, y: ar.y + ar.h * (0.3 + Math.random() * 0.5) }];
  for (let i = 0; i < 5; i++) pts.push({ x: ar.x + ar.w * (0.1 + Math.random() * 0.8), y: ar.y + ar.h * (0.25 + Math.random() * 0.7) });
  pts.push({ x: ar.x + ar.w + 60, y: ar.y + ar.h * Math.random() });
  const dur = CONFIG.fox.runMs;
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
      Object.assign(a, randomPos());
      S.animals.push(a);
      S.foxRestUntil = S.day + CONFIG.fox.restAfterCatch;
      playSound('caught');
      toast(`🎉 Erwischt! ${a.name} ist wieder da, und der Fuchs traut sich eine Weile nicht mehr her.`);
      el.classList.add('caught');
      setTimeout(() => el.remove(), 800);
    } else {
      toast(`😢 Der Fuchs ist mit ${f.animal.name} entwischt …`);
      el.remove();
    }
    saveGame(S);
    renderAll();
  };

  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); finish(true); });

  const step = (now) => {
    if (done) return;
    const t = Math.min(1, (now - t0) / dur);
    const seg = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(seg));
    const k = seg - i;
    const x = pts[i].x + (pts[i + 1].x - pts[i].x) * k;
    const y = pts[i].y + (pts[i + 1].y - pts[i].y) * k + Math.sin(now / 60) * 4;
    el.style.left = x - size / 2 + 'px';
    el.style.top = y - size / 2 + 'px';
    el.classList.toggle('flip', pts[i + 1].x > pts[i].x);
    if (t >= 1) finish(false); else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
