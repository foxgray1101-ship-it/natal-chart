/* Astronomy and chart construction.
   Positions: Ephemera (MIT), 0.2" data vs JPL DE440.
   Houses: Swiss Ephemeris algorithms exposed by Ephemera. */

import { createEphemera, Body, HouseSystem, Ayanamsa } from "./vendor/ephemera/index.js";

export const SIGNS = [
  { name: "Aries", glyph: "♈", element: "Fire", modality: "Cardinal", color: "#d9785a" },
  { name: "Taurus", glyph: "♉", element: "Earth", modality: "Fixed", color: "#8fae6a" },
  { name: "Gemini", glyph: "♊", element: "Air", modality: "Mutable", color: "#c9b06a" },
  { name: "Cancer", glyph: "♋", element: "Water", modality: "Cardinal", color: "#6a9ec9" },
  { name: "Leo", glyph: "♌", element: "Fire", modality: "Fixed", color: "#d9785a" },
  { name: "Virgo", glyph: "♍", element: "Earth", modality: "Mutable", color: "#8fae6a" },
  { name: "Libra", glyph: "♎", element: "Air", modality: "Cardinal", color: "#c9b06a" },
  { name: "Scorpio", glyph: "♏", element: "Water", modality: "Fixed", color: "#6a9ec9" },
  { name: "Sagittarius", glyph: "♐", element: "Fire", modality: "Mutable", color: "#d9785a" },
  { name: "Capricorn", glyph: "♑", element: "Earth", modality: "Cardinal", color: "#8fae6a" },
  { name: "Aquarius", glyph: "♒", element: "Air", modality: "Fixed", color: "#c9b06a" },
  { name: "Pisces", glyph: "♓", element: "Water", modality: "Mutable", color: "#6a9ec9" }
];

export const HOUSE_SYSTEMS = {
  placidus: { label: "Placidus", value: HouseSystem.Placidus },
  whole: { label: "Whole Sign", value: HouseSystem.WholeSign },
  equal: { label: "Equal", value: HouseSystem.Equal },
  porphyry: { label: "Porphyry", value: HouseSystem.Porphyry },
  koch: { label: "Koch", value: HouseSystem.Koch },
  regiomontanus: { label: "Regiomontanus", value: HouseSystem.Regiomontanus },
  campanus: { label: "Campanus", value: HouseSystem.Campanus },
  alcabitius: { label: "Alcabitius", value: HouseSystem.Alcabitius },
  topocentric: { label: "Topocentric", value: HouseSystem.Topocentric },
  morinus: { label: "Morinus", value: HouseSystem.Morinus },
  meridian: { label: "Meridian", value: HouseSystem.Meridian },
  vehlow: { label: "Vehlow", value: HouseSystem.Vehlow },
  "equal-mc": { label: "Equal from MC", value: HouseSystem.EqualMC },
  "equal-aries": { label: "Equal from Aries", value: HouseSystem.EqualAries }
};

export const ASPECTS = [
  { key: "conjunction", name: "Conjunction", glyph: "☌", angle: 0, orb: 8, color: "#d9b96a", major: true },
  { key: "opposition", name: "Opposition", glyph: "☍", angle: 180, orb: 8, color: "#d9786a", major: true },
  { key: "trine", name: "Trine", glyph: "△", angle: 120, orb: 7, color: "#8fb4d9", major: true },
  { key: "square", name: "Square", glyph: "□", angle: 90, orb: 6, color: "#d9786a", major: true },
  { key: "sextile", name: "Sextile", glyph: "⚹", angle: 60, orb: 5, color: "#8fbf9a", major: true },
  { key: "quincunx", name: "Quincunx", glyph: "⚻", angle: 150, orb: 3, color: "#9a9aa8", major: false },
  { key: "semisextile", name: "Semisextile", glyph: "⚺", angle: 30, orb: 2, color: "#9a9aa8", major: false },
  { key: "semisquare", name: "Semisquare", glyph: "∠", angle: 45, orb: 2, color: "#c9956a", major: false },
  { key: "sesquiquadrate", name: "Sesquiquadrate", glyph: "⚼", angle: 135, orb: 2, color: "#c9956a", major: false }
];

