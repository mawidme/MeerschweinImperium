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
  if (!S || S.v !== 1) { S = newGame(); isNew = true; }

  // ?test=1 bzw. ?test=0 in der Adresse schaltet den Testmodus um
  const params = new URLSearchParams(location.search);
  if (params.has('test')) S.testMode = params.get('test') !== '0';

  const reports = isNew ? [] : catchUpDays();
  saveGame(S);
  renderAll();
  applyTransform(false);

  if (isNew) showWelcome();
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

document.addEventListener('DOMContentLoaded', boot);
