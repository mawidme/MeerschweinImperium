# MeerschweinImperium
Bauernhof-Game für Kinder mit vielfältigen Entwicklungsmöglichkeiten. Läuft komplett im Browser, ohne Build-Schritt und ohne Server-Code.

## Spielen / Testen
- **Lokal:** `index.html` im Browser öffnen (Doppelklick genügt) oder `python3 -m http.server` und dann http://localhost:8000.
- **Testmodus** (standardmässig an): Jedes Neuladen der Seite = neuer Tag. Unter 🧰 (Übersicht) gibt es zusätzlich ☀️ für den nächsten Tag.
  Ein- und ausschalten über ⚙️ oder in der Adresse mit `?test=1` / `?test=0`.
- **Echter Modus:** Jeden Morgen ab 6 Uhr beginnt ein neuer Tag. Verpasste Tage werden nachgerechnet (höchstens 7).
- **Entwickler-Parameter:** `?skip=12` spult 12 Tage vor (füttert automatisch), `?zoom=gp` öffnet einen Bereich
  (dazu `&menu` / `&select`), `?quiet` unterdrückt Dialoge, `?hour=22` setzt die Tageszeit,
  `?build=2` setzt alle freigeschalteten Gebäude auf Stufe 2 (`&jailed`: Räuber im Gefängnis).
  Beispiel: `index.html?skip=20&build=2&zoom=village&quiet&hour=14`
- Der Spielstand liegt im `localStorage` des Browsers. 🗑️ unter ⚙️ setzt ihn zurück.

## Bedienung
- Tippe auf einen Bereich, um hineinzuzoomen. ⬅️ (oder Esc) zoomt wieder heraus.
- **Karte bewegen:** an freier Stelle ziehen. **Zoomen:** mit zwei Fingern (Pinch) oder dem Mausrad.
- **Kleinkind-Modus** (⚙️): nur Bilder, kein Text. Im Standard-Modus stehen kurze Wörter an Knöpfen und Anzeigen.
- **Füttern:** Hungrige Tiere zeigen eine Futter-Blase. Tippe ein Tier an, dann frisst es 1 Portion aus dem Vorrat (📦).
- Mit **← / →** (oder ◀ ▶ auf der Tier-Karte) blätterst du durch die Tiere einer Sorte, mit **Leertaste** fütterst du.
- **📦 antippen** kauft Futter, **🥚 / 🥛 antippen** verkauft ein Ei bzw. eine Milch, ein **gestricheltes Feld** antippen kauft ein Beet bzw. Feld.
- **🧰** unten links: Kaufen, Verkaufen und Bauen. Das Menü ist normalerweise eingeklappt.
- Erklärungen gibt es als Tooltip: mit der Maus drüberfahren oder auf dem Touchscreen lange drücken.

## Deployment (GitHub Pages)
Settings → Pages → *Deploy from a branch* → `main` / `/ (root)`. Fertig, denn es werden nur statische Dateien gebraucht.

## Aufbau
| Datei | Inhalt |
|---|---|
| `js/config.js` | **Alle Spielzahlen** (Preise, Futter, Wachstum, Fuchs, Diebe, Level-Ziele, Gebäude) |
| `js/assets.js` | Bild- und Ton-Zuordnung (Platzhalter → eigene Zeichnungen) |
| `js/state.js` | Spielstand erstellen, speichern, laden, Hilfsfunktionen |
| `js/sim.js` | Tageswechsel (Nacht: Fressen, Fuchs, Diebe; Morgen: Wachsen, Geburten, Eier, Milch, Preise) und Aktionen |
| `js/ui.js` | Vogelperspektive, Zoom, Panel, Dialoge, Fuchs-Szene, Münzspur |
| `js/main.js` | Start, Tag-Logik (Test- und Echtzeit) |

## Eigene Bilder & Töne
Siehe [assets/img/README.md](assets/img/README.md) und [assets/audio/README.md](assets/audio/README.md).
Kurz: Datei ablegen und den Pfad in `js/assets.js` eintragen. Solange dort `null` steht, wird ein Emoji-Platzhalter gezeichnet.

## Mechanik (Stand Iteration 2)
- **Währung:** B (Batzen), nur ganze Zahlen. Futter kostet 1 B (10 Möhren, 5 Körner, 3 Heu oder 5 Schweinefutter).
  Eier werden in Schachteln à 6 Stück verkauft.
- **Gebäude** gibt es mehrfach (Häuschen, Ställe, Felder) oder mit Stufen (Zaun, Restaurant …). Jedes weitere Exemplar bzw. jede weitere Stufe
  kostet doppelt so viel. Im Dorf stehen Gefängnis, Spielplatz, Supermarkt (mehr Futter pro Einkauf), Tiermarkt (Pärchen kaufen, mehr Geld beim Verkauf),
  Skatepark, Hofladen, Restaurant, Hotel und Pool. Die Leute darin richten sich nach der echten Tageszeit.
- **Füttern von Hand:** Jedes Tier braucht 1 Portion pro Tag. Wer 2 Nächte nichts bekommt, verhungert.
  Ein **Futterautomat** (ab dem Level nach der jeweiligen Tierart) füttert nachts die Vergessenen.
- **Vorrat:** Futter wird nach 3 Tagen gammelig, das fressen nur noch die Schweine (von allen Vorräten).
- **Platz:** Jedes Gehege hat Platz (Babys zählen halb). Ist es zu eng, werden Tiere krank 🤒. Krank heisst: kein Nachwuchs,
  keine Eier, keine Milch, und nach 3 Nächten stirbt das Tier. Mehr Platz gibt es durch Erweiterungen (das Gehege wird sichtbar grösser)
  und bei den Meerschweinchen durch Häuschen und Ställe.
- **Level 1 Meerschweinchen:** Mama mit 10–20 Babys an Tag 1. Die Jungen sind nach 2–3 Tagen erwachsen.
  Alle 2 Tage vermehren sich die Meerschweinchen (1–3 Junge pro Weibchen, nur wenn ein Männchen da ist und Platz frei ist).
  Dazu gibt es Karottenbeete (+3 Möhren pro Tag) und einen Fuchs-Zaun, der ums Gehege gezeichnet wird. Ziel: 10 erwachsene.
- **Level 2 Hühner:** Körner kann man kaufen oder auf dem Weizenfeld nebenan anbauen (+5 pro Tag). Gefütterte Hennen legen 3–4 Eier, Eier schlüpfen mit Hahn. Ziel: 10 erwachsene.
- **Level 3 Kühe** und **Level 4 Schweine** sind wie in Iteration 1, ergänzt um Erweiterung und Futterautomat.
- **Fuchs und Diebe** sind wie in Iteration 1. Sitzen die Räuber im Gefängnis, schauen sie durchs vergitterte Fenster.

## Annahmen & offene Fragen
Siehe [DEVLOG.md](DEVLOG.md).