const BODY_SPECS = [
  { key: "Sun", body: Body.Sun, name: "Sun", glyph: "☉", color: "#f2cf7a" },
  { key: "Moon", body: Body.Moon, name: "Moon", glyph: "☽", color: "#c9d4e8" },
  { key: "Mercury", body: Body.Mercury, name: "Mercury", glyph: "☿", color: "#c9b06a" },
  { key: "Venus", body: Body.Venus, name: "Venus", glyph: "♀", color: "#d9a0a0" },
  { key: "Mars", body: Body.Mars, name: "Mars", glyph: "♂", color: "#d9785a" },
  { key: "Jupiter", body: Body.Jupiter, name: "Jupiter", glyph: "♃", color: "#c9a24e" },
  { key: "Saturn", body: Body.Saturn, name: "Saturn", glyph: "♄", color: "#9a9aa8" },
  { key: "Uranus", body: Body.Uranus, name: "Uranus", glyph: "♅", color: "#8fb4d9" },
  { key: "Neptune", body: Body.Neptune, name: "Neptune", glyph: "♆", color: "#7f9fd9" },
  { key: "Pluto", body: Body.Pluto, name: "Pluto", glyph: "♇", color: "#a08a9a" },
  { key: "Chiron", body: Body.Chiron, name: "Chiron", glyph: "⚷", color: "#c9956a" }
];

let ephPromise = null;
export function ensureEphemeris() {
  if (!ephPromise) {
    ephPromise = createEphemera({ module: "core", data: ["01as-chiron"] }).catch((err) => {
      ephPromise = null;
      throw err;
    });
  }
  return ephPromise;
}

export const norm360 = (d) => ((d % 360) + 360) % 360;

export function signOf(lon) {
  const l = norm360(lon);
  return { index: Math.floor(l / 30) % 12, ...SIGNS[Math.floor(l / 30) % 12] };
}

export function formatLon(lon) {
  const l = norm360(lon);
  const d = Math.floor(l % 30);
  const m = Math.floor((l * 60) % 60);
  const s = Math.floor((l * 3600) % 60);
  return `${d}° ${String(m).padStart(2, "0")}′ ${String(s).padStart(2, "0")}″`;
}

export function shortLon(lon) {
  const l = norm360(lon);
  return `${Math.floor(l % 30)}°${String(Math.floor((l * 60) % 60)).padStart(2, "0")}′`;
}

export function formatOffset(minutes) {
  const sign = minutes >= 0 ? "+" : "−";
  const a = Math.abs(minutes);
  const h = Math.floor(a / 60);
  const m = Math.round(a % 60);
  return `UTC${sign}${h}${m ? ":" + String(m).padStart(2, "0") : ""}`;
}

/* ---------------- time zone conversion ---------------- */
export function zoneOffsetMinutes(timeZone, date) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
  const p = {};
  for (const part of dtf.formatToParts(date)) p[part.type] = part.value;
  let hour = Number(p.hour);
  if (hour === 24) hour = 0;
  const asUTC = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), hour, Number(p.minute), Number(p.second));
  return Math.round((asUTC - date.getTime()) / 60000);
}

export function validTimeZone(tz) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz }).format(new Date());
    return true;
  } catch (_) {
    return false;
  }
}

export function localToUtc(y, mo, d, h, mi, timeZone) {
  const base = Date.UTC(y, mo - 1, d, h, mi, 0);
  let ts = base;
  for (let i = 0; i < 5; i++) {
    const off = zoneOffsetMinutes(timeZone, new Date(ts));
    const next = base - off * 60000;
    if (Math.abs(next - ts) < 500) { ts = next; break; }
    ts = next;
  }
  return new Date(ts);
}

export function localParts(date, timeZone) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit"
  });
  const p = {};
  for (const part of dtf.formatToParts(date)) p[part.type] = part.value;
  return { y: Number(p.year), mo: Number(p.month), d: Number(p.day), h: Number(p.hour) % 24, mi: Number(p.minute) };
}

