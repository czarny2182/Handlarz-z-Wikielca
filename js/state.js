/* Handlowiec Simulator — stan gry, zapis/odczyt, formatowanie liczb */
'use strict';

const SAVE_KEY = 'handlowiec_simulator_save_v1';
const SAVE_VERSION = 1;

function defaultState() {
  return {
    v: SAVE_VERSION,
    money: 100,
    leads: 30,
    fuel: 40,
    rep: 0,
    industry: 0,
    rebirths: 0,
    cars: { bora: { parts: {} } },   // id auta -> { parts: { slot: partId } }
    car: 'bora',
    upgrades: { phone: 0, suit: 0, course: 0, intern: 0, team: 0, ads: 0, fuelcard: 0, crm: 0 },
    settings: { autoFuel: true, autoLeads: true, keepMoney: 0 },
    smsCd: 0,                         // sekundy do kolejnych SMS-ów
    inbox: [],                        // leady do wyboru
    trips: [],                        // kalendarz spotkań (pierwsze = w trasie)
    callActive: null,                 // rozmowa w toku
    leadSeq: 0,
    buffs: [],                        // { type, mult, left, label }
    eventTimer: 420,                  // sekundy do eventu
    acc: { calls: 0, deals: 0, ads: 0, inbox: 0 },
    achievements: {},
    log: [],
    stats: {
      calls: 0, deals: 0, fails: 0, earned: 0, spent: 0, sms: 0, leadsBought: 0,
      fuelL: 0, fuelSpent: 0, km: 0, fines: 0, finesPaid: 0, partsBought: 0, carsBought: 0,
      events: 0, playTime: 0, autoDeals: 0, manualDeals: 0, premiumDeals: 0, wiesDeals: 0, expired: 0, lostMeetings: 0, nofuel: 0, prezesCount: 0, bestDeal: 0,
      started: Date.now()
    },
    lastSeen: Date.now()
  };
}

/* Scala wczytany zapis z domyślnym stanem (nowe pola po aktualizacjach nie wywalą gry) */
function mergeDefaults(def, loaded) {
  if (loaded === null || typeof loaded !== 'object' || Array.isArray(loaded)) return def;
  const out = Array.isArray(def) ? [] : {};
  for (const k of Object.keys(def)) {
    const dv = def[k], lv = loaded[k];
    if (lv === undefined) out[k] = dv;
    else if (dv && typeof dv === 'object' && !Array.isArray(dv) && Object.keys(dv).length) out[k] = mergeDefaults(dv, lv);
    else out[k] = lv;
  }
  // zachowaj dynamiczne klucze (auta, osiągnięcia)
  for (const k of Object.keys(loaded)) if (!(k in out)) out[k] = loaded[k];
  return out;
}

function sanitizeState(s) {
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  s.money = Math.max(0, num(s.money, 0));
  s.leads = Math.max(0, num(s.leads, 0));
  s.fuel = Math.max(0, num(s.fuel, 0));
  s.rep = Math.max(0, num(s.rep, 0));
  s.industry = Math.min(DATA.industries.length - 1, Math.max(0, Math.floor(num(s.industry, 0))));
  if (!s.cars || typeof s.cars !== 'object') s.cars = {};
  for (const id of Object.keys(s.cars)) {
    if (!carById(id)) { delete s.cars[id]; continue; }
    if (!s.cars[id] || typeof s.cars[id].parts !== 'object') s.cars[id] = { parts: {} };
    for (const slot of Object.keys(s.cars[id].parts)) if (!partById(s.cars[id].parts[slot])) delete s.cars[id].parts[slot];
  }
  if (!s.cars.bora) s.cars.bora = { parts: {} };
  if (!s.cars[s.car]) s.car = 'bora';
  if (!Array.isArray(s.buffs)) s.buffs = [];
  if (!Array.isArray(s.log)) s.log = [];
  if (!Array.isArray(s.inbox)) s.inbox = [];
  if (!Array.isArray(s.trips)) s.trips = [];
  s.trips.forEach(t => { if (t.state === 'driving' && !(t.left > 0)) t.state = 'queued'; });
  return s;
}

const Save = {
  save(s) {
    try {
      s.lastSeen = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
      return true;
    } catch (e) { console.warn('Zapis nieudany', e); return false; }
  },
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return sanitizeState(mergeDefaults(defaultState(), JSON.parse(raw)));
    } catch (e) { console.warn('Odczyt nieudany', e); return null; }
  },
  exportText(s) {
    const json = JSON.stringify(s);
    return 'HS1:' + btoa(unescape(encodeURIComponent(json)));
  },
  importText(txt) {
    txt = (txt || '').trim();
    if (txt.startsWith('HS1:')) txt = txt.slice(4);
    let json;
    try { json = decodeURIComponent(escape(atob(txt))); }
    catch (e) { json = txt; } // może ktoś wkleił czysty JSON
    const obj = JSON.parse(json);
    if (!obj || typeof obj !== 'object' || !('money' in obj)) throw new Error('To nie wygląda na zapis gry');
    return sanitizeState(mergeDefaults(defaultState(), obj));
  },
  wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
};

/* ---------- formatowanie ---------- */
const NUM_SUFFIX = [
  [1e15, 'bld'], [1e12, 'bln'], [1e9, 'mld'], [1e6, 'mln'], [1e3, 'tys.']
];
function fmtNum(n, dec) {
  if (!isFinite(n)) return '∞';
  const neg = n < 0; n = Math.abs(n);
  let out;
  if (n >= 1e18) out = n.toExponential(2).replace('.', ',');
  else if (n >= 1e4) {
    const [v, suf] = NUM_SUFFIX.find(([v]) => n >= v);
    const x = n / v;
    out = x.toLocaleString('pl-PL', { maximumFractionDigits: x < 10 ? 2 : x < 100 ? 1 : 0 }) + ' ' + suf;
  } else {
    out = n.toLocaleString('pl-PL', { maximumFractionDigits: dec === undefined ? (n < 10 ? 1 : 0) : dec });
  }
  return (neg ? '−' : '') + out;
}
function fmtMoney(n) { return fmtNum(n, n < 100 ? 2 : 0) + ' zł'; }
function fmtPct(x) { return (x * 100).toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + '%'; }
function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h} h ${m} min`;
  if (m) return `${m} min ${s} s`;
  return `${s} s`;
}
function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
