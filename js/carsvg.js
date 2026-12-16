/* Handlowiec Simulator — rysowanie prawdziwych modeli aut w SVG (z tuningiem) */
'use strict';

const CAR_SCALE = 72;   // px na metr — wszystkie auta w tej samej skali
const CAR_W = 520, CAR_GY = 170;

function shade(hex, amt) {
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16);
  const f = v => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return '#' + ((1 << 24) | (f((n >> 16) & 255) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1);
}

/* Zaokrąglony wielokąt / łamana: pts = [[x,y,r]...] w px */
function roundedPath(pts, closed) {
  const n = pts.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const [x, y, r0] = pts[i];
    const isEnd = !closed && (i === 0 || i === n - 1);
    if (isEnd || !r0) { d += (d ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1); continue; }
    const p = pts[(i - 1 + n) % n], q = pts[(i + 1) % n];
    const v1 = [p[0] - x, p[1] - y], v2 = [q[0] - x, q[1] - y];
    const l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
    const r = Math.min(r0, l1 / 2, l2 / 2);
    const a = [x + v1[0] / l1 * r, y + v1[1] / l1 * r], b = [x + v2[0] / l2 * r, y + v2[1] / l2 * r];
    d += (d ? ' L' : 'M') + a[0].toFixed(1) + ',' + a[1].toFixed(1) + ' Q' + x.toFixed(1) + ',' + y.toFixed(1) + ' ' + b[0].toFixed(1) + ',' + b[1].toFixed(1);
  }
  return closed ? d + ' Z' : d;
}

const RIMS = {
  // domyślne felgi modeli
  m_steel:   { f: .56, fill: '#b9bec5', stroke: '#8a9099', spokes: 0, cap: true },
  m_vw:      { f: .62, fill: '#c8ccd2', stroke: '#8a9099', spokes: 5, w: 5 },
  m_audi:    { f: .64, fill: '#cfd3d8', stroke: '#8a9099', spokes: 10, w: 2.6 },
  m_bmw:     { f: .66, fill: '#c5c9cf', stroke: '#7d838c', spokes: 10, w: 2.8, double: true },
  m_sport:   { f: .66, fill: '#2a2c30', stroke: '#55595f', spokes: 5, w: 4 },
  m_merc:    { f: .66, fill: '#d6d9de', stroke: '#8a9099', spokes: 7, w: 4.5 },
  m_porsche: { f: .70, fill: '#d0d3d8', stroke: '#7d838c', spokes: 5, w: 4.5 },
  m_lux:     { f: .70, fill: '#dfe2e6', stroke: '#9aa0a6', spokes: 14, w: 2 },
  m_amg:     { f: .70, fill: '#1e1f22', stroke: '#44474c', spokes: 5, w: 5.5, double: true },
  m_lambo:   { f: .72, fill: '#26282b', stroke: '#4a4d52', spokes: 5, w: 3.5, double: true },
  m_bugatti: { f: .72, fill: '#c9ccd1', stroke: '#7d838c', spokes: 10, w: 2.2 },
  // części
  rim_steel:  { f: .56, fill: '#c9ccd1', stroke: '#9aa0a6', spokes: 0, cap: true },
  rim_alu17:  { f: .64, fill: '#d9dde2', stroke: '#9aa0a6', spokes: 5, w: 5 },
  rim_bbs:    { f: .68, fill: '#c9a227', stroke: '#8a6512', spokes: 12, w: 1.4, mesh: true },
  rim_forged: { f: .72, fill: '#18191b', stroke: '#3d4045', spokes: 6, w: 4 },
  w_goldcaps: { f: .58, fill: '#f2c200', stroke: '#a17d00', spokes: 8, w: 2, cap: true },
  u_rotiform: { f: .78, fill: '#eceef1', stroke: '#7c838c', spokes: 16, w: 1.6 }
};

