# Devlog – Stand für die nächste Iteration

Anforderungen: [md/iteration1.md](md/iteration1.md) (Grundbeschreibung), [md/iteration2.md](md/iteration2.md) (Feedback 1).
Mechanik und Bedienung stehen im [README.md](README.md).

## Technik
- Vanilla HTML/CSS/JS mit klassischen `<script>`-Tags, kein Build-Schritt. Läuft per `file://` und auf GitHub Pages.
- Spielstand im `localStorage` unter `meerschwein-imperium-v2` (`v: 2`). Alte v1-Stände werden verworfen.
- `advanceDay(s)` in `sim.js` rechnet zuerst die Nacht (Futterautomat → Hunger → Platz/Krankheit → Verrotten → Fuchs → Diebe),
  dann den Morgen (Wachsen → Geburten → Vermehrung → Eier → Milch → Felder → Einnahmen → Preise → Level).
  Zurück kommt `{day, log[]}`. Ein Log-Eintrag besteht aus Bild, kurzem Label und Text als Tooltip.
- `act*` in `sim.js` sind die Spieleraktionen. `doAction()` speichert und zeichnet neu.
  Füttern läuft am Neu-Zeichnen vorbei (`feedAnimal`), damit viele Taps flüssig bleiben.
- **Geometrie** (`state.js`): Jeder Bereich ist ein Blob aus 11 Zufallspunkten, festgelegt durch `s.seed` / `BLOB_SEED`.
  Tierpositionen werden in Einheits-Koordinaten gespeichert und mit `enclosureRadius()` skaliert. So wächst das Gehege mit jeder Erweiterung.
- **UI** (`ui.js`): Die Welt ist 1800×1200 px und wird per CSS-Transform gezoomt. Darüber schweben HUD, ⬅️, die Vorratsleiste rechts,
  die Tier-Karte und die einklappbare 🧰-Werkzeugkiste. Tooltips kommen aus `data-tip` (Hover oder Long-Press).
- **Bilder und Töne**: In den Tabellen `IMAGES` und `SOUNDS` in `assets.js` trägt man Pfade ein. Steht dort `null`, kommt ein Emoji bzw. ein Piepston.
  Für alle Futterautomaten und Erweiterungen gibt es nur je ein Bild (`buildingIcon()`).

## Iteration 2 (11.12.2026): umgesetztes Feedback
Alle Punkte aus `md/iteration2.md` sind umgesetzt. Folgende Punkte sind meine Interpretation:
- **Füttern von Hand:** Antippen eines Tiers wählt es aus und füttert es (falls hungrig). Damit grössere Herden nicht zur Klick-Arbeit werden, gibt es als Ausbaustufe den **Futterautomaten**.
- **Weizenfeld:** 1 B pro Feld, liefert dauerhaft +5 Körner pro Tag, wie das Karottenbeet. Körner kann man nicht kaufen.
- **Vermehrung alle 2 Tage:** gilt nur, wenn ein erwachsenes Männchen da ist und im Gehege Platz frei ist. Ohne diese Grenze gab es ≈60 Babys pro Wurf.
- **Krankheit:** Ist es zu eng, wird jedes Tier mit 25 % Wahrscheinlichkeit pro Nacht krank. Nach 3 kranken Nächten stirbt es. Mit genug Platz ist es sofort gesund.
- **Wenig Text:** Der Morgenbericht und die Spielregeln bestehen aus Bild-Kacheln. Antippen zeigt den Text unten an, Hover zeigt ihn als Tooltip.

**Geprüft:**
- Eine Node-Simulation über 35 Tage mit einem Bot, der von Hand füttert, durchläuft alle Level: Level 2 an Tag 4, Level 3 an Tag 12, Level 4 an Tag 18.
- Headless-Chrome-Screenshots stimmen für Übersicht, Willkommen, Morgenbericht, Meerschweinchen- und Hühner-Gehege mit Menü und Tier-Karte.

**Nicht geprüft:**
- Fuchs-Szene und Münzspur mit echtem Touch.
- Long-Press-Tooltips auf dem Handy.
- Die Darstellung von Gefängnis-Fenster, Zaun, gekauften Feldern und Häuschen.
- Kuh- und Schweine-Ansicht.

