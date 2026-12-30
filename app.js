'use strict';

/* ------------------------------------------------------------------ helpers */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
const dayDiff = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const today = () => iso(new Date());
const fmt = (s, o = { day: 'numeric', month: 'short' }) => toDate(s).toLocaleDateString('en-GB', o);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TYPES = { prep: 'Prepare', sow: 'Sow', plant: 'Plant', care: 'Look after', harvest: 'Harvest', own: 'My own job' };
const DRY = { 3: 'Loves hot and dry', 2: 'Copes with dry spells', 1: 'Needs regular water' };
const STATUS = { planned: 'Planned', sown: 'Sown', growing: 'Growing', finished: 'Finished' };
const WORK = { 1: 'Little work', 2: 'Some work', 3: 'Needs attention most days' };
const MINS = { prep: 30, sow: 15, plant: 25, care: 20, harvest: 0, own: 15 };
const WEEK = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];
const DRYMODE = { auto: 'Automatic', on: 'On', off: 'Off' };
const REPEAT = { none: 'Just once', week: 'Every week', month: 'Every month', year: 'Every year' };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const cropOf = (id) => CROPS.find((c) => c.id === id);

/* -------------------------------------------------------------------- state */
const KEY = 'my-garden-v1';
const blank = () => ({ v: 1, plants: [], own: [], done: {}, moved: {}, dry: 'auto', days: [6, 0], hours: 2, round: 2, place: null, lastBackup: null, started: today() });
let S = load();
const ui = { tab: 'today', kind: 'pick', month: today().slice(0, 7), day: today(), calView: 'month', picks: new Set() };
let weather = cachedWeather();
let plan = null;
let undo = null;

function load() {
  try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return blank(); }
}

/* Accepts only the shapes we expect, so a damaged backup cannot break the app. */
function clean(raw) {
  if (!raw || raw.v !== 1 || !Array.isArray(raw.plants)) throw new Error('Not a garden backup');
  const isDate = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);
  const text = (s, n = 2000) => String(s ?? '').slice(0, n);
  const dates = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => isDate(v)));
  const b = blank();
  b.plants = raw.plants.filter((p) => p && p.id && p.name).map((p) => ({
    id: text(p.id, 40), crop: cropOf(p.crop) ? p.crop : null, name: text(p.name, 80), variety: text(p.variety, 80),
    place: PLACES[p.place] ? p.place : 'ground', notes: text(p.notes), year: Number(p.year) || new Date().getFullYear(),
    have: !!p.have, added: isDate(p.added) ? p.added : today(), status: STATUS[p.status] ? p.status : 'planned',
    water: Math.min(60, Math.max(0, Number(p.water) || 0)), watered: isDate(p.watered) ? p.watered : null
  }));
  b.own = (Array.isArray(raw.own) ? raw.own : []).filter((j) => j && j.id && j.title && isDate(j.date)).map((j) => ({
    id: text(j.id, 40), title: text(j.title, 120), notes: text(j.notes), date: j.date, repeat: REPEAT[j.repeat] ? j.repeat : 'none'
  }));
  b.done = dates(raw.done);
  b.moved = dates(raw.moved);
  b.dry = DRYMODE[raw.dry] ? raw.dry : 'auto';
  const days = (Array.isArray(raw.days) ? raw.days : []).filter((d) => WEEK.some(([k]) => k === d));
  if (days.length) b.days = [...new Set(days)];
  b.hours = [1, 2, 3, 4].includes(raw.hours) ? raw.hours : 2;
  b.round = raw.round === 1 ? 1 : 2;
  if (raw.place && Number.isFinite(raw.place.lat) && Number.isFinite(raw.place.lon)) b.place = { lat: raw.place.lat, lon: raw.place.lon };
  b.lastBackup = isDate(raw.lastBackup) ? raw.lastBackup : null;
  b.started = isDate(raw.started) ? raw.started : today();
  return b;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { toast('Could not save. The iPad may be out of space.'); }
}
function commit(message, before) {
  plan = null; save(); render();
  if (message) toast(message, before);
}
const snapshot = () => JSON.stringify(S);

/* --------------------------------------------------------------------- jobs */
function makeJob(id, type, start, end, title, detail, plant, o = {}) {
  const moved = S.moved[id];
  if (moved) { start = moved; if (end < start) end = start; }
  return { id, type, start, end, title, detail, plant, moved: !!moved, weekly: !!o.weekly, mins: o.mins || (o.weekly ? 10 : MINS[type]), done: S.done[id] || null };
}

const isGardenDay = (d) => S.days.includes(toDate(d).getDay());
const byWeek = () => WEEK.map(([d]) => d).filter((d) => S.days.includes(d));

/* One job for a normal task, or one a week for a weekly one. */
function expand(id, type, a, b, title, detail, plant, o = {}) {
  if (!o.weekly) return [makeJob(id, type, a, b, title, detail, plant, o)];
  const out = [], first = byWeek()[0];
  for (let d = a; d <= b; d = addDays(d, 1)) {
    if (toDate(d).getDay() === first && !(plant && d < plant.added)) out.push(makeJob(`${id}:${d}`, type, d, d, title, detail, plant, o));
  }
  return out;
}

/* Shares the heavier jobs out over the garden days, most urgent first, without
   overfilling a day. Undone jobs simply roll on to the next garden day. */
function schedule() {
  if (plan) return plan;
  const t = today(), limit = S.hours * 60, used = {}, map = new Map();
  const queue = [];
  for (const j of jobsBetween(addDays(t, -21), addDays(t, 420))) {
    if (j.type === 'harvest') continue;
    if (j.done || j.type === 'own' || j.weekly || j.moved) {
      const d = j.done || (j.moved && j.start < t && !j.weekly ? t : j.start);
      map.set(j.id, d); used[d] = (used[d] || 0) + j.mins;
    } else if (!skipLate(j, t)) queue.push(j);
  }
  queue.sort((a, b) => a.end.localeCompare(b.end));
  for (let i = 0, d = t; i <= 420 && queue.length; i++, d = addDays(d, 1)) {
    if (!isGardenDay(d)) continue;
    for (let k = 0; k < queue.length; k++) {
      const j = queue[k];
      if (j.start > d) continue;
      const u = used[d] || 0;
      if (u && u + j.mins > limit && j.end >= addDays(d, 7)) continue;
      map.set(j.id, d); used[d] = u + j.mins; queue.splice(k--, 1);
    }
  }
  return (plan = map);
}
function skipLate(j, t) {
  const st = j.plant && j.plant.status;
  if (j.type === 'plant' && st === 'growing') return true;
  return j.end < t && (j.type === 'care' || st === 'growing' || st === 'sown' && j.type !== 'plant');
}
const planOf = (j) => schedule().get(j.id) || j.start;
function jobsOn(from, to) {
  return jobsBetween(addDays(from, -450), addDays(to, 1)).filter((j) => { const d = planOf(j); return d >= from && d <= to; })
    .sort((a, b) => planOf(a).localeCompare(planOf(b)));
}

