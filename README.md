# NATAL ATLAS — a precise natal chart calculator

A static, browser-only natal chart calculator built on a real ephemeris.

**Live:** https://foxgray1101-ship-it.github.io/natal-chart/

It computes:

- geocentric apparent ecliptic positions for the Sun, Moon, Mercury through Pluto, Chiron, and the true or mean lunar node;
- the Ascendant, Midheaven, Descendant and Imum Coeli;
- fourteen house systems (Placidus by default, Whole Sign, Equal, Porphyry, Koch,
  Regiomontanus, Campanus, Alcabitius, Topocentric, Morinus, Meridian, Vehlow, Equal from
  MC, Equal from Aries);
- tropical or sidereal (Lahiri) longitudes;
- major and minor aspects with configurable orbs;
- a wheel, position tables, house tables, element/modality balance, and a JSON export.

**The astronomy is precise. The astrology is not science.** This page says so in the UI and
in the results. Astrology has no validated mechanism, and controlled studies have not shown
that natal charts predict personality or events better than chance.

## Accuracy

| Layer | Source / accuracy |
|---|---|
| Planetary positions | **Ephemera** 0.2″ ephemeris, MIT, within a fraction of an arcsecond of NASA JPL DE440 over 1550–2650 |
| Chiron and nodes | Ephemera, same data set |
| Houses | Swiss Ephemeris house algorithms exposed by Ephemera (Placidus etc.) |
| Time zones | Browser IANA time-zone database, including historical DST rules |
| Places | GeoNames `cities15000` (CC BY 4.0), or manual latitude/longitude |

Longitudes are apparent, geocentric, and referred to the true equinox of date. Retrograde
motion comes from the instantaneous longitude speed. Sidereal mode subtracts the Lahiri
ayanamsa from tropical longitudes and cusps. Whole Sign sidereal houses are rebuilt from the
sidereal rising sign.

## Limits that matter

- **Birth time.** Four minutes of clock error moves the Ascendant by about one degree. If the
  time is unknown, the Ascendant, MC and house cusps are illustrative; Whole Sign is less
  sensitive. The calculator marks this case explicitly.
- **Historical time zones.** Before standard time was adopted (mostly the 1880s), cities used
  local mean time. The IANA database is good but not a substitute for a birth certificate's
  recorded offset.
- **Polar house systems.** Placidus, Koch and Alcabitius are undefined inside the polar
  circles; Ephemera falls back to Porphyry, and the page says so.
- **Aspects.** Fixed orbs; no midpoints, harmonics, antiscia, or declination parallels.
- **No interpretation.** This is a calculator, not a reading. It does not claim meanings for
  signs, houses or aspects.

## Run locally

ES modules and the WebAssembly/data fetch need an HTTP server — opening `index.html` from
`file://` will not work.

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

No build step, no runtime dependencies beyond the vendored MIT ephemeris.

## Regenerate the city database

Download the GeoNames `cities15000` dump, then:

```bash
curl -O https://download.geonames.org/export/dump/cities15000.zip
unzip cities15000.zip
node tools/build-cities.js cities15000.txt
```

This writes `data/cities.json` (name, ASCII name, country, IANA zone, lat, lon, population).

## Files

```
index.html            the calculator and explanatory sections
style.css             the whole design
app.js                form, city search, time zones, results
astro.js              ephemeris wrapper, chart construction, aspects, wheel SVG
vendor/ephemera/      Ephemera (MIT) — WASM, wrapper, 0.2" data
data/cities.json      GeoNames cities15000 extract (CC BY 4.0)
tools/build-cities.js regenerates the city database
```

## Attribution and license

- **Ephemera** — MIT, © Intellecat. See `vendor/ephemera/LICENSE`.
- **GeoNames** — city data licensed CC BY 4.0. See <https://www.geonames.org/>.
- This project's code and prose — MIT, see `LICENSE`.

No tracking, no server calls, no birth data leaves the browser.
