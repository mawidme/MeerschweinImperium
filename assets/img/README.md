# Eigene Bilder

Hier kommen die eigenen Zeichnungen hin (am besten PNG mit transparentem Hintergrund, ungefähr quadratisch, ca. 256×256 px).

Einbinden: Pfad in `js/assets.js` im Objekt `IMAGES` eintragen, z.B.

```js
gp: 'assets/img/meerschwein.png',
```

Solange `null` eingetragen ist, wird ein Emoji im gestrichelten Kreis als Platzhalter angezeigt.

| Schlüssel | Was |
|---|---|
| `gp`, `gp_baby` | Meerschweinchen, Meerschweinchen-Baby |
| `chicken`, `rooster`, `chick`, `egg` | Henne, Hahn, Küken, Ei |
| `cow`, `calf`, `milk` | Kuh, Kalb, Milchkanne |
| `pig`, `piglet` | Schwein, Ferkel |
| `fox`, `coin`, `hideout`, `house`, `tree` | Fuchs, Münze (Batzen), Räuberversteck, Bauernhaus, Baum |
| `carrot`, `grain`, `hay`, `pigfeed`, `stale` | Futtersorten und gammeliges Futter |
| `carrotBed`, `fence`, `jail`, `milker`, `shop`, `restaurant`, `hotel`, `pool`, `playground`, `mudbath` | Gebäude und Hilfsmittel |

Fellfarben: Bei Platzhaltern wird die Fellfarbe als Kreis hinter das Emoji gemalt, bei eigenen Bildern als farbiger Rand.
Für echte Fellfarben könnte man später pro Farbe ein eigenes Bild zeichnen.