function jobsBetween(from, to) {
  const out = [];
  const y0 = +from.slice(0, 4) - 1, y1 = +to.slice(0, 4);
  const push = (j) => { if (j.start <= to && j.end >= from) out.push(j); };

  for (let y = y0; y <= y1; y++) {
    for (const [type, a, b, title, detail, o] of GARDEN_JOBS) {
      if (`${y}-${b}` >= S.started) expand(`garden:${y}:${title}`, type, `${y}-${a}`, `${y}-${b}`, title, detail, null, o).forEach(push);
    }
    for (const p of S.plants) {
      const crop = cropOf(p.crop);
      if (!crop || p.status === 'finished' || y < p.year || (!crop.perennial && y !== p.year)) continue;
      for (const [type, a, b, title, detail, o = {}] of crop.tasks) {
        if (p.have && (o.once || (!crop.perennial && ['prep', 'sow', 'plant'].includes(type)))) continue;
        if (o.once && y !== p.year) continue;
        if (!p.have && y < p.year + (o.from || 0)) continue;
        if (`${y}-${b}` < p.added) continue;
        expand(`${p.id}:${y}:${title}`, type, `${y}-${a}`, `${y}-${b}`, title, detail, p, o).forEach(push);
      }
    }
  }
  for (const j of S.own) {
    for (const d of occurrences(j, addDays(from, -62), to)) {
      const id = `${j.id}:${d}`;
      const job = makeJob(id, 'own', d, d, j.title, j.notes, null);
      job.own = j;
      push(job);
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}

function occurrences(j, from, to) {
  if (j.repeat === 'none') return j.date <= to ? [j.date] : [];
  const out = [];
  const base = toDate(j.date);
  for (let i = 0; i < 5000; i++) {
    let d;
    if (j.repeat === 'week') d = addDays(j.date, i * 7);
    else {
      const months = i * (j.repeat === 'year' ? 12 : 1);
      const first = new Date(base.getFullYear(), base.getMonth() + months, 1, 12);
      const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      first.setDate(Math.min(base.getDate(), last));
      d = iso(first);
    }
    if (d > to) break;
    if (d >= from) out.push(d);
  }
  return out;
}

/* The next season in which this crop can still be started. */
function seasonYear(crop) {
  const t = today(), y = +t.slice(0, 4);
  const first = crop.tasks.find((k) => k[0] === 'sow' || k[0] === 'plant');
  return `${y}-${first[2]}` >= t ? y : y + 1;
}

/* ----------------------------------------------------------------- watering */
function defaultWater(crop, place) {
  const base = { ground: 7, edges: 7, raised: 4, pots: 2, bags: 2, hanging: 1, greenhouse: 2, sill: 3, garage: 14 }[place];
  return crop && crop.dry === 3 ? base * 2 : base;
}
/* Hot and dry, from the forecast unless it has been set by hand. */
function hotSpell() {
  if (S.dry !== 'auto') return S.dry === 'on';
  if (!weather) return false;
  const t = today(), soon = weather.filter((d) => d.time >= t).slice(0, 3), past = weather.filter((d) => d.time < t);
  if (!soon.length) return false;
  const rain = [...past, ...soon].reduce((n, d) => n + d.rain, 0), warm = soon.reduce((n, d) => n + d.max, 0) / soon.length;
  return soon.some((d) => d.max >= 27) || (past.length >= 5 && rain < 5 && warm >= 21);
}
/* The latest day with enough rain to soak the beds, including rain due by tomorrow. */
function soakDay() {
  const wet = (weather || []).filter((d) => d.rain >= 8 && d.time <= addDays(today(), 1));
  return wet.length ? wet[wet.length - 1].time : null;
}
function waterInfo(p) {
  if (!p.water || !['sown', 'growing'].includes(p.status)) return null;
  // Crops that only last one season stop needing water once their picking time is over.
  const crop = cropOf(p.crop);
  if (crop && !crop.perennial && today() > `${p.year}-${crop.tasks.map((k) => k[2]).sort().pop()}`) return null;
  const m = +today().slice(5, 7);
  const cover = ['greenhouse', 'sill', 'garage'].includes(p.place);
  if (cover ? (m < 2 || m > 11) : (m < 4 || m > 9)) return null;
  const hot = hotSpell(), round = hot ? 1 : S.round;
  const every = hot ? Math.max(1, Math.ceil(p.water / 2)) : Math.max(round, Math.floor(p.water / round) * round);
  // Rain only counts for open beds. Pots and baskets stay dry under their leaves.
  const soak = ['ground', 'edges', 'raised'].includes(p.place) ? soakDay() : null;
  const last = [p.watered, soak].filter(Boolean).sort().pop();
  return { every, round, last, next: last ? addDays(last, every) : today() };
}
/* Everything for one trip round with the can. Plants due tomorrow join in when
   watering is every two days, so there is never a second trip the next day. */
function waterRound() {
  const t = today(), all = S.plants.map((p) => ({ p, w: waterInfo(p) })).filter((x) => x.w);
  if (!all.some((x) => x.w.next <= t)) return { due: [], next: all.map((x) => x.w.next).sort()[0] || null };
  return { due: all.filter((x) => x.w.next <= addDays(t, x.w.round - 1) && x.p.watered !== t), next: null };
}

/* ------------------------------------------------------------------ weather */
const WKEY = 'my-garden-weather';
function cachedWeather() {
  try { const c = JSON.parse(localStorage.getItem('my-garden-weather')); return Date.now() - c.at < 36 * 36e5 ? c.days : null; } catch { return null; }
}
async function loadWeather() {
  if (!S.place || !navigator.onLine) return;
  try {
    const q = new URLSearchParams({
      latitude: S.place.lat, longitude: S.place.lon, timezone: 'Europe/London', past_days: 7, forecast_days: 7, wind_speed_unit: 'mph',
      daily: 'weather_code,temperature_2m_min,temperature_2m_max,precipitation_sum,wind_gusts_10m_max'
    });
    const r = await fetch('https://api.open-meteo.com/v1/forecast?' + q);
    if (!r.ok) throw new Error(r.status);
    const d = (await r.json()).daily;
    weather = d.time.map((time, i) => ({ time, code: d.weather_code[i], min: d.temperature_2m_min[i], max: d.temperature_2m_max[i], rain: d.precipitation_sum[i] || 0, gust: d.wind_gusts_10m_max[i] || 0 }))
      .filter((x) => Number.isFinite(x.min) && Number.isFinite(x.max));
    localStorage.setItem(WKEY, JSON.stringify({ at: Date.now(), days: weather }));
    if (['today', 'plants'].includes(ui.tab) && !$('#sheet').open) render();
  } catch { /* keep the last forecast */ }
}
function sky(c) {
  if (c <= 1) return ['☀️', 'Sunny'];
  if (c === 2) return ['⛅', 'Some cloud'];
  if (c === 3) return ['☁️', 'Cloudy'];
  if (c <= 48) return ['🌫️', 'Fog'];
  if (c >= 95) return ['⛈️', 'Thunder'];
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['🌨️', 'Snow'];
  return ['🌧️', 'Rain'];
}
function weatherNotes() {
  const t = today(), out = [];
  const next = (weather || []).filter((d) => d.time >= t).slice(0, 4);
  const day = (d) => d.time === t ? 'today' : 'on ' + fmt(d.time, { weekday: 'long' });
  const frost = next.find((d) => d.min <= 3), windy = next.find((d) => d.gust >= 45);
  const growing = S.plants.some((p) => ['sown', 'growing'].includes(p.status));
  if (frost && (growing || (t.slice(5) > '03-31' && t.slice(5) < '11-01'))) out.push(`<div class="note warn"><b>Frost possible ${day(frost)}</b><br>Down to ${Math.round(frost.min)}°C. Cover or bring in anything tender.</div>`);
  if (windy) out.push(`<div class="note warn"><b>Strong wind ${day(windy)}</b><br>Gusts of ${Math.round(windy.gust)}mph. Shut the greenhouse and take down hanging baskets.</div>`);
  if (hotSpell()) out.push(`<div class="note warn"><b>Hot, dry spell</b><br>${S.dry === 'on' ? 'You have switched this on, so' : 'Going by the forecast,'} watering is doubled for now. Open the greenhouse early and water in the evening.</div>`);
  return out.join('');
}
function forecastCard() {
  if (!S.place) return `<section class="card stack"><h2>Forecast</h2><p class="muted">Turn this on for frost and wind warnings, and watering that adjusts itself to heat and rain.</p>${weatherSetup()}</section>`;
  const days = (weather || []).filter((d) => d.time >= today()).slice(0, 7);
  return `<section class="card stack"><h2>Forecast</h2>${days.length ? `<div class="fc">${days.map((d) => { const [i, l] = sky(d.code); return `<div class="${isGardenDay(d.time) ? 'gd' : ''}"><b>${d.time === today() ? 'Today' : fmt(d.time, { weekday: 'short' })}</b><span class="fi" role="img" aria-label="${l}">${i}</span><span>${Math.round(d.max)}° <span class="muted">${Math.round(d.min)}°</span></span><span class="muted">${d.rain < 0.5 ? 'Dry' : Math.round(d.rain) + 'mm'}</span></div>`; }).join('')}</div>
    <p class="muted small">Shaded days are your garden days. Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.</p>` : '<p class="muted">No forecast yet. It will appear when you are online.</p>'}</section>`;
}
const weatherSetup = () => `<button class="btn alt" data-act="weather">Use my location</button>
  <form class="row" data-form="town"><label class="field">Or nearest town<input name="town" required maxlength="60" autocomplete="off"></label><button class="btn alt" style="align-self:end">Find</button></form>`;
function setPlace(lat, lon, label) {
  S.place = { lat: +lat.toFixed(1), lon: +lon.toFixed(1) };
  weather = null; commit(label); loadWeather();
}
function askLocation() {
  if (!navigator.geolocation) return toast('This device cannot share its location.');
  toast('Finding your location…');
  navigator.geolocation.getCurrentPosition((p) => setPlace(p.coords.latitude, p.coords.longitude, 'Forecast is on'),
    () => toast('Could not get the location. Try typing your nearest town.'), { timeout: 15000, maximumAge: 864e5 });
}
async function findTown(name) {
  try {
    const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ name, count: 1, countryCode: 'GB' }));
    const hit = ((await r.json()).results || [])[0];
    if (!hit) return toast('Could not find that town.');
    setPlace(hit.latitude, hit.longitude, `Forecast set to ${hit.name}`);
  } catch { toast('Could not look that up. Check you are online.'); }
}

