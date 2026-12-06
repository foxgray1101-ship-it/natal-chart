import {
  computeChart, wheelSVG, ensureEphemeris, SIGNS,
  formatLon, formatOffset, localParts, validTimeZone
} from "./astro.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const form = $("#form");
const statusEl = $("#status");
const submitBtn = $("#submit");
const placeInput = $("#place");
const placeResults = $("#place-results");
const placeChosen = $("#place-chosen");
const latInput = $("#lat");
const lonInput = $("#lon");
const tzInput = $("#tz");
const dateInput = $("#date");
const timeInput = $("#time");
const unknownInput = $("#unknown");

/* ---------------- cities ---------------- */
let cities = null;
let citiesPromise = null;
let selectedCity = null;
let searchTimer = 0;

function normalize(s) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function ensureCities() {
  if (citiesPromise) return citiesPromise;
  citiesPromise = fetch("data/cities.json").then(r => {
    if (!r.ok) throw new Error("city database unavailable");
    return r.json();
  }).then(json => {
    cities = json.cities.map(c => ({ name: c[0], ascii: c[1], country: c[2], tz: c[3], lat: c[4], lon: c[5], pop: c[6], search: normalize(c[0] + " " + (c[1] || "") + " " + c[2]) }));
    return cities;
  }).catch(err => { citiesPromise = null; throw err; });
  return citiesPromise;
}

function searchCities(query) {
  const q = normalize(query);
  if (q.length < 2 || !cities) return [];
  const starts = [], contains = [];
  for (const c of cities) {
    if (c.search.startsWith(q)) starts.push(c);
    else if (c.search.includes(q)) contains.push(c);
    if (starts.length > 80 && contains.length > 80) break;
  }
  return starts.concat(contains).slice(0, 12);
}

function renderPlaceResults(list) {
  if (!list.length) { placeResults.hidden = true; return; }
  placeResults.innerHTML = list.map((c, i) =>
    `<button type="button" role="option" data-i="${i}"><span>${esc(c.name)}, ${esc(c.country)}</span><span class="meta">${esc(c.tz)}</span></button>`
  ).join("");
  placeResults.hidden = false;
  placeResults.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => {
      const c = list[Number(b.dataset.i)];
      selectCity(c);
    });
  });
}

function selectCity(c) {
  selectedCity = c;
  latInput.value = c.lat;
  lonInput.value = c.lon;
  tzInput.value = c.tz;
  placeInput.value = c.name + ", " + c.country;
  placeChosen.textContent = `${c.name}, ${c.country} · ${c.lat.toFixed(4)}°, ${c.lon.toFixed(4)}° · ${c.tz}`;
  placeChosen.hidden = false;
  placeResults.hidden = true;
  setStatus("");
}

function updateSearch() {
  const q = placeInput.value.trim();
  if (q.length < 2) { placeResults.hidden = true; return; }
  if (!cities) {
    setStatus("Loading city database…");
    ensureCities().then(() => { setStatus(""); renderPlaceResults(searchCities(placeInput.value)); })
      .catch(() => setStatus("City search unavailable — enter coordinates manually.", true));
    return;
  }
  renderPlaceResults(searchCities(q));
}

placeInput.addEventListener("focus", () => { ensureCities().catch(() => {}); });
placeInput.addEventListener("input", () => {
  selectedCity = null;
  placeChosen.hidden = true;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(updateSearch, 120);
});
document.addEventListener("click", (e) => {
  if (!placeResults.contains(e.target) && e.target !== placeInput) placeResults.hidden = true;
});

/* ---------------- time zone list ---------------- */
function populateZones() {
  const dl = $("#tzlist");
  let zones = [];
  try {
    zones = Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : [];
  } catch (_) {}
  if (!zones.length) zones = ["UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Athens", "Asia/Tokyo", "Asia/Shanghai", "Asia/Kolkata", "Australia/Sydney", "Africa/Cairo", "America/Sao_Paulo"];
  dl.innerHTML = zones.map(z => `<option value="${esc(z)}"></option>`).join("");
  try {
    tzInput.value = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch (_) { tzInput.value = "UTC"; }
}

/* ---------------- form behaviour ---------------- */
unknownInput.addEventListener("change", () => {
  timeInput.disabled = unknownInput.checked;
  if (unknownInput.checked) timeInput.value = "12:00";
});

$("#example").addEventListener("click", () => {
  $("#name").value = "Example chart";
  dateInput.value = "1990-06-15";
  timeInput.value = "14:30";
  unknownInput.checked = false;
  timeInput.disabled = false;
  latInput.value = "40.7128";
  lonInput.value = "-74.0060";
  tzInput.value = "America/New_York";
  placeInput.value = "New York, United States";
  placeChosen.textContent = "New York, United States · 40.7128°, -74.0060° · America/New_York";
  placeChosen.hidden = false;
  selectedCity = { name: "New York", country: "United States", lat: 40.7128, lon: -74.006, tz: "America/New_York" };
  setStatus("Example loaded. Press Calculate chart.");
  window.scrollTo({ top: $("#calculator").offsetTop - 20, behavior: "smooth" });
});

function setStatus(msg, isError = false) {
  statusEl.textContent = msg || "";
  statusEl.className = "status" + (isError ? " err" : "");
}

function parseDate(v) {
  if (!v) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3] };
}

