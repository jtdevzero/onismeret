/* Időjárás a síterepen: az Open-Meteo válaszainak ellenőrzött feldolgozása és a síeléshez fontos jelzések.
   Tiszta függvények. A szolgáltatás válasza idegen adat: mezőnként ellenőrizzük, a hibás rész kimarad. */

const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const DAILY = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'snowfall_sum',
  'precipitation_sum',
  'wind_speed_10m_max',
  'wind_gusts_10m_max',
  'uv_index_max',
];
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/* A helykereső címe. A keresett szöveg legfeljebb 60 karakter. */
export function geoUrl(name) {
  const q = str(name, 60);
  if (q.length < 2) return null;
  return `${GEO}?name=${encodeURIComponent(q)}&count=6&language=hu&format=json`;
}

/* Az előrejelzés címe. place: { lat, lon } · elevation: a pálya magassága méterben (nem kötelező). */
export function forecastUrl(place, elevation) {
  const lat = num(place && place.lat, -90, 90),
    lon = num(place && place.lon, -180, 180);
  if (lat == null || lon == null) return null;
  const el = num(elevation, 0, 5000);
  return (
    `${FORECAST}?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    (el != null ? `&elevation=${Math.round(el)}` : '') +
    `&daily=${DAILY.join(',')}&timezone=auto&forecast_days=7`
  );
}

/* A helykereső válasza → [{ name, region, country, lat, lon, elevation }] (legfeljebb 6, csak az érvényesek). */
export function parsePlaces(json) {
  const list = json && Array.isArray(json.results) ? json.results : [];
  const out = [];
  for (const r of list.slice(0, 6)) {
    if (!r || typeof r !== 'object') continue;
    const lat = num(r.latitude, -90, 90),
      lon = num(r.longitude, -180, 180),
      name = str(r.name, 80);
    if (lat == null || lon == null || !name) continue;
    out.push({
      name,
      region: str(r.admin1, 80),
      country: str(r.country, 60),
      lat,
      lon,
      elevation: num(r.elevation, -500, 9000),
    });
  }
  return out;
}

/* Az előrejelzés válasza → { elevation, days: [{ date, code, tmax, tmin, snow, precip, wind, gust, uv }] } vagy null. */
export function parseForecast(json) {
  const d = json && json.daily;
  if (!d || typeof d !== 'object' || !Array.isArray(d.time)) return null;
  const col = k => (Array.isArray(d[k]) ? d[k] : []);
  const days = [];
  for (let i = 0; i < Math.min(d.time.length, 10); i++) {
    const date = typeof d.time[i] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.time[i]) ? d.time[i] : null;
    const tmax = num(col('temperature_2m_max')[i], -80, 60),
      tmin = num(col('temperature_2m_min')[i], -80, 60);
    if (!date || tmax == null || tmin == null) continue;
    const code = col('weather_code')[i];
    days.push({
      date,
      code: Number.isInteger(code) && code >= 0 && code <= 99 ? code : null,
      tmax,
      tmin,
      snow: num(col('snowfall_sum')[i], 0, 500),
      precip: num(col('precipitation_sum')[i], 0, 1000),
      wind: num(col('wind_speed_10m_max')[i], 0, 400),
      gust: num(col('wind_gusts_10m_max')[i], 0, 400),
      uv: num(col('uv_index_max')[i], 0, 20),
    });
  }
  return days.length ? { elevation: num(json.elevation, -500, 9000), days } : null;
}

/* WMO időjáráskód → { label, kind: 'sunny' | 'mixed' | 'fog' | 'snow' | 'wet' | 'storm' } */
export function codeInfo(code) {
  if (code === 0) return { label: 'Derült', kind: 'sunny' };
  if (code === 1) return { label: 'Többnyire napos', kind: 'sunny' };
  if (code === 2) return { label: 'Változóan felhős', kind: 'mixed' };
  if (code === 3) return { label: 'Borult', kind: 'mixed' };
  if (code === 45 || code === 48) return { label: 'Köd', kind: 'fog' };
  if (code >= 51 && code <= 57) return { label: 'Szitálás', kind: 'wet' };
  if (code >= 61 && code <= 67) return { label: 'Eső', kind: 'wet' };
  if (code >= 71 && code <= 77) return { label: 'Havazás', kind: 'snow' };
  if (code >= 80 && code <= 82) return { label: 'Záporeső', kind: 'wet' };
  if (code === 85 || code === 86) return { label: 'Hózápor', kind: 'snow' };
  if (code >= 95 && code <= 99) return { label: 'Zivatar', kind: 'storm' };
  return { label: 'Nincs adat', kind: 'mixed' };
}

/* Egy nap → a felszerelésajánló bemenete: { temp, weather } (a js/core/gear.js kulcsaival). */
export function gearInputs(day) {
  const avg = (day.tmax + day.tmin) / 2;
  const temp = avg < -10 ? 'arctic' : avg < -3 ? 'cold' : avg <= 3 ? 'mild' : 'spring';
  const kind = codeInfo(day.code).kind;
  const weather =
    kind === 'sunny' ? 'sunny' : kind === 'mixed' ? 'mixed' : kind === 'wet' || kind === 'storm' ? 'wet' : 'snow';
  return { temp, weather };
}

/* Síeléshez fontos jelzések egy napra. → [{ id, level: 'info' | 'warn', text }] */
export function dayNotes(day) {
  const out = [];
  if (day.gust != null && day.gust >= 70)
    out.push({
      id: 'wind',
      level: 'warn',
      text: 'Viharos széllökések: a felső liftek leállhatnak, a gerincen veszélyes.',
    });
  else if (day.gust != null && day.gust >= 45)
    out.push({ id: 'wind', level: 'info', text: 'Erős szél: a liften hidegebbnek érződik, vigyél arcvédőt.' });
  if (day.snow != null && day.snow >= 20)
    out.push({
      id: 'snow',
      level: 'warn',
      text: 'Sok friss hó: a pályán kívül megnő a lavinaveszély, maradj a jelzett pályán.',
    });
  else if (day.snow != null && day.snow >= 5)
    out.push({ id: 'snow', level: 'info', text: 'Friss hó várható: puhább, lassabb pálya.' });
  if (day.tmin <= -15)
    out.push({
      id: 'cold',
      level: 'warn',
      text: 'Nagy hideg: fagyásveszély az arcon és az ujjakon, tarts melegedő szünetet.',
    });
  if (day.tmax >= 5)
    out.push({ id: 'warm', level: 'info', text: 'Olvadás: délutánra latyakos, nehéz hó; reggel csússz.' });
  if (day.uv != null && day.uv >= 6)
    out.push({ id: 'uv', level: 'info', text: 'Erős UV: naptej és ajakvédő kell, a hó is visszaveri a fényt.' });
  const kind = codeInfo(day.code).kind;
  if (kind === 'fog')
    out.push({ id: 'fog', level: 'info', text: 'Köd: rossz látás, sárga vagy narancs lencse, lassabb tempó.' });
  if (kind === 'storm')
    out.push({ id: 'storm', level: 'warn', text: 'Zivatar: a liftek leállhatnak, ne maradj a gerincen.' });
  return out;
}

/* A tárolt előrejelzés kora órában (a „frissítve” kiíráshoz és az elavulás jelzéséhez). */
export const ageHours = (fetchedAt, now = Date.now()) => Math.max(0, Math.round((now - fetchedAt) / 3600000));

/* Hány nap múlva van a megadott nap a maihoz képest (helyi naptári napok szerint). date: 'ÉÉÉÉ-HH-NN'. */
export function dayOffset(date, now = new Date()) {
  const [y, m, d] = date.split('-').map(Number);
  const a = Date.UTC(y, m - 1, d),
    b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((a - b) / 86400000);
}