/* ------------------------------------------------------------------- pieces */
const time = (m) => m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`;
const total = (jobs) => jobs.reduce((n, j) => n + (j.done ? 0 : j.mins), 0);
function jobRow(j) {
  const bits = [];
  if (j.type !== 'harvest' && j.type !== 'own') bits.push('about ' + time(j.mins));
  if (j.weekly) bits.push('every week');
  else if (j.type === 'own') bits.push(fmt(j.start));
  else bits.push(j.end < today() ? `was due by ${fmt(j.end)}` : j.start > today() && j.type === 'harvest' ? `from ${fmt(j.start)}` : `${j.type === 'harvest' ? 'until' : 'best by'} ${fmt(j.end)}`);
  if (j.plant) bits.push(esc(PLACES[j.plant.place]));
  return `<li class="job t-${j.type} ${j.done ? 'done' : ''}">
    <button class="tick" data-act="tick" data-id="${esc(j.id)}" aria-pressed="${!!j.done}" aria-label="Done: ${esc(j.title)}"><i></i></button>
    <button class="job-body" data-act="job" data-id="${esc(j.id)}"><b>${esc(j.title)}</b><span class="kind">${TYPES[j.type]}</span><span> · ${bits.join(' · ')}</span></button>
  </li>`;
}
const jobList = (jobs, empty) => jobs.length ? `<ul class="jobs">${jobs.map(jobRow).join('')}</ul>` : `<p class="muted">${empty}</p>`;
const chips = (items, current, act) => `<div class="chips">${Object.entries(items).map(([k, v]) =>
  `<button class="chip" data-act="${act}" data-v="${k}" aria-pressed="${k === current}">${esc(v)}</button>`).join('')}</div>`;
const key = () => `<div class="key">${Object.entries(TYPES).map(([k, v]) => `<span class="t-${k}">${v}</span>`).join('')}</div>`;
const inMonth = (t, m) => +t[1].slice(0, 2) <= m && +t[2].slice(0, 2) >= m;

function strip(crop) {
  const rows = [['sow', 'Sow'], ['plant', 'Plant'], ['harvest', 'Harvest']].filter(([k]) => crop.tasks.some((t) => t[0] === k));
  const label = rows.map(([k, l]) => `${l}: ${crop.tasks.filter((t) => t[0] === k).map((t) => `${MONTHS[+t[1].slice(0, 2) - 1]} to ${MONTHS[+t[2].slice(0, 2) - 1]}`).join(', ')}`).join('. ');
  return `<div class="strip" role="img" aria-label="${label}"><span></span>${MONTHS.map((m) => `<span>${m[0]}</span>`).join('')}
    ${rows.map(([k, l]) => `<span class="lab t-${k}">${l}</span>${MONTHS.map((_, i) =>
      `<i class="cell t-${k} ${crop.tasks.some((t) => t[0] === k && inMonth(t, i + 1)) ? 'on' : ''}"></i>`).join('')}`).join('')}</div>`;
}

function timeCard() {
  return `<section class="card stack"><h2>Your gardening time</h2>
    <div><h3>Garden days</h3><p class="muted small">Heavier jobs are only planned for these days.</p></div>
    <div class="chips">${WEEK.map(([d, l]) => `<button class="chip" data-act="garden-day" data-v="${d}" aria-pressed="${S.days.includes(d)}">${l}</button>`).join('')}</div>
    <h3>Time on a garden day</h3>${chips({ 1: '1 hour', 2: '2 hours', 3: '3 hours', 4: '4 hours' }, String(S.hours), 'hours')}
    <h3>Watering</h3>${chips({ 1: 'Every day', 2: 'Every two days' }, String(S.round), 'round')}</section>`;
}

/* -------------------------------------------------------------------- views */
const views = {
  today() {
    const t = today(), gardenDay = isGardenDay(t);
    const planned = jobsOn(t, addDays(t, 28)).filter((j) => j.type !== 'harvest');
    const now = planned.filter((j) => planOf(j) === t);
    const pick = jobsBetween(t, t).filter((j) => j.type === 'harvest' && (!j.done || j.done === t));
    const groups = {};
    planned.filter((j) => planOf(j) > t && !j.done).forEach((j) => (groups[planOf(j)] ||= []).push(j));
    const days = Object.keys(groups).sort().slice(0, 4);
    const { due, next } = waterRound();
    const left = now.filter((j) => !j.done);
    const rainOn = (d) => { const w = (weather || []).find((x) => x.time === d); return w && w.rain >= 5 ? '<p class="small muted">Rain is forecast, so do the greenhouse jobs first.</p>' : ''; };
    const stale = S.plants.length && dayDiff(S.lastBackup || S.started, t) >= 30;
    const summary = [due.length ? `${plural(due.length, 'plant')} to water` : 'No watering', left.length ? `${plural(left.length, 'job')}, about ${time(total(left))}` : 'no garden jobs'].join(' and ');
    return `<div class="head"><div><h1>${fmt(t, { weekday: 'long', day: 'numeric', month: 'long' })}</h1><p>${summary} today</p></div>
        <button class="btn alt" data-act="add-own">Add a job</button></div>
      ${navigator.standalone === false && navigator.maxTouchPoints > 0 ? '<div class="note warn"><b>Before you start, add this to your Home Screen</b><br>Tap the Share button in Safari, then Add to Home Screen. Open it from there from now on, because plants added here in Safari do not carry over.</div>' : ''}
      ${S.plants.length ? '' : `<div class="note"><b>Start by picking what to grow</b><br>Tick the plants you like from the suggestions, and all their jobs are planned around your time.<br><button class="btn" data-act="tab" data-v="grow">Pick my plants</button></div>`}
      ${weatherNotes()}
      <div class="cols"><div class="stack">
        <section class="card stack"><h2>Watering</h2>
          ${due.length ? `<ul class="jobs">${due.map(({ p, w }) => `<li class="job t-sow"><button class="tick" data-act="water" data-id="${esc(p.id)}" aria-label="Watered ${esc(p.name)}"><i></i></button>
            <button class="job-body" data-act="plant" data-id="${esc(p.id)}"><b>${esc(p.name)}</b><span>${esc(PLACES[p.place])}, every ${w.every === 1 ? 'day' : w.every + ' days'}</span></button></li>`).join('')}</ul>
            ${due.length > 1 ? '<button class="btn" data-act="water-all">All watered</button>' : ''}` : `<p class="muted">Nothing needs water today.${next ? ` Next round: ${fmt(next, { weekday: 'long' })}.` : ''}</p>`}
          ${soakDay() && !due.some((x) => ['ground', 'edges', 'raised'].includes(x.p.place)) ? '<p class="small muted">Rain is looking after the open beds.</p>' : ''}
        </section>
        ${now.length || gardenDay ? `<section class="card"><h2>${gardenDay ? 'Garden day' : 'Jobs today'}</h2>${rainOn(t)}${jobList(now, 'Nothing needs doing. Enjoy the garden.')}</section>` : ''}
        ${pick.length ? `<section class="card"><h2>Ready to pick</h2><p class="muted small">Pick as you water. Tick only when it has finished for the year.</p>${jobList(pick, '')}</section>` : ''}
        ${days.map((d) => `<section class="card"><h2>${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><p class="muted small">About ${time(total(groups[d]))}</p>${rainOn(d)}${jobList(groups[d], '')}</section>`).join('')}
      </div><div class="stack">
        ${forecastCard()}
        <section class="card stack"><h2>Double watering in a dry spell</h2>${chips(DRYMODE, S.dry, 'dry')}<p class="muted small">Automatic follows the forecast${S.place ? '' : ', once you turn it on'}.</p></section>
        ${stale ? '<section class="card stack"><h2>Time for a backup</h2><p class="muted">Save a copy of your garden in case the iPad is lost or reset.</p><button class="btn alt" data-act="backup">Back up now</button></section>' : ''}
      </div></div>`;
  },

  calendar() {
    const head = `<div class="head"><h1>Calendar</h1>${chips({ month: 'Month', year: 'Year plan' }, ui.calView, 'cal-view')}</div>`;
    if (ui.calView === 'year') return head + yearPlan();
    const [y, m] = ui.month.split('-').map(Number);
    const first = `${ui.month}-01`, count = new Date(y, m, 0).getDate(), last = `${ui.month}-${pad(count)}`;
    const jobs = jobsOn(first, last);
    const lead = (toDate(first).getDay() + 6) % 7;
    let cells = '<span></span>'.repeat(lead);
    for (let d = 1; d <= count; d++) {
      const day = `${ui.month}-${pad(d)}`;
      const js = jobs.filter((j) => planOf(j) === day);
      cells += `<button class="day ${day === today() ? 'today' : ''} ${isGardenDay(day) ? 'gd' : ''}" data-act="day" data-v="${day}" aria-pressed="${day === ui.day}" aria-label="${fmt(day, { day: 'numeric', month: 'long' })}, ${js.length} jobs">
        <b>${d}</b><span class="tags">${js.slice(0, 3).map((j) => `<span class="tag t-${j.type} ${j.done ? 'is-done' : ''}">${esc(j.title)}</span>`).join('')}</span>
        ${js.length > 3 ? `<span class="more">+${js.length - 3} more</span>` : ''}</button>`;
    }
    const starts = jobs.filter((j) => planOf(j) === ui.day);
    const open = jobsBetween(ui.day, ui.day).filter((j) => j.type === 'harvest' && j.start < ui.day && !j.done);
    return `${head}<section class="card tight"><div class="month-nav"><button class="round" data-act="month" data-v="-1" aria-label="Previous month">‹</button>
        <h2>${MONTHS[m - 1]} ${y}</h2><button class="round" data-act="month" data-v="1" aria-label="Next month">›</button></div>
        <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span class="dow">${d}</span>`).join('')}${cells}</div></section>
      ${key()}<p class="muted small">Shaded days are your garden days. Jobs you miss move to the next one.</p>
      <section class="card stack"><div class="head"><h2>${fmt(ui.day, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        <button class="btn alt" data-act="add-own" data-v="${ui.day}">Add a job</button></div>
        ${jobList(starts, 'Nothing planned for this day.')}
        ${open.length ? `<h3>Ready to pick around now</h3>${jobList(open, '')}` : ''}</section>`;
  },

  plants() {
    const active = S.plants.filter((p) => p.status !== 'finished'), old = S.plants.filter((p) => p.status === 'finished');
    const card = (p) => {
      const crop = cropOf(p.crop), w = waterInfo(p);
      const next = jobsBetween(today(), addDays(today(), 365)).filter((j) => j.plant === p && !j.done && !skipLate(j, today())).sort((a, b) => planOf(a).localeCompare(planOf(b)))[0];
      return `<article class="plant"><button class="top" data-act="plant" data-id="${esc(p.id)}"><span class="ico">${crop ? crop.icon : '🪴'}</span>
        <span><h3>${esc(p.name)}</h3><span class="muted small">${esc(p.variety)}</span></span></button>
        <p class="small"><b>${STATUS[p.status]}</b>${next ? `. Next: ${esc(next.title.charAt(0).toLowerCase() + next.title.slice(1))}, ${planOf(next) <= today() ? 'now' : fmt(planOf(next), { weekday: 'short', day: 'numeric', month: 'short' })}` : ''}</p>
        ${w ? `<div class="foot"><span class="small muted">${w.next <= today() ? 'Needs water today' : 'Water ' + fmt(w.next, { weekday: 'long' })}</span><button class="btn alt" data-act="water" data-id="${esc(p.id)}">Watered</button></div>` : ''}</article>`;
    };
    return `<div class="head"><div><h1>My plants</h1><p>${active.length} on the go</p></div>
        <div class="row"><button class="btn" data-act="tab" data-v="grow">Pick from suggestions</button><button class="btn alt" data-act="add-plant">Add something else</button></div></div>
      ${active.length ? Object.keys(PLACES).filter((k) => active.some((p) => p.place === k)).map((k) =>
        `<section class="stack"><h2>${PLACES[k]}</h2><div class="grid">${active.filter((p) => p.place === k).map(card).join('')}</div></section>`).join('')
        : '<section class="card"><p>No plants yet. Pick some from the guide, or add one of your own such as a rose or a favourite shrub.</p></section>'}
      ${old.length ? `<section class="stack"><h2>Finished</h2><div class="grid">${old.map(card).join('')}</div></section>` : ''}`;
  },

  grow() {
    const filters = { pick: 'Suggested', easy: 'Little work', now: 'Start soon', dry: 'Loves hot and dry', ...KINDS };
    const t = today();
    const starts = (c) => c.tasks.some((k) => ['prep', 'sow', 'plant'].includes(k[0]) && [0, 1].some((n) => {
      const y = +t.slice(0, 4) + n;
      return `${y}-${k[1]}` <= addDays(t, 45) && `${y}-${k[2]}` >= t;
    }));
    const list = CROPS.filter((c) => ui.kind === 'pick' ? c.pick : ui.kind === 'now' ? starts(c) : ui.kind === 'easy' ? c.work === 1 : ui.kind === 'dry' ? c.dry === 3 : c.kind === ui.kind);
    const intro = { pick: 'Reliable crops for your space, a dry summer and not much spare time. Five or six is a good year.', easy: 'Mostly look after themselves once they are in.', now: 'Can be started in the next six weeks.', dry: 'The toughest choices for heat and little water.' }[ui.kind];
    return `<div class="head"><div><h1>Pick what to grow</h1><p>Tick what you like, then make your plan. Dates suit the south Midlands.</p></div></div>
      <div class="row"><span>Planned around <b>${byWeek().map((d) => WEEK.find(([k]) => k === d)[1]).join(', ')}</b>, ${plural(S.hours, 'hour')} a day.</span><button class="btn alt" data-act="tab" data-v="help">Change</button></div>
      ${chips(filters, ui.kind, 'kind')}${intro ? `<p>${intro}</p>` : ''}
      <div class="grid">${list.map((c) => {
        const have = S.plants.some((p) => p.crop === c.id && p.status !== 'finished'), on = ui.picks.has(c.id);
        return `<article class="plant ${on ? 'picked' : ''}"><button class="top" data-act="crop" data-v="${c.id}"><span class="ico">${c.icon}</span><span><h3>${c.name}</h3><span class="dry dry-${c.dry}">${DRY[c.dry]}</span><br><span class="small muted">${WORK[c.work]}</span></span></button>
          <p>${c.why}</p>${strip(c)}
          <div class="foot"><button class="btn alt" data-act="crop" data-v="${c.id}">How to grow</button>${have ? '<b class="small">In your garden</b>' : `<button class="btn ${on ? '' : 'alt'}" data-act="pick" data-v="${c.id}" aria-pressed="${on}" aria-label="Pick ${c.name.toLowerCase()}">${on ? '✓ Picked' : 'Pick'}</button>`}</div></article>`;
      }).join('')}</div>
      ${ui.picks.size ? `<div class="bar"><span><b>${ui.picks.size} picked</b>${tooMuch() ? '<br><span class="small">This may be a lot for the time you have.</span>' : ''}</span><button class="btn" data-act="review">Make my plan</button></div>` : ''}`;
  },

  help() {
    return `<h1>Tips and settings</h1><div class="cols"><div class="stack">
      <section class="card stack"><h2>Growing through a dry summer</h2><ul class="list">
        <li><b>Start early.</b> Plants that root into damp spring soil cope far better in July.</li>
        <li><b>Mulch in May.</b> 5cm of compost, bark or dry grass clippings over damp soil keeps the water in.</li>
        <li><b>Soak, do not sprinkle.</b> One long drink a week for beds, early or late in the day, at the base of the plant.</li>
        <li><b>Collect rain.</b> The greenhouse and garage roofs can both feed a water butt. Use tap water for seedlings.</li>
        <li><b>Save time with a drip kit.</b> A cheap one on a timer can water the greenhouse and pots for you.</li>
        <li><b>Go big with pots.</b> Large pots dry out slowly. Stand them together, with some afternoon shade.</li>
        <li><b>Put thirsty plants together,</b> near the tap or butt: cucumbers, salad and baskets.</li>
        <li><b>Water what is flowering or fruiting first.</b> Settled herbs, figs and vines can wait.</li>
        <li><b>Check for a hosepipe ban</b> on your water company’s website. Watering cans and water butts are normally still fine.</li></ul></section>
      <section class="card stack"><h2>Using each space</h2><ul class="list">
        <li><b>Greenhouse:</b> seedlings in spring, then tomatoes, chillies and peppers.</li>
        <li><b>Raised beds:</b> carrots, beetroot, chard and salad.</li>
        <li><b>Ground:</b> potatoes, onions, beans, courgettes and squash.</li>
        <li><b>Garden edges:</b> rosemary, sage, lavender, raspberries, or a vine on a fence.</li>
        <li><b>Hanging baskets:</b> strawberries, thyme and tumbling tomatoes.</li>
        <li><b>Garage:</b> chitting potatoes near a window, drying onions, and storing squash and potatoes.</li></ul></section>
    </div><div class="stack">
      ${timeCard()}
      <section class="card stack"><h2>Backup</h2><p>Your garden is saved only on this device. Keep a copy in Files or email it to yourself.</p>
        <p class="muted">${S.lastBackup ? 'Last backup: ' + fmt(S.lastBackup, { day: 'numeric', month: 'long', year: 'numeric' }) : 'No backup yet.'}</p>
        <button class="btn" data-act="backup">Back up now</button><button class="btn alt" data-act="restore">Restore from a backup</button>
        <input type="file" id="file" accept=".json,application/json" hidden></section>
      <section class="card stack"><h2>Weather</h2><p>${S.place ? 'On.' : 'Off.'} The forecast uses only a rough location, or the town you type, which is sent to Open-Meteo.</p>${S.place
        ? '<button class="btn alt" data-act="weather-off">Turn off weather</button>' : weatherSetup()}</section>
      <section class="card stack"><h2>Good to know</h2><p>This app cannot send alerts, so open it every few days. Dry spell and frost messages come from the forecast, not official Met Office warnings. Dates are a guide: go by the weather and the seed packet.</p></section>
    </div></div>`;
  }
};