/* ---------------- chart ---------------- */
export async function computeChart(input) {
  const eph = await ensureEphemeris();
  const { y, mo, d, h, mi } = input.local;
  const utc = localToUtc(y, mo, d, h, mi, input.timeZone);
  const jd = eph.utcToJd(
    utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate(),
    utc.getUTCHours(), utc.getUTCMinutes(), utc.getUTCSeconds()
  );
  if (!jd) throw new Error("That civil date could not be converted to a Julian day.");

  const sidereal = input.zodiac === "sidereal";
  const ayanamsa = sidereal ? eph.ayanamsa(Ayanamsa.Lahiri, jd.jdTt) : 0;
  const system = (HOUSE_SYSTEMS[input.houseSystem] || HOUSE_SYSTEMS.placidus).value;

  const hi = eph.housesInfo(jd.jdUt, input.lon, input.lat, system);
  if (!hi || !hi.cusps || hi.cusps.length < 12) throw new Error("House calculation failed for this location.");

  const cusps = hi.cusps.map(c => norm360(c - ayanamsa));
  const ha = eph.houseAngles(jd.jdUt, input.lon, input.lat);
  const angles = {
    asc: norm360(ha.ascendant - ayanamsa),
    mc: norm360(ha.mc - ayanamsa),
    dsc: norm360(ha.ascendant + 180 - ayanamsa),
    ic: norm360(ha.mc + 180 - ayanamsa)
  };
  // Whole Sign houses must begin at 0° of the (sidereal) rising sign.
  if (input.houseSystem === "whole" && sidereal) {
    const start = Math.floor(angles.asc / 30) * 30;
    for (let i = 0; i < 12; i++) cusps[i] = norm360(start + i * 30);
  }

  const nodeBody = input.node === "mean" ? Body.MeanNode : Body.TrueNode;
  const points = [];
  for (const spec of BODY_SPECS) {
    const p = eph.position(spec.body, jd.jdUt);
    if (!p) continue;
    points.push(makePoint(spec, p.longitude - ayanamsa, p.longitudeSpeed, cusps, false));
  }
  const nodeP = eph.position(nodeBody, jd.jdUt);
  if (nodeP) {
    points.push(makePoint({
      key: "NorthNode", name: input.node === "mean" ? "Mean node" : "True node",
      glyph: "☊", color: "#8fbf9a"
    }, nodeP.longitude - ayanamsa, nodeP.longitudeSpeed, cusps, true));
    points.push(makePoint({
      key: "SouthNode", name: "South node", glyph: "☋", color: "#8fbf9a"
    }, nodeP.longitude + 180 - ayanamsa, nodeP.longitudeSpeed, cusps, true));
  }

  const aspects = computeAspects(points);
  const balance = computeBalance(points);

  return {
    input,
    utc,
    jdUt: jd.jdUt,
    jdTt: jd.jdTt,
    timeZoneOffset: zoneOffsetMinutes(input.timeZone, utc),
    ayanamsa,
    sidereal,
    houseSystem: (HOUSE_SYSTEMS[input.houseSystem] || HOUSE_SYSTEMS.placidus).label,
    fallback: hi.fallback,
    cusps,
    angles,
    points,
    aspects,
    balance
  };
}

function makePoint(spec, lon, speed, cusps, isNode) {
  const l = norm360(lon);
  const s = signOf(l);
  return {
    key: spec.key,
    name: spec.name,
    glyph: spec.glyph,
    color: spec.color,
    lon: l,
    speed: speed || 0,
    retro: (speed || 0) < 0,
    sign: s,
    degInSign: l % 30,
    house: houseOf(cusps, l),
    isNode: !!isNode
  };
}

function houseOf(cusps, lon) {
  // House intervals follow the cusps; find the segment containing lon.
  for (let i = 0; i < 12; i++) {
    const a = cusps[i];
    const b = cusps[(i + 1) % 12];
    const span = ((b - a) % 360 + 360) % 360;
    const off = ((lon - a) % 360 + 360) % 360;
    if (off < span || span < 0.0001) return i + 1;
  }
  return 1;
}

