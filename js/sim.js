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
  return { id: s.nextId++, hatch: hatchDay, x: 0.08 + Math.random() * 0.3, y: 0.7 + Math.random() * 0.22 };
}

/** Eine Nacht + ein Morgen. Gibt einen Bericht für den Morgen zurück. */
function advanceDay(s) {
  const log = [];
  const L = (ic, text, big = false) => log.push({ icon: ic, text, big });
  s.day++;
  const d = s.day;

  // Was gestern nicht eingesammelt wurde, ist weg.
  s.pending.fox = null;

  // ---------------- NACHT: Fressen ----------------
  const order = [...s.animals].sort((a, b) => (b.preg ? 1 : 0) - (a.preg ? 1 : 0) || b.age - a.age);
  const hungry = {};
  const starved = [];
  for (const a of order) {
    const def = CONFIG.species[a.sp];
    let ate = def.eatsStale ? eatStale(s, d) : false;
    if (!ate) ate = eatFresh(s, a.sp, d);
    a.fed = ate;
    if (ate) { a.unfed = 0; continue; }
    a.unfed++;
    if (a.unfed >= CONFIG.starveAfterDays) starved.push(a);
    else hungry[a.sp] = (hungry[a.sp] || 0) + 1;
  }
  if (starved.length) {
    s.animals = s.animals.filter((a) => !starved.includes(a));
    const names = starved.slice(0, 3).map((a) => a.name).join(', ');
    L('💀', `${starved.length} ${starved.length === 1 ? 'Tier ist' : 'Tiere sind'} verhungert (${names}${starved.length > 3 ? ' …' : ''}). Sie hatten 2 Nächte nichts zu fressen.`);
  }
  for (const [sp, n] of Object.entries(hungry)) {
    const def = CONFIG.species[sp];
    L('😟', `${n} ${n === 1 ? def.name : def.plural} hatten nichts zu fressen. Kauf schnell ${CONFIG.foods[def.food].name}!`);
  }
  // Altes Futter verrottet irgendwann ganz.
  let staleLying = false;
  for (const sp of Object.keys(s.troughs)) {
    s.troughs[sp] = s.troughs[sp].filter((e) => e.n > 0 && d - e.day <= CONFIG.rotAwayDays);
    if (sp !== 'pig' && s.troughs[sp].some((e) => !isFreshAt(e, d + 1))) staleLying = true;
  }
  if (staleLying) L('🤢', 'Altes Futter liegt herum. Das fressen nur noch die Schweine.');

  // ---------------- NACHT: Fuchs ----------------
  const fx = CONFIG.fox;
  const prey = s.animals.filter((a) => fx.targets.includes(a.sp) && !a.preg);
  const foxP = fx.chance * (s.buildings.fence ? fx.fenceFactor : 1);
  if (d >= fx.fromDay && d >= s.foxRestUntil && prey.length && chance(foxP)) {
    const victim = pick(prey);
    s.animals = s.animals.filter((a) => a !== victim);
    s.pending.fox = { animal: victim, area: victim.sp };
    L('🦊', `Der Fuchs war da und hat ${victim.name} geschnappt! Schnell, tippe auf den Fuchs, vielleicht erwischst du ihn noch!`);
  }

  // ---------------- NACHT: Diebe ----------------
  const th = CONFIG.thieves;
  if (d >= th.fromDay && !s.thievesJailed && s.money >= th.minMoney && chance(th.chance)) {
    const stolen = Math.ceil(s.money * th.stealFraction);
    s.money -= stolen;
    const nCoins = Math.min(th.maxCoins, Math.max(1, stolen - 1));
    s.pending.coins.push(...makeCoinTrail(s, nCoins));
    s.pending.hideout = { loot: (s.pending.hideout ? s.pending.hideout.loot : 0) + (stolen - nCoins) };
    L('🦹', `Diebe haben ${stolen} Batzen geklaut! Auf der Flucht haben sie Münzen verloren. Folge der Spur bis zum Versteck!`);
  }

  // ---------------- MORGEN: Wachsen ----------------
  const grown = {};
  for (const a of s.animals) {
    a.age++;
    if (a.age === CONFIG.growDays) grown[a.sp] = (grown[a.sp] || 0) + 1;
  }
  for (const [sp, n] of Object.entries(grown)) {
    const def = CONFIG.species[sp];
    L('📏', `${n} ${n === 1 ? def.labels.baby + ' ist' : def.plural + ' sind'} jetzt erwachsen.`);
  }

  // ---------------- MORGEN: Geburten ----------------
  for (const mom of [...s.animals]) {
    if (!mom.preg) continue;
    const def = CONFIG.species[mom.sp];
    if (mom.preg.due !== undefined && d >= mom.preg.due) {
      const n = Math.min(mom.preg.count, CONFIG.maxAnimalsPerSpecies - animalsOf(s, mom.sp).length);
      for (let i = 0; i < n; i++) s.animals.push(makeAnimal(s, mom.sp));
      mom.preg = null;
      const extra = mom.sp === 'gp' ? ' Sie sind winzig, nur etwa 5 mm gross, und haben ganz verschiedene Fellfarben.' : '';
      L('🍼', `${mom.name} hat ${n} ${def.labels.baby}${n === 1 ? '' : 's'} bekommen!${extra}`, true);
    } else if (mom.preg.from !== undefined && d >= mom.preg.from) {
      if (mom.fed) {
        s.animals.push(makeAnimal(s, mom.sp));
        mom.preg.remaining--;
        L('🍼', `${mom.name} hat ein ${def.labels.baby} bekommen!${mom.preg.remaining ? ` Noch ${mom.preg.remaining} kommen.` : ''}`, true);
        if (mom.preg.remaining <= 0) mom.preg = null;
      } else {
        L('😟', `${mom.name} hatte zu wenig Futter. Heute gab es kein ${def.labels.baby}.`);
      }
    }
  }

  // ---------------- MORGEN: Eier schlüpfen ----------------
  const hasRooster = s.animals.some((a) => a.sp === 'chicken' && a.sex === 'm' && isAdult(a));
  let hatched = 0;
  s.eggs = s.eggs.filter((egg) => {
    if (egg.hatch === null || egg.hatch > d) return true;
    if (!hasRooster || animalsOf(s, 'chicken').length >= CONFIG.maxAnimalsPerSpecies) { egg.hatch = null; return true; }
    s.animals.push(makeAnimal(s, 'chicken'));
    hatched++;
    return false;
  });
  if (hatched) L('🐣', `${hatched} Küken ${hatched === 1 ? 'ist' : 'sind'} geschlüpft!`, true);

  // ---------------- MORGEN: Eier legen ----------------
  let laid = 0;
  for (const hen of s.animals) {
    if (hen.sp !== 'chicken' || hen.sex !== 'f' || !isAdult(hen) || !hen.fed) continue;
    const n = rand(...CONFIG.eggsPerHen);
    for (let i = 0; i < n; i++) s.eggs.push(makeEgg(s, d + 1));
    laid += n;
  }
  if (laid) L('🥚', `Die Hennen haben ${laid} Eier gelegt. Du kannst sie verkaufen oder morgen schlüpfen lassen.`);

  // ---------------- MORGEN: Milch ----------------
  let milk = 0;
  for (const cow of s.animals) {
    if (cow.sp === 'cow' && cow.sex === 'f' && isAdult(cow) && cow.fed) milk += s.buildings.milker ? 2 : 1;
  }
  if (milk) { s.milk += milk; L('🥛', `Die Kühe haben ${milk} Kannen Milch gegeben.`); }

  // ---------------- MORGEN: Karottenbeet & Einnahmen ----------------
  if (s.buildings.carrotBed) {
    const n = 3 * s.buildings.carrotBed;
    addFood(s, 'gp', n);
    L('🥕', `Im Karottenbeet sind ${n} Möhren gewachsen.`);
  }
  const income = dailyIncome(s);
  if (income) { s.money += income; L('🪙', `Restaurant und Hotel haben ${income} Batzen verdient.`); }

  // ---------------- MORGEN: Marktpreise ----------------
  const defs = priceDefs();
  for (const [k, p] of Object.entries(defs)) {
    s.prevPrices[k] = s.prices[k];
    s.prices[k] = clamp(s.prices[k] + pick([-1, 0, 0, 1]), p.min, p.max);
  }

  // ---------------- Level geschafft? ----------------
  checkLevelUp(s, L);

  if (!log.length) L('😴', 'Eine ruhige Nacht. Alles ist friedlich.');
  return { day: d, log };
}

