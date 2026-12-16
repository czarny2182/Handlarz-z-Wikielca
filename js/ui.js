/* Handlowiec Simulator — interfejs (styl iOS, minimalistyczny) */
'use strict';

const C = { blue: '#0a84ff', green: '#30d158', orange: '#ff9f0a', red: '#ff453a', purple: '#bf5af2', teal: '#40c8e0', yellow: '#ffd60a', gray: '#8e8e93', indigo: '#5e5ce6', pink: '#ff375f', brown: '#ac8e68' };
const TYPE_STYLE = {
  std: { icon: 'person', color: C.blue },
  wies: { icon: 'leaf', color: C.green },
  premium: { icon: 'diamond', color: C.purple },
  rush: { icon: 'bolt', color: C.orange }
};
const UPG_COLOR = { phone: C.green, suit: C.indigo, course: C.orange, intern: C.teal, team: C.blue, ads: C.pink, fuelcard: C.gray, crm: C.purple };
const IND_COLOR = [C.blue, C.green, C.orange, C.teal, C.indigo, C.purple];
const CAT_COLOR = { normal: C.blue, wies: C.green, ultra: C.purple };
const f1 = x => x.toLocaleString('pl-PL', { maximumFractionDigits: 1 });
const f2 = x => x.toLocaleString('pl-PL', { maximumFractionDigits: 2 });

