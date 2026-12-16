/* Handlowiec Simulator — rysowanie auta w SVG (zmienia się z tuningiem) */
'use strict';

const BODY = {
  // x0 tył, x1 przód, belt = linia maski/bagażnika, roofY, bx = baza tylnej szyby, rx1/rx2 = dach, wx = baza przedniej szyby, wr/wf = osie kół, clr = prześwit
  sedan: { x0: 28, x1: 378, beltR: 104, beltF: 108, bx: 104, rx1: 158, rx2: 262, wx: 318, roofY: 62, wr: 92, wf: 306, bottom: 146 },
  limo:  { x0: 18, x1: 386, beltR: 102, beltF: 106, bx: 96,  rx1: 152, rx2: 272, wx: 322, roofY: 60, wr: 86, wf: 314, bottom: 146 },
  hatch: { x0: 58, x1: 352, beltR: 102, beltF: 110, bx: 64,  rx1: 92,  rx2: 238, wx: 294, roofY: 56, wr: 110, wf: 290, bottom: 146 },
  wagon: { x0: 26, x1: 378, beltR: 102, beltF: 108, bx: 34,  rx1: 54,  rx2: 262, wx: 318, roofY: 62, wr: 92, wf: 306, bottom: 146 },
  coupe: { x0: 36, x1: 372, beltR: 108, beltF: 114, bx: 80,  rx1: 160, rx2: 236, wx: 300, roofY: 70, wr: 98, wf: 300, bottom: 146 },
  super: { x0: 34, x1: 378, beltR: 104, beltF: 122, bx: 96,  rx1: 168, rx2: 226, wx: 292, roofY: 80, wr: 96, wf: 304, bottom: 144 },
  suv:   { x0: 34, x1: 372, beltR: 94,  beltF: 98,  bx: 40,  rx1: 52,  rx2: 262, wx: 306, roofY: 42, wr: 98, wf: 298, bottom: 140 }
};

function shade(hex, amt) {
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r + amt * 255)));
  g = Math.max(0, Math.min(255, Math.round(g + amt * 255)));
  b = Math.max(0, Math.min(255, Math.round(b + amt * 255)));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

