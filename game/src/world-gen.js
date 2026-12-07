// Seeded star-system generation: zones, site types, yields and hazards.
export const WORLD_RADIUS = 4300;
export const SITE_KINDS = {
  home:     { label: 'HOME STATION', color: '#ffd166', glow: '#ff9f43', radius: 46 },
  ocean:    { label: 'OCEAN WORLD',  color: '#2ea8ff', glow: '#7fe7ff', radius: 52 },
  ice:      { label: 'ICE WORLD',    color: '#bfefff', glow: '#ffffff', radius: 44 },
  lava:     { label: 'LAVA WORLD',   color: '#ff6b35', glow: '#ffc53d', radius: 48 },
  desert:   { label: 'DESERT WORLD', color: '#e0a458', glow: '#ffd9a0', radius: 46 },
  crystal:  { label: 'CRYSTAL FIELD',color: '#c77dff', glow: '#f3c4ff', radius: 42 },
  gas:      { label: 'RINGED GIANT', color: '#f2c48d', glow: '#ffe3b3', radius: 78 },
  derelict: { label: 'DERELICT',     color: '#9fb3c8', glow: '#ffd166', radius: 36 },
  comet:    { label: 'COMET',        color: '#a8f0ff', glow: '#ffffff', radius: 30 },
  anomaly:  { label: 'ANOMALY',      color: '#7b2ff7', glow: '#ff4ecd', radius: 54 },
  jungle:   { label: 'VERDANT WORLD',color: '#35d07f', glow: '#b6ffd9', radius: 50 },
  storm:    { label: 'STORM WORLD',  color: '#5f7cff', glow: '#a9c6ff', radius: 56 },
};
const NAME_A = ['Vey','Ora','Kel','Thren','Mira','Sable','Iona','Rook','Astra','Noct','Pell','Varn','Echo','Lumen','Cinder','Halo','Drift','Opal','Fen','Quill'];
const NAME_B = ['ara','is','une','oth','ia','ek','ora','an','ys','erra','une','ix','alis','ova','eth'];
const NAME_C = ['Reach','Shoal','Crown','Deep','Gate','Spire','Hollow','Verge','Anchor','Bloom','Vault','Crossing'];

export function seededRandom(seed) {
  let s = seed >>> 0;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
export function siteName(rand, index) {
  const a = NAME_A[Math.floor(rand() * NAME_A.length)];
  const b = NAME_B[Math.floor(rand() * NAME_B.length)];
  const c = NAME_C[Math.floor(rand() * NAME_C.length)];
  return index % 3 === 0 ? `${a}${b} ${c}` : `${a}${b}-${index + 3}`;
}
function makeSite(id, kind, x, y, zone, rand, fixed = {}) {
  const zoneMul = zone === 'outer' ? 2.6 : zone === 'mid' ? 1.6 : 1;
  const base = {
    ocean: [16, 4, 0], ice: [13, 3, 6], lava: [18, 9, 0], desert: [11, 8, 4],
    crystal: [22, 12, 0], gas: [20, 5, 14], derelict: [8, 14, 26], comet: [14, 6, 10],
    anomaly: [34, 16, 0], jungle: [18, 6, 8], storm: [21, 7, 6], home: [0, 0, 0],
  }[kind];
  return {
    id, kind, x, y, zone,
    name: fixed.name || siteName(rand, id),
    radius: fixed.radius || SITE_KINDS[kind].radius * (0.85 + rand() * 0.4),
    science: Math.round(base[0] * zoneMul * (0.85 + rand() * 0.4)),
    scrap: Math.round(base[1] * zoneMul * (0.8 + rand() * 0.5)),
    fuelYield: Math.round(base[2] * (zone === 'outer' ? 1.4 : 1)),
    risk: kind === 'anomaly' ? 3 : kind === 'lava' || kind === 'storm' ? 2
      : zone === 'outer' ? 2 : zone === 'mid' ? 1 : 0,
    surveyed: false,
    revealed: zone === 'inner',
    seed: Math.floor(rand() * 1e9),
    ring: kind === 'gas' || rand() < 0.12,
    moons: kind === 'gas' ? 3 : rand() < 0.35 ? 1 : 0,
    hazardRadius: kind === 'anomaly' ? 300 : kind === 'storm' ? 240 : 0,
  };
}
export function generateStarSystem(seed = 20261207) {
  const rand = seededRandom(seed);
  const sites = [];
  sites.push(makeSite(0, 'home', 0, 0, 'inner', rand, { name: 'Hearth Station', radius: 48 }));
  // Hand-placed neighbours so the first frame already reads as exploration.
  const near = [
    ['ocean', 540, -230], ['ice', -260, 40], ['crystal', 720, 190],
    ['desert', 40, 360], ['derelict', 820, -60], ['gas', 1050, -520],
  ];
  near.forEach(([kind, x, y], i) => sites.push(makeSite(i + 1, kind, x, y, 'inner', rand)));
  const midKinds = ['jungle', 'lava', 'comet', 'storm', 'ocean', 'derelict', 'ice', 'crystal', 'desert', 'gas'];
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + rand() * 0.45;
    const dist = 1450 + rand() * 750;
    sites.push(makeSite(sites.length, midKinds[i], Math.cos(ang) * dist, Math.sin(ang) * dist, 'mid', rand));
  }
  const outerKinds = ['anomaly', 'crystal', 'lava', 'gas', 'storm', 'derelict', 'comet', 'jungle', 'anomaly', 'ocean', 'ice'];
  for (let i = 0; i < 11; i++) {
    const ang = (i / 11) * Math.PI * 2 + 0.3 + rand() * 0.4;
    const dist = 2650 + rand() * 1250;
    sites.push(makeSite(sites.length, outerKinds[i], Math.cos(ang) * dist, Math.sin(ang) * dist, 'outer', rand));
  }
  return sites;
}
export function zoneAtDistance(dist) {
  if (dist < 1250) return 'INNER REACH — SAFE';
  if (dist < 2450) return 'MID REACH — RICHER, ROUGHER';
  return 'OUTER DARK — RICH · DANGEROUS';
}
export function estimateRouteFuel(fromX, fromY, site, efficiency = 1) {
  const dist = Math.hypot(site.x - fromX, site.y - fromY);
  return { dist: Math.round(dist), fuel: Math.ceil((dist / 95) * efficiency) };
}
