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

## Offene Punkte
1. **Balancing:** Ab Level 3 steigt das Geld weiterhin schnell (Eier, Milch, Restaurant und Hotel). Die Diebe klauen dann sehr grosse Beträge.
2. Bei grossen Herden ist das Füttern von Hand mühsam. Reicht der Futterautomat ab dem nächsten Level, oder soll er früher kommen?
3. Häuschen und Ställe gibt es nur für Meerschweinchen. Sollen Hühner einen Stall bekommen?
4. Die Ziele für Level 3 und 4 sind noch offen (aktuell: 5 erwachsene Kühe, Level 4 ohne Ziel). Ausserdem offen: Sollen Kühe und Schweine sich auch weiter vermehren?
5. Die Deko sind Emojis. Sobald eigene Zeichnungen da sind, `IMAGES` füllen.
6. Für die Zukunft: PWA/Offline, Packaging für Android/iOS, Migration von Spielständen statt Verwerfen.