function eatFresh(s, sp, d) {
  for (const e of s.troughs[sp]) {
    if (e.n > 0 && isFreshAt(e, d)) { e.n--; return true; }
  }
  return false;
}

function eatStale(s, d) {
  for (const sp of Object.keys(s.troughs)) {
    for (const e of s.troughs[sp]) {
      if (e.n > 0 && !isFreshAt(e, d)) { e.n--; return true; }
    }
  }
  return false;
}

function makeCoinTrail(s, n) {
  const f = CONFIG.areas.forest;
  const from = CONFIG.house;
  const to = { x: f.x + f.w * 0.72, y: f.y + f.h * 0.62 };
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
  const next = CONFIG.levels[s.level];
  L('🎉', `LEVEL ${s.level}! Der ${lv.next} ist jetzt offen. Neue Tiere: ${next.title}!`, true);
  playSound('levelup');
}

// =============================================================
//  Aktionen der Spielenden. Rückgabe: { ok, msg }
// =============================================================

function actBuyFood(s, sp) {
  const food = CONFIG.foods[CONFIG.species[sp].food];
  if (s.money < 1) return { ok: false, msg: 'Du hast keine Batzen mehr. Verkaufe etwas!' };
  s.money -= 1;
  addFood(s, sp, food.perBuy);
  return { ok: true, msg: `+${food.perBuy} ${food.name}`, sound: 'buy' };
}