function carSVG(carId, parts, opts) {
  opts = opts || {};
  const car = carById(carId), M = MODELS[carId];
  const P = parts || {};
  const S = CAR_SCALE;
  const ox = (CAR_W - M.L * S) / 2;
  const X = x => ox + x * S;
  let h = 5381; const key = JSON.stringify([carId, P, opts]);
  for (let i = 0; i < key.length; i++) h = ((h << 5) + h + key.charCodeAt(i)) | 0;
  const uid = 'c' + (h >>> 0).toString(36); // stałe id = brak migania przy odświeżaniu
  const mono = !!opts.mono;

  // zawieszenie
  let drop = 0, tilt = 0;
  if (P.susp === 'susp_cheap') drop = 0.04;
  if (P.susp === 'susp_kw') drop = 0.06;
  if (P.susp === 'w_springs') { drop = 0.09; tilt = 1.2; }
  if (P.susp === 'u_airride') drop = 0.13;
  const Y = y => CAR_GY - (y - drop) * S;          // nadwozie (opuszczone)
  const YW = y => CAR_GY - y * S;                   // koła (na ziemi)

  // kolory
  let paint = car.color, defs = '';
  const wrap = P.wrap;
  if (wrap === 'u_wrapmatte') paint = '#1d1d1f';
  let bodyFill = `url(#${uid}p)`;
  if (mono) { paint = '#f5f5f7'; }
  if (wrap === 'u_wrapgold' && !mono) {
    defs += `<linearGradient id="${uid}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4c4"/><stop offset=".38" stop-color="#e0b43a"/><stop offset=".62" stop-color="#8f6a14"/><stop offset="1" stop-color="#efcd68"/></linearGradient>`;
    paint = '#c9a227';
  } else {
    const matte = wrap === 'u_wrapmatte';
    defs += `<linearGradient id="${uid}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(paint, matte ? 0.04 : 0.16)}"/><stop offset=".45" stop-color="${paint}"/><stop offset="1" stop-color="${shade(paint, matte ? -0.04 : -0.14)}"/></linearGradient>`;
  }
  defs += `<linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4250"/><stop offset="1" stop-color="#0d1015"/></linearGradient>`;
  defs += `<filter id="${uid}b" x="-30%" y="-300%" width="160%" height="700%"><feGaussianBlur stdDeviation="7"/></filter>`;
  defs += `<radialGradient id="${uid}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;

  // obrys nadwozia
  const pts = M.profile.map(([x, y, r]) => [X(x), Y(y), r * S]);
  const tireR = M.D / 2 * S;
  const archR = tireR + 0.045 * S;
  const sillY = Y(M.sill);
  const arch = (cx, fromRight) => {
    const cy = YW(M.D / 2);
    const dy = cy - sillY; // >0 gdy próg powyżej środka koła
    const dx = Math.sqrt(Math.max(1, archR * archR - dy * dy));
    const large = dy < 0 ? 1 : 0;
    return { a: cx + dx, b: cx - dx, cmd: `A${archR.toFixed(1)},${archR.toFixed(1)} 0 ${large} 0 ` };
  };
  const af = arch(X(M.wb[1])), ar = arch(X(M.wb[0]));
  let body = roundedPath(pts, false);
  body += ` L${af.a.toFixed(1)},${sillY.toFixed(1)} ${af.cmd}${af.b.toFixed(1)},${sillY.toFixed(1)}`;
  body += ` L${ar.a.toFixed(1)},${sillY.toFixed(1)} ${ar.cmd}${ar.b.toFixed(1)},${sillY.toFixed(1)}`;
  body += ` L${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} Z`;
  defs += `<clipPath id="${uid}c"><path d="${body}"/></clipPath>`;

  const glassPts = M.glass.map(([x, y, r]) => [X(x), Y(y), r * S]);
  const gFirst = M.glass[0], gLast = M.glass[M.glass.length - 1];
  const belt = Math.min(gFirst[1], gLast[1]);
  const roofPts = [...M.profile].sort((a, b) => b[1] - a[1]).slice(0, 2);
  const roofY = roofPts[0][1], roofX = (roofPts[0][0] + roofPts[1][0]) / 2;
  const deck = M.profile[3];
  const front = M.L, rear = 0;

  let under = '', g = '', over = '', fx = '';

  // cień + LED
  under += `<ellipse cx="${X(M.L / 2)}" cy="${CAR_GY + 1}" rx="${M.L * S * 0.56}" ry="9" fill="url(#${uid}s)"/>`;
  if (P.underglow === 'w_led' && !mono) under += `<ellipse class="glow" cx="${X(M.L / 2)}" cy="${CAR_GY - 3}" rx="${M.L * S * 0.48}" ry="7" fill="#b84dff" filter="url(#${uid}b)"/>`;

  // spojler (pod nadwoziem)
  if (P.spoiler === 'w_spoiler') {
    const sx = X(deck[0] + 0.05), sy = Y(deck[1]);
    g += `<rect x="${sx + 8}" y="${sy - 15}" width="3" height="15" fill="#2a2a2a"/><rect x="${sx + 34}" y="${sy - 15}" width="3" height="15" fill="#2a2a2a"/>
      <path d="M${sx - 8},${sy - 21} L${sx + 52},${sy - 19} L${sx + 50},${sy - 13} L${sx - 6},${sy - 13} Z" fill="#d81e1e"/>`;
  }
  // koło zapasowe G-klasy
  if (M.spare) {
    const [sx, sy, sr] = M.spare;
    g += `<circle cx="${X(sx)}" cy="${Y(sy)}" r="${sr * S}" fill="#151515"/><circle cx="${X(sx)}" cy="${Y(sy)}" r="${sr * S * 0.82}" fill="${mono ? '#d2d2d7' : shade(paint, -0.05)}"/>`;
  }

  // karoseria
  g += `<path d="${body}" fill="${mono ? '#f5f5f7' : bodyFill}"/>`;
  // dolna część ciemniejsza + linia boczna (wewnątrz obrysu)
  let inner = '';
  if (!mono) {
    inner += `<rect x="0" y="${Y(M.sill + 0.22)}" width="${CAR_W}" height="${0.4 * S}" fill="#000" opacity=".14"/>`;
    inner += `<path d="M${X(0.05)},${Y(belt - 0.06)} L${X(front - 0.1)},${Y(belt - 0.12)}" stroke="#fff" stroke-opacity="${wrap === 'u_wrapmatte' ? 0.04 : 0.22}" stroke-width="2"/>`;
    if (M.flares) [M.wb[0], M.wb[1]].forEach(x => { inner += `<circle cx="${X(x)}" cy="${YW(M.D / 2)}" r="${archR + 6}" fill="none" stroke="#111" stroke-width="7" opacity=".85"/>`; });
    if (M.darkPillars) inner += `<rect x="0" y="${Y(roofY + 0.1)}" width="${CAR_W}" height="${(roofY - belt + 0.12) * S}" fill="#0e0f12" opacity=".0"/>`;
    // karbonowa maska
    if (P.hood === 'u_carbon') {
      defs += `<pattern id="${uid}cf" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#1b1b1d"/><rect width="2.5" height="2.5" fill="#2e2f33"/><rect x="2.5" y="2.5" width="2.5" height="2.5" fill="#2e2f33"/></pattern>`;
      inner += `<rect x="${X(gLast[0] + 0.02)}" y="${Y(belt + 0.4)}" width="${(front - gLast[0]) * S}" height="${0.46 * S}" fill="url(#${uid}cf)"/>`;
    }
    // C-line Bugatti
    if (M.cline) inner += `<path d="M${X(2.95)},${Y(0.36)} C${X(2.55)},${Y(0.55)} ${X(2.45)},${Y(1.02)} ${X(1.85)},${Y(1.06)} L${X(1.45)},${Y(1.02)}" fill="none" stroke="#c9ccd1" stroke-width="5" stroke-linecap="round"/>`;
    // wlot powietrza Huracána
    if (M.intake) inner += `<path d="M${X(1.05)},${Y(0.55)} L${X(1.45)},${Y(0.92)} L${X(1.40)},${Y(0.55)} Z" fill="#111" opacity=".9"/>`;
  }
  // linie drzwi
  M.cuts.forEach(x => { inner += `<line x1="${X(x)}" y1="${Y(belt)}" x2="${X(x - 0.03)}" y2="${Y(M.sill + 0.04)}" stroke="#000" stroke-opacity="${mono ? 0.18 : 0.28}" stroke-width="1.2"/>`; });
  M.handles.forEach(x => { inner += `<rect x="${X(x)}" y="${Y(belt - 0.09)}" width="${0.2 * S}" height="2.6" rx="1.3" fill="#000" opacity="${mono ? 0.2 : 0.3}"/>`; });
  g += `<g clip-path="url(#${uid}c)">${inner}</g>`;

  // szyby
  const tint = P.windows === 'w_blacktint' ? 0.98 : P.windows === 'win_tint' ? 0.92 : 0.85;
  g += `<path d="${roundedPath(glassPts, true)}" fill="${mono ? '#1d1d1f' : `url(#${uid}g)`}" opacity="${mono ? 1 : tint}"/>`;
  if (!mono && P.windows !== 'w_blacktint') g += `<path d="M${X(gFirst[0] + 0.35)},${Y(roofY - 0.08)} l${0.18 * S},0 l${-0.28 * S},${(roofY - belt - 0.12) * S} l${-0.12 * S},0 Z" fill="#fff" opacity=".08" clip-path="url(#${uid}c)"/>`;
  M.pillars.forEach(x => { g += `<rect x="${X(x) - 3}" y="${Y(roofY)}" width="6" height="${(roofY - belt + 0.02) * S}" fill="${M.darkPillars ? '#111' : mono ? '#f5f5f7' : paint}" clip-path="url(#${uid}gc)"/>`; });
  defs += `<clipPath id="${uid}gc"><path d="${roundedPath(glassPts, true)}"/></clipPath>`;
  if (M.darkPillars && !mono) g += `<path d="M${X(gFirst[0])},${Y(roofY - 0.01)} L${X(gLast[0] - 0.35)},${Y(roofY - 0.01)}" stroke="#111" stroke-width="4"/>`;
  // relingi
  if (M.rails) { const [a, b, y] = M.rails; g += `<rect x="${X(a)}" y="${Y(y + 0.035)}" width="${(b - a) * S}" height="3.5" rx="1.7" fill="${mono ? '#d2d2d7' : '#2b2d31'}"/>`; }
  // lusterko
  g += `<path d="M${X(gLast[0] - 0.05)},${Y(belt + 0.02)} l${0.1 * S},${-0.06 * S} l0,${0.1 * S} l${-0.12 * S},0 Z" fill="${mono ? '#d2d2d7' : shade(paint, -0.1)}"/>`;

  // światła
  if (!mono) {
    const [hx, hy, hw, hh, shp] = M.hl;
    const hlColor = P.lights === 'w_blue' ? '#5aa9ff' : P.lights === 'lights_led' ? '#ffffff' : '#e9eef5';
    if (shp === 'round') g += `<circle cx="${X(hx)}" cy="${Y(hy)}" r="${hh * S / 2}" fill="${hlColor}" stroke="#444" stroke-width="1"/>`;
    else if (shp === 'oval') g += `<ellipse cx="${X(hx)}" cy="${Y(hy)}" rx="${hw * S / 2}" ry="${hh * S / 2}" fill="${hlColor}" transform="rotate(-12 ${X(hx)} ${Y(hy)})"/>`;
    else g += `<rect x="${X(hx - hw / 2)}" y="${Y(hy + hh / 2)}" width="${hw * S}" height="${hh * S}" rx="3" fill="${hlColor}"/>`;
    if (P.lights === 'w_blue' || P.lights === 'lights_led') fx += `<ellipse cx="${X(front + 0.35)}" cy="${Y(hy)}" rx="${0.5 * S}" ry="${0.16 * S}" fill="${hlColor}" opacity=".35" filter="url(#${uid}b)"/>`;
    const [tx, ty, tw, th] = M.tl;
    g += `<rect x="${X(tx - tw / 2)}" y="${Y(ty + th / 2)}" width="${tw * S}" height="${th * S}" rx="2" fill="#b0141d"/>`;
  }

  // ---- tuning na karoserii ----
  if (!mono) {
    if (P.intercooler === 'ic_fmic') g += `<rect x="${X(front - 0.08)}" y="${Y(0.52)}" width="${0.1 * S}" height="${0.14 * S}" fill="#b8bec6"/>`;
    if (P.bumper === 'w_zipties') {
      g += `<g transform="rotate(5 ${X(front)} ${Y(0.5)})"><rect x="${X(front - 0.34)}" y="${Y(0.58)}" width="${0.38 * S}" height="${0.24 * S}" rx="5" fill="${shade(paint, -0.08)}"/>${[0.08, 0.18, 0.28].map(o => `<line x1="${X(front - o)}" y1="${Y(0.62)}" x2="${X(front - o)}" y2="${Y(0.32)}" stroke="#f5f5f5" stroke-width="2"/>`).join('')}</g>`;
    }
    if (P.body === 'u_widebody') {
      [M.wb[0], M.wb[1]].forEach(x => { g += `<path d="M${X(x) - archR - 8},${sillY} A${archR + 8},${archR + 8} 0 0 1 ${X(x) + archR + 8},${sillY}" fill="none" stroke="#141414" stroke-width="9"/>`; });
      g += `<rect x="${X(front - 0.5)}" y="${Y(0.26)}" width="${0.62 * S}" height="4" fill="#141414"/>`;
      g += `<rect x="${X(M.wb[0]) + archR + 8}" y="${sillY - 2}" width="${(M.wb[1] - M.wb[0]) * S - 2 * archR - 16}" height="6" fill="#141414"/>`;
    }
    if (P.stickers === 'w_jdm') {
      const sx = X((M.wb[0] + M.wb[1]) / 2 - 0.55), sy = Y(belt - 0.25);
      g += `<g font-family="-apple-system,Arial" font-weight="900"><rect x="${sx}" y="${sy}" width="36" height="13" rx="2" fill="#fff"/><text x="${sx + 18}" y="${sy + 10}" font-size="9.5" text-anchor="middle" fill="#e01b1b">JDM</text>
        <circle cx="${sx + 50}" cy="${sy + 6.5}" r="6.5" fill="#fff"/><circle cx="${sx + 50}" cy="${sy + 6.5}" r="3.6" fill="#e01b1b"/>
        <path d="M${sx + 64},${sy + 6.5} l7,-6 l7,6 l-7,6 z" fill="#2ecc40"/><path d="M${sx + 71},${sy + 6.5} l7,-6 l7,6 l-7,6 z" fill="#f5d90a"/></g>`;
    }
    const engTag = { u_2jz: '2JZ', u_v8: 'V8', u_ev: 'EV' }[P.engine];
    if (engTag) g += `<text x="${X(M.wb[1] - 0.55)}" y="${Y(belt - 0.2)}" font-family="-apple-system,Arial" font-weight="800" font-size="10" fill="#fff" opacity=".9">${engTag}</text>`;
    if (P.turbo) g += `<text x="${X(M.wb[0] + 0.5)}" y="${sillY - 5}" font-family="-apple-system,Arial" font-weight="800" font-size="8.5" fill="#ff9f0a">${P.turbo === 'u_twin' ? 'TWIN TURBO' : 'TURBO'}</text>`;
    const chipTag = { chip1: 'STAGE 1', chip2: 'STAGE 2', chip3: 'STAGE 3' }[P.chip];
    if (chipTag) g += `<text x="${X((M.wb[0] + M.wb[1]) / 2)}" y="${sillY - 5}" font-family="-apple-system,Arial" font-weight="700" font-size="8" fill="#fff" opacity=".8" text-anchor="middle">${chipTag}</text>`;
    if (P.reartext === 'w_tdi') g += `<text x="${X(gFirst[0] + 0.45)}" y="${Y(belt + 0.12)}" font-family="-apple-system,Arial" font-weight="900" font-size="8.5" fill="#fff" font-style="italic">TDI POWER</text>`;
    if (P.scent) {
      const n = P.scent === 'w_tree5' ? 5 : 1;
      const cols = ['#2e8b3e', '#111', '#e0115f', '#f5d90a', '#0aa'];
      const topY = Y(gLast[1] + (M.glass[M.glass.length - 2][1] - gLast[1]) * 0.75);
      for (let i = 0; i < n; i++) {
        const x = X(gLast[0] - 0.42 - i * 0.07);
        g += `<line x1="${x}" y1="${topY}" x2="${x}" y2="${topY + 10}" stroke="#ddd" stroke-width=".8"/><path d="M${x},${topY + 9} l-4.5,11 l9,0 z" fill="${cols[i]}"/>`;
      }
    }
    if (P.mirror === 'w_dice') {
      const x = X(gLast[0] - 0.75), y = Y(roofY - 0.12);
      g += `<line x1="${x}" y1="${y}" x2="${x - 3}" y2="${y + 11}" stroke="#ddd"/><line x1="${x}" y1="${y}" x2="${x + 4}" y2="${y + 13}" stroke="#ddd"/><rect x="${x - 8}" y="${y + 10}" width="8" height="8" rx="2" fill="#ff7ac8"/><rect x="${x + 1}" y="${y + 12}" width="8" height="8" rx="2" fill="#ff7ac8"/>`;
    }
    if (P.roof === 'w_tape') {
      const x = X(roofX) - 22, y = Y(roofY);
      g += `<rect x="${x}" y="${y - 3}" width="44" height="5" fill="#c4c8cd"/><rect x="${x + 6}" y="${y - 5}" width="9" height="8" fill="#dfe2e6" transform="rotate(12 ${x + 10} ${y})"/><rect x="${x + 27}" y="${y - 5}" width="9" height="8" fill="#dfe2e6" transform="rotate(-10 ${x + 31} ${y})"/>`;
    }
    if (P.badge === 'u_goldbadge') g += `<circle cx="${X(front - 0.12)}" cy="${Y(M.hl[1] - 0.18)}" r="6" fill="#ffd60a" stroke="#8a6512" stroke-width="1.5"/>`;
    if (P.doors === 'u_lambodoors') {
      const px = X(gLast[0] - 0.05), py = Y(belt);
      const bx = X((M.pillars.length ? M.pillars[M.pillars.length - 1] : gFirst[0] + 0.3) + 0.04);
      g += `<g transform="rotate(66 ${px} ${py})"><path d="M${px},${py} L${bx},${py} L${bx},${sillY - 4} L${px},${sillY - 8} Z" fill="${bodyFill}" stroke="${shade(paint, -0.3)}" stroke-width="1"/></g>`;
    }
  }

  // wydech i efekty z tyłu
  if (!mono) {
    const ey = Y(M.sill + 0.02);
    if (P.exhaust === 'w_pipe') {
      fx += `<rect x="${X(rear) - 26}" y="${ey - 3}" width="36" height="9" rx="2" fill="#9aa0a6"/><ellipse cx="${X(rear) - 26}" cy="${ey + 1.5}" rx="2.5" ry="4.5" fill="#111"/>
        <g class="smoke"><circle cx="${X(rear) - 40}" cy="${ey - 2}" r="8" fill="#8e8e93" opacity=".45"/><circle cx="${X(rear) - 55}" cy="${ey - 8}" r="11" fill="#8e8e93" opacity=".3"/><circle cx="${X(rear) - 72}" cy="${ey - 14}" r="13" fill="#8e8e93" opacity=".16"/></g>`;
    } else if (P.exhaust === 'exh_remus' || P.exhaust === 'exh_dp') {
      const b = P.exhaust === 'exh_dp' ? 2 : 0;
      fx += `<rect x="${X(rear) - 9}" y="${ey - 2}" width="16" height="${6 + b}" rx="3" fill="#d1d1d6"/><rect x="${X(rear) - 9}" y="${ey + 6 + b}" width="16" height="${6 + b}" rx="3" fill="#d1d1d6"/>`;
    } else {
      fx += `<rect x="${X(rear) - 4}" y="${ey}" width="9" height="5" rx="2" fill="#636366"/>`;
    }
    if (P.nitro === 'u_nitro') fx += `<g class="flame"><path d="M${X(rear) - 9},${ey + 3} q-20,-8 -46,0 q26,8 46,0 z" fill="#3a9bff" opacity=".9"/><path d="M${X(rear) - 9},${ey + 3} q-12,-4 -28,0 q16,4 28,0 z" fill="#fff"/></g>`;
    if (P.audio === 'w_sub') fx += `<g class="bass" fill="none" stroke="#ffd60a" stroke-width="2.4" stroke-linecap="round"><path d="M${X(rear) - 10},${Y(deck[1] + 0.05)} q-8,10 0,20"/><path d="M${X(rear) - 18},${Y(deck[1] + 0.1)} q-12,14 0,28"/></g>`;
    if (P.horn === 'w_horn') fx += `<g class="notes" font-size="15" fill="#ffd60a"><text x="${X(front) + 6}" y="${Y(M.hl[1] + 0.1)}">♪</text><text x="${X(front) + 18}" y="${Y(M.hl[1] + 0.3)}">♫</text></g>`;
  }

  // koła
  const rim = RIMS[P.wheels] || RIMS[M.rim] || RIMS.m_vw;
  const caliper = mono ? null : P.brakes === 'brk_brembo' ? '#e0241b' : P.brakes === 'u_ceramic' ? '#ffd60a' : null;
  const wheel = cx => {
    const cy = YW(M.D / 2), R = tireR, r = R * rim.f;
    let w = `<g><circle cx="${cx}" cy="${cy}" r="${R}" fill="#111214"/><circle cx="${cx}" cy="${cy}" r="${R - 2.5}" fill="none" stroke="#25272b" stroke-width="1.5"/>`;
    if (mono) return w + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#d2d2d7"/></g>`;
    w += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${rim.fill}"/>`;
    if (caliper) w += `<path d="M${cx + r * 0.25},${cy - r * 0.82} A${r * 0.86},${r * 0.86} 0 0 1 ${cx + r * 0.82},${cy - r * 0.25}" stroke="${caliper}" stroke-width="6" fill="none"/>`;
    w += `<g class="spin" style="transform-origin:${cx}px ${cy}px">`;
    for (let i = 0; i < rim.spokes; i++) {
      const a = (i / rim.spokes) * Math.PI * 2;
      const x2 = cx + Math.cos(a) * (r - 1.5), y2 = cy + Math.sin(a) * (r - 1.5);
      if (rim.double) {
        const a2 = a + 0.12;
        w += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="${rim.stroke}" stroke-width="${rim.w}"/><line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a2) * (r - 1.5)}" y2="${cy + Math.sin(a2) * (r - 1.5)}" stroke="${rim.stroke}" stroke-width="${rim.w * 0.6}"/>`;
      } else w += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="${rim.stroke}" stroke-width="${rim.w}" stroke-linecap="round"/>`;
    }
    if (rim.mesh) for (let i = 0; i < rim.spokes; i++) {
      const a = ((i + 0.5) / rim.spokes) * Math.PI * 2;
      w += `<line x1="${cx + Math.cos(a) * 4}" y1="${cy + Math.sin(a) * 4}" x2="${cx + Math.cos(a + 0.55) * (r - 2)}" y2="${cy + Math.sin(a + 0.55) * (r - 2)}" stroke="${rim.stroke}" stroke-width="1"/>`;
    }
    if (rim.cap) w += `<circle cx="${cx}" cy="${cy}" r="${r * 0.6}" fill="none" stroke="${rim.stroke}" stroke-width="1.6"/>`;
    w += `<circle cx="${cx}" cy="${cy}" r="${Math.max(3, r * 0.18)}" fill="${rim.stroke}"/></g>`;
    w += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#000" stroke-opacity=".25"/></g>`;
    return w;
  };

  const svg = `<svg class="car-svg${opts.anim ? ' anim' : ''}" viewBox="0 ${opts.tight ? 30 : 10} ${CAR_W} ${opts.tight ? 150 : 175}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(car.name)}">
    <defs>${defs}</defs>
    ${opts.road ? `<line x1="0" y1="${CAR_GY + 1}" x2="${CAR_W}" y2="${CAR_GY + 1}" stroke="#2c2c2e" stroke-width="1"/>` : ''}
    ${under}
    <g class="body-wrap"><g transform="rotate(${tilt} ${X(front)} ${sillY})">${g}</g></g>
    ${fx}
    ${wheel(X(M.wb[0]))}${wheel(X(M.wb[1]))}
  </svg>`;
  return svg;
}
