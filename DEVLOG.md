# Devlog – Stand für die nächste Iteration

## Iteration 1 (10.12.2026): erster spielbarer Entwurf
Grundlage: [AiDescription.md](AiDescription.md). Mechanik und Dateistruktur stehen im [README.md](README.md).

**Technik:** Vanilla HTML/CSS/JS mit klassischen `<script>`-Tags (keine Module), damit `index.html` auch per `file://` läuft. Kein Build-Schritt, GitHub-Pages-tauglich. Spielstand im `localStorage` (`meerschwein-imperium-v1`, Feld `v: 1`).

**Kernideen der Umsetzung:**
- Die Welt ist ein 1600×1000-px-Div mit 6 Bereichen. Der Zoom ist ein CSS-`transform` auf `#world` (`applyTransform` in `ui.js`).
- `advanceDay(s)` in `sim.js` rechnet in dieser Reihenfolge: Nacht (Fressen → Verhungern → Fuchs → Diebe), dann Morgen (Wachsen → Geburten → Eier schlüpfen → Eier legen → Milch → Beet/Einnahmen → Preise → Level-Check). Zurück kommt ein Bericht `{day, log[]}` für den Morgen-Dialog.
- Aktionen (`act*` in `sim.js`) geben `{ok, msg, sound}` zurück. `doAction()` in `ui.js` speichert und zeichnet danach neu.
- Futter liegt pro Bereich als `[{day, n}]`. Ob es frisch ist, ergibt sich aus seinem Alter (`freshDays`).
- Fuchs und Diebe bleiben als `pending` im Spielstand und verfallen beim nächsten Tageswechsel.
- Bilder und Töne laufen über die Tabellen `IMAGES` und `SOUNDS` in `assets.js`. Steht dort `null`, kommt ein Emoji bzw. ein Piepston.

**Geprüft:**
- Eine Headless-Simulation per Node-Bot über 40 Tage erreicht alle 4 Level ohne Fehler.
- Chrome-Headless-Screenshots von Übersicht und Morgenbericht sehen gut aus.

**Nicht geprüft:**
- Zoom-Ansicht und Panels im Bereich, Fuchs-Szene, Münzspur mit Touch, Handy-Layout.

## Offene Punkte
1. **Balancing (wichtig):** Ab Level 2 explodiert das Geld durch die Eier. Nach 40 Tagen hat der Bot über 1000 Batzen. Ideen: Eierschachteln, weniger Eier, Futter teurer.
2. Level 1 ist knapp: Sobald man nur noch 10 Tiere hat, kommt kein Geld mehr rein. Das Spiel kann hängen bleiben, wenn Tiere verhungern. Braucht es eine Rettung (Tierhandlung, Taschengeld)?
3. Annahmen zur Spezifikation (README „Annahmen“) mit dem Auftraggeber klären, v.a. Ziel für Level 4 und ob Tiere wieder trächtig werden.
4. Den Fuchs auf dem echten Touch-Gerät testen: Ist er zu leicht oder zu schwer zu erwischen? Eingestellt wird das über `fox.runMs` und die Grösse in `runFox`.
5. Eigene Zeichnungen und CC0-Töne einbinden und in `CREDITS.md` eintragen.
6. Später: PWA/Offline, Packaging für Android/iOS, Schutz vor Spielstand-Migration (`v`-Feld).

Noch nichts committet.
