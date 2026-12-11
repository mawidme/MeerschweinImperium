// =============================================================
//  Meerschwein-Imperium – Konfiguration & Balancing
//  Alle Spielzahlen stehen hier, damit man sie leicht anpassen kann.
//  Währung: B = Batzen
// =============================================================

const CONFIG = {
  saveKey: 'meerschwein-imperium-v2',

  // Testmodus: jeder Neustart (Seite neu laden) = neuer Tag.
  // Ohne Testmodus beginnt ein neuer Tag jeden Morgen um `dayStartsAtHour` Uhr.
  testModeDefault: true,
  dayStartsAtHour: 6,
  maxCatchUpDays: 7,

  starveAfterDays: 2,         // 2 Nächte nicht gefüttert -> verhungert
  freshDays: 3,               // Futter im Vorrat bleibt so viele Tage frisch, danach gammelig
  rotAwayDays: 6,             // danach ist gammeliges Futter ganz weg
  maxAnimalsPerSpecies: 150,  // Schutz gegen zu viele Tiere (Performance)

  // Krankheit bei zu wenig Platz
  sickness: {
    chancePerNight: 0.25,     // Chance pro Tier und Nacht, krank zu werden, wenn es zu eng ist
    dieAfterNights: 3,        // so viele Nächte krank (und immer noch zu eng) -> stirbt
  },

  // ---------- Welt (Vogelperspektive) ----------
  // Jeder Bereich ist ein unregelmässiger Fleck um (x, y) mit Radius r.
  // Gehege wachsen mit jeder Erweiterung (baseScale + growScale * Erweiterungen).
  world: { w: 1800, h: 1200 },
  house: { x: 660, y: 580 },

  areas: {
    gp: {
      name: 'Meerschwein-Gehege', icon: 'gp', x: 330, y: 300, r: 200, level: 1,
      enclosure: true, baseScale: 0.62, growScale: 0.13, ground: '#cfe39a', edge: '#a9c46c',
      fieldAngles: [160, 190, 220],
      deco: [['haybale', 300], ['flower', 330], ['dandelion', 20], ['haybale', 60], ['flower', 100], ['dandelion', 250]],
    },
    chicken: {
      name: 'Hühnerhof', icon: 'chicken', x: 880, y: 280, r: 190, level: 2,
      enclosure: true, baseScale: 0.62, growScale: 0.13, ground: '#ecdca6', edge: '#cdb878',
      fieldAngles: [10, 40, 70, 100],
      deco: [['sunflower', 200], ['flower', 240], ['sunflower', 280], ['bush', 320]],
    },
    forest: {
      name: 'Wald', icon: 'tree', x: 1440, y: 290, r: 210, level: 1,
      enclosure: false, ground: '#3f7d34', edge: '#2d5e26',
      deco: [['tree', 0], ['bush', 50], ['tree', 100], ['mushroom', 150], ['tree', 200], ['tree', 250], ['bush', 300]],
    },
    cow: {
      name: 'Kuhweide', icon: 'cow', x: 360, y: 880, r: 220, level: 3,
      enclosure: true, baseScale: 0.62, growScale: 0.13, ground: '#a9dc78', edge: '#82b752',
      fieldAngles: [],
      deco: [['oak', 0], ['rock', 60], ['flower', 120], ['oak', 180], ['rock', 240], ['flower', 300]],
    },
    pig: {
      name: 'Schweinestall', icon: 'pig', x: 930, y: 860, r: 190, level: 4,
      enclosure: true, baseScale: 0.62, growScale: 0.13, ground: '#b8916c', edge: '#8e6a4a',
      fieldAngles: [],
      deco: [['puddle', 30], ['apple', 100], ['corn', 170], ['puddle', 240], ['apple', 310]],
    },
    village: {
      name: 'Dorf', icon: 'village', x: 1450, y: 880, r: 220, level: 1,
      enclosure: false, ground: '#e2dccb', edge: '#bdb39b',
      deco: [['house2', 20], ['well', 110], ['bush', 160], ['house3', 210], ['bush', 300]],
    },
  },

  // ---------- Tiere ----------
  // grow: Tage bis erwachsen [min, max]. space: Platz im Gehege (base + pro Erweiterung).
  // Babys brauchen halb so viel Platz.
  species: {
    gp: {
      name: 'Meerschweinchen', plural: 'Meerschweinchen',
      labels: { f: 'Weibchen', m: 'Männchen', baby: 'Baby' },
      icon: 'gp', babyIcon: 'gp_baby', food: 'carrot',
      grow: [2, 3], minKeep: 10, sizePx: 30, babyScale: 0.3,
      space: { base: 12, perExpansion: 8 },
      breed: { everyDays: 2, litter: [1, 3] },  // vermehren sich jeden 2. Tag
      price: { min: 1, max: 3, start: 1 }, babyPrice: 1,
      colors: ['#7a4a21', '#e9d3a8', '#2b2b2b', '#f7f7f7', '#c8692b', '#9a9a9a', '#e0a96d'],
    },
    chicken: {
      name: 'Huhn', plural: 'Hühner',
      labels: { f: 'Henne', m: 'Hahn', baby: 'Küken' },
      icon: 'chicken', maleIcon: 'rooster', babyIcon: 'chick', food: 'grain',
      grow: [2, 2], minKeep: 2, sizePx: 30, babyScale: 0.45,
      space: { base: 10, perExpansion: 8 },
      price: { min: 1, max: 2, start: 1 }, babyPrice: 1,
      colors: ['#ffffff', '#b5651d', '#f2c879', '#666666'],
    },
    cow: {
      name: 'Kuh', plural: 'Kühe',
      labels: { f: 'Kuh', m: 'Stier', baby: 'Kalb' },
      icon: 'cow', babyIcon: 'calf', food: 'hay',
      grow: [2, 2], minKeep: 1, sizePx: 54, babyScale: 0.5,
      space: { base: 4, perExpansion: 3 },
      price: { min: 2, max: 5, start: 3 }, babyPrice: 1,
      colors: ['#ffffff', '#3b2a1e', '#8b5a2b', '#d9c3a5'],
    },
    pig: {
      name: 'Schwein', plural: 'Schweine',
      labels: { f: 'Sau', m: 'Eber', baby: 'Ferkel' },
      icon: 'pig', babyIcon: 'piglet', food: 'pigfeed', eatsStale: true,
      grow: [2, 2], minKeep: 1, sizePx: 44, babyScale: 0.4,
      space: { base: 6, perExpansion: 5 },
      price: { min: 1, max: 4, start: 2 }, babyPrice: 1,
      colors: ['#f4b6c2', '#e89aaa', '#d98c7a', '#6b4a3a'],
    },
  },

  // Futter: buyable -> 1 B kauft `perBuy` Portionen. Jedes Tier braucht 1 Portion pro Tag.
  foods: {
    carrot:  { name: 'Möhren',         icon: 'carrot',  perBuy: 5, buyable: true },
    grain:   { name: 'Körner',         icon: 'grain',   perBuy: 5, buyable: false },  // nur vom Weizenfeld
    hay:     { name: 'Heu',            icon: 'hay',     perBuy: 3, buyable: true },
    pigfeed: { name: 'Schweinefutter', icon: 'pigfeed', perBuy: 5, buyable: true },
  },

  products: {
    egg:  { name: 'Ei',    icon: 'egg',  price: { min: 0.5, max: 0.5, start: 0.5 }, shopBonus: 0.5 },
    milk: { name: 'Milch', icon: 'milk', price: { min: 1, max: 3, start: 2 }, shopBonus: 1 },
  },

  eggsPerHen: [3, 4],

  levels: {
    1: { goal: { sp: 'gp', adults: 10 },      start: { carrots: 10, babies: [10, 20] } },
    2: { goal: { sp: 'chicken', adults: 10 }, start: { grain: 10, eggs: [3, 10] } },
    3: { goal: { sp: 'cow', adults: 5 },      start: { hay: 3, calves: 4 } },  // Ziel in der Beschreibung offen
    4: { goal: null,                          start: { pigfeed: 5, piglets: [5, 10] } },
  },

  // ---------- Gebäude & Hilfsmittel ----------
  // Häuser kosten 2 B, alles andere 1 B.
  // place: wo es gezeichnet wird -> inside (im Gehege), field (Feld neben dem Gehege),
  //        fence (Zaun ums Gehege), machine (beim Vorrat), village (im Dorf)
  buildings: {
    gpHouse:        { name: 'Häuschen',           area: 'gp',      level: 1, cost: 2, max: 4, place: 'inside', space: 3, tip: '+3 Platz' },
    gpStall:        { name: 'Stall',              area: 'gp',      level: 1, cost: 2, max: 2, place: 'inside', space: 6, tip: '+6 Platz' },
    expand_gp:      { name: 'Gehege vergrössern', area: 'gp',      level: 1, cost: 1, max: 3, expand: true, tip: '+8 Platz' },
    fence:          { name: 'Fuchs-Zaun',         area: 'gp',      level: 1, cost: 1, max: 1, place: 'fence', tip: 'Der Fuchs kommt seltener' },
    carrotBed:      { name: 'Karottenbeet',       area: 'gp',      level: 1, cost: 1, max: 3, place: 'field', yields: { food: 'carrot', n: 3 }, tip: '+3 Möhren pro Tag' },
    feeder_gp:      { name: 'Futterautomat',      area: 'gp',      level: 2, cost: 1, max: 1, place: 'machine', autoFeed: true, tip: 'Füttert nachts alle, die du vergessen hast' },

    wheatField:     { name: 'Weizenfeld',         area: 'chicken', level: 2, cost: 1, max: 4, place: 'field', yields: { food: 'grain', n: 5 }, tip: '+5 Körner pro Tag' },
    expand_chicken: { name: 'Hof vergrössern',    area: 'chicken', level: 2, cost: 1, max: 3, expand: true, tip: '+8 Platz' },
    feeder_chicken: { name: 'Futterautomat',      area: 'chicken', level: 3, cost: 1, max: 1, place: 'machine', autoFeed: true, tip: 'Füttert nachts alle, die du vergessen hast' },

    expand_cow:     { name: 'Weide vergrössern',  area: 'cow',     level: 3, cost: 1, max: 3, expand: true, tip: '+3 Platz' },
    milker:         { name: 'Melkmaschine',       area: 'cow',     level: 3, cost: 1, max: 1, place: 'machine', tip: 'Doppelt so viel Milch' },
    feeder_cow:     { name: 'Futterautomat',      area: 'cow',     level: 4, cost: 1, max: 1, place: 'machine', autoFeed: true, tip: 'Füttert nachts alle, die du vergessen hast' },

    expand_pig:     { name: 'Stall vergrössern',  area: 'pig',     level: 4, cost: 1, max: 3, expand: true, tip: '+5 Platz' },
    mudbath:        { name: 'Schlammsuhle',       area: 'pig',     level: 4, cost: 1, max: 1, place: 'inside', tip: 'Schweine bringen +1 B beim Verkauf' },
    feeder_pig:     { name: 'Futterautomat',      area: 'pig',     level: 4, cost: 1, max: 1, place: 'machine', autoFeed: true, tip: 'Füttert nachts alle, die du vergessen hast' },

    jail:           { name: 'Gefängnis',          area: 'village', level: 1, cost: 2, max: 1, place: 'village', tip: 'Gefundene Räuber kommen hinter Gitter' },
    shop:           { name: 'Hofladen',           area: 'village', level: 3, cost: 2, max: 1, place: 'village', tip: 'Eier +0.5 B, Milch +1 B' },
    restaurant:     { name: 'Restaurant',         area: 'village', level: 3, cost: 2, max: 1, place: 'village', tip: 'Verdient jeden Tag B (Beliebtheit)' },
    hotel:          { name: 'Hotel',              area: 'village', level: 3, cost: 2, max: 1, place: 'village', tip: 'Verdient jeden Tag 2× Beliebtheit B' },
    pool:           { name: 'Hotelpool',          area: 'village', level: 3, cost: 1, max: 1, place: 'village', needs: 'hotel', popularity: 1, tip: '+1 Beliebtheit' },
    playground:     { name: 'Spielplatz',         area: 'village', level: 3, cost: 1, max: 1, place: 'village', needs: 'restaurant', popularity: 1, tip: '+1 Beliebtheit' },
  },

  fox: {
    fromDay: 3,
    chance: 0.3,
    fenceFactor: 0.4,     // mit Zaun
    runMs: 4500,
    restAfterCatch: 5,
    targets: ['gp', 'chicken'],
  },

  thieves: {
    fromDay: 3,
    chance: 0.25,
    minMoney: 4,
    stealFraction: 0.5,
    maxCoins: 6,
  },

  names: ['Flocke', 'Krümel', 'Muffin', 'Puschel', 'Keks', 'Wuschel', 'Schoki', 'Bella', 'Luna', 'Max',
    'Momo', 'Pünktchen', 'Socke', 'Lotte', 'Fritz', 'Nugget', 'Toffee', 'Hops', 'Mimi', 'Bruno', 'Wolke',
    'Karamell', 'Pepper', 'Zimt', 'Erbse', 'Bohne', 'Tiger', 'Nala', 'Paul', 'Emma', 'Rosi', 'Kiwi',
    'Fussel', 'Pfötchen', 'Speedy', 'Brownie', 'Sternchen', 'Bonbon', 'Gizmo', 'Lilly'],
};