function tooMuch() {
  const work = S.plants.filter((p) => p.status !== 'finished').map((p) => cropOf(p.crop)).concat([...ui.picks].map(cropOf)).reduce((n, c) => n + (c ? c.work : 0), 0);
  return work > S.days.length * S.hours * 4;
}

function yearPlan() {
  const y = +today().slice(0, 4) + (today().slice(5) > '11-15' ? 1 : 0);
  const rows = S.plants.filter((p) => cropOf(p.crop) && p.status !== 'finished').map((p) => {
    const jobs = jobsBetween(`${y}-01-01`, `${y}-12-31`).filter((j) => j.plant === p);
    return `<tr><th scope="row">${cropOf(p.crop).icon} ${esc(p.name)}</th>${MONTHS.map((_, i) => {
      const a = `${y}-${pad(i + 1)}-01`, b = `${y}-${pad(i + 1)}-31`;
      const types = [...new Set(jobs.filter((j) => j.start <= b && j.end >= a).map((j) => j.type))];
      return `<td><div class="bars">${types.map((k) => `<i class="t-${k}" role="img" aria-label="${TYPES[k]}"></i>`).join('')}</div></td>`;
    }).join('')}</tr>`;
  });
  return `<section class="card stack"><h2>Your plan for ${y}</h2>${rows.length
    ? `${key()}<div class="year"><table><thead><tr><th></th>${MONTHS.map((m) => `<th scope="col">${m.slice(0, 3)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
    : '<p>Add some plants from the guide and the whole year shows here.</p><div><button class="btn" data-act="tab" data-v="grow">See what to grow</button></div>'}</section>`;
}

const ICONS = {
  today: ['Today', '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'],
  calendar: ['Calendar', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'],
  plants: ['My plants', '<path d="M7 14h10l-1.5 7h-7zM12 14V8M12 9c0-3 2-5 6-5 0 4-2 6-6 6M12 11c0-2-2-4-5-4 0 3 2 5 5 5"/>'],
  grow: ['Pick plants', '<path d="M12 21v-9M12 13c0-5 3-8 8-8 0 6-3 9-8 9M12 16c0-4-3-6-8-6 0 5 3 7 8 7"/>'],
  help: ['Tips', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8M12 17v.01"/>']
};
function render() {
  plan = null;
  $('#nav').innerHTML = Object.entries(ICONS).map(([k, [label, d]]) =>
    `<button data-act="tab" data-v="${k}" ${ui.tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>${label}</button>`).join('');
  $('#main').innerHTML = views[ui.tab]();
}

/* ------------------------------------------------------------------- sheets */
function sheet(title, body, icon) {
  $('#sheet').innerHTML = `<div class="sheet"><div class="title"><div class="row">${icon ? `<span class="big-ico">${icon}</span>` : ''}<h2 id="sheet-title">${esc(title)}</h2></div>
    <button class="round" data-act="close" aria-label="Close">×</button></div>${body}</div>`;
  if (!$('#sheet').open) $('#sheet').showModal();
  $('#sheet').scrollTop = 0;
}
const closeSheet = () => $('#sheet').close();
const options = (o, v) => Object.entries(o).map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('');

function cropSheet(id) {
  const c = cropOf(id);
  sheet(c.name, `<p class="dry dry-${c.dry}">${DRY[c.dry]}</p><p>${c.why}</p>${strip(c)}
    <ul class="list">${c.tasks.map((t) => `<li><b>${t[3]}</b> (${fmt('2027-' + t[1])} to ${fmt('2027-' + t[2])})<br>${t[4]}</li>`).join('')}</ul>
    <p><b>Varieties to try:</b> ${c.varieties}</p><p><b>Tip:</b> ${c.tip}</p>
    <p><b>Where:</b> ${c.places.map((p) => PLACES[p].toLowerCase()).join(', ')}</p>
    ${S.plants.some((p) => p.crop === c.id && p.status !== 'finished') ? '<b>In your garden</b>' : `<button class="btn" data-act="pick" data-v="${c.id}">${ui.picks.has(c.id) ? 'Remove from my picks' : 'Pick this'}</button>`}`, c.icon);
}

function reviewSheet() {
  sheet('Where will they go?', `<p class="muted">A good spot is chosen for you. Change any you like: places with a ✓ suit that plant.</p><form class="stack" data-form="picks">
    ${[...ui.picks].map(cropOf).map((c) => `<div class="pickrow"><label class="field">${c.icon} ${c.name}<select name="place-${c.id}">${options(placesFor(c), c.places[0])}</select></label>
      <label class="check"><input type="checkbox" name="have-${c.id}">Already growing</label></div>`).join('')}
    <button class="btn">Make my plan</button></form>`);
}
/* Places that suit the crop come first. */
function placesFor(crop) {
  const good = crop ? Object.fromEntries(crop.places.map((k) => [k, '✓ ' + PLACES[k]])) : {};
  return { ...good, ...Object.fromEntries(Object.entries(PLACES).filter(([k]) => !good[k])) };
}

function plantForm(p, crop) {
  const isNew = !p;
  p = p || { name: '', variety: '', place: 'edges', notes: '', status: 'growing', water: defaultWater(null, 'edges') };
  const places = placesFor(crop);
  const jobs = isNew || !crop ? [] : jobsBetween(addDays(today(), -30), addDays(today(), 365)).filter((j) => j.plant && j.plant.id === p.id);
  sheet(isNew ? 'Add a plant' : p.name, `
    <form class="stack" data-form="plant" data-id="${esc(p.id || '')}" data-crop="${crop ? crop.id : ''}">
      <label class="field">Name<input name="name" required maxlength="80" value="${esc(p.name)}"></label>
      <label class="field">Variety<input name="variety" maxlength="80" value="${esc(p.variety)}" placeholder="Optional"></label>
      <label class="field">Where<select name="place">${options(places, p.place)}</select></label>
      <label class="field">How is it doing<select name="status">${options(STATUS, p.status)}</select></label>
      <label class="field">Water every how many days (0 for never)<input name="water" type="number" inputmode="numeric" min="0" max="60" value="${p.water}"></label>
      <label class="field">Notes<textarea name="notes" maxlength="2000">${esc(p.notes)}</textarea></label>
      <div class="row"><button class="btn">${isNew ? 'Add plant' : 'Save'}</button>
        ${!isNew && crop ? `<button type="button" class="btn alt" data-act="crop" data-v="${crop.id}">How to grow</button>` : ''}
        ${isNew ? '' : `<button type="button" class="btn danger" data-act="remove-plant" data-id="${esc(p.id)}">Remove</button>`}</div>
    </form>
    ${jobs.length ? `<div><h3>Its jobs</h3>${jobList(jobs, '')}</div>` : ''}`, crop ? crop.icon : '🪴');
}

function ownForm(j, date) {
  const isNew = !j;
  j = j || { title: '', date: date || today(), repeat: 'none', notes: '' };
  sheet(isNew ? 'Add a job' : 'Change this job', `<form class="stack" data-form="own" data-id="${esc(j.id || '')}">
    <label class="field">What needs doing<input name="title" required maxlength="120" value="${esc(j.title)}"></label>
    <label class="field">Date<input name="date" type="date" required value="${j.date}"></label>
    <label class="field">Repeat<select name="repeat">${options(REPEAT, j.repeat)}</select></label>
    <label class="field">Notes<textarea name="notes" maxlength="2000">${esc(j.notes)}</textarea></label>
    <div class="row"><button class="btn">${isNew ? 'Add job' : 'Save'}</button>
    ${isNew ? '' : `<button type="button" class="btn danger" data-act="remove-own" data-id="${esc(j.id)}">Delete</button>`}</div></form>`);
}

const findJob = (id) => jobsBetween(addDays(today(), -800), addDays(today(), 1500)).find((j) => j.id === id);
function jobSheet(id) {
  const j = findJob(id);
  if (!j) return;
  sheet(j.title, `<p class="t-${j.type}"><span class="kind">${TYPES[j.type]}</span> · ${j.start === j.end ? fmt(j.start) : `any time from ${fmt(j.start)} to ${fmt(j.end)}`}${j.plant ? ' · ' + esc(PLACES[j.plant.place]) : ''}</p>
    ${j.type === 'harvest' || j.type === 'own' || j.done ? '' : `<p>Planned for <b>${fmt(planOf(j), { weekday: 'long', day: 'numeric', month: 'long' })}</b>, about ${time(j.mins)}.</p>`}
    ${j.detail ? `<p>${esc(j.detail)}</p>` : ''}
    <div class="row"><button class="btn" data-act="tick" data-id="${esc(id)}" data-close="1">${j.done ? 'Mark as not done' : 'Done'}</button>
      ${j.own ? `<button class="btn alt" data-act="edit-own" data-id="${esc(j.own.id)}">Change</button>` : ''}
      ${j.plant ? `<button class="btn alt" data-act="plant" data-id="${esc(j.plant.id)}">See ${esc(j.plant.name.toLowerCase())}</button>` : ''}</div>
    ${j.done ? '' : `<form class="row" data-form="move" data-id="${esc(id)}"><label class="field">Move it to<input type="date" name="date" required value="${addDays(planOf(j) > today() ? planOf(j) : today(), 7)}"></label><button class="btn alt" style="align-self:end">Move</button></form>`}`);
}

/* ------------------------------------------------------------------ backup */
async function backup() {
  const before = S.lastBackup;
  S.lastBackup = today();
  const file = new File([JSON.stringify(S, null, 1)], `my-garden-${today()}.json`, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'My garden backup' });
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
    commit('Backup made');
  } catch (e) {
    S.lastBackup = before;
    if (e.name !== 'AbortError') toast('The backup did not work. Please try again.');
  }
}
async function restore(file) {
  try {
    const next = clean(JSON.parse(await file.text()));
    if (!confirm(`Replace the garden on this device with the backup? It has ${next.plants.length} plants.`)) return;
    const before = snapshot();
    S = next; commit('Garden restored', before); loadWeather();
  } catch { toast('That file is not a garden backup.'); }
}

/* ------------------------------------------------------------------- toast */
let toastTimer;
function toast(msg, before) {
  undo = before || null;
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button data-act="undo">Undo</button>' : ''}`;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), undo ? 7000 : 3500);
}

/* ----------------------------------------------------------------- actions */
const actions = {
  tab(d) { ui.tab = d.v; if (d.v === 'grow') ui.kind = 'pick'; render(); scrollTo(0, 0); },
  kind(d) { ui.kind = d.v; render(); },
  'cal-view'(d) { ui.calView = d.v; render(); },
  month(d) {
    const [y, m] = ui.month.split('-').map(Number);
    ui.month = iso(new Date(y, m - 1 + +d.v, 1, 12)).slice(0, 7);
    ui.day = today().startsWith(ui.month) ? today() : ui.month + '-01';
    render();
  },
  day(d) { ui.day = d.v; render(); },
  close: closeSheet,
  job(d) { jobSheet(d.id); },
  crop(d) { cropSheet(d.v); },
  plant(d) { const p = S.plants.find((x) => x.id === d.id); if (p) plantForm(p, cropOf(p.crop)); },
  pick(d) {
    if (!ui.picks.delete(d.v)) ui.picks.add(d.v);
    if ($('#sheet').open) closeSheet();
    if (ui.tab !== 'grow') ui.tab = 'grow';
    render();
  },
  review: reviewSheet,
  'garden-day'(d) {
    const v = +d.v;
    if (S.days.includes(v) && S.days.length === 1) return toast('Keep at least one garden day.');
    S.days = S.days.includes(v) ? S.days.filter((x) => x !== v) : [...S.days, v];
    commit();
  },
  hours(d) { S.hours = +d.v; commit(); },
  round(d) { S.round = +d.v; commit(); },
  'add-plant'() { plantForm(null, null); },
  'add-own'(d) { ownForm(null, d.v); },
  'edit-own'(d) { ownForm(S.own.find((j) => j.id === d.id)); },
  tick(d) {
    const j = findJob(d.id);
    if (!j) return;
    const before = snapshot();
    let msg = 'Done';
    if (j.done) { delete S.done[j.id]; msg = 'Marked as not done'; }
    else {
      S.done[j.id] = today();
      if (j.plant) {
        const crop = cropOf(j.plant.crop);
        if (j.type === 'sow' && j.plant.status === 'planned') j.plant.status = 'sown';
        if (j.type === 'plant') j.plant.status = 'growing';
        if (j.type === 'harvest' && !crop.perennial) { j.plant.status = 'finished'; msg = `${j.plant.name} finished for the year`; }
      }
    }
    if ($('#sheet').open) closeSheet();
    commit(msg, before);
  },
  water(d) {
    const p = S.plants.find((x) => x.id === d.id), before = snapshot();
    p.watered = today(); commit(`${p.name} watered`, before);
  },
  'water-all'() {
    const before = snapshot();
    waterRound().due.forEach(({ p }) => { p.watered = today(); });
    commit('All watered', before);
  },
  dry(d) { S.dry = d.v; commit(); },
  'remove-plant'(d) {
    const before = snapshot();
    S.plants = S.plants.filter((p) => p.id !== d.id); closeSheet(); commit('Plant removed', before);
  },
  'remove-own'(d) {
    const before = snapshot();
    S.own = S.own.filter((j) => j.id !== d.id); closeSheet(); commit('Job deleted', before);
  },
  undo() { if (undo) { S = clean(JSON.parse(undo)); undo = null; $('#toast').classList.remove('show'); commit(); } },
  weather: askLocation,
  'weather-off'() { S.place = null; weather = null; localStorage.removeItem(WKEY); commit('Weather is off'); },
  backup, restore() { $('#file').click(); }
};

document.addEventListener('click', (e) => {
  if (e.target === $('#sheet')) return closeSheet();
  const el = e.target.closest('[data-act]');
  if (el) actions[el.dataset.act](el.dataset, el);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'file' && e.target.files[0]) { restore(e.target.files[0]); e.target.value = ''; }
  // Suggest a sensible watering gap when the place changes on a new plant.
  const f = e.target.closest('form[data-form="plant"]');
  if (f && e.target.name === 'place' && !f.dataset.id) f.water.value = defaultWater(cropOf(f.dataset.crop), e.target.value);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f)), id = f.dataset.id;
  if (f.dataset.form === 'plant') {
    const crop = cropOf(f.dataset.crop);
    const p = S.plants.find((x) => x.id === id) || { id: uid(), crop: crop ? crop.id : null, added: today(), watered: null, status: 'planned', have: false, year: crop ? seasonYear(crop) : +today().slice(0, 4) };
    Object.assign(p, { name: v.name.trim() || 'Plant', variety: v.variety.trim(), place: v.place, notes: v.notes, water: Math.max(0, Math.min(60, Math.round(+v.water) || 0)) });
    if (v.status) p.status = v.status;
    if (!id) S.plants.push(p);
    closeSheet(); commit(id ? 'Saved' : `${p.name} added`);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } else if (f.dataset.form === 'picks') {
    const before = snapshot(), n = ui.picks.size;
    for (const crop of [...ui.picks].map(cropOf)) {
      const have = !!v['have-' + crop.id], place = v['place-' + crop.id];
      S.plants.push({ id: uid(), crop: crop.id, name: crop.name, variety: '', place, notes: '', added: today(), watered: null, have,
        status: have ? 'growing' : 'planned', year: have ? +today().slice(0, 4) : seasonYear(crop), water: defaultWater(crop, place) });
    }
    ui.picks.clear(); closeSheet(); ui.tab = 'calendar'; ui.calView = 'year';
    commit(`${plural(n, 'plant')} added and planned`, before); scrollTo(0, 0);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } else if (f.dataset.form === 'town') {
    findTown(v.town.trim());
  } else if (f.dataset.form === 'own') {
    const j = S.own.find((x) => x.id === id) || { id: uid() };
    Object.assign(j, { title: v.title.trim() || 'Job', date: v.date, repeat: v.repeat, notes: v.notes });
    if (!id) S.own.push(j);
    closeSheet(); commit(id ? 'Saved' : 'Job added');
  } else if (f.dataset.form === 'move') {
    const before = snapshot();
    S.moved[id] = v.date; closeSheet(); commit(`Moved to ${fmt(v.date)}`, before);
  }
});

/* Refresh when the app is reopened on a new day. */
let shown = today();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (shown !== today()) { shown = today(); ui.day = shown; ui.month = shown.slice(0, 7); if (!$('#sheet').open) render(); }
  loadWeather();
});

render();
loadWeather();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