function parseTime(v) {
  const m = /^(\d{2}):(\d{2})/.exec(v || "");
  if (!m) return null;
  return { h: +m[1], mi: +m[2] };
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const date = parseDate(dateInput.value);
  const time = parseTime(timeInput.value);
  if (!date) { setStatus("Enter a date of birth.", true); dateInput.focus(); return; }
  if (date.y < 1550 || date.y > 2650) { setStatus("The ephemeris covers 1550–2650.", true); return; }
  if (!time) { setStatus("Enter a time of birth, or tick “time unknown”.", true); timeInput.focus(); return; }

  let lat = parseFloat(latInput.value);
  let lon = parseFloat(lonInput.value);
  const tz = (tzInput.value || "").trim();

  if ((!Number.isFinite(lat) || !Number.isFinite(lon)) && placeInput.value.trim()) {
    try {
      await ensureCities();
      const first = searchCities(placeInput.value)[0];
      if (first) {
        lat = first.lat; lon = first.lon;
        latInput.value = lat; lonInput.value = lon;
        tzInput.value = first.tz;
      }
    } catch (_) {}
  }
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) { setStatus("Enter a valid latitude, or choose a city.", true); latInput.focus(); return; }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) { setStatus("Enter a valid longitude, or choose a city.", true); lonInput.focus(); return; }
  if (!tz || !validTimeZone(tz)) { setStatus("Enter a valid IANA time zone, e.g. Europe/London.", true); tzInput.focus(); return; }

  submitBtn.disabled = true;
  setStatus("Computing the chart…");
  try {
    window.__natalStage = "ephemeris";
    await ensureEphemeris();
    window.__natalStage = "compute";
    const chart = await computeChart({
      local: { y: date.y, mo: date.mo, d: date.d, h: time.h, mi: time.mi },
      lat, lon, timeZone: tz,
      houseSystem: $("#houses").value,
      zodiac: $("#zodiac").value,
      node: $("#node").value
    });
    const placeName = selectedCity ? `${selectedCity.name}, ${selectedCity.country}` : placeInput.value.trim() || "Coordinates";
    const lp = localParts(chart.utc, tz);
    const dstShift = lp.y !== date.y || lp.mo !== date.mo || lp.d !== date.d || lp.h !== time.h || Math.abs(lp.mi - time.mi) > 1;
    const meta = {
      name: $("#name").value.trim() || "Natal chart",
      date: `${date.d} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][date.mo - 1]} ${date.y}`,
      time: `${String(time.h).padStart(2, "0")}:${String(time.mi).padStart(2, "0")}`,
      unknown: unknownInput.checked,
      place: placeName,
      lat, lon, tz,
      dstWarning: dstShift ? `The local time ${String(time.h).padStart(2, "0")}:${String(time.mi).padStart(2, "0")} does not exist in ${tz} (daylight-saving gap). The nearest valid instant was used.` : ""
    };
    window.__natalStage = "render";
    window.__natalChart = chart;
    renderResults(chart, meta);
    setStatus("Chart ready.");
    $("#results").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    window.__natalStage = "error";
    console.error(err);
    setStatus(err && err.message ? err.message : "Could not compute the chart.", true);
  } finally {
    submitBtn.disabled = false;
  }
});

/* ---------------- results ---------------- */
function latLabel(lat) {
  return `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? "N" : "S"}`;
}
function lonLabel(lon) {
  return `${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? "E" : "W"}`;
}

