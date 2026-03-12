// =========================================================
//  DATA — NASA Real Data & Big Bang Eras
// =========================================================

// GM values (km³/s²) from JPL Horizons
const NASA_BODIES = {
    Sun:     { name: 'Soleil',   gm: 132712440041.28, mass: 1.989e30, radius: 695700,  color: '#FDB813', displayRadius: 18, isStar: true },
    Mercury: { name: 'Mercure',  gm: 22031.868,       mass: 3.301e23, radius: 2439.7,  color: '#A0826D', displayRadius: 4 },
    Venus:   { name: 'Vénus',    gm: 324858.592,      mass: 4.867e24, radius: 6051.8,  color: '#E8CDA0', displayRadius: 6 },
    Earth:   { name: 'Terre',    gm: 398600.435,      mass: 5.972e24, radius: 6371.0,  color: '#6B93D6', displayRadius: 7 },
    Mars:    { name: 'Mars',     gm: 42828.375,       mass: 6.417e23, radius: 3389.5,  color: '#C1440E', displayRadius: 5 },
    Jupiter: { name: 'Jupiter',  gm: 126686531.9,     mass: 1.898e27, radius: 69911,   color: '#C88B3A', displayRadius: 14 },
    Saturn:  { name: 'Saturne',  gm: 37931206.159,    mass: 5.683e26, radius: 58232,   color: '#E8D191', displayRadius: 12, rings: true },
    Uranus:  { name: 'Uranus',   gm: 5793951.256,     mass: 8.681e25, radius: 25362,   color: '#73C2CB', displayRadius: 9 },
    Neptune: { name: 'Neptune',  gm: 6835099.97,      mass: 1.024e26, radius: 24622,   color: '#3F54BA', displayRadius: 9 },
    Pluto:   { name: 'Pluton',   gm: 869.326,         mass: 1.303e22, radius: 1188.3,  color: '#C9B8A4', displayRadius: 3 },
    Moon:    { name: 'Lune',     gm: 4902.800,        mass: 7.342e22, radius: 1737.4,  color: '#C0C0C0', displayRadius: 3, parent: 'Earth' }
};

const PLANET_KEYS = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const ALL_BODY_KEYS = ['Sun', ...PLANET_KEYS, 'Moon'];

// Big Bang particle counts
const BB_PARTICLE_COUNT = 3000;
const BB_DARK_MATTER_COUNT = 800;

// Cosmic eras — spread out so each phase is visible and readable
const BB_ERAS = [
    { t: 0,     name: 'Singularité',              sub: 'Toute l\'énergie dans une tête d\'épingle — densité infinie', tempK: 1e32 },
    { t: 20,    name: 'Ère de Planck',             sub: 't = 10⁻⁴³s — Les 4 forces sont unifiées', tempK: 1.4e32 },
    { t: 50,    name: 'Inflation Cosmique',        sub: 't = 10⁻³⁶s — L\'univers s\'étend de 10²⁶ fois en 10⁻³²s', tempK: 1e28 },
    { t: 90,    name: 'Soupe Quark-Gluon',         sub: 't = 10⁻¹²s — Plasma primordial de quarks et gluons', tempK: 1e15 },
    { t: 140,   name: 'Baryogenèse',               sub: 't = 10⁻⁶s — Formation des protons et neutrons', tempK: 1e13 },
    { t: 200,   name: 'Nucléosynthèse Primordiale', sub: 't = 3 min — Hydrogène, Hélium, Lithium se forment', tempK: 1e9 },
    { t: 270,   name: 'Recombinaison',             sub: 't = 380 000 ans — L\'univers devient transparent', tempK: 3000 },
    { t: 350,   name: 'Âges Sombres',              sub: 'Pas encore d\'étoiles — la gravité sculpte la matière noire', tempK: 60 },
    { t: 440,   name: 'Premières Étoiles',         sub: 't = 200 millions d\'années — La lumière réapparaît', tempK: 20 },
    { t: 540,   name: 'Formation des Galaxies',    sub: 'La gravité rassemble la matière en structures cosmiques', tempK: 10 },
    { t: 650,   name: 'Toile Cosmique',            sub: 'Filaments, amas — la structure à grande échelle de l\'univers', tempK: 4 },
    { t: 770,   name: 'Univers Actuel',            sub: '13.8 milliards d\'années — Expansion accélérée par l\'énergie sombre', tempK: 2.725 },
];

// Playground constants
const G = 0.5;
const SOFTENING = 5;
const COLORS = [
    '#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff',
    '#ff6bdf', '#ffa94d', '#69dbff', '#b197fc',
    '#ff8787', '#ffe066', '#63e6be', '#74c0fc',
];