function carSVG(carId, parts, opts) {
  opts = opts || {};
  const car = carById(carId);
  const B = BODY[car.body] || BODY.sedan;
  const P = parts || {};
  const has = id => Object.values(P).includes(id);
  const uid = 'c' + Math.random().toString(36).slice(2, 7);

  // --- lakier / oklejenie ---
  let paint = car.color, paintFill = car.color, extraDefs = '';
  if (P.wrap === 'u_wrapgold') {
    paintFill = `url(#${uid}gold)`; paint = '#d4af37';
    extraDefs += `<linearGradient id="${uid}gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".35" stop-color="#e3b93c"/><stop offset=".6" stop-color="#8a6512"/><stop offset="1" stop-color="#f2d26b"/></linearGradient>`;
  } else if (P.wrap === 'u_wrapmatte') { paint = '#1c1c1e'; paintFill = '#1c1c1e'; }
  if (paintFill === paint) {
    extraDefs += `<linearGradient id="${uid}paint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(paint, 0.18)}"/><stop offset=".55" stop-color="${paint}"/><stop offset="1" stop-color="${shade(paint, -0.18)}"/></linearGradient>`;
    paintFill = P.wrap === 'u_wrapmatte' ? paint : `url(#${uid}paint)`;
  }

  // --- zawieszenie / prześwit ---
  let drop = 0, tilt = 0;
  if (P.susp === 'susp_cheap') drop = 5;
  if (P.susp === 'susp_kw') drop = 8;
  if (P.susp === 'w_springs') { drop = 11; tilt = 1.6; }
  if (P.susp === 'u_airride') drop = 16;
  if (car.body === 'suv' && !P.susp) drop = -4;

  const wide = P.body === 'u_widebody';
  const groundY = 176;
  const tireR = car.body === 'suv' ? 31 : car.body === 'hatch' ? 25 : 28;
  const wheelY = groundY - tireR;
  const by = wheelY - B.bottom + drop + 2; // przesunięcie nadwozia w pionie
  const archR = tireR + 4;

  // --- obrys nadwozia ---
  const body = `M${B.x0},${B.bottom - 6}
    L${B.x0},${B.beltR + 8} Q${B.x0},${B.beltR} ${B.x0 + 10},${B.beltR}
    L${B.bx},${B.beltR} L${B.rx1},${B.roofY} L${B.rx2},${B.roofY} L${B.wx},${B.beltF}
    L${B.x1 - 18},${B.beltF + 3} Q${B.x1},${B.beltF + 6} ${B.x1},${B.beltF + 20}
    L${B.x1},${B.bottom - 6} Q${B.x1},${B.bottom} ${B.x1 - 8},${B.bottom}
    L${B.wf + archR},${B.bottom} A${archR},${archR} 0 0 0 ${B.wf - archR},${B.bottom}
    L${B.wr + archR},${B.bottom} A${archR},${archR} 0 0 0 ${B.wr - archR},${B.bottom}
    L${B.x0 + 6},${B.bottom} Q${B.x0},${B.bottom} ${B.x0},${B.bottom - 6} Z`;

  // --- szyby ---
  const tint = P.windows === 'w_blacktint' ? '#050505' : P.windows === 'win_tint' ? '#1a2633' : '#7fb2d6';
  const tintOp = P.windows === 'w_blacktint' ? 0.97 : P.windows === 'win_tint' ? 0.85 : 0.75;
  const midX = (B.rx1 + B.rx2) / 2 + 6;
  const winRear = `M${B.bx + 8},${B.beltR - 3} L${B.rx1 + 3},${B.roofY + 6} L${midX - 4},${B.roofY + 6} L${midX - 4},${B.beltR - 3} Z`;
  const winFront = `M${midX + 4},${B.roofY + 6} L${B.rx2 - 1},${B.roofY + 6} L${B.wx - 10},${B.beltF - 3} L${midX + 4},${B.beltF - 3} Z`;

  let g = ''; // warstwy nadwozia

  // podświetlenie LED (pod autem, nie przesuwa się z nadwoziem)
  let under = '';
  if (P.underglow === 'w_led') {
    under += `<ellipse class="glow" cx="${(B.x0 + B.x1) / 2}" cy="${groundY - 2}" rx="${(B.x1 - B.x0) / 2}" ry="9" fill="#c03cff" filter="url(#${uid}blur)" opacity=".9"/>`;
  }
  // cień
  under = `<ellipse cx="${(B.x0 + B.x1) / 2}" cy="${groundY + 2}" rx="${(B.x1 - B.x0) / 2 + 6}" ry="6" fill="#000" opacity=".45"/>` + under;

  // spojler (pod nadwoziem, żeby mocowanie było schowane)
  if (P.spoiler === 'w_spoiler') {
    const sx = B.x0 + 4, sy = B.beltR - 2;
    g += `<g><rect x="${sx + 10}" y="${sy - 16}" width="4" height="16" fill="#333"/><rect x="${sx + 34}" y="${sy - 16}" width="4" height="16" fill="#333"/>
      <path d="M${sx - 6},${sy - 22} L${sx + 52},${sy - 20} L${sx + 50},${sy - 14} L${sx - 4},${sy - 14} Z" fill="#e01b1b" stroke="#7a0000"/></g>`;
  }

  g += `<path d="${body}" fill="${paintFill}" stroke="${shade(paint, -0.35)}" stroke-width="2" stroke-linejoin="round"/>`;
  // połysk
  g += `<path d="M${B.x0 + 12},${B.beltR + 6} L${B.x1 - 20},${B.beltF + 8}" stroke="#fff" stroke-opacity="${P.wrap === 'u_wrapmatte' ? 0.05 : 0.25}" stroke-width="3" stroke-linecap="round"/>`;
  // linia drzwi
  g += `<path d="M${midX},${B.roofY + 4} L${midX},${B.bottom - 4} M${B.wx - 16},${B.beltF} L${B.wx - 12},${B.bottom - 10}" stroke="${shade(paint, -0.3)}" stroke-width="1.5" fill="none" opacity=".7"/>`;
  // klamki
  g += `<rect x="${midX - 22}" y="${B.beltR + 8}" width="12" height="3" rx="1.5" fill="${shade(paint, -0.4)}"/><rect x="${B.wx - 40}" y="${B.beltF + 6}" width="12" height="3" rx="1.5" fill="${shade(paint, -0.4)}"/>`;
  // szyby
  g += `<path d="${winRear}" fill="${tint}" opacity="${tintOp}" stroke="#222" stroke-width="1"/><path d="${winFront}" fill="${tint}" opacity="${tintOp}" stroke="#222" stroke-width="1"/>`;
  g += `<path d="M${B.rx1 + 10},${B.roofY + 10} L${B.rx1 + 24},${B.roofY + 10} L${B.rx1 + 8},${B.beltR - 6}" fill="#fff" opacity=".18"/>`;

  // karbonowa maska
  if (P.hood === 'u_carbon') {
    extraDefs += `<pattern id="${uid}cf" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#1a1a1a"/><rect width="3" height="3" fill="#333"/><rect x="3" y="3" width="3" height="3" fill="#333"/></pattern>`;
    g += `<path d="M${B.wx + 2},${B.beltF} L${B.x1 - 18},${B.beltF + 3} Q${B.x1 - 4},${B.beltF + 6} ${B.x1 - 2},${B.beltF + 12} L${B.wx + 4},${B.beltF + 8} Z" fill="url(#${uid}cf)" stroke="#000"/>`;
  }

  // światła
  const hlColor = P.lights === 'w_blue' ? '#4da3ff' : P.lights === 'lights_led' ? '#ffffff' : '#ffe9a8';
  g += `<path d="M${B.x1 - 14},${B.beltF + 8} L${B.x1 - 1},${B.beltF + 11} L${B.x1 - 1},${B.beltF + 20} L${B.x1 - 16},${B.beltF + 17} Z" fill="${hlColor}" stroke="#333"/>`;
  if (P.lights === 'w_blue' || P.lights === 'lights_led') {
    g += `<path d="M${B.x1},${B.beltF + 14} L${B.x1 + 34},${B.beltF + 2} L${B.x1 + 34},${B.beltF + 34} Z" fill="${hlColor}" opacity=".25" filter="url(#${uid}blur)"/>`;
  }
  // tylne światło
  g += `<rect x="${B.x0 - 1}" y="${B.beltR + 6}" width="7" height="14" rx="2" fill="#d0101a" stroke="#600"/>`;
  // zderzaki
  if (P.bumper === 'w_zipties') {
    g += `<g transform="rotate(4 ${B.x1 - 20} ${B.bottom - 12})"><rect x="${B.x1 - 34}" y="${B.bottom - 20}" width="40" height="14" rx="4" fill="${shade(paint, -0.1)}" stroke="#111"/>
      ${[0, 12, 24].map(o => `<line x1="${B.x1 - 28 + o}" y1="${B.bottom - 22}" x2="${B.x1 - 28 + o}" y2="${B.bottom - 4}" stroke="#eee" stroke-width="2"/>`).join('')}</g>`;
  } else {
    g += `<rect x="${B.x1 - 30}" y="${B.bottom - 18}" width="34" height="12" rx="4" fill="${shade(paint, -0.15)}" stroke="${shade(paint, -0.35)}"/>`;
  }
  g += `<rect x="${B.x0 - 4}" y="${B.bottom - 18}" width="30" height="12" rx="4" fill="${shade(paint, -0.15)}" stroke="${shade(paint, -0.35)}"/>`;
  // intercooler
  if (P.intercooler === 'ic_fmic') {
    g += `<rect x="${B.x1 - 28}" y="${B.bottom - 16}" width="26" height="8" fill="#b8bec6" stroke="#555"/>${[0, 1, 2, 3, 4, 5].map(i => `<line x1="${B.x1 - 26 + i * 4}" y1="${B.bottom - 15}" x2="${B.x1 - 26 + i * 4}" y2="${B.bottom - 9}" stroke="#666"/>`).join('')}`;
  }
  // tablica rejestracyjna
  g += `<rect x="${B.x0 + 1}" y="${B.beltR + 22}" width="22" height="8" fill="#fff" stroke="#333" stroke-width=".7"/><rect x="${B.x0 + 1}" y="${B.beltR + 22}" width="3" height="8" fill="#1d4ed8"/>`;

  // bodykit: poszerzenia, splitter, progi
  if (wide) {
    [B.wr, B.wf].forEach(x => { g += `<path d="M${x - archR - 6},${B.bottom} A${archR + 6},${archR + 6} 0 0 1 ${x + archR + 6},${B.bottom}" fill="none" stroke="${shade(paint, -0.45)}" stroke-width="8"/>`;
      [-1, 1].forEach(sg => { g += `<circle cx="${x + sg * (archR + 2) * 0.7}" cy="${B.bottom - (archR + 2) * 0.7}" r="1.6" fill="#ccc"/>`; }); });
    g += `<path d="M${B.x1 - 36},${B.bottom + 1} L${B.x1 + 8},${B.bottom + 1} L${B.x1 + 8},${B.bottom + 5} L${B.x1 - 36},${B.bottom + 5} Z" fill="#111"/>`;
    g += `<rect x="${B.wr + archR + 4}" y="${B.bottom - 3}" width="${B.wf - B.wr - 2 * archR - 8}" height="6" fill="#111"/>`;
    g += `<path d="M${B.x0 + 4},${B.beltR} L${B.x0 + 30},${B.beltR - 6} L${B.x0 + 36},${B.beltR}" fill="#111"/>`;
  }

  // naklejki JDM
  if (P.stickers === 'w_jdm') {
    g += `<g font-family="Arial Black,Arial" font-weight="900"><rect x="${B.wr + 40}" y="${B.beltR + 14}" width="40" height="14" fill="#fff" stroke="#e11"/><text x="${B.wr + 60}" y="${B.beltR + 25}" font-size="10" text-anchor="middle" fill="#e11">JDM</text>
      <circle cx="${B.wr + 96}" cy="${B.beltR + 21}" r="7" fill="#fff"/><circle cx="${B.wr + 96}" cy="${B.beltR + 21}" r="4" fill="#e11"/>
      <path d="M${B.wf - 70},${B.beltF + 12} l8,-6 l8,6 l-8,6 z" fill="#2ecc40"/><path d="M${B.wf - 62},${B.beltF + 12} l8,-6 l8,6 l-8,6 z" fill="#f5d90a"/></g>`;
  }
  // swap silnika — znaczek na błotniku
  const engTag = { u_2jz: '2JZ', u_v8: 'V8', u_ev: '⚡EV' }[P.engine];
  if (engTag) g += `<text x="${B.wf - 44}" y="${B.beltF + 34}" font-family="Arial Black,Arial" font-weight="900" font-size="11" fill="#ddd" stroke="#000" stroke-width=".6">${engTag}</text>`;
  // turbo
  if (P.turbo) g += `<text x="${B.wr + archR + 10}" y="${B.bottom - 8}" font-family="Arial Black,Arial" font-weight="900" font-size="9" fill="#ff8a00">${P.turbo === 'u_twin' ? 'TWIN TURBO' : 'TURBO'}</text>`;
  // chip
  const chipTag = { chip1: 'STAGE 1', chip2: 'STAGE 2', chip3: 'STAGE 3' }[P.chip];
  if (chipTag) g += `<text x="${(B.wr + B.wf) / 2}" y="${B.bottom - 8}" font-family="Arial" font-weight="700" font-size="8" fill="#fff" opacity=".85" text-anchor="middle">${chipTag}</text>`;
  // napis na szybie
  if (P.reartext === 'w_tdi') g += `<text x="${(B.bx + midX) / 2 + 4}" y="${B.beltR - 8}" font-family="Arial Black,Arial" font-weight="900" font-size="9" fill="#fff" text-anchor="middle" transform="skewX(-8)">TDI POWER</text>`;
  // choinki
  if (P.scent) {
    const n = P.scent === 'w_tree5' ? 5 : 1;
    const cols = ['#2e8b3e', '#111', '#e0115f', '#f5d90a', '#0aa'];
    for (let i = 0; i < n; i++) {
      const x = B.wx - 22 - i * 6, y = B.roofY + 14;
      g += `<line x1="${x}" y1="${B.roofY + 6}" x2="${x}" y2="${y}" stroke="#ddd" stroke-width=".8"/><path d="M${x},${y} l-5,12 l10,0 z" fill="${cols[i]}"/>`;
    }
  }
  // kostki
  if (P.mirror === 'w_dice') {
    const x = B.wx - 36, y = B.roofY + 8;
    g += `<line x1="${x}" y1="${B.roofY + 6}" x2="${x - 3}" y2="${y + 10}" stroke="#ddd"/><line x1="${x}" y1="${B.roofY + 6}" x2="${x + 4}" y2="${y + 12}" stroke="#ddd"/>
      <rect x="${x - 8}" y="${y + 9}" width="8" height="8" rx="2" fill="#ff7ac8"/><rect x="${x + 1}" y="${y + 11}" width="8" height="8" rx="2" fill="#ff7ac8"/>`;
  }
  // szyberdach z taśmy
  if (P.roof === 'w_tape') {
    const x = (B.rx1 + B.rx2) / 2 - 22;
    g += `<g opacity=".95"><rect x="${x}" y="${B.roofY - 3}" width="44" height="5" fill="#bfc3c8" stroke="#888"/><rect x="${x + 6}" y="${B.roofY - 5}" width="8" height="8" fill="#d6d9dd" transform="rotate(12 ${x + 10} ${B.roofY})"/><rect x="${x + 28}" y="${B.roofY - 5}" width="9" height="8" fill="#d6d9dd" transform="rotate(-10 ${x + 32} ${B.roofY})"/></g>`;
  }
  // złote logo
  if (P.badge === 'u_goldbadge') g += `<circle cx="${B.x1 - 8}" cy="${B.beltF + 26}" r="6" fill="#ffd700" stroke="#8a6512" stroke-width="1.5"/><circle cx="${B.x1 - 8}" cy="${B.beltF + 26}" r="2.5" fill="#fff6c8"/>`;
  // drzwi lambo
  if (P.doors === 'u_lambodoors') {
    const px = B.wx - 14, py = B.beltF - 2;
    g += `<g transform="rotate(68 ${px} ${py})"><path d="M${px},${py} L${midX + 6},${py} L${midX + 6},${B.bottom - 6} L${px},${B.bottom - 10} Z" fill="${paintFill}" stroke="${shade(paint, -0.4)}" stroke-width="1.5" opacity=".95"/></g>`;
  }

  // --- wydech ---
  let exhaust = '';
  const ey = B.bottom - 6 + by;
  if (P.exhaust === 'w_pipe') {
    exhaust = `<rect x="${B.x0 - 26}" y="${ey - 2}" width="40" height="10" rx="2" fill="#9aa0a6" stroke="#444"/><ellipse cx="${B.x0 - 26}" cy="${ey + 3}" rx="3" ry="5" fill="#111"/>
      <g class="smoke"><circle cx="${B.x0 - 40}" cy="${ey}" r="8" fill="#888" opacity=".5"/><circle cx="${B.x0 - 54}" cy="${ey - 6}" r="11" fill="#999" opacity=".35"/><circle cx="${B.x0 - 70}" cy="${ey - 12}" r="13" fill="#aaa" opacity=".2"/></g>`;
  } else if (P.exhaust === 'exh_remus' || P.exhaust === 'exh_dp') {
    const big = P.exhaust === 'exh_dp' ? 2 : 0;
    exhaust = `<rect x="${B.x0 - 10}" y="${ey - 1}" width="18" height="${6 + big}" rx="3" fill="#ddd" stroke="#555"/><rect x="${B.x0 - 10}" y="${ey + 7 + big}" width="18" height="${6 + big}" rx="3" fill="#ddd" stroke="#555"/>`;
  } else {
    exhaust = `<rect x="${B.x0 - 4}" y="${ey}" width="10" height="5" rx="2" fill="#666"/>`;
  }
  if (P.nitro === 'u_nitro') {
    exhaust += `<g class="flame"><path d="M${B.x0 - 10},${ey + 3} q-20,-8 -46,0 q26,8 46,0 z" fill="#3aa0ff" opacity=".9"/><path d="M${B.x0 - 10},${ey + 3} q-12,-4 -28,0 q16,4 28,0 z" fill="#fff"/></g>`;
  }
  if (P.audio === 'w_sub') {
    exhaust += `<g class="bass" fill="none" stroke="#ffd400" stroke-width="2.5" stroke-linecap="round"><path d="M${B.x0 - 8},${B.beltR - 4} q-8,10 0,20"/><path d="M${B.x0 - 16},${B.beltR - 8} q-12,14 0,28"/></g>`;
  }
  if (P.horn === 'w_horn') {
    exhaust += `<g class="notes" font-size="16" fill="#ffd400"><text x="${B.x1 + 6}" y="${B.beltF + by}">♪</text><text x="${B.x1 + 18}" y="${B.beltF - 12 + by}">♫</text></g>`;
  }

  // --- koła ---
  const rimStyles = {
    none:       { r: 15, fill: '#5a5f66', spokes: 0, color: '#3a3d42' },
    rim_steel:  { r: 16, fill: '#c9ccd1', spokes: 0, color: '#9aa0a6', cap: true },
    rim_alu17:  { r: 18, fill: '#d9dde2', spokes: 5, color: '#9aa0a6' },
    rim_bbs:    { r: 19, fill: '#c9a227', spokes: 10, color: '#8a6512', mesh: true },
    rim_forged: { r: 20, fill: '#1b1b1d', spokes: 6, color: '#444' },
    w_goldcaps: { r: 16, fill: '#f2c200', spokes: 8, color: '#a17d00', cap: true },
    u_rotiform: { r: 22, fill: '#e6e9ee', spokes: 12, color: '#7c838c' }
  };
  const rim = rimStyles[P.wheels] || rimStyles.none;
  const caliper = P.brakes === 'brk_brembo' ? '#e01b1b' : P.brakes === 'u_ceramic' ? '#ffd400' : null;
  const wheel = (cx) => {
    const cy = wheelY;
    let w = `<g class="wheel"><circle cx="${cx}" cy="${cy}" r="${tireR}" fill="#151515"/><circle cx="${cx}" cy="${cy}" r="${tireR - 2}" fill="none" stroke="#2a2a2a" stroke-width="2"/>`;
    w += `<circle cx="${cx}" cy="${cy}" r="${rim.r}" fill="${rim.fill}" stroke="${rim.color}" stroke-width="1.5"/>`;
    if (caliper) w += `<path d="M${cx + rim.r * 0.3},${cy - rim.r * 0.85} A${rim.r * 0.9},${rim.r * 0.9} 0 0 1 ${cx + rim.r * 0.85},${cy - rim.r * 0.2}" stroke="${caliper}" stroke-width="6" fill="none"/>`;
    w += `<g class="spin" style="transform-origin:${cx}px ${cy}px">`;
    for (let i = 0; i < rim.spokes; i++) {
      const a = (i / rim.spokes) * Math.PI * 2;
      w += `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * (rim.r - 2)}" y2="${cy + Math.sin(a) * (rim.r - 2)}" stroke="${rim.color}" stroke-width="${rim.mesh ? 1.2 : 3}"/>`;
    }
    if (rim.mesh) for (let i = 0; i < rim.spokes; i++) {
      const a = ((i + 0.5) / rim.spokes) * Math.PI * 2;
      w += `<line x1="${cx + Math.cos(a) * 5}" y1="${cy + Math.sin(a) * 5}" x2="${cx + Math.cos(a + 0.6) * (rim.r - 2)}" y2="${cy + Math.sin(a + 0.6) * (rim.r - 2)}" stroke="${rim.color}" stroke-width="1"/>`;
    }
    if (rim.cap) w += `<circle cx="${cx}" cy="${cy}" r="${rim.r * 0.55}" fill="none" stroke="${rim.color}" stroke-width="2" stroke-dasharray="3 3"/>`;
    if (!rim.spokes && !rim.cap) [0, 1, 2, 3, 4].forEach(i => { const a = i / 5 * Math.PI * 2; w += `<circle cx="${cx + Math.cos(a) * 8}" cy="${cy + Math.sin(a) * 8}" r="2" fill="#222"/>`; });
    w += `<circle cx="${cx}" cy="${cy}" r="4" fill="${rim.color}"/></g></g>`;
    return w;
  };

  const pivotX = B.x1, pivotY = B.bottom;
  const svg = `<svg class="car-svg${opts.anim ? ' anim' : ''}" viewBox="-60 20 500 175" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(car.name)}">
    <defs><filter id="${uid}blur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="6"/></filter>${extraDefs}</defs>
    <rect x="-60" y="${groundY + 2}" width="500" height="20" fill="#26272c"/>
    <line x1="-60" y1="${groundY + 12}" x2="440" y2="${groundY + 12}" stroke="#55575e" stroke-width="2" stroke-dasharray="18 14" class="road"/>
    ${under}
    <g class="body-wrap"><g transform="translate(0 ${by}) rotate(${tilt} ${pivotX} ${pivotY})">${g}</g></g>
    ${exhaust}
    ${wheel(B.wr)}${wheel(B.wf)}
  </svg>`;
  return svg;
}
