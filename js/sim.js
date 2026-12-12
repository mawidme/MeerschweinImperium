// =============================================================
//  Simulation: Level-Start, Tageswechsel (Nacht + Morgen), Aktionen
// =============================================================

function startLevel(s, lvl) {
  const st = CONFIG.levels[lvl].start;
  if (lvl === 1) {
    const mom = makeAnimal(s, 'gp', { adult: true, sex: 'f' });
    mom.name = 'Mama ' + mom.name;
    mom.preg = { due: s.day + 1, count: rand(...st.babies) };
    s.animals.push(mom);
    addFood(s, 'gp', st.carrots);
    s.money += st.money || 0;
  }
  if (lvl === 2) {
    s.animals.push(makeAnimal(s, 'chicken', { adult: true, sex: 'm' }));
    s.animals.push(makeAnimal(s, 'chicken', { adult: true, sex: 'f' }));
    addFood(s, 'chicken', st.grain);
    const n = rand(...st.eggs);
    for (let i = 0; i < n; i++) s.eggs.push(makeEgg(s, s.day + 1));
  }
  if (lvl === 3) {
    const cow = makeAnimal(s, 'cow', { adult: true, sex: 'f' });
    cow.preg = { from: s.day + 1, remaining: st.calves };
    s.animals.push(cow);
    addFood(s, 'cow', st.hay);
  }
  if (lvl === 4) {
    const sow = makeAnimal(s, 'pig', { adult: true, sex: 'f' });
    sow.preg = { due: s.day + 2, count: rand(...st.piglets) };
    s.animals.push(sow);
    addFood(s, 'pig', st.pigfeed);
  }
}

function makeEgg(s, hatchDay) {
  return { id: s.nextId++, hatch: hatchDay, ...randomInside('chicken', 0.7) };
}

/**
 * Eine Nacht + ein Morgen. Gibt einen Bericht zurück:
 * { day, log: [{ icon, label, text, sub, big }] }
 *   icon  = Bild-Schlüssel oder Emoji, label = kurze Zahl (z.B. "×3"),
 *   text  = Erklärung (Tooltip), sub = kleines Zusatzbild
 */