function renderResults(chart, meta) {
  const r = $("#results");
  r.hidden = false;
  const pointRows = chart.points.map(p => `
    <tr>
      <td><span class="glyph">${p.glyph}</span> ${esc(p.name)}</td>
      <td><span class="sign">${p.sign.glyph} ${p.sign.name}</span></td>
      <td class="num">${formatLon(p.degInSign)}</td>
      <td class="num house">${p.house}</td>
      <td class="num">${p.speed >= 0 ? "+" : ""}${p.speed.toFixed(3)}°${p.retro ? ' <span class="retro">R</span>' : ""}</td>
      <td class="num">${formatLon(p.lon)}</td>
    </tr>`).join("");

  const houseRows = chart.cusps.map((c, i) => {
    const sIdx = Math.floor(c / 30) % 12;
    const s = SIGNS[sIdx];
    const occ = chart.points.filter(p => p.house === i + 1).map(p => `<span class="glyph" title="${esc(p.name)}">${p.glyph}</span>`).join(" ");
    return `
      <tr>
        <td class="num">${i + 1}</td>
        <td><span class="sign">${s.glyph} ${s.name}</span></td>
        <td class="num">${formatLon(c % 30)}</td>
        <td class="num">${formatLon(c)}</td>
        <td>${occ || '<span style="color:var(--ink-faint)">—</span>'}</td>
      </tr>`;
  }).join("");

  const aspectRows = chart.aspects.map(a => `
    <div class="aspect-row">
      <span class="glyph" title="${esc(a.a.name)}">${a.a.glyph}</span>
      <span class="glyph" title="${esc(a.aspect.name)}">${a.aspect.glyph}</span>
      <span class="glyph" title="${esc(a.b.name)}">${a.b.glyph}</span>
      <span class="name">${esc(a.a.name)} ${esc(a.aspect.name.toLowerCase())} ${esc(a.b.name)}</span>
      <span class="orb">${a.orb.toFixed(2)}°</span>
    </div>`).join("") || `<p class="tiny">No aspects within the selected orbs.</p>`;

  const angle = (label, lon) => {
    const s = SIGNS[Math.floor(lon / 30) % 12];
    return `<div class="angle"><div class="k">${label}</div><div class="v">${s.glyph} ${s.name}</div><div class="s">${formatLon(lon % 30)}</div></div>`;
  };

  const elColors = { Fire: "#d9785a", Earth: "#8fae6a", Air: "#c9b06a", Water: "#6a9ec9" };
  const modColors = { Cardinal: "#d9b96a", Fixed: "#8fb4d9", Mutable: "#8fbf9a" };
  const bars = (obj, colors, total) => Object.entries(obj).map(([k, v]) => `
    <div class="balance-row"><span>${k}</span><span class="bar"><i style="width:${total ? (v / total * 100) : 0}%;background:${colors[k]}"></i></span><span class="n">${v}</span></div>`).join("");

  const notes = [];
  if (chart.fallback) notes.push("<strong>House-system fallback.</strong> Placidus, Koch and Alcabitius are undefined at this latitude; the calculator fell back to Porphyry. Choose Whole Sign or Equal for a stable alternative.");
  if (meta.unknown) notes.push("<strong>Birth time unknown.</strong> 12:00 local time was assumed. The Ascendant, MC, house cusps and Moon degree are illustrative only.");
  if (chart.sidereal) notes.push(`<strong>Sidereal — Lahiri.</strong> ${chart.ayanamsa.toFixed(4)}° was subtracted from tropical longitudes and cusps.`);
  if (meta.dstWarning) notes.push(`<strong>Time zone warning.</strong> ${esc(meta.dstWarning)}`);
  if (chart.timeZoneOffset !== undefined) notes.push(`<strong>Time zone.</strong> ${esc(meta.tz)} at this instant was ${formatOffset(chart.timeZoneOffset)}. Historical offsets are taken from the browser's IANA database.`);

  r.innerHTML = `
  <div class="wrap">
    <div class="report-head">
      <div class="report-title">
        <p class="kicker">Natal chart</p>
        <h2>${esc(meta.name)}</h2>
        <p class="sub">${esc(meta.date)} · ${esc(meta.time)} local · ${esc(meta.place)}</p>
      </div>
      <div class="report-meta">
        <span class="pill gold">${esc(chart.houseSystem)}</span>
        <span class="pill">${chart.sidereal ? "Sidereal · Lahiri" : "Tropical"}</span>
        <span class="pill">${latLabel(meta.lat)} ${lonLabel(meta.lon)}</span>
        <span class="pill">${esc(formatOffset(chart.timeZoneOffset))}</span>
      </div>
    </div>

    <div class="chart-grid">
      <div class="wheel-card">
        <div class="wheel">${wheelSVG(chart)}</div>
        <div class="wheel-legend">
          <span><i class="dot" style="background:#d9b96a"></i>Conjunction</span>
          <span><i class="dot" style="background:#d9786a"></i>Opposition / square</span>
          <span><i class="dot" style="background:#8fb4d9"></i>Trine</span>
          <span><i class="dot" style="background:#8fbf9a"></i>Sextile</span>
          <span>Ascendant at left · zodiac uniform</span>
        </div>
      </div>

      <div class="side">
        <div class="card">
          <h3>Angles</h3>
          <div class="angle-grid">
            ${angle("Ascendant", chart.angles.asc)}
            ${angle("Midheaven", chart.angles.mc)}
            ${angle("Descendant", chart.angles.dsc)}
            ${angle("Imum Coeli", chart.angles.ic)}
          </div>
        </div>

        <div class="card">
          <h3>Balance · ten planets</h3>
          <p class="subhead">Elements</p>
          <div class="balance">${bars(chart.balance.elements, elColors, chart.balance.total)}</div>
          <p class="subhead" style="margin-top:12px">Modalities</p>
          <div class="balance">${bars(chart.balance.modalities, modColors, chart.balance.total)}</div>
        </div>

        <div class="card">
          <h3>Chart data</h3>
          <div class="balance" style="gap:5px">
            <div class="balance-row" style="grid-template-columns:84px 1fr"><span>UTC</span><span class="n" style="text-align:left">${chart.utc.toISOString().replace("T", " ").slice(0, 19)}</span></div>
            <div class="balance-row" style="grid-template-columns:84px 1fr"><span>Julian day</span><span class="n" style="text-align:left">${chart.jdUt.toFixed(5)} UT</span></div>
            <div class="balance-row" style="grid-template-columns:84px 1fr"><span>Ephemeris</span><span class="n" style="text-align:left">0.2″ data · DE440</span></div>
            <div class="balance-row" style="grid-template-columns:84px 1fr"><span>Node</span><span class="n" style="text-align:left">${esc($("#node").selectedOptions[0].textContent)}</span></div>
          </div>
        </div>
      </div>
    </div>

    <div class="tables">
      <div class="table-block">
        <h3>Positions</h3>
        <p class="sub">Geocentric apparent longitude of date. <span style="color:var(--red)">R</span> marks retrograde motion.</p>
        <div class="table-wrap"><table>
          <thead><tr><th>Body</th><th>Sign</th><th>Degree</th><th>House</th><th>Speed / day</th><th>Longitude</th></tr></thead>
          <tbody>${pointRows}</tbody>
        </table></div>
      </div>

      <div class="table-block">
        <h3>Houses · ${esc(chart.houseSystem)}</h3>
        <p class="sub">Cusps are listed in zodiacal order. Occupants are the planets and points above.</p>
        <div class="table-wrap"><table>
          <thead><tr><th>House</th><th>Sign</th><th>Cusp</th><th>Longitude</th><th>Occupants</th></tr></thead>
          <tbody>${houseRows}</tbody>
        </table></div>
      </div>

      <div class="table-block">
        <h3>Aspects</h3>
        <p class="sub">Major and minor aspects within the stated orbs. ${chart.aspects.length} found.</p>
        <div class="aspect-grid">${aspectRows}</div>
      </div>
    </div>

    ${notes.length ? `<div class="notes">${notes.map(n => `<div class="note">${n}</div>`).join("")}</div>` : ""}

    <div class="disclaimer">
      <strong>Not science.</strong> The positions here are precise astronomy. Astrology itself has no validated mechanism, and controlled studies have not shown that natal charts predict personality or events. This calculator is for study, curiosity, and the history of ideas — not medical, financial, or life advice.
    </div>

    <div class="export-row">
      <button class="btn small" id="copy-data" type="button">Copy chart data (JSON)</button>
      <button class="btn small" id="print-chart" type="button">Print / save as PDF</button>
      <span class="status" id="copy-status" role="status"></span>
    </div>
  </div>`;

  $("#print-chart").addEventListener("click", () => window.print());
  $("#copy-data").addEventListener("click", async () => {
    const data = {
      meta,
      utc: chart.utc.toISOString(),
      julianDayUT: chart.jdUt,
      houseSystem: chart.houseSystem,
      zodiac: chart.sidereal ? "sidereal-lahiri" : "tropical",
      ayanamsa: chart.ayanamsa,
      angles: chart.angles,
      cusps: chart.cusps,
      points: chart.points.map(p => ({ name: p.name, longitude: p.lon, sign: p.sign.name, degreeInSign: p.degInSign, house: p.house, speed: p.speed, retrograde: p.retro })),
      aspects: chart.aspects.map(a => ({ a: a.a.name, b: a.b.name, aspect: a.aspect.name, orb: a.orb }))
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      $("#copy-status").textContent = "Copied.";
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = JSON.stringify(data, null, 2);
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      $("#copy-status").textContent = "Copied.";
    }
  });
}

populateZones();
setStatus("");

window.__natalReady = true;