function computeAspects(points) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i], b = points[j];
      let sep = Math.abs(a.lon - b.lon);
      if (sep > 180) sep = 360 - sep;
      let best = null;
      for (const asp of ASPECTS) {
        const delta = asp.angle === 0 ? sep : (asp.angle === 180 ? Math.abs(sep - 180) : Math.abs(sep - asp.angle));
        if (delta <= asp.orb && (!best || delta < best.orb)) best = { asp, orb: delta };
      }
      if (best) out.push({ a, b, aspect: best.asp, orb: best.orb });
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

function computeBalance(points) {
  const core = points.filter(p => ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"].includes(p.key));
  const elements = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  const modalities = { Cardinal: 0, Fixed: 0, Mutable: 0 };
  for (const p of core) {
    elements[p.sign.element]++;
    modalities[p.sign.modality]++;
  }
  return { elements, modalities, total: core.length };
}

/* ---------------- wheel ---------------- */
export function wheelSVG(chart) {
  const cx = 350, cy = 350, R = 300, Rin = 252;
  const asc = chart.angles.asc;
  const rad = (lon) => (180 - (lon - asc)) * Math.PI / 180;
  const pt = (lon, r) => [cx + r * Math.cos(rad(lon)), cy + r * Math.sin(rad(lon))];
  const f = (n) => Number(n).toFixed(2);
  const parts = [];
  parts.push(`<svg viewBox="0 0 700 700" role="img" aria-label="Natal chart wheel with signs, houses and planets">`);
  parts.push(`<defs><radialGradient id="wheelBg" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#111b2d"/><stop offset="100%" stop-color="#070b14"/></radialGradient></defs>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${R + 22}" fill="url(#wheelBg)" stroke="#1b2438"/>`);

  // zodiac sectors
  for (let i = 0; i < 12; i++) {
    const a0 = i * 30, a1 = (i + 1) * 30;
    const outer = [], inner = [];
    for (let k = 0; k <= 8; k++) {
      const lon = a0 + (a1 - a0) * k / 8;
      outer.push(pt(lon, R).map(f).join(","));
      inner.push(pt(lon, Rin).map(f).join(","));
    }
    const col = SIGNS[i].color;
    parts.push(`<path d="M ${outer.join(" L ")} L ${inner.reverse().join(" L ")} Z" fill="${col}" fill-opacity="${i % 2 ? 0.045 : 0.085}" stroke="#1c2538" stroke-width="1"/>`);
    const [gx, gy] = pt(a0 + 15, R - 24);
    parts.push(`<text x="${f(gx)}" y="${f(gy)}" fill="${col}" font-size="21" text-anchor="middle" dominant-baseline="middle" font-family="Segoe UI Symbol, Noto Sans Symbols 2, serif">${SIGNS[i].glyph}</text>`);
  }
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#3a4660"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${Rin}" fill="none" stroke="#3a4660"/>`);

  // degree ticks
  for (let deg = 0; deg < 360; deg += 5) {
    const a = pt(deg, Rin), b = pt(deg, Rin - (deg % 30 === 0 ? 9 : 5));
    parts.push(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#2a3550" stroke-width="${deg % 30 === 0 ? 1.4 : .7}"/>`);
  }

  // house cusps
  for (let i = 0; i < 12; i++) {
    const c = chart.cusps[i];
    const p1 = pt(c, Rin), p2 = pt(c, 84);
    const angular = i === 0 || i === 3 || i === 6 || i === 9;
    parts.push(`<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="${angular ? "#d9b96a" : "#3a4660"}" stroke-width="${angular ? 1.7 : .8}" stroke-opacity="${angular ? .9 : .75}"/>`);
  }
  for (let i = 0; i < 12; i++) {
    const a = chart.cusps[i], b = chart.cusps[(i + 1) % 12];
    const span = ((b - a) % 360 + 360) % 360;
    const mid = (a + span / 2) % 360;
    const [hx, hy] = pt(mid, 235);
    parts.push(`<text x="${f(hx)}" y="${f(hy)}" fill="#5b6a86" font-size="10" text-anchor="middle" dominant-baseline="middle" font-family="ui-monospace, monospace">${i + 1}</text>`);
  }

  // aspect lines
  for (const a of chart.aspects) {
    if (!a.aspect.major) continue;
    if (a.aspect.key === "conjunction") continue;
    const p1 = pt(a.a.lon, 78), p2 = pt(a.b.lon, 78);
    const op = Math.max(.12, .55 - a.orb * .055);
    parts.push(`<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="${a.aspect.color}" stroke-width="1.1" stroke-opacity="${op.toFixed(2)}"/>`);
  }

  // collision-aware planet placement
  const sorted = [...chart.points].sort((a, b) => a.lon - b.lon);
  const placed = [];
  for (const p of sorted) {
    let ring = 0;
    const gap = (x, y) => { const d = Math.abs(x - y) % 360; return Math.min(d, 360 - d); };
    while (placed.some(q => q.ring === ring && gap(q.lon, p.lon) < 8) && ring < 3) ring++;
    placed.push({ lon: p.lon, ring });
    const r = 214 - ring * 26;
    const [x, y] = pt(p.lon, r);
    const [tx, ty] = pt(p.lon, Rin);
    parts.push(`<line x1="${f(tx)}" y1="${f(ty)}" x2="${f(x)}" y2="${f(y)}" stroke="${p.color}" stroke-width=".8" stroke-opacity=".55"/>`);
    parts.push(`<g><title>${p.name} — ${p.sign.name} ${formatLon(p.degInSign)} — house ${p.house}${p.retro ? " — retrograde" : ""}</title>`);
    parts.push(`<circle cx="${f(x)}" cy="${f(y)}" r="13" fill="#0a101c" fill-opacity=".82" stroke="${p.color}" stroke-opacity=".35"/>`);
    parts.push(`<text x="${f(x)}" y="${f(y + 1)}" fill="${p.color}" font-size="17" text-anchor="middle" dominant-baseline="middle" font-family="Segoe UI Symbol, Noto Sans Symbols 2, serif">${p.glyph}</text>`);
    if (p.retro) parts.push(`<text x="${f(x + 13)}" y="${f(y - 10)}" fill="#d9786a" font-size="8" font-family="ui-monospace, monospace">R</text>`);
    const [dx, dy] = pt(p.lon, r - 17);
    parts.push(`<text x="${f(dx)}" y="${f(dy)}" fill="#b8b3a6" font-size="7.5" text-anchor="middle" dominant-baseline="middle" font-family="ui-monospace, monospace">${shortLon(p.degInSign)}</text>`);
    parts.push(`</g>`);
  }

  // angle markers
  const angleLabels = [
    { lon: chart.angles.asc, label: "ASC" },
    { lon: chart.angles.mc, label: "MC" },
    { lon: chart.angles.dsc, label: "DSC" },
    { lon: chart.angles.ic, label: "IC" }
  ];
  for (const a of angleLabels) {
    const [x, y] = pt(a.lon, R + 12);
    parts.push(`<text x="${f(x)}" y="${f(y)}" fill="#d9b96a" font-size="9" letter-spacing="1" text-anchor="middle" dominant-baseline="middle" font-family="ui-monospace, monospace">${a.label}</text>`);
    const [x1, y1] = pt(a.lon, R - 1), [x2, y2] = pt(a.lon, R - 8);
    parts.push(`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="#d9b96a" stroke-width="1.2"/>`);
  }

  parts.push(`<circle cx="${cx}" cy="${cy}" r="46" fill="#080d17" stroke="#26314a"/>`);
  parts.push(`<circle cx="${cx}" cy="${cy}" r="2.5" fill="#d9b96a"/>`);
  parts.push(`<line x1="${cx - 34}" y1="${cy}" x2="${cx + 34}" y2="${cy}" stroke="#26314a"/>`);
  parts.push(`<line x1="${cx}" y1="${cy - 34}" x2="${cx}" y2="${cy + 34}" stroke="#26314a"/>`);
  parts.push(`</svg>`);
  return parts.join("");
}