function advanceDay(s) {
  const log = [];
  const L = (icon, label, text, opts = {}) => log.push({ icon, label, text, ...opts });
  s.day++;
  const d = s.day;
  s.pending.fox = null; // nicht erwischter Fuchs von gestern ist weg

  // ================= NACHT =================

  // Futterautomaten füttern die Vergessenen
  let autoFed = 0;
  for (const a of s.animals) {
    if (a.fedToday || !s.buildings['feeder_' + a.sp]) continue;
    if (takeFood(s, a)) { a.fedToday = true; autoFed++; }
  }
  if (autoFed) L('feeder', `×${autoFed}`, `Der Futterautomat hat ${autoFed} Tiere gefüttert.`);

  // Hunger
  const hungry = {};
  const dead = [];
  for (const a of s.animals) {
    a.fedLast = a.fedToday;
    if (a.fedToday) { a.unfed = 0; continue; }
    a.unfed++;
    if (a.unfed >= CONFIG.starveAfterDays) dead.push(a);
    else hungry[a.sp] = (hungry[a.sp] || 0) + 1;
  }
  for (const [sp, n] of Object.entries(hungry)) {
    L(CONFIG.species[sp].icon, `😟×${n}`, `${n} ${CONFIG.species[sp].plural} wurden nicht gefüttert. Noch eine Nacht ohne Futter, und sie verhungern!`, { bad: true });
  }
  if (dead.length) {
    L('💀', `×${dead.length}`, `${dead.length} Tiere sind verhungert (${dead.slice(0, 3).map((a) => a.name).join(', ')}${dead.length > 3 ? ' …' : ''}).`, { bad: true });
  }

  // Zu wenig Platz -> krank
  const sickDead = [];
  let newSick = 0, healed = 0;
  for (const sp of Object.keys(CONFIG.species)) {
    const crowded = spaceUsed(s, sp) > capacity(s, sp);
    for (const a of animalsOf(s, sp)) {
      if (dead.includes(a)) continue;
      if (!crowded) { if (a.sick) { a.sick = 0; healed++; } continue; }
      if (a.sick) { a.sick++; if (a.sick > CONFIG.sickness.dieAfterNights) sickDead.push(a); }
      else if (chance(CONFIG.sickness.chancePerNight)) { a.sick = 1; newSick++; }
    }
  }
  if (newSick) L('🤒', `×${newSick}`, `Zu eng! ${newSick} Tiere sind krank geworden. Vergrössere das Gehege oder verkaufe Tiere.`, { bad: true });
  if (sickDead.length) L('💀', `🤒×${sickDead.length}`, `${sickDead.length} kranke Tiere sind gestorben, weil es zu eng war.`, { bad: true });
  if (healed) L('💚', `×${healed}`, `${healed} Tiere sind wieder gesund, weil sie genug Platz haben.`);
  s.animals = s.animals.filter((a) => !dead.includes(a) && !sickDead.includes(a));

  // Vorrat verrottet
  for (const sp of Object.keys(s.stock)) {
    s.stock[sp] = s.stock[sp].filter((e) => e.n > 0 && d - e.day <= CONFIG.rotAwayDays);
  }

  // Fuchs
  const fx = CONFIG.fox;
  const prey = s.animals.filter((a) => fx.targets.includes(a.sp) && !a.preg);
  const foxP = fx.chance * Math.pow(fx.fenceFactor, bLevel(s, 'fence'));
  if (d >= fx.fromDay && d >= s.foxRestUntil && prey.length && chance(foxP)) {
    const victim = pick(prey);
    s.animals = s.animals.filter((a) => a !== victim);
    s.pending.fox = { animal: victim, area: victim.sp };
    L('fox', '', `Der Fuchs hat ${victim.name} geschnappt! Tippe schnell auf den Fuchs!`, { sub: victim.sp, bad: true, big: true });
  }

  // Diebe
  const th = CONFIG.thieves;
  if (d >= th.fromDay && !s.thievesJailed && s.money >= th.minMoney && chance(th.chance)) {
    const stolen = Math.min(th.maxSteal, Math.floor(s.money * th.stealFraction));
    s.money -= stolen;
    const nCoins = Math.min(th.maxCoins, Math.max(1, stolen - 1));
    s.pending.coins.push(...makeCoinTrail(s, nCoins));
    s.pending.hideout = { loot: (s.pending.hideout ? s.pending.hideout.loot : 0) + (stolen - nCoins) };
    L('robber', `−${fmtB(stolen)} B`, `Diebe haben ${fmtB(stolen)} B geklaut! Folge der Münzspur bis zum Versteck im Wald!`, { bad: true, big: true });
  }

  // ================= MORGEN =================

  // Wachsen
  const grown = {};
  for (const a of s.animals) {
    a.fedToday = false;
    a.age++;
    if (a.age === a.grow) grown[a.sp] = (grown[a.sp] || 0) + 1;
  }
  for (const [sp, n] of Object.entries(grown)) {
    L(CONFIG.species[sp].icon, `⬆️×${n}`, `${n} ${CONFIG.species[sp].plural} sind jetzt erwachsen.`);
  }

  // Geburten (Start-Mütter)
  for (const mom of [...s.animals]) {
    if (!mom.preg) continue;
    const def = CONFIG.species[mom.sp];
    if (mom.preg.due !== undefined && d >= mom.preg.due) {
      const n = birth(s, mom.sp, mom.preg.count);
      mom.preg = null;
      const extra = mom.sp === 'gp' ? ' Winzig, nur etwa 5 mm gross, in ganz verschiedenen Fellfarben.' : '';
      L(def.babyIcon, `×${n}`, `${mom.name} hat ${n} ${def.labels.baby}s bekommen!${extra}`, { big: true });
    } else if (mom.preg.from !== undefined && d >= mom.preg.from) {
      if (mom.fedLast) {
        birth(s, mom.sp, 1);
        mom.preg.remaining--;
        L(def.babyIcon, '×1', `${mom.name} hat ein ${def.labels.baby} bekommen!${mom.preg.remaining ? ` Noch ${mom.preg.remaining} kommen.` : ''}`, { big: true });
        if (mom.preg.remaining <= 0) mom.preg = null;
      } else {
        L(def.babyIcon, '❌', `${mom.name} hatte zu wenig Futter. Heute gab es kein ${def.labels.baby}.`, { bad: true });
      }
    }
  }

  // Meerschweinchen vermehren sich jeden 2. Tag
  for (const [sp, def] of Object.entries(CONFIG.species)) {
    if (!def.breed || d % def.breed.everyDays !== 0) continue;
    const list = animalsOf(s, sp);
    if (!list.some((a) => a.sex === 'm' && isAdult(a) && !a.sick)) continue;
    // Nur so viele Babys, wie Platz im Gehege ist (ein Baby braucht halb so viel Platz).
    let room = Math.floor((capacity(s, sp) - spaceUsed(s, sp)) * 2);
    let born = 0;
    for (const f of list) {
      if (room <= 0) break;
      if (f.sex !== 'f' || !isAdult(f) || f.sick || f.preg || !f.fedLast) continue;
      const n = birth(s, sp, Math.min(room, rand(...def.breed.litter)));
      born += n;
      room -= n;
    }
    if (born) L(def.babyIcon, `×${born}`, `${born} ${def.plural}-Babys sind geboren!`, { big: true });
    else if (room <= 0) L(def.babyIcon, '🏠❌', `Kein Platz für Babys! Vergrössere das Gehege oder verkaufe Tiere.`);
  }

  // Eier schlüpfen (nur mit Hahn)
  const hasRooster = s.animals.some((a) => a.sp === 'chicken' && a.sex === 'm' && isAdult(a));
  let hatched = 0;
  s.eggs = s.eggs.filter((egg) => {
    if (egg.hatch === null || egg.hatch > d) return true;
    if (!hasRooster || animalsOf(s, 'chicken').length >= CONFIG.maxAnimalsPerSpecies) { egg.hatch = null; return true; }
    s.animals.push(makeAnimal(s, 'chicken'));
    hatched++;
    return false;
  });
  if (hatched) L('chick', `×${hatched}`, `${hatched} Küken sind geschlüpft!`, { big: true });

  // Eier legen
  let laid = 0;
  for (const hen of s.animals) {
    if (hen.sp !== 'chicken' || hen.sex !== 'f' || !isAdult(hen) || !hen.fedLast || hen.sick) continue;
    const n = rand(...CONFIG.eggsPerHen);
    for (let i = 0; i < n; i++) s.eggs.push(makeEgg(s, d + 1));
    laid += n;
  }
  if (laid) L('egg', `×${laid}`, `Die Hennen haben ${laid} Eier gelegt. In Schachteln verkaufen oder morgen schlüpfen lassen.`);

  // Milch
  let milk = 0;
  for (const cow of s.animals) {
    if (cow.sp === 'cow' && cow.sex === 'f' && isAdult(cow) && cow.fedLast && !cow.sick) milk += 1 + bLevel(s, 'milker');
  }
  if (milk) { s.milk += milk; L('milk', `×${milk}`, `Die Kühe haben ${milk} Kannen Milch gegeben.`); }

  // Felder & Beete
  for (const [k, b] of Object.entries(CONFIG.buildings)) {
    if (!b.yields || !s.buildings[k]) continue;
    const n = b.yields.n * s.buildings[k];
    const target = Object.keys(CONFIG.species).find((sp) => CONFIG.species[sp].food === b.yields.food);
    addFood(s, target, n);
    L(b.yields.food === 'carrot' ? 'carrot' : 'grain', `+${n}`, `${b.name}: ${n} ${CONFIG.foods[b.yields.food].name} geerntet.`);
  }

  // Einnahmen
  const income = dailyIncome(s);
  if (income) { s.money += income; L('coin', `+${income} B`, `Restaurant und Hotel haben ${income} B verdient.`); }

  // Marktpreise
  for (const [k, p] of Object.entries(priceDefs())) {
    s.prevPrices[k] = s.prices[k];
    s.prices[k] = clamp(s.prices[k] + pick([-1, 0, 0, 1]), p.min, p.max);
  }

  checkLevelUp(s, L);

  if (!log.length) L('😴', '', 'Eine ruhige Nacht. Alles ist friedlich.');
  return { day: d, log };
}

