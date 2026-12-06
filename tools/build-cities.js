/* Build data/cities.json from a GeoNames cities15000 dump.
   Usage: node tools/build-cities.js path/to/cities15000.txt
   Data: GeoNames, CC BY 4.0. */
const fs = require("fs");
const path = require("path");
const src = process.argv[2];
if (!src) { console.error("usage: node tools/build-cities.js cities15000.txt"); process.exit(1); }
const rows = fs.readFileSync(src, "utf8").split(/\r?\n/).filter(Boolean);
const out = [];
for (const line of rows) {
  const f = line.split("\t");
  if (f.length < 18) continue;
  const name = f[1], ascii = f[2], lat = +f[4], lon = +f[5], country = f[8], pop = +f[14] || 0, tz = f[17];
  if (!name || !tz || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
  out.push([name, ascii === name ? "" : ascii, country, tz, +lat.toFixed(4), +lon.toFixed(4), pop]);
}
out.sort((a, b) => b[6] - a[6]);
const doc = {
  meta: {
    source: "GeoNames cities15000",
    url: "https://download.geonames.org/export/dump/cities15000.zip",
    license: "CC BY 4.0",
    count: out.length
  },
  cities: out
};
fs.mkdirSync(path.join(__dirname, "..", "data"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "..", "data", "cities.json"), JSON.stringify(doc));
console.log(`wrote ${out.length} cities, ${(fs.statSync(path.join(__dirname, "..", "data", "cities.json")).size / 1024 / 1024).toFixed(2)} MB`);
