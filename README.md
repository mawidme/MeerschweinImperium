# MeerschweinImperium
Bauernhof-Game für Kinder mit vielfältigen Entwicklungsmöglichkeiten. Läuft komplett im Browser, ohne Build-Schritt und ohne Server-Code.

## Spielen / Testen
- **Lokal:** `index.html` im Browser öffnen (Doppelklick genügt) oder `python3 -m http.server` und dann http://localhost:8000.
- **Testmodus** (standardmässig an): Jedes Neuladen der Seite = neuer Tag. Dazu gibt es einen Button „☀️ Nächster Tag“.
  Ein- und ausschalten lässt er sich über ⚙️ oder in der Adresse mit `?test=1` / `?test=0`.
- **Echter Modus:** Jeden Morgen ab 6 Uhr beginnt ein neuer Tag. Verpasste Tage werden nachgerechnet (höchstens 7).
- Der Spielstand liegt im `localStorage` des Browsers. „🗑️ Neues Spiel“ (unter ⚙️) setzt ihn zurück.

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

## Umgesetzte Mechanik (Entwurf)
- **Level 1 Meerschweinchen:** Mama mit 10–20 Ungeborenen und 10 Möhren. Die Babys kommen an Tag 1 (winzig, verschiedene Fellfarben).
  Jedes Tier frisst 1 Futter pro Nacht. Verkaufen geht erst, wenn man mehr als 10 hat. Ziel: 10 erwachsene → Level 2.
- **Level 2 Hühner:** Hahn, Henne, Schale Futter (10 Körner) und 3–10 Eier, die am nächsten Tag schlüpfen. Küken sind nach 2 Tagen erwachsen.
  Gefütterte Hennen legen 3–4 Eier pro Tag. Eier verkaufen oder schlüpfen lassen (dafür braucht es einen Hahn). Ziel: 10 erwachsene → Level 3.
- **Level 3 Kühe:** schwangere Kuh. Ist sie gefüttert, bekommt sie 4 Tage lang jeden Tag ein Kalb. Milch, Melkmaschine,
  Hofladen, Restaurant, Hotel, Pool und Spielplatz (Beliebtheit → tägliche Einnahmen).
- **Level 4 Schweine:** schwangere Sau, Ferkel an Tag 2 (5–10). Schweine fressen auch gammeliges Futter der anderen Tiere. Dazu kommt die Schlammsuhle.
- **Überall:** 2 Nächte ohne Futter → das Tier verhungert. Futter wird nach 3 Nächten gammelig (nur Schweine fressen es noch).
  Die Marktpreise für erwachsene Tiere, Eier und Milch schwanken täglich. Futter und Dinge kosten 1 Batzen, Häuser 2.
- **Fuchs:** holt nachts ein Meerschweinchen oder Huhn. Am Morgen rennt er durchs Gehege. Wer ihn antippt, bekommt das Tier zurück.
  Ein Zaun halbiert die Wahrscheinlichkeit.
- **Diebe:** klauen nachts die Hälfte der Batzen und verlieren Münzen auf dem Weg zum Versteck im Wald. Man sammelt die Spur ein und tippt dann auf das Versteck.
  Mit Gefängnis sind die Räuber danach für immer weg.

## Annahmen & offene Fragen
Wo die Beschreibung offen war, habe ich Folgendes angenommen. Alles lässt sich in `js/config.js` ändern.
1. **„10 Meerschweine“ für Level 2** = 10 *erwachsene*. Sonst wäre das Ziel schon am ersten Tag erreicht.
2. **„10 Tiere müssen behalten werden“** gilt bei den Meerschweinchen. Bei Hühnern sind es 2, bei Kühen und Schweinen 1.
3. **Ziel für Level 4** ist in der Beschreibung offen. Aktuell: 5 erwachsene Kühe.
4. **Verhungern** gilt ab Level 1, nicht erst ab Level 3, damit „Futter reicht nicht → verkaufen“ eine Folge hat.
5. **Futterpakete:** 1 Batzen = 5 Möhren/Körner/Schweinefutter bzw. 3 Heu. Sonst ist Level 1 kaum zu schaffen.
6. **Erwachsene Tiere werden nicht wieder trächtig.** Nachwuchs gibt es nur über die Start-Mütter und die Eier.
7. **Balancing:** Ab dem Hühner-Level steigt das Geld sehr schnell (3–4 Eier pro Henne und Tag à 1 Batzen).
   Mögliche Lösungen: Eier nur schachtelweise verkaufen, weniger Eier oder Futterkosten pro Huhn erhöhen.