/** n Babys gebären (begrenzt durch maxAnimalsPerSpecies). Gibt die tatsächliche Anzahl zurück. */
function birth(s, sp, n) {
  n = Math.max(0, Math.min(n, CONFIG.maxAnimalsPerSpecies - animalsOf(s, sp).length));
  for (let i = 0; i < n; i++) s.animals.push(makeAnimal(s, sp));
  return n;
}

function makeCoinTrail(s, n) {
  const from = CONFIG.house;
  const to = hideoutPos();
  const coins = [];
  for (let i = 0; i < n; i++) {
    const t = 0.12 + (0.72 * i) / Math.max(1, n - 1);
    coins.push({
      id: s.nextId++,
      x: from.x + (to.x - from.x) * t + rand(-30, 30),
      y: from.y + (to.y - from.y) * t + rand(-30, 30),
    });
  }
  return coins;
}

function checkLevelUp(s, L) {
  const lv = CONFIG.levels[s.level];
  if (!lv.goal) return;
  const n = s.animals.filter((a) => a.sp === lv.goal.sp && isAdult(a)).length;
  if (n < lv.goal.adults) return;
  s.level++;
  startLevel(s, s.level);
  const nextArea = Object.values(CONFIG.areas).find((a) => a.level === s.level);
  L('⭐', `Level ${s.level}`, `Geschafft! ${nextArea ? nextArea.name + ' ist jetzt offen.' : ''}`, { big: true, levelUp: true });
}

