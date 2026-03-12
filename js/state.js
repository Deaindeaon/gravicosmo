// =========================================================
//  STATE — All shared mutable state
// =========================================================

// DOM references
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const preview = document.getElementById('preview');
const countEl = document.getElementById('count');
const massDisplay = document.getElementById('mass-display');

// Canvas size
let W, H;
function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

// Global mode
let currentMode = 'playground'; // 'playground' | 'cosmos' | 'bigbang'
let paused = false;

// Cosmos mode state
let cosmosZoom = 1.8;
let cosmosPanX = 0;
let cosmosPanY = 0;
let cosmosTimeOffset = 0;
let cosmosTimeSpeed = 1;
let cosmosBodies = {};
let cosmosSelected = null;
let cosmosTrails = {};
const AU_PX = 200;
let cosmosMouseAU = null;
let showCosmosField = false;

// Playground mode state
let bodies = [];
let showTrails = true;
let mergeEnabled = false;
let showGrid = false;
let currentMass = 500;
let dragging = false;
let dragStart = null;
let mousePos = { x: 0, y: 0 };

// Big Bang state
let bb = {
    particles: null,
    darkMatter: null,
    time: 0,
    speed: 1,
    zoom: 1,
    panX: 0,
    panY: 0,
    currentEra: 0,
    lastEraShown: -1,
    showField: false,
    totalParticles: BB_PARTICLE_COUNT,
    stars: null,
    clusterCount: 0,
    maxRadius: 0,
};
