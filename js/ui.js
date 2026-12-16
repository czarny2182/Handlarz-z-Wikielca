/* Handlowiec Simulator — interfejs */
'use strict';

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
    document.getElementById('modal').addEventListener('click', e => {
      if (e.target.id === 'modal' && !this.modalLocked) this.closeModal();
    });

    Game.on('change', () => this.render());
    Game.on('log', () => { this.logDirty = true; });
    Game.on('toast', t => this.toast(t.text, t.kind));
    Game.on('call', r => this.onCall(r));
    Game.on('rankup', r => { this.toast(`${r.icon} Awans! Jesteś teraz: ${r.name}`, 'good'); this.burst('⭐', 14); this.render(); });
    Game.on('achievement', a => this.toast(`🏆 Osiągnięcie: ${a.name} (+1% prowizji)`, 'gold'));
    Game.on('event', d => this.showEvent(d.ev, d.result));
    Game.on('rebirth', () => { this.render(); this.burst('🎉', 30); });
    this.render();
  },

  switchTab(t) {
    this.tab = t;
    document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === t));
    document.querySelectorAll('.tab').forEach(s => s.classList.toggle('active', s.id === 'tab-' + t));
    document.getElementById('main').scrollTop = 0;
    window.scrollTo(0, 0);
    this.render();
  },

  /* ================= AKCJE (delegacja) ================= */
  onAction(e) {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const a = el.dataset.act, id = el.dataset.id;
    switch (a) {
      case 'call': this.pressCall(el); break;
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
      case 'dorebirth': this.closeModal(); Game.rebirth(); break;
      case 'close': this.closeModal(); break;
      case 'export': this.showExport(); break;
      case 'import': this.showImport(); break;
      case 'doimport': this.doImport(); break;
      case 'copy': this.copyExport(); break;
      case 'reset': this.showReset(); break;
      case 'doreset': Save.wipe(); location.reload(); break;
      case 'toggle': Game.s.settings[id] = !Game.s.settings[id]; this.render(); break;
      case 'save': Save.save(Game.s) ? this.toast('💾 Zapisano', 'good') : this.toast('Nie udało się zapisać', 'bad'); break;
    }
  },

  pressCall(btn) {
    btn.classList.remove('pressed'); void btn.offsetWidth; btn.classList.add('pressed');
    Game.call();
  },

  onCall(r) {
    const btn = document.querySelector('.call-btn');
    if (r.ok) {
      this.floatText(`+${fmtMoney(r.amount)}`, 'good', btn);
      if (btn) { btn.classList.remove('deal'); void btn.offsetWidth; btn.classList.add('deal'); }
      if (Math.random() < 0.35 || r.amount >= Game.s.stats.bestDeal) this.burst(pick(['💸', '🤝', '💰', '✍️']), 6, btn);
    } else {
      this.floatText(r.nofuel ? '⛽ pusty bak!' : pick(['Nie!', '*klik*', 'Rozłączył się', 'Odmowa', 'Pa!']), 'bad', btn);
      if (btn) { btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake'); }
    }
    this.logDirty = true;
    this.updateLive();
  },

  /* ================= RENDER ================= */
  render() {
    const fn = { office: this.renderOffice, garage: this.renderGarage, shop: this.renderShop, industry: this.renderIndustry, stats: this.renderStats }[this.tab];
    const el = document.getElementById('tab-' + this.tab);
    el.innerHTML = fn.call(this);
    this.logDirty = true;
    this.updateLive();
  },

  /* ---------- BIURO ---------- */
  renderOffice() {
    const G = Game, s = G.s, ind = G.ind();
    const rk = G.rankIndex();
    const buffs = s.buffs.map(b => `<div class="buff ${b.mult >= 1 ? 'pos' : 'neg'}">${escapeHtml(b.label)} <span data-buff="${escapeHtml(b.label)}"></span></div>`).join('');
    return `
    <div class="card office-head">
      <div class="row between">
        <div><div class="muted small">Branża</div><div class="big">${ind.icon} ${ind.name}</div></div>
        <div class="right"><div class="muted small">Ranga</div><div class="big">${DATA.ranks[rk].icon} ${DATA.ranks[rk].name}</div></div>
      </div>
      <div class="progress" title="Postęp do następnej rangi"><div class="progress-fill" data-live-bar="rank"></div><span class="progress-text" data-live="rankProgress"></span></div>
    </div>

    <div class="call-zone">
      <button class="call-btn" data-act="call" aria-label="Dzwoń">
        <span class="call-ico">📞</span>
        <span class="call-label">DZWOŃ</span>
        <span class="call-sub"><span data-live="chance"></span> szans · <span data-live="commission"></span></span>
      </button>
      <div class="call-info">
        <span>⛽ <span data-live="fuelPerDeal"></span>/dojazd</span>
        <span>🚓 mandat: <span data-live="risk"></span></span>
      </div>
    </div>

    ${buffs ? `<div class="buffs">${buffs}</div>` : ''}

    <div class="grid-actions">
      <button class="btn sms" data-act="sms"><span class="cd" data-live-bar="sms"></span><b>📨 Wyślij SMS-y</b><small data-live="smsInfo"></small></button>
      <button class="btn" data-act="leads" data-id="10" data-cost="${10 * G.leadCost()}"><b>📇 Kup 10 leadów</b><small>${fmtMoney(10 * G.leadCost())}</small></button>
      <button class="btn" data-act="leads" data-id="100" data-cost="${100 * G.leadCost()}"><b>📇 Kup 100 leadów</b><small>${fmtMoney(100 * G.leadCost())}</small></button>
      <button class="btn" data-act="leadsmax" data-cost="${G.leadCost()}"><b>📇 Kup za wszystko</b><small data-live="leadsMax"></small></button>
      <button class="btn fuel" data-act="refuel"><b>⛽ Do pełna</b><small data-live="refuelCost"></small></button>
      <button class="btn fuel" data-act="refuel" data-id="10"><b>⛽ Zatankuj 10 l</b><small data-live="fuel10"></small></button>
    </div>

    <div class="card">
      <h3>🏭 Automatyka</h3>
      <div class="kv"><span>Telefony zespołu</span><b><span data-live="autoRate"></span>/s</b></div>
      <div class="kv"><span>Leady z reklamy</span><b><span data-live="adsRate"></span>/s</b></div>
      <div class="kv"><span>Zarobek zespołu (szac.)</span><b><span data-live="incomeRate"></span>/s</b></div>
      <div class="kv"><span>Następny event za</span><b data-live="eventTimer"></b></div>
      ${s.upgrades.intern + s.upgrades.team === 0 ? '<p class="muted small">Zatrudnij stażystów w Sklepie → Ulepszenia, żeby telefony dzwoniły same.</p>' : ''}
    </div>

    <div class="card">
      <h3>📋 Dziennik rozmów</h3>
      <ul class="log" id="log"></ul>
    </div>`;
  },

  /* ---------- GARAŻ ---------- */
  renderGarage() {
    const G = Game, s = G.s, car = G.car(), st = G.carStats();
    const parts = G.currentParts();
    const owned = DATA.cars.filter(c => s.cars[c.id]);
    const installed = Object.entries(parts).map(([slot, pid]) => {
      const p = partById(pid);
      return `<div class="chip cat-${p.cat}">${escapeHtml(p.name)} <button class="x" data-act="rmpart" data-id="${slot}" title="Zdejmij (zwrot 30%)">✕</button></div>`;
    }).join('') || '<span class="muted">Seryjne jak z fabryki. Wstyd.</span>';

    const cat = DATA.partCats.find(c => c.id === this.partCat);
    const list = DATA.parts.filter(p => p.cat === this.partCat).map(p => {
      const on = parts[p.slot] === p.id;
      const replaces = !on && parts[p.slot] ? partById(parts[p.slot]) : null;
      return `<div class="item ${on ? 'owned' : ''}">
        <div class="item-main">
          <div class="item-title">${escapeHtml(p.name)} <span class="tag">${DATA.slots[p.slot]}</span></div>
          <div class="item-desc">${escapeHtml(p.desc)}</div>
          <div class="fx">${this.fxText(p.fx)}</div>
          ${replaces ? `<div class="muted small">Zastąpi: ${escapeHtml(replaces.name)}</div>` : ''}
        </div>
        ${on ? '<div class="badge ok">Założone</div>' : `<button class="btn buy" data-act="part" data-id="${p.id}" data-cost="${p.price}">${fmtMoney(p.price)}</button>`}
      </div>`;
    }).join('');

    return `
    <div class="card car-card">
      <div class="car-view">${carSVG(s.car, parts, { anim: true })}</div>
      <div class="car-name">${escapeHtml(car.name)}</div>
      <div class="stats-grid">
        ${this.stat('⛽ Spalanie', st.fuel.toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + ' l/100', car.fuel)}
        ${this.stat('🏁 Prędkość', Math.round(st.speed) + ' km/h')}
        ${this.stat('💎 Prestiż', fmtNum(st.carPrestige) + (s.upgrades.suit ? ` <small>+${s.upgrades.suit * 4} garnitur</small>` : ''))}
        ${this.stat('🌲 Szacunek', fmtNum(st.respect))}
        ${this.stat('🚓 Ryzyko mandatu', st.risk.toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + '%')}
        ${this.stat('🛢️ Bak', st.tank + ' l')}
      </div>
      <div class="muted small">Prestiż vs branża: ×${G.prestigeFactor(st).toLocaleString('pl-PL', { maximumFractionDigits: 2 })} do szansy · Prędkość: ×${G.speedMult(st).toLocaleString('pl-PL', { maximumFractionDigits: 2 })} do prowizji · Szacunek: +${fmtPct(G.respectBonus(st))} szansy i +${Math.round(st.respect)}% reputacji</div>
    </div>

    <div class="card">
      <h3>🅿️ Twoje auta</h3>
      <div class="chips">${owned.map(c => `<button class="chip-btn ${c.id === s.car ? 'active' : ''}" data-act="selcar" data-id="${c.id}">${escapeHtml(c.name)}</button>`).join('')}</div>
      <h3>🔩 Założone części</h3>
      <div class="chips">${installed}</div>
    </div>

    <div class="card">
      <h3>🛠️ Warsztat u Pana Mirka</h3>
      <div class="seg">${DATA.partCats.map(c => `<button class="${c.id === this.partCat ? 'active' : ''}" data-act="partcat" data-id="${c.id}">${c.icon} ${c.name}</button>`).join('')}</div>
      <p class="muted small">${cat.desc} Części montujesz do aktualnego auta. Wymiana = stara część idzie na OLX za 30% ceny.</p>
      <div class="list">${list}</div>
    </div>`;
  },

  stat(label, val) { return `<div class="stat"><div class="muted small">${label}</div><div class="stat-val">${val}</div></div>`; },

  fxText(fx) {
    const out = [];
    if (fx.fuel) out.push(`<span class="${fx.fuel < 0 ? 'pos' : 'neg'}">⛽ ${fx.fuel > 0 ? '+' : ''}${fx.fuel}%</span>`);
    if (fx.speed) out.push(`<span class="${fx.speed > 0 ? 'pos' : 'neg'}">🏁 ${fx.speed > 0 ? '+' : ''}${fx.speed}</span>`);
    if (fx.prestige) out.push(`<span class="${fx.prestige > 0 ? 'pos' : 'neg'}">💎 ${fx.prestige > 0 ? '+' : ''}${fx.prestige}</span>`);
    if (fx.respect) out.push(`<span class="pos">🌲 +${fx.respect}</span>`);
    if (fx.risk) out.push(`<span class="neg">🚓 +${String(fx.risk).replace('.', ',')}%</span>`);
    return out.join(' ');
  },

  /* ---------- SKLEP ---------- */
  renderShop() {
    const G = Game, s = G.s;
    const seg = `<div class="seg big-seg">
      <button class="${this.shopTab === 'upgrades' ? 'active' : ''}" data-act="shoptab" data-id="upgrades">⚙️ Ulepszenia</button>
      <button class="${this.shopTab === 'cars' ? 'active' : ''}" data-act="shoptab" data-id="cars">🚗 Komis</button></div>`;

    if (this.shopTab === 'upgrades') {
      const list = DATA.upgrades.map(u => {
        const lvl = s.upgrades[u.id];
        const maxed = lvl >= u.max;
        const cost = G.upgradeCost(u.id);
        const tier = u.tiers ? `<div class="muted small">Teraz: <b>${escapeHtml(u.tiers[Math.min(lvl, u.tiers.length - 1)])}</b>${!maxed && u.tiers[lvl + 1] ? ` → ${escapeHtml(u.tiers[lvl + 1])}` : ''}</div>` : '';
        const lvlTxt = u.oneTime ? (lvl ? 'Kupione' : '') : `Poz. ${lvl}${isFinite(u.max) ? '/' + u.max : ''}`;
        const toggle = u.id === 'fuelcard' && lvl ? `<button class="btn tiny" data-act="toggle" data-id="autoFuel">${s.settings.autoFuel ? '✅ Włączona' : '⛔ Wyłączona'}</button>`
          : u.id === 'crm' && lvl ? `<button class="btn tiny" data-act="toggle" data-id="autoLeads">${s.settings.autoLeads ? '✅ Włączony' : '⛔ Wyłączony'}</button>` : '';
        return `<div class="item ${maxed ? 'owned' : ''}">
          <div class="item-main">
            <div class="item-title">${u.icon} ${escapeHtml(u.name)} <span class="tag">${lvlTxt}</span></div>
            <div class="item-desc">${escapeHtml(u.effect)}</div>${tier}${toggle}
          </div>
          ${maxed ? `<div class="badge ok">${u.oneTime ? '✔' : 'MAX'}</div>` : `<button class="btn buy" data-act="upgrade" data-id="${u.id}" data-cost="${cost}">${fmtMoney(cost)}</button>`}
        </div>`;
      }).join('');
      return seg + `<div class="card"><div class="list">${list}</div></div>`;
    }

    const ind = G.ind();
    const list = DATA.cars.map(c => {
      const own = !!s.cars[c.id];
      const pf = Math.min(1.6, Math.max(0.5, 0.5 + 0.5 * (c.prestige + s.upgrades.suit * 4) / ind.expPrestige));
      return `<div class="item car-item ${own ? 'owned' : ''}">
        <div class="car-thumb">${carSVG(c.id, own ? s.cars[c.id].parts : {})}</div>
        <div class="item-main">
          <div class="item-title">${escapeHtml(c.name)}</div>
          <div class="item-desc">${escapeHtml(c.desc)}</div>
          <div class="fx"><span>⛽ ${String(c.fuel).replace('.', ',')} l</span> <span>🏁 ${c.speed} km/h</span> <span>💎 ${c.prestige}</span> <span>🛢️ ${c.tank} l</span></div>
          <div class="muted small">W branży ${ind.name}: szansa ×${pf.toLocaleString('pl-PL', { maximumFractionDigits: 2 })}</div>
        </div>
        ${own ? (c.id === s.car ? '<div class="badge ok">Jeździsz</div>' : `<button class="btn" data-act="selcar" data-id="${c.id}">Wsiądź</button>`)
              : `<button class="btn buy" data-act="buycar" data-id="${c.id}" data-cost="${c.price}">${fmtMoney(c.price)}</button>`}
      </div>`;
    }).join('');
    return seg + `<div class="card"><p class="muted small">Prestiż auta zwiększa szansę na umowę (im droższa branża, tym więcej trzeba). Prędkość podbija prowizję, spalanie zjada kasę na paliwo. Tuning zostaje przy aucie.</p><div class="list">${list}</div></div>`;
  },

  /* ---------- BRANŻE ---------- */
  renderIndustry() {
    const G = Game, s = G.s, ind = G.ind();
    const last = s.industry >= DATA.industries.length - 1;
    const list = DATA.industries.map((d, i) => {
      const state = i < s.industry ? 'done' : i === s.industry ? 'current' : 'locked';
      return `<div class="ind ${state}">
        <div class="ind-ico">${d.icon}</div>
        <div class="item-main">
          <div class="item-title">${d.name} ${state === 'current' ? '<span class="tag">TU JESTEŚ</span>' : state === 'done' ? '<span class="tag">✔</span>' : ''}</div>
          <div class="fx"><span>💵 prowizja ${fmtMoney(d.commission)}</span> <span>🎯 szansa ${fmtPct(d.chance)}</span> <span>📇 lead ${fmtMoney(d.leadCost)}</span> <span>🛣️ ${d.distance} km</span> <span>💎 oczek. prestiż ${d.expPrestige}</span></div>
          ${isFinite(d.reqMoney) ? `<div class="muted small">Próg wyjścia: ${fmtMoney(d.reqMoney)} i ${fmtNum(d.reqRep)} reputacji</div>` : '<div class="muted small">Ostatnia branża. Tu się zostaje do emerytury.</div>'}
        </div></div>`;
    }).join('');

    let req = '';
    if (!last) {
      const mp = Math.min(1, s.money / ind.reqMoney), rp = Math.min(1, s.rep / ind.reqRep);
      req = `<div class="card">
        <h3>🔄 Przebranżowienie → ${DATA.industries[s.industry + 1].icon} ${DATA.industries[s.industry + 1].name}</h3>
        <div class="muted small">Kasa: <span data-live="money"></span> / ${fmtMoney(ind.reqMoney)}</div>
        <div class="progress"><div class="progress-fill" style="width:${mp * 100}%"></div></div>
        <div class="muted small">Reputacja: <span data-live="rep"></span> / ${fmtNum(ind.reqRep)} (ranga Prezes)</div>
        <div class="progress"><div class="progress-fill" style="width:${rp * 100}%"></div></div>
        <button class="btn primary wide" data-act="rebirth" ${G.canRebirth() ? '' : 'disabled'}>${G.canRebirth() ? '🚀 Rozważ przebranżowienie' : '🔒 Jeszcze nie teraz'}</button>
        <p class="muted small">Przed decyzją zobaczysz dokładnie, co zyskasz i co stracisz.</p>
      </div>`;
    } else {
      req = `<div class="card"><h3>👑 Szczyt kariery</h3><p>Sprzedajesz odrzutowce. Z Wikielca. Teraz już tylko złoty Polonez i wszystkie osiągnięcia.</p></div>`;
    }

    return `
    <div class="card">
      <h3>Twoja kariera</h3>
      <div class="kv"><span>Przebranżowienia</span><b>${s.rebirths}</b></div>
      <div class="kv"><span>Stały mnożnik prowizji</span><b>×${fmtNum(G.rebirthMult(), 2)}</b></div>
      <div class="kv"><span>Bonus z osiągnięć</span><b>×${G.achMult().toLocaleString('pl-PL', { maximumFractionDigits: 2 })}</b></div>
    </div>
    ${req}
    <div class="card"><h3>📈 Ścieżka kariery</h3>
      <div class="list">${list}</div>
      <h3>🎖️ Rangi w branży</h3>
      <div class="list">${DATA.ranks.map((r, i) => `<div class="kv ${G.rankIndex() === i ? 'hl' : ''}"><span>${r.icon} ${r.name}</span><b>${fmtNum(r.at * ind.reqRep)} rep · prowizja ×${String(r.mult).replace('.', ',')}</b></div>`).join('')}</div>
    </div>`;
  },

  showRebirth() {
    const p = Game.rebirthPreview();
    const f2 = x => x.toLocaleString('pl-PL', { maximumFractionDigits: 2 });
    this.openModal(`
      <h2>🔄 Przebranżowienie</h2>
      <p class="center big">${p.ind.icon} ${p.ind.name} → ${p.next.icon} <b>${p.next.name}</b></p>
      <div class="rr">
        <div class="rr-col reward">
          <h3>✅ NAGRODA</h3>
          <ul>
            <li>Stały mnożnik prowizji: <b>×${f2(p.multNow)} → ×${f2(p.multAfter)}</b></li>
            <li>Prowizja za umowę: <b>${fmtMoney(p.commNow)} → ${fmtMoney(p.commAfter)}</b></li>
            <li>Zostają: wszystkie auta, cały tuning, ulepszenia i zespół</li>
            <li>Zostaje 50% kasy: <b>${fmtMoney(p.moneyAfter)}</b></li>
            <li>Reputacja/umowę: ${p.ind.rep} → <b>${p.next.rep}</b></li>
          </ul>
        </div>
        <div class="rr-col risk">
          <h3>⚠️ RYZYKO</h3>
          <ul>
            <li>Tracisz <b>${fmtMoney(p.moneyLost)}</b> (połowa kasy)</li>
            <li>Tracisz <b>${fmtNum(p.leadsLost)}</b> leadów (dostaniesz 10)</li>
            <li>Tracisz <b>${fmtNum(p.repLost)}</b> reputacji i rangę <b>${p.rankLost}</b> → Stażysta</li>
            <li>Szansa na umowę: <b>${fmtPct(p.chanceNow)} → ${fmtPct(p.chanceAfter)}</b></li>
            <li>Lead kosztuje: <b>${fmtMoney(p.leadCostNow)} → ${fmtMoney(p.leadCostAfter)}</b></li>
            <li>Paliwo na dojazd: <b>${f2(p.fuelAfter)} l</b> (${p.next.distance} km)</li>
            ${p.prestigeOk ? '' : `<li class="warn">Twoje auto ma prestiż ${fmtNum(p.prestige)}, a klienci oczekują ${p.next.expPrestige}. Szansa ×${f2(p.nextPF)}. Kup lepszą furę!</li>`}
          </ul>
        </div>
      </div>
      <p class="muted small center">Decyzja jest nieodwracalna. Jak z tatuażem z imieniem byłej.</p>
      <div class="modal-btns">
        <button class="btn" data-act="close">Zostaję</button>
        <button class="btn primary" data-act="dorebirth">🚀 Przebranżawiam się!</button>
      </div>`);
  },

  /* ---------- STATYSTYKI ---------- */
  renderStats() {
    const s = Game.s, st = s.stats;
    const rows = [
      ['⏱️ Czas gry', fmtTime(st.playTime)],
      ['📞 Telefony', fmtNum(st.calls)],
      ['🤝 Umowy', fmtNum(st.deals)],
      ['🤖 Umowy zespołu', fmtNum(st.autoDeals)],
      ['❌ Odmowy', fmtNum(st.fails)],
      ['🎯 Skuteczność', st.calls ? fmtPct(st.deals / st.calls) : '—'],
      ['💰 Zarobione łącznie', fmtMoney(st.earned)],
      ['💸 Wydane łącznie', fmtMoney(st.spent)],
      ['🏆 Najlepsza umowa', fmtMoney(st.bestDeal)],
      ['📨 Wysłane SMS-y', fmtNum(st.sms)],
      ['📇 Kupione leady', fmtNum(st.leadsBought)],
      ['🛣️ Przejechane km', fmtNum(st.km)],
      ['⛽ Spalone paliwo', fmtNum(st.fuelL) + ' l'],
      ['⛽ Wydane na paliwo', fmtMoney(st.fuelSpent)],
      ['🚓 Mandaty', `${fmtNum(st.fines)} (${fmtMoney(st.finesPaid)})`],
      ['🔧 Zamontowane części', fmtNum(st.partsBought)],
      ['🚗 Kupione auta', fmtNum(st.carsBought)],
      ['🎲 Eventy', fmtNum(st.events)],
      ['🔄 Przebranżowienia', fmtNum(s.rebirths)]
    ];
    const achCount = Object.keys(s.achievements).length;
    const ach = DATA.achievements.map(a => {
      const got = !!s.achievements[a.id];
      return `<div class="ach ${got ? 'got' : ''}"><div class="ach-ico">${got ? '🏆' : '🔒'}</div><div><b>${escapeHtml(a.name)}</b><div class="muted small">${escapeHtml(a.desc)}</div></div></div>`;
    }).join('');
    return `
    <div class="card"><h3>📊 Statystyki</h3>${rows.map(([k, v]) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    <div class="card"><h3>🏆 Osiągnięcia ${achCount}/${DATA.achievements.length}</h3><p class="muted small">Każde osiągnięcie: +1% prowizji na zawsze.</p><div class="ach-grid">${ach}</div></div>
    <div class="card"><h3>💾 Zapis gry</h3>
      <p class="muted small">Gra zapisuje się sama co 10 sekund (w tej przeglądarce). Żeby przenieść postęp na inne urządzenie, wyeksportuj zapis jako tekst i wklej go tam w „Importuj”.</p>
      <div class="grid-actions">
        <button class="btn" data-act="save"><b>💾 Zapisz teraz</b></button>
        <button class="btn" data-act="export"><b>📤 Eksportuj</b></button>
        <button class="btn" data-act="import"><b>📥 Importuj</b></button>
        <button class="btn danger" data-act="reset"><b>🗑️ Reset gry</b></button>
      </div>
    </div>
    <p class="muted small center">Handlowiec Simulator · z pozdrowieniami dla Wikielca 🌲</p>`;
  },

  showExport() {
    const txt = Save.exportText(Game.s);
    this.openModal(`<h2>📤 Eksport zapisu</h2><p class="muted small">Skopiuj cały tekst i schowaj (np. w notatkach). To twój postęp.</p>
      <textarea id="exportBox" readonly rows="8">${escapeHtml(txt)}</textarea>
      <div class="modal-btns"><button class="btn" data-act="close">Zamknij</button><button class="btn primary" data-act="copy">📋 Kopiuj</button></div>`);
    setTimeout(() => { const t = document.getElementById('exportBox'); t && t.select(); }, 50);
  },
  copyExport() {
    const t = document.getElementById('exportBox');
    const done = () => this.toast('📋 Skopiowano do schowka', 'good');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t.value).then(done, () => { t.select(); document.execCommand('copy'); done(); });
    else { t.select(); document.execCommand('copy'); done(); }
  },
  showImport() {
    this.openModal(`<h2>📥 Import zapisu</h2><p class="muted small">Wklej tekst z eksportu. <b>Obecny postęp zostanie zastąpiony.</b></p>
      <textarea id="importBox" rows="8" placeholder="HS1:..."></textarea>
      <div class="modal-btns"><button class="btn" data-act="close">Anuluj</button><button class="btn primary" data-act="doimport">Wczytaj</button></div>`);
  },
  doImport() {
    try {
      const st = Save.importText(document.getElementById('importBox').value);
      Game.s = st;
      Save.save(st);
      this.closeModal();
      this.toast('✅ Zapis wczytany', 'good');
      this.render();
    } catch (e) {
      this.toast('❌ Zły zapis: ' + e.message, 'bad');
    }
  },
  showReset() {
    this.openModal(`<h2>🗑️ Reset gry</h2><p>Na pewno? Stracisz <b>wszystko</b>: auta, tuning, kasę, osiągnięcia. Bora wróci z przebiegiem 420 tys.</p>
      <p class="muted small">Zrób najpierw eksport, jeśli chcesz mieć kopię.</p>
      <div class="modal-btns"><button class="btn" data-act="close">Nie, wróć</button><button class="btn danger" data-act="doreset">Tak, kasuj</button></div>`);
  },

  confirmBuyCar(id) {
    const c = carById(id);
    if (Game.s.money < c.price) { this.toast('Za mało kasy. Bank się śmieje.', 'bad'); return; }
    this.openModal(`<h2>🚗 ${escapeHtml(c.name)}</h2><div class="car-view">${carSVG(c.id, {})}</div>
      <p>${escapeHtml(c.desc)}</p><p class="center big">${fmtMoney(c.price)}</p>
      <div class="modal-btns"><button class="btn" data-act="close">Jeszcze pomyślę</button><button class="btn primary" data-act="buycar-ok" data-id="${c.id}">Biorę!</button></div>`);
    this.modalOk = () => Game.buyCar(id);
  },
  confirmPart(id) {
    const p = partById(id);
    // drogie części (Ultra) potwierdzamy, tanie lecą od razu
    if (p.price < 100000 || Game.s.money < p.price) { Game.buyPart(id); return; }
    this.openModal(`<h2>💎 ${escapeHtml(p.name)}</h2><p>${escapeHtml(p.desc)}</p><div class="fx center">${this.fxText(p.fx)}</div><p class="center big">${fmtMoney(p.price)}</p>
      <p class="muted small center">Montaż do: ${escapeHtml(Game.car().name)}</p>
      <div class="modal-btns"><button class="btn" data-act="close">Anuluj</button><button class="btn primary" data-act="buycar-ok">Montuj!</button></div>`);
    this.modalOk = () => Game.buyPart(id);
  },

  showEvent(ev, result) {
    if (this.modalOpen()) { this.toast(`${ev.good ? '🎁' : '⚠️'} ${ev.title}: ${result}`, ev.good ? 'good' : 'bad'); return; }
    this.openModal(`<div class="event ${ev.good ? 'good' : 'bad'}">
      <div class="event-ico">${ev.good ? '🎁' : '⚠️'}</div>
      <h2>${escapeHtml(ev.title)}</h2><p>${escapeHtml(ev.text)}</p><p class="event-res">${result}</p>
      <div class="modal-btns"><button class="btn primary" data-act="close">${ev.good ? 'Super!' : 'No trudno…'}</button></div></div>`);
    if (ev.good) this.burst('✨', 12);
  },

  showOffline(r) {
    this.openModal(`<h2>☕ Witaj z powrotem!</h2><p>Nie było cię ${fmtTime(r.away)}. Zespół pracował (na pół gwizdka, bo szef nie patrzył).</p>
      <p class="center big">+${fmtMoney(Math.max(0, r.money))}</p><p class="center muted">${fmtNum(r.deals)} umów</p>
      <div class="modal-btns"><button class="btn primary" data-act="close">Do roboty!</button></div>`);
  },

  /* ---------- MODAL / TOAST / FX ---------- */
  openModal(html) {
    const m = document.getElementById('modal');
    m.querySelector('.modal-box').innerHTML = html;
    m.classList.remove('hidden');
    m.querySelectorAll('[data-act="buycar-ok"]').forEach(b => b.addEventListener('click', () => { this.closeModal(); this.modalOk && this.modalOk(); this.modalOk = null; }, { once: true }));
  },
  closeModal() { document.getElementById('modal').classList.add('hidden'); this.modalOk = null; },
  modalOpen() { return !document.getElementById('modal').classList.contains('hidden'); },

  toast(text, kind) {
    const box = document.getElementById('toasts');
    // ten sam komunikat nie mnoży się — tylko licznik ×N i odświeżony czas
    let t = [...box.children].find(x => x.dataset.text === text);
    if (t) {
      t.dataset.count = (+t.dataset.count || 1) + 1;
      t.querySelector('.n').textContent = '×' + t.dataset.count;
      t.classList.remove('out');
      clearTimeout(t._t1); clearTimeout(t._t2);
    } else {
      t = document.createElement('div');
      t.className = 'toast ' + (kind || '');
      t.dataset.text = text;
      t.textContent = text;
      const n = document.createElement('span'); n.className = 'n'; t.appendChild(n);
      box.appendChild(t);
      while (box.children.length > 3) box.firstChild.remove();
    }
    t._t1 = setTimeout(() => t.classList.add('out'), 2400);
    t._t2 = setTimeout(() => t.remove(), 2900);
  },

  floatText(text, kind, anchor) {
    const layer = document.getElementById('fx-layer');
    const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const d = document.createElement('div');
    d.className = 'float ' + kind;
    d.textContent = text;
    d.style.left = (r.left + r.width / 2 + rand(-50, 50)) + 'px';
    d.style.top = (r.top + r.height * 0.3) + 'px';
    layer.appendChild(d);
    setTimeout(() => d.remove(), 1200);
  },
  burst(emoji, n, anchor) {
    const layer = document.getElementById('fx-layer');
    const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2.5, width: 0, height: 0 };
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'particle';
      d.textContent = emoji;
      d.style.left = (r.left + r.width / 2) + 'px';
      d.style.top = (r.top + r.height / 2) + 'px';
      const a = Math.random() * Math.PI * 2, dist = rand(60, 160);
      d.style.setProperty('--dx', Math.cos(a) * dist + 'px');
      d.style.setProperty('--dy', (Math.sin(a) * dist - 60) + 'px');
      layer.appendChild(d);
      setTimeout(() => d.remove(), 1100);
    }
  },

  /* ================= AKTUALIZACJA NA ŻYWO ================= */
  updateLive() {
    const G = Game, s = G.s, st = G.carStats();
    const rk = G.rankIndex(), ind = G.ind();
    const next = DATA.ranks[rk + 1];
    const curAt = DATA.ranks[rk].at * ind.reqRep;
    const rankProg = next ? (s.rep - curAt) / (next.at * ind.reqRep - curAt) : 1;
    const income = G.autoCallRate() * G.chance() * G.commission();
    const vals = {
      money: fmtMoney(s.money),
      leads: fmtNum(Math.floor(s.leads)),
      rep: fmtNum(Math.floor(s.rep)),
      fuel: `${s.fuel.toLocaleString('pl-PL', { maximumFractionDigits: 1 })} / ${st.tank} l`,
      industryIcon: ind.icon,
      rankName: `${ind.name} · ${DATA.ranks[rk].name}`,
      rankProgress: next ? `${fmtNum(Math.floor(s.rep))} / ${fmtNum(next.at * ind.reqRep)} rep → ${next.name}` : 'Prezes! Możesz się przebranżowić',
      chance: fmtPct(G.chance()),
      commission: fmtMoney(G.commission()),
      fuelPerDeal: G.fuelPerDeal().toLocaleString('pl-PL', { maximumFractionDigits: 2 }) + ' l',
      risk: st.risk.toLocaleString('pl-PL', { maximumFractionDigits: 1 }) + '%',
      smsInfo: s.smsCd > 0 ? `za ${Math.ceil(s.smsCd)} s` : `+${G.smsAmount()} leadów`,
      leadsMax: `${fmtNum(G.maxLeadsAffordable())} szt.`,
      refuelCost: fmtMoney(G.refuelCost()),
      fuel10: fmtMoney(Math.min(10, Math.max(0, st.tank - s.fuel)) * G.fuelPrice()),
      autoRate: G.autoCallRate().toLocaleString('pl-PL', { maximumFractionDigits: 1 }),
      adsRate: G.adsRate().toLocaleString('pl-PL', { maximumFractionDigits: 1 }),
      incomeRate: fmtMoney(income),
      eventTimer: fmtTime(s.eventTimer)
    };
    document.querySelectorAll('[data-live]').forEach(el => {
      const v = vals[el.dataset.live];
      if (v !== undefined && el.textContent !== v) el.textContent = v;
    });
    const bars = {
      fuel: s.fuel / st.tank,
      rank: rankProg,
      sms: s.smsCd > 0 ? s.smsCd / G.smsCooldown() : 0
    };
    document.querySelectorAll('[data-live-bar]').forEach(el => {
      const v = bars[el.dataset.liveBar];
      if (v !== undefined) el.style.width = (Math.max(0, Math.min(1, v)) * 100).toFixed(1) + '%';
    });
    const fuelBar = document.querySelector('[data-live-bar="fuel"]');
    if (fuelBar) fuelBar.classList.toggle('low', bars.fuel < 0.2);
    document.querySelectorAll('[data-cost]').forEach(el => { el.disabled = s.money < +el.dataset.cost; });
    const callBtn = document.querySelector('.call-btn');
    if (callBtn) {
      const empty = s.leads < 1 && !(s.upgrades.crm && s.settings.autoLeads && s.money >= G.leadCost());
      callBtn.classList.toggle('empty', empty);
      const lbl = callBtn.querySelector('.call-label');
      const want = empty ? 'BRAK LEADÓW' : 'DZWOŃ';
      if (lbl.textContent !== want) { lbl.textContent = want; lbl.style.fontSize = empty ? '1.25rem' : ''; }
    }
    const smsBtn = document.querySelector('[data-act="sms"]');
    if (smsBtn) smsBtn.disabled = s.smsCd > 0;
    s.buffs.forEach(b => { const el = document.querySelector(`[data-buff="${CSS.escape(b.label)}"]`); if (el) el.textContent = Math.ceil(b.left) + ' s'; });

    if (this.logDirty) {
      const log = document.getElementById('log');
      if (log) log.innerHTML = s.log.slice(0, 12).map(l => `<li class="${l.k}">${l.t}</li>`).join('') || '<li class="muted">Cisza. Czas dzwonić!</li>';
      this.logDirty = false;
    }
  }
};