// =============================================================
//  Aktionen der Spielenden.
//  Rückgabe: { ok, msg, say, sound }
//    msg = nur Bilder (Kleinkind-Modus), say = mit kurzen Wörtern (Standard)
// =============================================================

function actFeed(s, id) {
  const a = s.animals.find((x) => x.id === id);
  if (!a) return { ok: false };
  if (a.fedToday) return { ok: false, quiet: true };
  if (!takeFood(s, a)) {
    const food = CONFIG.foods[CONFIG.species[a.sp].food];
    return { ok: false, msg: `${icon(food.icon)} 0!`, say: `${icon(food.icon)} Kein Futter mehr! Tippe auf die Kiste zum Kaufen.`, noFood: true };
  }
  a.fedToday = true;
  return { ok: true, sound: 'eat', fed: a };
}

function actBuyFood(s, sp) {
  const food = CONFIG.foods[CONFIG.species[sp].food];
  const n = foodPerBuy(s, CONFIG.species[sp].food);
  if (s.money < 1) return { ok: false, msg: `${icon('coin')} 0!`, say: `${icon('coin')} Zu wenig Batzen. Verkaufe etwas!` };
  s.money -= 1;
  addFood(s, sp, n);
  return { ok: true, msg: `${icon(food.icon)} +${n}`, say: `${icon(food.icon)} +${n} ${food.name} gekauft`, sound: 'buy' };
}

function canSellSpecies(s, sp) {
  return animalsOf(s, sp).length > CONFIG.species[sp].minKeep;
}

function actSellAnimal(s, id) {
  const a = s.animals.find((x) => x.id === id);
  if (!a) return { ok: false };
  const def = CONFIG.species[a.sp];
  if (!canSellSpecies(s, a.sp)) return { ok: false, msg: `${icon(def.icon)} min. ${def.minKeep}`, say: `Du musst mindestens ${def.minKeep} ${def.plural} behalten.` };
  if (a.preg) return { ok: false, msg: '💗🍼', say: '💗 Mütter mit Babys im Bauch verkaufen wir nicht.' };
  const price = animalPrice(s, a);
  s.animals = s.animals.filter((x) => x !== a);
  s.money += price;
  return { ok: true, msg: `${icon('coin')} +${price} B`, say: `${esc(a.name)} verkauft: ${icon('coin')} +${price} B`, sound: 'sell' };
}

/** Passendes Tier zum Verkaufen aussuchen (keine Mütter, nicht den letzten Hahn, Kranke zuerst). */
function pickForSale(s, sp, adult) {
  const list = animalsOf(s, sp).filter((a) => isAdult(a) === adult && !a.preg)
    .sort((a, b) => b.sick - a.sick);
  if (sp === 'chicken' && adult) {
    const roosters = list.filter((a) => a.sex === 'm');
    if (roosters.length <= 1) return list.find((a) => a.sex === 'f') || null;
  }
  return list[0] || null;
}

function actSellOne(s, sp, adult) {
  const a = pickForSale(s, sp, adult);
  if (!a) return { ok: false };
  return actSellAnimal(s, a.id);
}

/** Auf dem Tiermarkt ein erwachsenes Pärchen kaufen (z.B. wenn alle Tiere einer Sorte weg sind). */
function actBuyPair(s, sp) {
  const def = CONFIG.species[sp];
  if (!bLevel(s, 'animalMarket')) return { ok: false, msg: `${icon('animalMarket')}?`, say: 'Dafür brauchst du einen Tiermarkt im Dorf.' };
  const price = 2 * animalBuyPrice(s, sp);
  if (s.money < price) return { ok: false, msg: `${icon('coin')} ${price} B`, say: `${icon('coin')} Ein Pärchen kostet ${price} B.` };
  s.money -= price;
  s.animals.push(makeAnimal(s, sp, { adult: true, sex: 'f' }), makeAnimal(s, sp, { adult: true, sex: 'm' }));
  return { ok: true, msg: `${icon(def.icon)}${icon(def.icon)} ✅`, say: `${icon(def.icon)}${icon(def.icon)} Pärchen gekauft (−${price} B)`, sound: 'buy' };
}

