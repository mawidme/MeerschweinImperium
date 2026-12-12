// =============================================================
//  Start des Spiels
// =============================================================

let S = null; // der Spielstand

function catchUpDays() {
  const today = gameDateStr();
  let n = S.testMode ? 1 : Math.max(0, daysBetween(S.lastDate, today));
  n = Math.min(n, CONFIG.maxCatchUpDays);
  const reports = [];
  for (let i = 0; i < n; i++) reports.push(advanceDay(S));
  S.lastDate = today;
  return reports;
}

function nextDayNow() {
  const r = advanceDay(S);
  S.lastDate = gameDateStr();
  saveGame(S);
  renderAll();
  showMorning([r]);
}

function boot() {
  initUI();
  S = loadGame();
  let isNew = false;
  if (!S || S.v !== 2) { S = newGame(); isNew = true; } else migrateGame(S);
  BLOB_SEED = S.seed;

  // ?test=1 bzw. ?test=0 in der Adresse schaltet den Testmodus um
  const params = new URLSearchParams(location.search);
  if (params.has('test')) S.testMode = params.get('test') !== '0';
  if (params.has('hour')) HOUR_OVERRIDE = Number(params.get('hour'));   // Tageszeit testen, z.B. ?hour=22

  const reports = isNew ? [] : catchUpDays();

  // Entwickler-Parameter: ?skip=5 (5 Tage vorspulen), ?zoom=gp (Bereich öffnen, dazu &menu / &select), ?quiet (keine Dialoge), ?hour=22 (Tageszeit), ?build=2 (Gebäude)
  const skip = Math.min(60, Number(params.get('skip')) || 0);
  for (let i = 0; i < skip; i++) { advanceDay(S); devAutoplay(S); }
  // ?build=2: alle freigeschalteten Gebäude auf Stufe 2 (zum Anschauen), &jailed: Räuber sitzen im Gefängnis
  if (params.has('build')) {
    const lv = Number(params.get('build')) || 1;
    for (const [k, b] of Object.entries(CONFIG.buildings)) if (S.level >= b.level) S.buildings[k] = Math.min(b.max, lv);
    if (params.has('jailed')) S.thievesJailed = true;
  }
  saveGame(S);
  renderAll();
  applyTransform(false);
  if (params.get('zoom') && CONFIG.areas[params.get('zoom')]) {
    zoomTo(params.get('zoom'));
    applyTransform(false);
    if (params.has('menu')) { UI.menuOpen = true; renderMenu(); }
    if (params.has('select')) cycleAnimal(1);
  }

  if (params.has('quiet')) { /* keine Dialoge */ }
  else if (isNew) showWelcome();
  else if (reports.length) showMorning(reports);
  else afterMorning();

  // Im echten Modus: läuft das Spiel über Nacht offen, beginnt trotzdem ein neuer Tag.
  setInterval(() => {
    if (S.testMode || gameDateStr() === S.lastDate) return;
    const r = catchUpDays();
    saveGame(S);
    renderAll();
    if (r.length) showMorning(r);
  }, 60 * 1000);
}

/** Nur für ?skip: füttert alle und hält das Gehege nicht zu voll, damit man spätere Spielstände anschauen kann. */
function devAutoplay(s) {
  for (const sp of Object.keys(CONFIG.species)) {
    let g = 0;
    while (spaceUsed(s, sp) > capacity(s, sp) && g++ < 100) if (!actSellOne(s, sp, false).ok && !actSellOne(s, sp, true).ok) break;
  }
  for (const a of [...s.animals]) {
    let r = actFeed(s, a.id), g = 0;
    while (!r.ok && r.noFood && g++ < 10) { addFood(s, a.sp, 5); r = actFeed(s, a.id); }
  }
}

document.addEventListener('DOMContentLoaded', boot);