const UI = {
  tab: 'office',
  shopTab: 'upgrades',
  partCat: 'normal',
  logDirty: true,

  init() {
    document.getElementById('tabbar').addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (b) this.switchTab(b.dataset.tab);
    });
    document.addEventListener('click', e => this.onAction(e));
    document.getElementById('sheet').addEventListener('click', e => { if (e.target.id === 'sheet') this.closeSheet(); });

    Game.on('change', () => this.render());
    Game.on('inbox', () => { if (this.tab === 'office') this.render(); });
    Game.on('log', () => { this.logDirty = true; });
    Game.on('toast', t => this.toast(t.text, t.kind));
    Game.on('deal', d => { this.toast(`Umowa podpisana · +${fmtMoney(d.amount)}`, 'good'); this.flashMoney(); });
    this.initSheetDrag();
    Game.on('dealLost', d => this.toast(`${d.trip.client} nie podpisał`, 'bad'));
    Game.on('rankup', r => { this.toast(`Awans: ${r.name}`, 'gold'); this.render(); });
    Game.on('achievement', a => this.toast(`Osiągnięcie: ${a.name}`, 'gold'));
    Game.on('event', d => this.showEvent(d.ev, d.result));
    Game.on('rebirth', () => this.render());
    this.render();
  },

  switchTab(t) {
    const pane = document.getElementById('tab-' + t);
    if (t === this.tab) { pane.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }); return; }
    this.tab = t;
    this.render(false);
    document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
    document.querySelectorAll('.tab').forEach(s => s.classList.toggle('active', s === pane));
  },

  onAction(e) {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const a = el.dataset.act, id = el.dataset.id;
    switch (a) {
      case 'call': Game.call(+id); break;
      case 'cancelTrip': Game.cancelTrip(+id); break;
      case 'sms': Game.sendSms(); break;
      case 'leads': Game.buyLeads(+id); break;
      case 'leadsmax': { const n = Game.maxLeadsAffordable(); if (n > 0) Game.buyLeads(n); else this.toast('Nie stać cię na ani jednego leada', 'bad'); break; }
      case 'refuel': Game.refuel(id ? +id : 0); break;
      case 'upgrade': Game.buyUpgrade(id); break;
      case 'buycar': this.confirmBuyCar(id); break;
      case 'selcar': Game.selectCar(id); break;
      case 'part': this.confirmPart(id); break;
      case 'rmpart': Game.removePart(id); break;
      case 'shoptab': this.shopTab = id; this.render(); break;
      case 'partcat': this.partCat = id; this.render(); break;
      case 'rebirth': this.showRebirth(); break;
      case 'dorebirth': this.closeSheet(); Game.rebirth(); break;
      case 'ok': { const fn = this.sheetOk; this.closeSheet(); fn && fn(); break; }
      case 'close': this.closeSheet(); break;
      case 'export': this.showExport(); break;
      case 'import': this.showImport(); break;
      case 'doimport': this.doImport(); break;
      case 'copy': this.copyExport(); break;
      case 'reset': this.showReset(); break;
      case 'doreset': Save.wipe(); location.reload(); break;
      case 'toggle': Game.s.settings[id] = !Game.s.settings[id]; this.render(); break;
      case 'save': Save.save(Game.s) ? this.toast('Zapisano', 'good') : this.toast('Nie udało się zapisać', 'bad'); break;
    }
  },

  render(animate) {
    const fn = { office: this.renderOffice, garage: this.renderGarage, shop: this.renderShop, industry: this.renderIndustry, stats: this.renderStats }[this.tab];
    const el = document.getElementById('tab-' + this.tab);
    DOM.patch(el, fn.call(this), animate !== false && el.childElementCount > 0);
    this.logDirty = true;
    this.updateLive();
    this.frame(0);
  },

  /* ---------- wspólne kawałki ---------- */
  row(o) {
    return `<div class="row ${o.cls || ''}"${o.key ? ` data-key="${o.key}"` : ''}>${o.tile || ''}<div class="row-main"><div class="row-title">${o.title}</div>${o.sub ? `<div class="row-sub">${o.sub}</div>` : ''}</div>${o.right || ''}</div>`;
  },
  kv(k, v, cls) { return `<div class="row kv ${cls || ''}"><div class="row-main"><div class="row-title">${k}</div></div><div class="row-val">${v}</div></div>`; },
  pill(label, act, id, cost, cls) {
    return `<button class="pill ${cls || ''}" data-act="${act}"${id !== undefined ? ` data-id="${id}"` : ''}${cost !== undefined ? ` data-cost="${cost}"` : ''}>${label}</button>`;
  },
  section(title, body, foot, extra) {
    return `${title ? `<div class="sec-h">${title}${extra ? `<span>${extra}</span>` : ''}</div>` : '<div class="sec-gap"></div>'}<div class="group">${body}</div>${foot ? `<div class="sec-f">${foot}</div>` : ''}`;
  },
  seg(items, cur, act) {
    return `<div class="seg">${items.map(([id, label]) => `<button class="${id === cur ? 'active' : ''}" data-act="${act}" data-id="${id}">${label}</button>`).join('')}</div>`;
  },

  /* ---------- BIURO ---------- */
  // stałe przypisanie do slotów: lead/trasa siedzi w swoim miejscu, dopóki nie zniknie
  assignSlots(map, ids, n) {
    while (map.length < n) map.push(null);
    for (let i = 0; i < map.length; i++) if (map[i] !== null && !ids.includes(map[i])) map[i] = null;
    ids.forEach(id => { if (!map.includes(id)) { const k = map.indexOf(null); if (k >= 0) map[k] = id; } });
    return map;
  },
  leadMap: [],
  tripMap: [],

  renderOffice() {
    const G = Game, s = G.s, rk = G.rankIndex();
    const st = G.carStats();
    const buffs = `<div class="buffs">${s.buffs.length ? s.buffs.map(b => `<div class="buff ${b.mult >= 1 ? 'pos' : 'neg'}" data-key="b-${escapeHtml(b.label)}">${escapeHtml(b.label)} · <span data-buff="${escapeHtml(b.label)}"></span></div>`).join('') : '<div class="buff none" data-key="none">Brak aktywnych efektów</div>'}</div>`;

    // --- sloty leadów (rozmowa dzieje się w slocie leada) ---
    const call = s.callActive;
    const leadIds = s.inbox.map(l => l.id).concat(call ? [call.lead.id] : []);
    const nLead = G.inboxMax();
    const lmap = this.assignSlots(this.leadMap, leadIds, nLead);
    const blocked = !!call || G.calendarFull();
    const leadSlot = (id, i) => {
      let inner;
      if (id === null) {
        inner = `<div class="row slot-in empty-slot" data-key="e">${tile('inbox', '#2c2c2e')}<div class="row-main"><div class="row-title">${s.leads >= 1 ? 'Czekam na leada…' : 'Brak leadów w bazie'}</div><div class="row-sub">${s.leads >= 1 ? 'Wpadnie z bazy za chwilę' : 'Wyślij SMS-y albo kup bazę niżej'}</div></div></div>`;
      } else if (call && call.lead.id === id) {
        const l = call.lead;
        inner = `<div class="row slot-in calling" data-key="c${id}">${tile('phone', C.green)}<div class="row-main"><div class="row-title">Dzwonisz: ${escapeHtml(l.client)}</div><div class="row-sub">Szansa na spotkanie ${Math.round(G.callChance(l) * 100)}%</div></div><div class="dots"><i></i><i></i><i></i></div><div class="ttl"><div class="ttl-fill green" data-smooth="call"></div></div></div>`;
      } else {
        const l = s.inbox.find(x => x.id === id);
        const ts = TYPE_STYLE[l.type];
        const tempIcon = { cold: 'snow', warm: 'sun', hot: 'flame' }[l.temp];
        inner = `<div class="row slot-in lead" data-key="l${id}">
          ${tile(ts.icon, ts.color)}
          <div class="row-main">
            <div class="row-title">${escapeHtml(l.client)}</div>
            <div class="row-sub">${DATA.leadTypes[l.type].name} · <span class="temp ${l.temp}">${icon(tempIcon)}${DATA.leadTemps[l.temp].name}</span> · ${l.dist} km</div>
            <div class="row-meta"><b>${fmtMoney(G.leadPayout(l))}</b> · rozmowa ${Math.round(G.callChance(l) * 100)}% · podpis ${Math.round(G.closeChance(l.type) * 100)}%</div>
          </div>
          <button class="call-btn" data-act="call" data-id="${l.id}" ${blocked ? 'disabled' : ''} aria-label="Zadzwoń">${icon('phone')}</button>
          <div class="ttl"><div class="ttl-fill" data-smooth="ttl" data-ttl="${l.id}"></div></div>
        </div>`;
      }
      return `<div class="slot" data-key="L${i}">${inner}</div>`;
    };

    // --- sloty kalendarza (trasy) ---
    const tmap = this.assignSlots(this.tripMap, s.trips.map(t => t.id), CALENDAR_MAX);
    const tripSlot = (id, i) => {
      const idx = id === null ? -1 : s.trips.findIndex(t => t.id === id);
      const t = idx >= 0 ? s.trips[idx] : null;
      let inner;
      if (!t) {
        inner = `<div class="row slot-in empty-slot" data-key="e">${tile('calendar', '#2c2c2e')}<div class="row-main"><div class="row-title">Wolny termin</div><div class="row-sub">Umów klienta z leadów</div></div></div>`;
      } else {
        const ts = TYPE_STYLE[t.type];
        if (idx === 0 && t.state === 'driving') {
          inner = `<div class="row slot-in trip" data-key="t${id}d">${tile(ts.icon, ts.color)}<div class="row-main"><div class="row-title">${escapeHtml(t.client)}</div><div class="row-sub">${t.dist} km · podpis ${Math.round(t.close * 100)}%${t.risk ? ` · mandat ${f1(t.risk)}%` : ''}</div></div><div class="row-val" data-live="tripLeft"></div>
            <div class="track"><div class="track-fill" data-smooth="trip"></div><div class="track-car" data-smooth="tripcar"><i>${icon('car')}</i></div></div></div>`;
        } else if (idx === 0 && t.state === 'nofuel') {
          inner = `<div class="row slot-in warn" data-key="t${id}n">${tile('fuel', C.red)}<div class="row-main"><div class="row-title">Pusty bak</div><div class="row-sub">${escapeHtml(t.client)} czeka · potrzeba ${f1(G.tripFuel(t.dist, st))} l</div></div>${this.pill('Do pełna', 'refuel', undefined, undefined, 'blue')}</div>`;
        } else {
          inner = `<div class="row slot-in queued" data-key="t${id}q">${tile(ts.icon, ts.color)}<div class="row-main"><div class="row-title">${escapeHtml(t.client)}</div><div class="row-sub">W kolejce · ${t.dist} km · ok. ${Math.ceil(G.driveTime(t.dist, st))} s jazdy</div></div><button class="icon-btn" data-act="cancelTrip" data-id="${idx}" aria-label="Odwołaj">${icon('x')}</button></div>`;
        }
      }
      return `<div class="slot" data-key="T${i}">${inner}</div>`;
    };

    return `
    <div class="dash">
      <div class="meter"><div class="m-label">Leady w bazie</div><div class="m-val" data-live="leads"></div><div class="bar"><div class="bar-fill blue" data-live-bar="leadsBar"></div></div></div>
      <div class="meter"><div class="m-label">Paliwo</div><div class="m-val" data-live="fuelL"></div><div class="bar"><div class="bar-fill" data-live-bar="fuel"></div></div></div>
      <div class="meter"><div class="m-label">Reputacja</div><div class="m-val" data-live="rep"></div><div class="bar"><div class="bar-fill purple" data-live-bar="rank"></div></div></div>
    </div>
    <div class="sec-h">Leady<span data-live="leadCount"></span></div>
    <div class="group slots">${lmap.map(leadSlot).join('')}</div>
    <div class="sec-h">W trasie<span data-live="tripCount"></span></div>
    <div class="group slots">${tmap.map(tripSlot).join('')}</div>
    ${buffs}
    <div class="sec-f">${escapeHtml(G.car().name)} · ${Math.round(st.speed)} km/h · ${f1(st.fuel)} l/100 km. Wiejskich przekonuje szacunek, premium prestiż auta, pilnych prędkość.</div>
    ${this.section('Pozyskiwanie', `
      ${this.row({ tile: tile('message', C.green), title: 'Wyślij SMS-y', sub: `<span data-live="smsInfo"></span>`, right: `<button class="pill" data-act="sms">Wyślij</button>` })}
      ${this.row({ tile: tile('inbox', C.blue), title: 'Kup 10 leadów', sub: `${fmtMoney(G.leadCost())} za sztukę`, right: this.pill(fmtMoney(10 * G.leadCost()), 'leads', 10, 10 * G.leadCost()) })}
      ${this.row({ tile: tile('inbox', C.blue), title: 'Kup 100 leadów', right: this.pill(fmtMoney(100 * G.leadCost()), 'leads', 100, 100 * G.leadCost()) })}
      ${this.row({ tile: tile('inbox', C.indigo), title: 'Kup za wszystko', sub: '<span data-live="leadsMax"></span>', right: this.pill('Kup', 'leadsmax', undefined, G.leadCost()) })}
    `)}
    ${this.section('Stacja', `
      ${this.row({ tile: tile('fuel', C.orange), title: 'Do pełna', sub: `<span data-live="fuelPrice"></span>`, right: `<button class="pill" data-act="refuel"><span data-live="refuelCost"></span></button>` })}
      ${this.row({ tile: tile('drop', C.orange), title: 'Zatankuj 10 l', right: `<button class="pill" data-act="refuel" data-id="10"><span data-live="fuel10"></span></button>` })}
    `, `Ryzyko mandatu na trasie: ${f1(st.risk)}%.`)}
    ${this.section('Zespół', `
      ${this.kv('Rozmowy zespołu', `<span data-live="autoRate"></span>/s`)}
      ${this.kv('Leady z reklamy', `<span data-live="adsRate"></span>/s`)}
      ${this.kv('Przychód zespołu', `<span data-live="incomeRate"></span>/s`)}
    `, s.upgrades.intern + s.upgrades.team === 0 ? 'Zatrudnij ludzi w Sklepie. Zespół daje pieniądze, ale reputację budujesz sam.' : 'Zespół zarabia pieniądze, reputację budujesz osobiście.')}
    ${this.section('Aktywność', '<div id="log" class="log"></div>')}`;
  },

  /* ---------- GARAŻ ---------- */
  renderGarage() {
    const G = Game, s = G.s, car = G.car(), st = G.carStats(), parts = G.currentParts();
    const owned = DATA.cars.filter(c => s.cars[c.id]);
    const installed = Object.entries(parts).map(([slot, pid]) => {
      const p = partById(pid);
      return this.row({ tile: tile(DATA.partCats.find(c => c.id === p.cat).icon, CAT_COLOR[p.cat]), title: escapeHtml(p.name), sub: DATA.slots[slot], right: `<button class="pill gray" data-act="rmpart" data-id="${slot}">Zdejmij</button>` });
    }).join('');
    const cat = DATA.partCats.find(c => c.id === this.partCat);
    const list = DATA.parts.filter(p => p.cat === this.partCat).map(p => {
      const on = parts[p.slot] === p.id;
      const repl = !on && parts[p.slot] ? partById(parts[p.slot]) : null;
      return this.row({
        cls: 'part', title: escapeHtml(p.name),
        sub: `${escapeHtml(p.desc)}<div class="fx">${this.fxText(p.fx)}</div>${repl ? `<div class="row-meta">Zastąpi: ${escapeHtml(repl.name)}</div>` : ''}`,
        right: on ? `<span class="badge">${icon('check')}</span>` : this.pill(fmtMoney(p.price), 'part', p.id, p.price)
      });
    }).join('');
    const spec = (v, u, l) => `<div class="spec"><div class="spec-v">${v}<small>${u}</small></div><div class="spec-l">${l}</div></div>`;

    return `
    <h1 class="large">Garaż</h1>
    <div class="showroom">${carSVG(s.car, parts, { anim: true })}</div>
    <div class="car-title">${escapeHtml(car.name)}</div>
    <div class="car-desc">${escapeHtml(car.desc)}</div>
    <div class="specs">
      ${spec(f1(st.fuel), ' l', 'na 100 km')}
      ${spec(Math.round(st.speed), ' km/h', 'prędkość')}
      ${spec(fmtNum(st.prestige), '', 'prestiż')}
      ${spec(fmtNum(st.respect), '', 'szacunek')}
    </div>
    <div class="sec-f center">Klienci w branży ${G.ind().name} oczekują prestiżu ${G.ind().expPrestige}. Podpis: standard ${fmtPct(G.closeChance('std'))}, premium ${fmtPct(G.closeChance('premium'))}, wiejski ${fmtPct(G.closeChance('wies'))}. Mandat ${f1(st.risk)}% · bak ${st.tank} l.</div>
    ${owned.length > 1 ? `<div class="sec-h">Twoje auta</div><div class="carousel">${owned.map(c => `<button class="car-chip ${c.id === s.car ? 'active' : ''}" data-act="selcar" data-id="${c.id}">${carSVG(c.id, s.cars[c.id].parts, { tight: true })}<span>${escapeHtml(c.name)}</span></button>`).join('')}</div>` : ''}
    ${installed ? this.section('Zamontowane', installed, 'Zdjęta część idzie na OLX za 30% ceny.') : ''}
    <div class="sec-h">Warsztat</div>
    ${this.seg(DATA.partCats.map(c => [c.id, c.name]), this.partCat, 'partcat')}
    <div class="sec-f top">${cat.desc}</div>
    <div class="group">${list}</div>`;
  },

  fxText(fx) {
    const out = [];
    const sg = v => (v > 0 ? '+' : '−') + String(Math.abs(v)).replace('.', ',');
    if (fx.fuel) out.push(`<span class="${fx.fuel < 0 ? 'pos' : 'neg'}">spalanie ${sg(fx.fuel)}%</span>`);
    if (fx.speed) out.push(`<span class="${fx.speed > 0 ? 'pos' : 'neg'}">${sg(fx.speed)} km/h</span>`);
    if (fx.prestige) out.push(`<span class="${fx.prestige > 0 ? 'pos' : 'neg'}">prestiż ${sg(fx.prestige)}</span>`);
    if (fx.respect) out.push(`<span class="pos">szacunek ${sg(fx.respect)}</span>`);
    if (fx.risk) out.push(`<span class="neg">mandat ${sg(fx.risk)}%</span>`);
    return out.join('');
  },

  /* ---------- SKLEP ---------- */
  renderShop() {
    const G = Game, s = G.s;
    const head = `<h1 class="large">Sklep</h1>${this.seg([['upgrades', 'Ulepszenia'], ['cars', 'Salon']], this.shopTab, 'shoptab')}`;
    if (this.shopTab === 'upgrades') {
      const rows = DATA.upgrades.map(u => {
        const lvl = s.upgrades[u.id], maxed = lvl >= u.max, cost = G.upgradeCost(u.id);
        const tier = u.tiers ? `<div class="row-meta">${escapeHtml(u.tiers[Math.min(lvl, u.tiers.length - 1)])}${!maxed && u.tiers[lvl + 1] ? ` → ${escapeHtml(u.tiers[lvl + 1])}` : ''}</div>` : '';
        const lv = u.oneTime ? '' : ` <span class="lvl">${lvl}${isFinite(u.max) ? '/' + u.max : ''}</span>`;
        let right;
        if (u.oneTime && lvl) {
          const key = u.id === 'fuelcard' ? 'autoFuel' : 'autoLeads';
          right = `<button class="switch ${s.settings[key] ? 'on' : ''}" data-act="toggle" data-id="${key}" aria-label="Włącz/wyłącz"><i></i></button>`;
        } else right = maxed ? `<span class="badge">${icon('check')}</span>` : this.pill(fmtMoney(cost), 'upgrade', u.id, cost);
        return this.row({ tile: tile(u.icon, UPG_COLOR[u.id]), title: escapeHtml(u.name) + lv, sub: escapeHtml(u.effect) + tier, right });
      }).join('');
      return head + `<div class="group">${rows}</div><div class="sec-f">Ulepszenia zostają przy przebranżowieniu.</div>`;
    }
    const ind = G.ind();
    const cards = DATA.cars.map(c => {
      const own = !!s.cars[c.id];
      const r = (c.prestige + s.upgrades.suit * 4) / ind.expPrestige;
      const close = Math.min(0.97, 0.5 + 0.35 * r);
      return `<div class="car-card ${own ? 'owned' : ''}">
        <div class="car-img">${carSVG(c.id, own ? s.cars[c.id].parts : {}, { tight: true })}</div>
        <div class="car-card-body">
          <div class="car-card-title">${escapeHtml(c.name)}</div>
          <div class="car-card-desc">${escapeHtml(c.desc)}</div>
          <div class="mini-specs"><span><b>${f1(c.fuel)}</b> l/100</span><span><b>${c.speed}</b> km/h</span><span><b>${c.prestige}</b> prestiż</span><span><b>${c.tank}</b> l</span></div>
          <div class="row-meta">Podpis u klienta standard (${ind.name}): ${fmtPct(close)}</div>
          <div class="car-card-foot">
            <div class="price">${c.price ? fmtMoney(c.price) : 'Służbowe'}</div>
            ${own ? (c.id === s.car ? '<span class="badge-text">Jeździsz</span>' : this.pill('Wsiądź', 'selcar', c.id, undefined, 'gray')) : this.pill('Kup', 'buycar', c.id, c.price, 'blue')}
          </div>
        </div>
      </div>`;
    }).join('');
    return head + `<div class="sec-f top">Szybsze auto to krótszy dojazd i więcej spotkań. Prestiż przekonuje klientów na miejscu. Tuning zostaje przy aucie.</div><div class="cards">${cards}</div>`;
  },

  /* ---------- BRANŻE ---------- */
  renderIndustry() {
    const G = Game, s = G.s, ind = G.ind(), last = s.industry >= DATA.industries.length - 1;
    let req;
    if (!last) {
      const next = DATA.industries[s.industry + 1];
      const mp = Math.min(1, s.money / ind.reqMoney), rp = Math.min(1, s.rep / ind.reqRep);
      req = this.section(`Następna: ${next.name}`, `
        <div class="row stack"><div class="row-title">Pieniądze</div><div class="row-sub">${fmtMoney(s.money)} z ${fmtMoney(ind.reqMoney)}</div><div class="bar big"><div class="bar-fill" style="width:${mp * 100}%"></div></div></div>
        <div class="row stack"><div class="row-title">Reputacja (Prezes)</div><div class="row-sub">${fmtNum(s.rep)} z ${fmtNum(ind.reqRep)}</div><div class="bar big"><div class="bar-fill purple" style="width:${rp * 100}%"></div></div></div>
        <div class="row"><button class="btn-wide" data-act="rebirth" ${G.canRebirth() ? '' : 'disabled'}>${G.canRebirth() ? 'Rozważ przebranżowienie' : 'Jeszcze nie teraz'}</button></div>
      `, 'Przed decyzją zobaczysz dokładnie, co zyskasz i co stracisz.');
    } else req = this.section('Szczyt kariery', this.row({ tile: tile('plane', C.purple), title: 'Sprzedajesz odrzutowce. Z Wikielca.', sub: 'Zostały: Złoty Polonez i wszystkie osiągnięcia.' }));

    const path = DATA.industries.map((d, i) => {
      const state = i < s.industry ? 'done' : i === s.industry ? 'cur' : 'lock';
      return this.row({ cls: state, tile: tile(d.icon, i <= s.industry ? IND_COLOR[i] : '#3a3a3c'), title: d.name,
        sub: `Prowizja ${fmtMoney(d.commission)} · lead ${fmtMoney(d.leadCost)} · ${d.distance} km · prestiż ${d.expPrestige}`,
        right: state === 'done' ? `<span class="badge">${icon('check')}</span>` : state === 'cur' ? '<span class="badge-text">Teraz</span>' : `<span class="muted">${icon('lock')}</span>` });
    }).join('');
    const ranks = DATA.ranks.map((r, i) => this.kv(r.name, `${fmtNum(r.at * ind.reqRep)} rep · ×${f2(r.mult)}`, G.rankIndex() === i ? 'hl' : '')).join('');
    return `<h1 class="large">Branże</h1>
      ${this.section('', `${this.kv('Przebranżowienia', s.rebirths)}${this.kv('Stały mnożnik prowizji', '×' + f2(G.rebirthMult()))}${this.kv('Bonus z osiągnięć', '×' + f2(G.achMult()))}`)}
      ${req}
      ${this.section('Ścieżka kariery', path)}
      ${this.section(`Rangi · ${ind.name}`, ranks, 'Ranga mnoży prowizję. Prezes otwiera drogę do następnej branży.')}`;
  },

  showRebirth() {
    const p = Game.rebirthPreview();
    this.openSheet(`
      <div class="sheet-title">Przebranżowienie</div>
      <div class="sheet-sub">${p.ind.name} → <b>${p.next.name}</b></div>
      <div class="rr">
        <div class="rr-col good"><div class="rr-h">${icon('arrows')} Zyskujesz</div>
          ${this.kv('Mnożnik prowizji', `×${f2(p.multNow)} → <b>×${f2(p.multAfter)}</b>`)}
          ${this.kv('Bazowa umowa', `${fmtMoney(p.dealNow)} → <b>${fmtMoney(p.dealAfter)}</b>`)}
          ${this.kv('Zostają', 'auta, tuning, ulepszenia')}
          ${this.kv('Zostaje pieniędzy', fmtMoney(p.moneyAfter))}
        </div>
        <div class="rr-col bad"><div class="rr-h">${icon('alert')} Ryzykujesz</div>
          ${this.kv('Tracisz pieniędzy', fmtMoney(p.moneyLost))}
          ${this.kv('Tracisz leady', fmtNum(p.leadsLost))}
          ${this.kv('Reputacja i ranga', `${fmtNum(p.repLost)} · ${p.rankLost} → Stażysta`)}
          ${this.kv('Szansa w rozmowie', `${fmtPct(p.callNow)} → ${fmtPct(p.callAfter)}`)}
          ${this.kv('Podpis (standard)', `${fmtPct(p.closeNow)} → ${fmtPct(p.closeAfter)}`)}
          ${this.kv('Cena leada', `${fmtMoney(p.leadCostNow)} → ${fmtMoney(p.leadCostAfter)}`)}
          ${this.kv('Dojazd', `ok. ${Math.round(p.driveAfter)} s · ${p.next.distance} km`)}
        </div>
      </div>
      ${p.prestigeOk ? '' : `<div class="note">Twoje auto ma prestiż ${fmtNum(p.prestige)}, a klienci w nowej branży oczekują ${p.next.expPrestige}. Premium cię wyśmieje.</div>`}
      <div class="sheet-btns"><button class="btn-wide gray" data-act="close">Zostaję</button><button class="btn-wide" data-act="dorebirth">Przebranżawiam się</button></div>`);
  },

  /* ---------- STATYSTYKI ---------- */
  renderStats() {
    const s = Game.s, st = s.stats;
    const rows = [
      ['Czas gry', fmtTime(st.playTime)], ['Rozmowy', fmtNum(st.calls)], ['Umowy', fmtNum(st.deals)],
      ['Umowy osobiste', fmtNum(st.manualDeals)], ['Umowy zespołu', fmtNum(st.autoDeals)], ['Odmowy', fmtNum(st.fails)],
      ['Klient się rozmyślił', fmtNum(st.lostMeetings)], ['Wygasłe leady', fmtNum(st.expired)],
      ['Zarobione', fmtMoney(st.earned)], ['Wydane', fmtMoney(st.spent)], ['Najlepsza umowa', fmtMoney(st.bestDeal)],
      ['SMS-y', fmtNum(st.sms)], ['Kupione leady', fmtNum(st.leadsBought)], ['Przejechane', fmtNum(st.km) + ' km'],
      ['Spalone paliwo', fmtNum(st.fuelL) + ' l'], ['Na paliwo', fmtMoney(st.fuelSpent)],
      ['Mandaty', `${fmtNum(st.fines)} · ${fmtMoney(st.finesPaid)}`], ['Zamontowane części', fmtNum(st.partsBought)],
      ['Kupione auta', fmtNum(st.carsBought)], ['Eventy', fmtNum(st.events)], ['Przebranżowienia', fmtNum(s.rebirths)]
    ];
    const got = Object.keys(s.achievements).length;
    const ach = DATA.achievements.map(a => {
      const ok = !!s.achievements[a.id];
      return `<div class="ach ${ok ? 'got' : ''}">${ok ? tile('trophy', C.yellow) : tile('lock', '#3a3a3c')}<div><div class="row-title">${escapeHtml(a.name)}</div><div class="row-sub">${escapeHtml(a.desc)}</div></div></div>`;
    }).join('');
    return `<h1 class="large">Statystyki</h1>
      ${this.section('', rows.map(([k, v]) => this.kv(k, v)).join(''))}
      <div class="sec-h">Osiągnięcia<span>${got}/${DATA.achievements.length}</span></div>
      <div class="ach-grid">${ach}</div><div class="sec-f">Każde osiągnięcie: +1% prowizji na zawsze.</div>
      ${this.section('Zapis', `
        ${this.row({ tile: tile('save', C.blue), title: 'Zapisz teraz', right: this.pill('Zapisz', 'save') })}
        ${this.row({ tile: tile('upload', C.green), title: 'Eksportuj jako tekst', right: this.pill('Eksport', 'export') })}
        ${this.row({ tile: tile('save', C.indigo), title: 'Importuj z tekstu', right: this.pill('Import', 'import') })}
        ${this.row({ tile: tile('trash', C.red), title: 'Zacznij od nowa', right: this.pill('Reset', 'reset', undefined, undefined, 'red') })}
      `, 'Gra zapisuje się sama co 10 sekund. Eksport przenosi postęp między Safari a aplikacją na ekranie początkowym.')}`;
  },

  /* ---------- ARKUSZE ---------- */
  showExport() {
    this.openSheet(`<div class="sheet-title">Eksport zapisu</div><div class="sheet-sub">Skopiuj i schowaj w Notatkach.</div>
      <textarea id="exportBox" readonly rows="7">${escapeHtml(Save.exportText(Game.s))}</textarea>
      <div class="sheet-btns"><button class="btn-wide gray" data-act="close">Zamknij</button><button class="btn-wide" data-act="copy">Kopiuj</button></div>`);
  },
  copyExport() {
    const t = document.getElementById('exportBox');
    const done = () => this.toast('Skopiowano', 'good');
    const legacy = () => { t.select(); document.execCommand('copy'); done(); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t.value).then(done, legacy); else legacy();
  },
  showImport() {
    this.openSheet(`<div class="sheet-title">Import zapisu</div><div class="sheet-sub">Obecny postęp zostanie zastąpiony.</div>
      <textarea id="importBox" rows="7" placeholder="HS1:..."></textarea>
      <div class="sheet-btns"><button class="btn-wide gray" data-act="close">Anuluj</button><button class="btn-wide" data-act="doimport">Wczytaj</button></div>`);
  },
  doImport() {
    try {
      Game.s = Save.importText(document.getElementById('importBox').value);
      Save.save(Game.s);
      this.closeSheet();
      this.toast('Zapis wczytany', 'good');
      this.render();
    } catch (e) { this.toast('Zły zapis: ' + e.message, 'bad'); }
  },
  showReset() {
    this.openSheet(`<div class="sheet-title">Zacząć od nowa?</div><div class="sheet-sub">Stracisz wszystko: auta, tuning, pieniądze i osiągnięcia. Bora wróci z przebiegiem 420 tys.</div>
      <div class="sheet-btns"><button class="btn-wide gray" data-act="close">Anuluj</button><button class="btn-wide red" data-act="doreset">Usuń postęp</button></div>`);
  },
  confirmBuyCar(id) {
    const c = carById(id);
    if (Game.s.money < c.price) { this.toast('Za mało pieniędzy', 'bad'); return; }
    this.openSheet(`<div class="showroom small">${carSVG(c.id, {})}</div><div class="sheet-title">${escapeHtml(c.name)}</div>
      <div class="sheet-sub">${escapeHtml(c.desc)}</div><div class="sheet-price">${fmtMoney(c.price)}</div>
      <div class="sheet-btns"><button class="btn-wide gray" data-act="close">Anuluj</button><button class="btn-wide" data-act="ok">Kup</button></div>`, () => Game.buyCar(id));
  },
  confirmPart(id) {
    const p = partById(id);
    if (p.price < 100000 || Game.s.money < p.price) { Game.buyPart(id); return; }
    this.openSheet(`<div class="sheet-title">${escapeHtml(p.name)}</div><div class="sheet-sub">${escapeHtml(p.desc)}</div><div class="fx center">${this.fxText(p.fx)}</div>
      <div class="sheet-price">${fmtMoney(p.price)}</div><div class="sheet-sub">Montaż do: ${escapeHtml(Game.car().name)}</div>
      <div class="sheet-btns"><button class="btn-wide gray" data-act="close">Anuluj</button><button class="btn-wide" data-act="ok">Zamontuj</button></div>`, () => Game.buyPart(id));
  },
  showEvent(ev, result) {
    if (this.sheetOpen()) { this.toast(`${ev.title}: ${result}`, ev.good ? 'good' : 'bad'); return; }
    this.openSheet(`<div class="event-ic">${tile(ev.good ? 'gift' : 'alert', ev.good ? C.green : C.red)}</div>
      <div class="sheet-title">${escapeHtml(ev.title)}</div><div class="sheet-sub">${escapeHtml(ev.text)}</div>
      <div class="event-res ${ev.good ? 'pos' : 'neg'}">${result}</div>
      <div class="sheet-btns"><button class="btn-wide" data-act="close">OK</button></div>`);
  },
  showOffline(r) {
    this.openSheet(`<div class="sheet-title">Witaj z powrotem</div><div class="sheet-sub">Nie było cię ${fmtTime(r.away)}. Zespół pracował na pół gwizdka.</div>
      <div class="sheet-price pos">+${fmtMoney(Math.max(0, r.money))}</div><div class="sheet-sub">${fmtNum(r.deals)} umów</div>
      <div class="sheet-btns"><button class="btn-wide" data-act="close">Do roboty</button></div>`);
  },

  openSheet(html, onOk) {
    const m = document.getElementById('sheet'), box = m.querySelector('.sheet-box');
    clearTimeout(this._sheetT);
    box.innerHTML = '<div class="grabber"></div>' + html;
    box.style.transform = '';
    box.scrollTop = 0;
    m.classList.remove('hidden', 'closing');
    this.sheetOk = onOk || null;
  },
  closeSheet() {
    const m = document.getElementById('sheet');
    this.sheetOk = null;
    if (!this.sheetOpen()) return;
    m.classList.add('closing');
    this._sheetT = setTimeout(() => { m.classList.add('hidden'); m.classList.remove('closing'); }, REDUCED ? 0 : 280);
  },
  sheetOpen() { const m = document.getElementById('sheet'); return !m.classList.contains('hidden') && !m.classList.contains('closing'); },
  initSheetDrag() {
    const m = document.getElementById('sheet'), box = m.querySelector('.sheet-box');
    let y0 = null, dy = 0, t0 = 0;
    box.addEventListener('touchstart', e => { if (box.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; t0 = performance.now(); }, { passive: true });
    box.addEventListener('touchmove', e => {
      if (y0 === null) return;
      dy = e.touches[0].clientY - y0;
      if (dy > 0) { box.style.transition = 'none'; box.style.transform = `translateY(${dy}px)`; m.style.backgroundColor = `rgba(0,0,0,${0.5 * Math.max(0, 1 - dy / 400)})`; }
    }, { passive: true });
    box.addEventListener('touchend', () => {
      if (y0 === null) return;
      const v = dy / Math.max(1, performance.now() - t0);
      y0 = null;
      box.style.transition = ''; m.style.backgroundColor = '';
      if (dy > 120 || (dy > 30 && v > 0.6)) this.closeSheet();
      else box.style.transform = '';
    });
  },

  toastQ: [],
  toast(text, kind) {
    const cur = this._toastCur;
    if (cur && cur.text === text) { cur.n++; this.drawToast(false); this.armToast(); return; }
    const q = this.toastQ.find(x => x.text === text);
    if (q) { q.n++; return; }
    this.toastQ.push({ text, kind: kind || '', n: 1 });
    while (this.toastQ.length > 3) this.toastQ.splice(this.toastQ.findIndex(x => x.kind !== 'gold') >= 0 ? this.toastQ.findIndex(x => x.kind !== 'gold') : 0, 1);
    if (!cur) this.nextToast();
  },
  nextToast() {
    const el = this.toastEl();
    this._toastCur = this.toastQ.shift() || null;
    if (!this._toastCur) { el.classList.remove('show'); return; }
    const was = el.classList.contains('show');
    this.drawToast(was);
    el.classList.add('show');
    this.armToast();
  },
  armToast() {
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => this.nextToast(), this.toastQ.length ? 1300 : 2400);
  },
  toastEl() {
    let el = document.querySelector('#toasts .toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.innerHTML = '<div class="toast-in"><span class="dot"></span><span class="tx"></span><span class="n"></span></div>';
      document.getElementById('toasts').appendChild(el);
    }
    return el;
  },
  drawToast(swap) {
    const el = this.toastEl(), t = this._toastCur, inner = el.firstChild;
    el.dataset.kind = t.kind;
    inner.querySelector('.tx').textContent = t.text;
    inner.querySelector('.n').textContent = t.n > 1 ? '×' + t.n : '';
    if (swap && !REDUCED && inner.animate) inner.animate([{ opacity: 0, transform: 'translateY(8px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 300, easing: EASE_OUT });
  },
  flashMoney() {
    document.querySelectorAll('[data-live="money"]').forEach(el => DOM.pop(el));
  },

  /* ---------- płynne wartości: co klatkę, interpolowane między tickami ---------- */
  frame(acc) {
    const s = Game.s, now = performance.now();
    const dt = Math.min(0.1, (now - (this._lt || now)) / 1000);
    this._lt = now;
    // licznik pieniędzy dojeżdża do wartości zamiast skakać
    if (this._money === undefined || !isFinite(this._money)) this._money = s.money;
    const diff = s.money - this._money;
    if (Math.abs(diff) <= Math.max(0.5, Math.abs(s.money) * 2e-4) || REDUCED) this._money = s.money;
    else this._money += diff * Math.min(1, dt * 6);
    const mtxt = fmtMoney(this._money);
    document.querySelectorAll('[data-live="money"]').forEach(el => { if (el.textContent !== mtxt) el.textContent = mtxt; });

    const clamp = v => Math.max(0, Math.min(1, v));
    const trip = s.trips[0] && s.trips[0].state === 'driving' ? s.trips[0] : null;
    const tp = trip ? clamp(1 - Math.max(0, trip.left - acc) / trip.total) : 0;
    const cp = s.callActive ? clamp(1 - Math.max(0, s.callActive.left - acc) / s.callActive.total) : 0;
    document.querySelectorAll('[data-smooth]').forEach(el => {
      const k = el.dataset.smooth;
      if (k === 'trip') el.style.transform = `scaleX(${tp.toFixed(4)})`;
      else if (k === 'tripcar') el.style.transform = `translateX(${(tp * 100).toFixed(3)}%)`;
      else if (k === 'call') el.style.transform = `scaleX(${cp.toFixed(4)})`;
      else if (k === 'ttl') {
        const l = s.inbox.find(x => x.id === +el.dataset.ttl);
        if (!l) return;
        const v = clamp((l.ttl - acc) / l.maxTtl);
        el.style.transform = `scaleX(${v.toFixed(4)})`;
        const low = l.ttl < 8;
        if (el.classList.contains('low') !== low) el.classList.toggle('low', low);
      }
    });
  },

  /* ---------- AKTUALIZACJA NA ŻYWO ---------- */
  updateLive() {
    const G = Game, s = G.s, st = G.carStats(), ind = G.ind(), rk = G.rankIndex();
    const next = DATA.ranks[rk + 1], curAt = DATA.ranks[rk].at * ind.reqRep;
    const trip = s.trips[0] && s.trips[0].state === 'driving' ? s.trips[0] : null;
    const vals = {
      leads: fmtNum(Math.floor(s.leads)),
      rep: fmtNum(Math.floor(s.rep)),
      fuelL: `${f1(s.fuel)} l`,
      topMeta: `${ind.name} · ${DATA.ranks[rk].name}`,
      smsInfo: s.smsCd > 0 ? `Gotowe za ${Math.ceil(s.smsCd)} s` : `+${G.smsAmount()} leadów`,
      leadsMax: `${fmtNum(G.maxLeadsAffordable())} szt.`,
      refuelCost: fmtMoney(G.refuelCost()),
      fuelPrice: `${f2(G.fuelPrice())} zł/l · brakuje ${f1(Math.max(0, st.tank - s.fuel))} l`,
      fuel10: fmtMoney(Math.min(10, Math.max(0, st.tank - s.fuel)) * G.fuelPrice()),
      autoRate: f1(G.autoCallRate()),
      adsRate: f1(G.adsRate()),
      incomeRate: fmtMoney(G.autoCallRate() * G.teamChance() * G.commission()),
      tripLeft: trip ? `${Math.max(0, Math.ceil(trip.left))} s` : '',
      leadCount: `${s.inbox.length + (s.callActive ? 1 : 0)}/${G.inboxMax()}`,
      tripCount: `kalendarz ${s.trips.length}/${CALENDAR_MAX}`
    };
    document.querySelectorAll('[data-live]').forEach(el => {
      const v = vals[el.dataset.live];
      if (v !== undefined && el.textContent !== v) el.textContent = v;
    });
    const bars = {
      fuel: s.fuel / st.tank,
      rank: next ? (s.rep - curAt) / (next.at * ind.reqRep - curAt) : 1,
      leadsBar: Math.min(1, s.leads / 100),
    };
    document.querySelectorAll('[data-live-bar]').forEach(el => {
      const v = bars[el.dataset.liveBar];
      if (v !== undefined) el.style.width = (Math.max(0, Math.min(1, v)) * 100).toFixed(1) + '%';
    });
    const fuelBar = document.querySelector('[data-live-bar="fuel"]');
    if (fuelBar) fuelBar.classList.toggle('low', bars.fuel < 0.2);
    document.querySelectorAll('[data-cost]').forEach(el => { const d = s.money < +el.dataset.cost; if (el.disabled !== d) el.disabled = d; });
    const sms = document.querySelector('[data-act="sms"]');
    if (sms) sms.disabled = s.smsCd > 0;
    s.buffs.forEach(b => { const el = document.querySelector(`[data-buff="${CSS.escape(b.label)}"]`); if (el) el.textContent = Math.ceil(b.left) + ' s'; });
    if (this.logDirty) {
      const log = document.getElementById('log');
      if (log) {
        s.log.forEach((l, i) => { if (!l.i) l.i = 'o' + i + Math.random().toString(36).slice(2, 6); });
        DOM.patch(log, s.log.slice(0, 10).map(l => `<div class="log-row ${l.k}" data-key="${l.i}"><span class="dot"></span><div>${l.t}</div></div>`).join('') || '<div class="log-row" data-key="none"><span class="dot"></span><div class="muted">Cisza. Wybierz lead i dzwoń.</div></div>', log.childElementCount > 0);
      }
      this.logDirty = false;
    }
  }
};