function actSellEggs(s, all) {
  const per = CONFIG.products.egg.perUnit;
  const boxes = Math.floor(s.eggs.length / per);
  if (!boxes) return { ok: false, msg: `${icon('egg')} ${s.eggs.length}/${per}`, say: `Für eine Schachtel brauchst du ${per} Eier.` };
  const n = all ? boxes : 1;
  const sum = n * productPrice(s, 'egg');
  s.eggs.splice(s.eggs.length - n * per, n * per);
  s.money += sum;
  return { ok: true, msg: `${icon('egg')}×${n * per} → ${icon('coin')} +${sum} B`, say: `${n} Eierschachtel${n === 1 ? '' : 'n'} verkauft: ${icon('coin')} +${sum} B`, sound: 'sell' };
}

function actSellMilk(s, all) {
  if (!s.milk) return { ok: false };
  const n = all ? s.milk : 1;
  const sum = n * productPrice(s, 'milk');
  s.milk -= n;
  s.money += sum;
  return { ok: true, msg: `${icon('milk')}×${n} → ${icon('coin')} +${sum} B`, say: `${n} Milch verkauft: ${icon('coin')} +${sum} B`, sound: 'sell' };
}

function buildingStatus(s, key) {
  const b = CONFIG.buildings[key];
  const owned = bLevel(s, key);
  const cost = buildingCost(s, key);
  if (s.level < b.level) return { can: false, why: `ab Level ${b.level}`, cost };
  if (owned >= b.max) return { can: false, why: 'höchste Stufe', cost, maxed: true };
  if (b.needs && !s.buildings[b.needs]) return { can: false, why: `braucht ${CONFIG.buildings[b.needs].name}`, cost };
  if (s.money < cost) return { can: false, why: `kostet ${cost} B`, cost };
  return { can: true, why: '', cost };
}

function actBuild(s, key) {
  const b = CONFIG.buildings[key];
  const st = buildingStatus(s, key);
  if (!st.can) return { ok: false, msg: `${icon(buildingIcon(key))} ${st.maxed ? '✅' : '❌'}`, say: `${icon(buildingIcon(key))} ${b.name}: ${st.why}` };
  s.money -= st.cost;
  s.buildings[key] = bLevel(s, key) + 1;
  // Nach einer Erweiterung haben die Tiere mehr Platz: neu verteilen
  if (b.expand) for (const a of animalsOf(s, b.area)) Object.assign(a, randomInside(b.area));
  const lvl = s.buildings[key];
  const what = b.kind === 'upgrade' && lvl > 1 ? `${b.name} Stufe ${lvl}` : b.name;
  return { ok: true, msg: `${icon(buildingIcon(key))} ✅`, say: `${icon(buildingIcon(key))} ${what} gebaut (−${st.cost} B)`, sound: 'buy' };
}

function actCollectCoin(s, id) {
  const before = s.pending.coins.length;
  s.pending.coins = s.pending.coins.filter((c) => c.id !== id);
  if (s.pending.coins.length === before) return { ok: false };
  s.money += 1;
  const left = s.pending.coins.length;
  return { ok: true, msg: `${icon('coin')} +1 B${left ? '' : ` → ${icon('tree')}`}`, say: `${icon('coin')} +1 B${left ? '' : ' Die Spur führt in den Wald!'}`, sound: 'coin' };
}

function actSearchHideout(s) {
  const h = s.pending.hideout;
  if (!h) return { ok: false };
  if (s.pending.coins.length) return { ok: false, msg: `${icon('coin')}×${s.pending.coins.length} …`, say: `Sammle zuerst die ${s.pending.coins.length} Münzen auf der Spur!` };
  s.money += h.loot;
  s.pending.hideout = null;
  if (s.buildings.jail) {
    s.thievesJailed = true;
    return { ok: true, msg: `${icon('coin')} +${h.loot} B · ${icon('robber')} → ${icon('jail')}`, say: `Versteck gefunden: +${h.loot} B. Die Räuber sitzen im Gefängnis!`, sound: 'caught' };
  }
  return { ok: true, msg: `${icon('coin')} +${h.loot} B · ${icon('robber')}💨 (${icon('jail')}?)`, say: `Versteck gefunden: +${h.loot} B. Die Räuber sind abgehauen. Ein Gefängnis wäre gut!`, sound: 'coin' };
}
