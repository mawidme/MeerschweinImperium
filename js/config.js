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
      price: { min: 1, max: 3, start: 2 }, babyPrice: 1,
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
      space: { base: 7, perExpansion: 3 },
      price: { min: 3, max: 6, start: 4 }, babyPrice: 2,
      colors: ['#ffffff', '#3b2a1e', '#8b5a2b', '#d9c3a5'],
    },
    pig: {
      name: 'Schwein', plural: 'Schweine',
      labels: { f: 'Sau', m: 'Eber', baby: 'Ferkel' },
      icon: 'pig', babyIcon: 'piglet', food: 'pigfeed', eatsStale: true,
      grow: [2, 2], minKeep: 1, sizePx: 44, babyScale: 0.4,
      space: { base: 8, perExpansion: 5 },
      price: { min: 2, max: 4, start: 3 }, babyPrice: 1,
      colors: ['#f4b6c2', '#e89aaa', '#d98c7a', '#6b4a3a'],
    },
  },

  // Futter: 1 B kauft `perBuy` Portionen (+ Supermarkt-Bonus). Jedes Tier braucht 1 Portion pro Tag.
  foods: {
    carrot:  { name: 'Möhren',         icon: 'carrot',  perBuy: 10, buyable: true },
    grain:   { name: 'Körner',         icon: 'grain',   perBuy: 5, buyable: true },
    hay:     { name: 'Heu',            icon: 'hay',     perBuy: 3, buyable: true },
    pigfeed: { name: 'Schweinefutter', icon: 'pigfeed', perBuy: 5, buyable: true },
  },

  // Produkte. Eier werden in Schachteln verkauft (1 B ist die kleinste Einheit).
  products: {
    egg:  { name: 'Eierschachtel', icon: 'egg',  perUnit: 6, price: { min: 1, max: 2, start: 1 } },
    milk: { name: 'Milch',         icon: 'milk', perUnit: 1, price: { min: 1, max: 2, start: 1 } },
  },

  eggsPerHen: [3, 4],

  levels: {
    1: { goal: { sp: 'gp', adults: 10 },      start: { carrots: 10, babies: [10, 20], money: 3 } },
    2: { goal: { sp: 'chicken', adults: 10 }, start: { grain: 10, eggs: [3, 10] } },
    3: { goal: { sp: 'cow', adults: 5 },      start: { hay: 3, calves: 4 } },  // Ziel in der Beschreibung offen
    4: { goal: null,                          start: { pigfeed: 5, piglets: [5, 10] } },
  },

  // ---------- Gebäude & Hilfsmittel ----------
  // cost: Grundpreis (Häuser 2 B, alles andere 1 B).
  // Jedes weitere Exemplar bzw. jede weitere Stufe wird teurer: Preis = aufrunden(cost × costGrowth^Anzahl).
  // kind: 'multi' = mehrere Exemplare, 'upgrade' = ein Gebäude mit Stufen (max = höchste Stufe)
  // place: inside (im Gehege), field (Feld neben dem Gehege), fence (Zaun), machine (beim Vorrat), village (im Dorf)
  // short: ein Wort für die Beschriftung (im Standard-Modus)
  costGrowth: 2,
  buildings: {
    gpHouse:        { name: 'Häuschen',           short: 'Häuschen',  area: 'gp',      level: 1, cost: 2, max: 6, kind: 'multi',   place: 'inside', space: 3, tip: '+3 Platz' },
    gpStall:        { name: 'Stall',              short: 'Stall',     area: 'gp',      level: 1, cost: 2, max: 3, kind: 'multi',   place: 'inside', space: 6, tip: '+6 Platz' },
    expand_gp:      { name: 'Gehege vergrössern', short: 'Grösser',   area: 'gp',      level: 1, cost: 1, max: 3, kind: 'upgrade', expand: true, tip: '+8 Platz' },
    fence:          { name: 'Fuchs-Zaun',         short: 'Zaun',      area: 'gp',      level: 1, cost: 1, max: 3, kind: 'upgrade', place: 'fence', tip: 'Jede Stufe: der Fuchs kommt seltener' },
    carrotBed:      { name: 'Karottenbeet',       short: 'Beet',      area: 'gp',      level: 1, cost: 1, max: 3, kind: 'multi',   place: 'field', yields: { food: 'carrot', n: 3 }, tip: '+3 Möhren pro Tag' },
    feeder_gp:      { name: 'Futterautomat',      short: 'Automat',   area: 'gp',      level: 2, cost: 2, max: 1, kind: 'upgrade', place: 'machine', autoFeed: true, tip: 'Füttert nachts alle, die du vergessen hast' },

    chickenCoop:    { name: 'Hühnerstall',        short: 'Stall',     area: 'chicken', level: 2, cost: 2, max: 3, kind: 'multi',   place: 'inside', space: 6, tip: '+6 Platz' },
    wheatField:     { name: 'Weizenfeld',         short: 'Feld',      area: 'chicken', level: 2, cost: 1, max: 4, kind: 'multi',   place: 'field', yields: { food: 'grain', n: 5 }, tip: '+5 Körner pro Tag' },
    expand_chicken: { name: 'Hof vergrössern',    short: 'Grösser',   area: 'chicken', level: 2, cost: 1, max: 3, kind: 'upgrade', expand: true, tip: '+8 Platz' },
    feeder_chicken: { name: 'Futterautomat',      short: 'Automat',   area: 'chicken', level: 3, cost: 2, max: 1, kind: 'upgrade', place: 'machine', autoFeed: true, tip: 'Füttert nachts alle, die du vergessen hast' },

    expand_cow:     { name: 'Weide vergrössern',  short: 'Grösser',   area: 'cow',     level: 3, cost: 1, max: 3, kind: 'upgrade', expand: true, tip: '+3 Platz' },
    milker:         { name: 'Melkmaschine',       short: 'Melken',    area: 'cow',     level: 3, cost: 1, max: 2, kind: 'upgrade', place: 'machine', tip: 'Jede Stufe: +1 Milch pro Kuh' },
    feeder_cow:     { name: 'Futterautomat',      short: 'Automat',   area: 'cow',     level: 4, cost: 2, max: 1, kind: 'upgrade', place: 'machine', autoFeed: true, tip: 'Füttert nachts alle, die du vergessen hast' },

    expand_pig:     { name: 'Stall vergrössern',  short: 'Grösser',   area: 'pig',     level: 4, cost: 1, max: 3, kind: 'upgrade', expand: true, tip: '+5 Platz' },
    mudbath:        { name: 'Schlammsuhle',       short: 'Suhle',     area: 'pig',     level: 4, cost: 1, max: 3, kind: 'upgrade', place: 'inside', tip: 'Jede Stufe: Schweine bringen +1 B' },
    feeder_pig:     { name: 'Futterautomat',      short: 'Automat',   area: 'pig',     level: 4, cost: 2, max: 1, kind: 'upgrade', place: 'machine', autoFeed: true, tip: 'Füttert nachts alle, die du vergessen hast' },

    // Dorf (Reihenfolge = Bauplatz im Dorf)
    jail:           { name: 'Gefängnis',          short: 'Gefängnis', area: 'village', level: 1, cost: 2, max: 1, kind: 'upgrade', place: 'village', tip: 'Gefundene Räuber kommen hinter Gitter' },
    playground:     { name: 'Spielplatz',         short: 'Spielplatz',area: 'village', level: 2, cost: 2, max: 3, kind: 'upgrade', place: 'village', popularity: 1, tip: 'Jede Stufe: +1 Beliebtheit' },
    supermarket:    { name: 'Supermarkt',         short: 'Supermarkt',area: 'village', level: 2, cost: 2, max: 3, kind: 'upgrade', place: 'village', foodBonus: 2, tip: 'Jede Stufe: +2 Futter pro Einkauf' },
    animalMarket:   { name: 'Tiermarkt',          short: 'Tiermarkt', area: 'village', level: 2, cost: 2, max: 2, kind: 'upgrade', place: 'village', sellBonus: 1, tip: 'Tiere kaufen. Jede Stufe: +1 B beim Tierverkauf' },
    skatepark:      { name: 'Skatepark',          short: 'Skatepark', area: 'village', level: 3, cost: 2, max: 3, kind: 'upgrade', place: 'village', popularity: 1, tip: 'Jede Stufe: +1 Beliebtheit' },
    shop:           { name: 'Hofladen',           short: 'Hofladen',  area: 'village', level: 3, cost: 2, max: 1, kind: 'upgrade', place: 'village', productBonus: 1, tip: 'Eierschachteln und Milch bringen +1 B' },
    restaurant:     { name: 'Restaurant',         short: 'Restaurant',area: 'village', level: 3, cost: 2, max: 5, kind: 'upgrade', place: 'village', tip: 'Verdient jeden Tag: Stufe + halbe Beliebtheit (in B)' },
    hotel:          { name: 'Hotel',              short: 'Hotel',     area: 'village', level: 3, cost: 2, max: 5, kind: 'upgrade', place: 'village', tip: 'Verdient jeden Tag: 2 × Stufe + halbe Beliebtheit (in B)' },
    pool:           { name: 'Hotelpool',          short: 'Pool',      area: 'village', level: 3, cost: 1, max: 3, kind: 'upgrade', place: 'village', needs: 'hotel', popularity: 1, tip: 'Jede Stufe: +1 Beliebtheit' },
  },

  // Tageszeit (echte Uhrzeit) für die Leute in den Gebäuden. Sonst ist Nacht.
  dayTime: { morning: [6, 11], day: [11, 17], evening: [17, 21] },

  // Belebte Umgebung (Millisekunden zwischen zwei Auftritten)
  ambient: { birdEvery: 9000, chaseEvery: 15000 },

  fox: {
    fromDay: 3,
    chance: 0.3,
    fenceFactor: 0.5,     // pro Zaun-Stufe (Stufe 2: 0.25 usw.)
    runMs: 4500,
    restAfterCatch: 5,
    targets: ['gp', 'chicken'],
  },

  thieves: {
    fromDay: 3,
    chance: 0.25,
    minMoney: 4,
    stealFraction: 0.5,
    maxSteal: 20,         // höchstens so viel auf einmal
    maxCoins: 6,
  },

  names: ['Flocke', 'Krümel', 'Muffin', 'Puschel', 'Keks', 'Wuschel', 'Schoki', 'Bella', 'Luna', 'Max',
    'Momo', 'Pünktchen', 'Socke', 'Lotte', 'Fritz', 'Nugget', 'Toffee', 'Hops', 'Mimi', 'Bruno', 'Wolke',
    'Karamell', 'Pepper', 'Zimt', 'Erbse', 'Bohne', 'Tiger', 'Nala', 'Paul', 'Emma', 'Rosi', 'Kiwi',
    'Fussel', 'Pfötchen', 'Speedy', 'Brownie', 'Sternchen', 'Bonbon', 'Gizmo', 'Lilly'],
};