## Iteration 3 (12.12.2026): umgesetztes Feedback
Alle Punkte aus [md/iteration3.md](md/iteration3.md) sind umgesetzt.
- **Gebäude:** Jedes Gebäude ist entweder `multi` (mehrere Exemplare) oder `upgrade` (Stufen).
  Der Preis verdoppelt sich mit jedem Kauf (`costGrowth: 2`). Die Effekte wachsen mit der Stufe.
  Neu sind Supermarkt, Tiermarkt, Skatepark und der Hühnerstall. Der Spielplatz hat jetzt Stufen.
- **Animiertes Dorf** (`js/scenes.js`): Szenen mit Leuten nach der echten Tageszeit (Morgen, Tag, Abend, Nacht) mit CSS-Animationen.
  Abends und nachts liegt eine Farbschicht über der Karte, abends brennt in Hotel und Restaurant Licht.
- **Belebte Umgebung:** Schmetterlinge und Bienen bei Blumen, Eichhörnchen in Bäumen. Vögel fliegen durchs Bild, Katzen jagen Mäuse, Hunde jagen Katzen.
  Die Jagden laufen immer durch den gerade sichtbaren Ausschnitt. Nachts ist es ruhig.
- **Geheimnis:** Gesperrte Bereiche sind grau und zeigen nur 🔒 und ❓, ohne passende Deko. Auch Ziel-Tooltip und Willkommens-Dialog verraten nichts mehr.
- **Text:** Im Standard-Modus stehen kurze Wörter an Kacheln, Leisten, Schildern, Morgenbericht und Regeln. Der Kleinkind-Modus (Einstellung) zeigt nur Bilder (`W()` und `say()` in ui.js).
- **Karten-Navigation:** Eine Kamera (`UI.cam`) unterstützt Ziehen an freier Stelle, Pinch und Mausrad.
  Steht nach dem Bewegen ein Bereich in der Bildmitte (und ist man nah genug dran), richten sich Menü und Leisten danach.
- **Bug Hühnerfutter:** Körner waren seit Iteration 2 nicht kaufbar, und mit 0.5-B-Beträgen reichte das Geld manchmal nicht für 1 B. Jetzt sind Körner kaufbar und es gibt nur ganze Batzen.
- **Preise:** Alle Preise sind ganze Zahlen.
  - Möhren: 10 pro 1 B. Sonst verhungerte man in Level 1 oft, weil man 10 Tiere behalten muss.
  - Start mit 3 B. Kühe und Schweine haben mehr Grundplatz (die Startherde passt jetzt hinein).
  - Restaurant und Hotel verdienen weniger, die Diebe klauen höchstens 20 B.

**Geprüft:**
- Node-Simulation in 6 Läufen über je 40 Tage: alle Läufe kommen durch Level 1, Level 3 wird zwischen Tag 10 und 22 erreicht.
  Ab etwa Tag 30 ist alles gebaut und das Geld steigt um ~70 B pro Tag.
- Screenshots von Willkommen, Übersicht (Abend und Nacht), Dorf mit allen Gebäuden, Morgenbericht und Menü sehen richtig aus.
- Keine Konsolenfehler in den Ansichten.

**Nicht geprüft:**
- Pinch und Ziehen auf einem echten Touch-Gerät.
- Kleinkind-Modus visuell.

## Offene Punkte
1. **Balancing:** Ist alles ausgebaut (ab etwa Tag 30), gibt es nichts mehr, wofür man Geld ausgeben kann. Braucht es weitere Ziele oder Gebäude?
2. Bei grossen Herden ist das Füttern von Hand mühsam. Reicht der Futterautomat ab dem nächsten Level, oder soll er früher kommen?
3. Die Ziele für Level 3 und 4 sind noch offen (aktuell: 5 erwachsene Kühe, Level 4 ohne Ziel). Ausserdem offen: Sollen Kühe und Schweine sich auch weiter vermehren?
4. Die Deko sind Emojis. Sobald eigene Zeichnungen da sind, `IMAGES` füllen.
5. Für die Zukunft: PWA/Offline, Packaging für Android/iOS, Migration von Spielständen statt Verwerfen.