function canSellSpecies(s, sp) {
  return animalsOf(s, sp).length > CONFIG.species[sp].minKeep;
}

function actSellAnimal(s, id) {
  const a = s.animals.find((x) => x.id === id);
  if (!a) return { ok: false, msg: 'Dieses Tier gibt es nicht mehr.' };
  const def = CONFIG.species[a.sp];
  if (!canSellSpecies(s, a.sp)) return { ok: false, msg: `Du musst mindestens ${def.minKeep} ${def.plural} behalten.` };
  if (a.preg) return { ok: false, msg: `${a.name} bekommt bald Babys. Die verkaufen wir nicht!` };
  const price = animalPrice(s, a);
  s.animals = s.animals.filter((x) => x !== a);
  s.money += price;
  return { ok: true, msg: `${a.name} verkauft: +${price} Batzen`, sound: 'sell' };
}

/** Passendes Tier zum Verkaufen aussuchen (keine Mütter, nicht den letzten Hahn). */
function pickForSale(s, sp, adult) {
  const list = animalsOf(s, sp).filter((a) => isAdult(a) === adult && !a.preg);
  if (sp === 'chicken' && adult) {
    const roosters = list.filter((a) => a.sex === 'm');
    const hens = list.filter((a) => a.sex === 'f');
    if (roosters.length > 1) return roosters[0];
    if (hens.length) return hens[0];
  }
  return list[0] || null;
}

function actSellOne(s, sp, adult) {
  const a = pickForSale(s, sp, adult);
  if (!a) return { ok: false, msg: 'Kein passendes Tier zum Verkaufen.' };
  return actSellAnimal(s, a.id);
}

function actSellEggs(s, all) {
  if (!s.eggs.length) return { ok: false, msg: 'Keine Eier da.' };
  const n = all ? s.eggs.length : 1;
  const price = productPrice(s, 'egg');
  s.eggs.splice(s.eggs.length - n, n);
  s.money += n * price;
  return { ok: true, msg: `${n} ${n === 1 ? 'Ei' : 'Eier'} verkauft: +${n * price} Batzen`, sound: 'sell' };
}

function actSellMilk(s, all) {
  if (!s.milk) return { ok: false, msg: 'Keine Milch da.' };
  const n = all ? s.milk : 1;
  const price = productPrice(s, 'milk');
  s.milk -= n;
  s.money += n * price;
  return { ok: true, msg: `${n} Kanne${n === 1 ? '' : 'n'} Milch verkauft: +${n * price} Batzen`, sound: 'sell' };
}

function buildingStatus(s, key) {
  const b = CONFIG.buildings[key];
  const owned = s.buildings[key] || 0;
  if (s.level < b.level) return { can: false, why: `ab Level ${b.level}` };
  if (owned >= b.max) return { can: false, why: 'gekauft ✅' };
  if (b.needs && !s.buildings[b.needs]) return { can: false, why: `braucht ${CONFIG.buildings[b.needs].name}` };
  if (s.money < b.cost) return { can: false, why: 'zu wenig Batzen' };
  return { can: true, why: '' };
}

function actBuild(s, key) {
  const b = CONFIG.buildings[key];
  const st = buildingStatus(s, key);
  if (!st.can) return { ok: false, msg: `${b.name}: ${st.why}` };
  s.money -= b.cost;
  s.buildings[key] = (s.buildings[key] || 0) + 1;
  return { ok: true, msg: `${b.name} gekauft!`, sound: 'buy' };
}

function actCollectCoin(s, id) {
  const before = s.pending.coins.length;
  s.pending.coins = s.pending.coins.filter((c) => c.id !== id);
  if (s.pending.coins.length === before) return { ok: false };
  s.money += 1;
  return { ok: true, msg: s.pending.coins.length ? '+1 Batzen! Weiter der Spur nach …' : '+1 Batzen! Die Spur führt in den Wald …', sound: 'coin' };
}

function actSearchHideout(s) {
  const h = s.pending.hideout;
  if (!h) return { ok: false, msg: 'Hier ist niemand.' };
  if (s.pending.coins.length) return { ok: false, msg: 'Folge zuerst der Münzspur!' };
  s.money += h.loot;
  s.pending.hideout = null;
  if (s.buildings.jail) {
    s.thievesJailed = true;
    return { ok: true, msg: `Versteck gefunden! +${h.loot} Batzen. Die Räuber sitzen jetzt im Gefängnis! 👮`, sound: 'caught' };
  }
  return { ok: true, msg: `Versteck gefunden! +${h.loot} Batzen zurück. Die Räuber sind abgehauen … Ein Gefängnis wäre gut!`, sound: 'coin' };
}
