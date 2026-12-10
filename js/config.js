// =============================================================
//  Meerschwein-Imperium – Konfiguration & Balancing
//  Alle Spielzahlen stehen hier, damit man sie leicht anpassen kann.
// =============================================================

const CONFIG = {
  saveKey: 'meerschwein-imperium-v1',

  // Testmodus: jeder Neustart (Seite neu laden) = neuer Tag.
  // Ohne Testmodus beginnt ein neuer Tag jeden Morgen um `dayStartsAtHour` Uhr.
  testModeDefault: true,
  dayStartsAtHour: 6,
  maxCatchUpDays: 7,          // so viele verpasste Tage werden höchstens nachgerechnet

  growDays: 2,                // Jungtiere sind nach 2 Tagen erwachsen
  starveAfterDays: 2,         // 2 Nächte ohne Futter -> verhungert
  freshDays: 3,               // Futter bleibt so viele Nächte frisch, danach gammelig
  rotAwayDays: 6,             // danach ist gammeliges Futter ganz weg
  maxAnimalsPerSpecies: 150,  // Schutz gegen zu viele Tiere (Performance)

  world: { w: 1600, h: 1000 },
  house: { x: 535, y: 500 },  // Bauernhaus (Startpunkt der Diebes-Spur)

  areas: {
    gp:      { name: 'Meerschwein-Gehege', icon: '🐹', x: 40,   y: 40,  w: 460, h: 420, level: 1 },
    chicken: { name: 'Hühnerhof',          icon: '🐔', x: 570,  y: 40,  w: 460, h: 420, level: 2 },
    forest:  { name: 'Wald',               icon: '🌲', x: 1100, y: 40,  w: 460, h: 420, level: 1 },
    cow:     { name: 'Kuhweide',           icon: '🐄', x: 40,   y: 540, w: 460, h: 420, level: 3 },
    pig:     { name: 'Schweinestall',      icon: '🐖', x: 570,  y: 540, w: 460, h: 420, level: 4 },
    village: { name: 'Dorf',               icon: '🏘️', x: 1100, y: 540, w: 460, h: 420, level: 1 },
  },

  // Tierarten. minKeep = so viele Tiere muss man mindestens behalten.
  species: {
    gp: {
      name: 'Meerschweinchen', plural: 'Meerschweinchen',
      labels: { f: 'Weibchen', m: 'Männchen', baby: 'Baby' },
      icon: 'gp', babyIcon: 'gp_baby', food: 'carrot',
      minKeep: 10, sizePx: 36, babyScale: 0.3,
      price: { min: 1, max: 3, start: 1 }, babyPrice: 1,
      colors: ['#7a4a21', '#e9d3a8', '#2b2b2b', '#f7f7f7', '#c8692b', '#9a9a9a', '#e0a96d'],
    },
    chicken: {
      name: 'Huhn', plural: 'Hühner',
      labels: { f: 'Henne', m: 'Hahn', baby: 'Küken' },
      icon: 'chicken', maleIcon: 'rooster', babyIcon: 'chick', food: 'grain',
      minKeep: 2, sizePx: 34, babyScale: 0.45,
      price: { min: 1, max: 2, start: 1 }, babyPrice: 1,
      colors: ['#ffffff', '#b5651d', '#f2c879', '#666666'],
    },
    cow: {
      name: 'Kuh', plural: 'Kühe',
      labels: { f: 'Kuh', m: 'Stier', baby: 'Kalb' },
      icon: 'cow', babyIcon: 'calf', food: 'hay',
      minKeep: 1, sizePx: 64, babyScale: 0.5,
      price: { min: 2, max: 5, start: 3 }, babyPrice: 1,
      colors: ['#ffffff', '#3b2a1e', '#8b5a2b', '#d9c3a5'],
    },
    pig: {
      name: 'Schwein', plural: 'Schweine',
      labels: { f: 'Sau', m: 'Eber', baby: 'Ferkel' },
      icon: 'pig', babyIcon: 'piglet', food: 'pigfeed', eatsStale: true,
      minKeep: 1, sizePx: 52, babyScale: 0.4,
      price: { min: 1, max: 4, start: 2 }, babyPrice: 1,
      colors: ['#f4b6c2', '#e89aaa', '#d98c7a', '#6b4a3a'],
    },
  },

  // Futter: 1 Batzen kauft `perBuy` Portionen. Jedes Tier frisst 1 Portion pro Nacht.
  foods: {
    carrot:  { name: 'Möhren',         icon: 'carrot',  perBuy: 5 },
    grain:   { name: 'Körner',         icon: 'grain',   perBuy: 5 },
    hay:     { name: 'Heu',            icon: 'hay',     perBuy: 3 },
    pigfeed: { name: 'Schweinefutter', icon: 'pigfeed', perBuy: 5 },
  },

  products: {
    egg:  { name: 'Ei',    icon: 'egg',  price: { min: 1, max: 2, start: 1 } },
    milk: { name: 'Milch', icon: 'milk', price: { min: 1, max: 3, start: 2 } },
  },

  eggsPerHen: [3, 4],

  // Startkapital pro Level
  levels: {
    1: { title: 'Meerschweinchen', goal: { sp: 'gp', adults: 10 },      next: 'Hühnerhof',
         start: { carrots: 10, babies: [10, 20] } },
    2: { title: 'Hühner',          goal: { sp: 'chicken', adults: 10 }, next: 'Kuhweide',
         start: { grain: 10, eggs: [3, 10] } },
    3: { title: 'Kühe',            goal: { sp: 'cow', adults: 5 },      next: 'Schweinestall',  // Ziel in der Beschreibung offen
         start: { hay: 3, calves: 4 } },
    4: { title: 'Schweine',        goal: null,
         start: { pigfeed: 5, piglets: [5, 10] } },
  },

  // Häuser kosten 2 Batzen, alles andere 1 Batzen.
  buildings: {
    carrotBed:  { name: 'Karottenbeet', area: 'gp',      level: 1, cost: 1, max: 3, desc: '+3 Möhren jeden Morgen' },
    fence:      { name: 'Zaun',         area: 'gp',      level: 1, cost: 1, max: 1, desc: 'Der Fuchs kommt seltener' },
    jail:       { name: 'Gefängnis',    area: 'village', level: 1, cost: 2, max: 1, desc: 'Findest du die Räuber, kommen sie hinter Gitter' },
    milker:     { name: 'Melkmaschine', area: 'cow',     level: 3, cost: 1, max: 1, desc: 'Doppelt so viel Milch' },
    shop:       { name: 'Hofladen',     area: 'village', level: 3, cost: 2, max: 1, desc: 'Eier und Milch bringen +1 Batzen' },
    restaurant: { name: 'Restaurant',   area: 'village', level: 3, cost: 2, max: 1, desc: 'Verdient jeden Tag Batzen (je beliebter, desto mehr)' },
    hotel:      { name: 'Hotel',        area: 'village', level: 3, cost: 2, max: 1, desc: 'Verdient jeden Tag doppelt so viel wie das Restaurant' },
    pool:       { name: 'Hotelpool',    area: 'village', level: 3, cost: 1, max: 1, needs: 'hotel', popularity: 1, desc: '+1 Beliebtheit' },
    playground: { name: 'Spielplatz',   area: 'village', level: 3, cost: 1, max: 1, needs: 'restaurant', popularity: 1, desc: '+1 Beliebtheit' },
    mudbath:    { name: 'Schlammsuhle', area: 'pig',     level: 4, cost: 1, max: 1, desc: 'Glückliche Schweine: +1 Batzen beim Verkauf' },
  },

  fox: {
    fromDay: 3,
    chance: 0.3,          // pro Nacht
    fenceFactor: 0.5,     // mit Zaun
    runMs: 4500,          // so lange rennt der Fuchs morgens herum
    restAfterCatch: 5,    // Tage Ruhe, nachdem man ihn erwischt hat
    targets: ['gp', 'chicken'],
  },

  thieves: {
    fromDay: 3,
    chance: 0.25,
    minMoney: 4,
    stealFraction: 0.5,
    maxCoins: 6,          // so viele Münzen fallen auf der Spur herunter
  },

  names: ['Flocke', 'Krümel', 'Muffin', 'Puschel', 'Keks', 'Wuschel', 'Schoki', 'Bella', 'Luna', 'Max',
    'Momo', 'Pünktchen', 'Socke', 'Lotte', 'Fritz', 'Nugget', 'Toffee', 'Hops', 'Mimi', 'Bruno', 'Wolke',
    'Karamell', 'Pepper', 'Zimt', 'Erbse', 'Bohne', 'Tiger', 'Nala', 'Paul', 'Emma', 'Rosi', 'Kiwi',
    'Fussel', 'Pfötchen', 'Speedy', 'Brownie', 'Sternchen', 'Bonbon', 'Gizmo', 'Lilly'],
};
