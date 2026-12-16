/* Handlowiec Simulator — logika gry
   Pętla: leady trafiają do skrzynki → wybierasz, do kogo dzwonisz → rozmowa trwa →
   umówione spotkanie trafia do kalendarza → jedziesz (czas zależy od prędkości auta) →
   na miejscu prestiż/szacunek decyduje, czy klient podpisze. Zespół dzwoni w tle. */
'use strict';

const FUEL_PRICE = 6.49;     // zł / litr
const TICK = 0.25;           // s, krok symulacji
const OFFLINE_MAX = 4 * 3600;
const OFFLINE_EFF = 0.5;
const DRIVE_SCALE = 60;      // 1 h jazdy w realu = 60 s w grze
const MEETING_TIME = 1.5;    // s na samo spotkanie
const MANUAL_MULT = 6;       // osobiście zamknięta umowa jest warta więcej niż umowa zespołu
const CALENDAR_MAX = 3;      // ile spotkań możesz mieć umówionych naraz
const INBOX_REFILL = 1.4;    // s na nowy lead w skrzynce

const Game = {
  s: null,
  listeners: {},
  on(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
  emit(ev, data) { (this.listeners[ev] || []).forEach(fn => fn(data)); },

  /* ================= WYLICZENIA ================= */
  ind() { return DATA.industries[this.s.industry]; },
  car() { return carById(this.s.car); },
  currentParts() { return this.s.cars[this.s.car].parts; },

  carStats(carId) {
    carId = carId || this.s.car;
    const base = carById(carId);
    const parts = (this.s.cars[carId] || { parts: {} }).parts;
    let fuelPct = 0, speed = 0, prestige = 0, respect = 0, risk = 0;
    for (const pid of Object.values(parts)) {
      const p = partById(pid); if (!p) continue;
      fuelPct += p.fx.fuel || 0; speed += p.fx.speed || 0; prestige += p.fx.prestige || 0;
      respect += p.fx.respect || 0; risk += p.fx.risk || 0;
    }
    return {
      fuel: Math.max(1.5, base.fuel * (1 + fuelPct / 100)),
      speed: Math.max(60, base.speed + speed),
      carPrestige: base.prestige + prestige,
      prestige: Math.max(0, base.prestige + prestige + this.s.upgrades.suit * 4),
      respect: Math.max(0, respect),
      risk: Math.min(40, Math.max(0, risk)),
      tank: base.tank
    };
  },

  buffMult(type) { return this.s.buffs.filter(b => b.type === type).reduce((m, b) => m * b.mult, 1); },

  rankIndex(rep, indIdx) {
    rep = rep === undefined ? this.s.rep : rep;
    const ind = DATA.industries[indIdx === undefined ? this.s.industry : indIdx];
    let r = 0;
    DATA.ranks.forEach((rk, i) => { if (rep >= rk.at * ind.reqRep) r = i; });
    return r;
  },
  rank() { return DATA.ranks[this.rankIndex()]; },

  prestigeRatio(st, ind) { return (st || this.carStats()).prestige / (ind || this.ind()).expPrestige; },
  prestigeFactor(st, ind) { return Math.min(1.6, Math.max(0.5, 0.5 + 0.5 * this.prestigeRatio(st, ind))); },
  rebirthMult(n) { return Math.pow(DATA.REBIRTH_MULT, n === undefined ? this.s.rebirths : n); },
  achMult() { return 1 + 0.01 * Object.keys(this.s.achievements).length; },

  /* bazowa prowizja (umowa zespołu); osobista = × wartość leada × MANUAL_MULT */
  commission() {
    return this.ind().commission * this.rank().mult * this.rebirthMult() * (1 + 0.03 * this.s.upgrades.phone)
      * this.achMult() * this.buffMult('commission');
  },
  courseMult() { return 1 + 0.08 * this.s.upgrades.course; },

  /* szansa, że rozmowa skończy się umówionym spotkaniem */
  callChance(lead) {
    const st = this.carStats();
    let c = Math.min(0.9, this.ind().chance * 1.6) * this.courseMult() * this.buffMult('chance') * DATA.leadTemps[lead.temp].chance;
    if (lead.type === 'wies') c *= 1 + Math.min(0.6, st.respect * 0.01);
    if (lead.type === 'rush') c *= Math.pow(st.speed / 200, 0.8);
    if (lead.type === 'premium') c *= 0.8;
    return Math.min(0.95, Math.max(0.02, c));
  },
  /* szansa, że na spotkaniu klient podpisze */
  closeChance(type, st) {
    st = st || this.carStats();
    const r = this.prestigeRatio(st);
    let c;
    if (type === 'wies') c = 0.6 + st.respect * 0.005 + 0.1 * Math.min(1, r);
    else if (type === 'premium') c = 0.15 + 0.6 * r;
    else if (type === 'rush') c = 0.45 + 0.25 * r + 0.15 * (st.speed / 250);
    else c = 0.5 + 0.35 * r;
    return Math.min(0.97, Math.max(0.1, c));
  },
  /* szansa zespołu (uśredniona) */
  teamChance() {
    const c = this.ind().chance * this.courseMult() * this.prestigeFactor() * this.buffMult('chance');
    return Math.min(0.9, Math.max(0.01, c));
  },
  repGain(value) { return this.ind().rep * (value || 1) * 10 * (1 + this.carStats().respect / 100); },
  driveTime(dist, st) { return (dist / (st || this.carStats()).speed) * DRIVE_SCALE + MEETING_TIME; },
  tripFuel(dist, st) { return (st || this.carStats()).fuel * dist / 100; },
  fuelPrice() { return FUEL_PRICE * this.buffMult('fuelprice'); },
  fineAmount() { return this.ind().commission * this.rebirthMult() * 4; },
  autoCallRate() { return this.s.upgrades.intern * 0.2 + this.s.upgrades.team * 1.5; },
  adsRate() { return this.s.upgrades.ads * 0.4 * this.buffMult('leads'); },
  smsAmount() { return Math.round((5 + 2 * this.s.industry) * (1 + 0.3 * this.s.upgrades.phone)); },
  smsCooldown() { return Math.max(8, 30 - 2 * this.s.upgrades.phone); },
  callTime() { return Math.max(0.8, 2.6 - 0.16 * this.s.upgrades.phone); },
  inboxMax() { return 3 + Math.floor(this.s.upgrades.phone / 3); },
  leadCost() { return this.ind().leadCost; },
  upgradeCost(id) { const u = upgradeById(id); return Math.round(u.base * Math.pow(u.growth, this.s.upgrades[id])); },
  leadPayout(lead) { return this.commission() * lead.value * MANUAL_MULT; },

  /* ================= LEADY ================= */
  makeLead() {
    const ind = this.ind();
    const mix = DATA.leadMix[this.s.industry];
    const types = ['std', 'wies', 'premium', 'rush'];
    let r = Math.random() * mix.reduce((a, b) => a + b, 0), type = 'std';
    for (let i = 0; i < 4; i++) { r -= mix[i]; if (r <= 0) { type = types[i]; break; } }
    const tr = Math.random();
    const temp = tr < 0.5 ? 'cold' : tr < 0.85 ? 'warm' : 'hot';
    const ttl = type === 'rush' ? rand(18, 30) : rand(40, 75);
    this.s.leadSeq = (this.s.leadSeq || 0) + 1;
    return {
      id: this.s.leadSeq, type, temp,
      client: pick(ind.client),
      value: Math.round(rand(0.7, 1.4) * DATA.leadTypes[type].value * (temp === 'hot' ? 0.9 : 1) * 100) / 100,
      dist: Math.round(ind.distance * rand(0.5, 1.8)),
      ttl, maxTtl: ttl
    };
  },
  calendarFull() { return this.s.trips.length >= CALENDAR_MAX; },

  /* zadzwoń do konkretnego leada */
  call(leadId) {
    const s = this.s;
    if (s.callActive) return false;
    if (this.calendarFull()) { this.emit('toast', { text: 'Kalendarz pełny. Najpierw jedź na spotkania.', kind: 'bad' }); return false; }
    const lead = s.inbox.find(l => l.id === leadId);
    if (!lead) return false;
    s.inbox = s.inbox.filter(l => l.id !== leadId);
    s.callActive = { lead, left: this.callTime(), total: this.callTime() };
    s.stats.calls++;
    this.emit('change');
    return true;
  },
  dismissLead(leadId) {
    this.s.inbox = this.s.inbox.filter(l => l.id !== leadId);
    this.emit('change');
  },
  finishCall() {
    const s = this.s, lead = s.callActive.lead;
    s.callActive = null;
    if (Math.random() < this.callChance(lead)) {
      s.trips.push({ ...lead, state: 'queued', left: 0, total: 0 });
      this.log(`${lead.client}: ${pick(DATA.talk.ok)} Spotkanie umówione, ${lead.dist} km.`, 'good');
      this.emit('call', { ok: true });
    } else {
      s.stats.fails++;
      this.log(`${lead.client}: ${pick(DATA.talk.fail)}`, 'fail');
      this.emit('call', { ok: false });
    }
    this.emit('change');
    this.checkAchievements();
  },

  /* ================= TRASA ================= */
  startTrip(trip) {
    const st = this.carStats();
    const need = this.tripFuel(trip.dist, st);
    if (this.s.fuel < need) this.autoRefuel(true);
    if (this.s.fuel < need) {
      if (trip.state !== 'nofuel') { trip.state = 'nofuel'; this.s.stats.nofuel++; this.emit('toast', { text: 'Pusty bak. Spotkanie czeka, zatankuj.', kind: 'bad' }); this.emit('change'); }
      return;
    }
    this.s.fuel -= need;
    this.s.stats.fuelL += need;
    trip.state = 'driving';
    trip.total = trip.left = this.driveTime(trip.dist, st);
    trip.close = this.closeChance(trip.type, st);
    trip.risk = st.risk;
    this.emit('change');
  },
  finishTrip(trip) {
    const s = this.s;
    s.trips.shift();
    s.stats.km += trip.dist;
    let fine = 0;
    if (trip.risk > 0 && Math.random() < trip.risk / 100) {
      fine = this.fineAmount();
      this.payFine(fine);
      this.log(`Drogówka w drodze do klienta: „${this.fineReason()}”. Mandat <b>−${fmtMoney(fine)}</b>.`, 'bad');
      this.emit('toast', { text: `Mandat −${fmtMoney(fine)}`, kind: 'bad' });
    }
    if (Math.random() < trip.close) {
      const comm = this.leadPayout(trip);
      s.money += comm;
      s.stats.earned += comm;
      s.stats.deals++;
      s.stats.manualDeals++;
      if (trip.type === 'premium') s.stats.premiumDeals++;
      if (trip.type === 'wies') s.stats.wiesDeals++;
      if (comm > s.stats.bestDeal) s.stats.bestDeal = comm;
      this.addRep(this.repGain(trip.value));
      this.log(`${trip.client} podpisał: ${this.ind().product}. <b>+${fmtMoney(comm)}</b>`, 'good');
      this.emit('deal', { amount: comm, trip });
    } else {
      s.stats.lostMeetings++;
      this.log(`${trip.client} się rozmyślił${trip.type === 'premium' ? ' — spojrzał na twoje auto' : ''}.`, 'fail');
      this.emit('dealLost', { trip });
    }
    this.emit('change');
    this.checkAchievements();
  },
  cancelTrip(idx) {
    const t = this.s.trips[idx];
    if (!t || t.state === 'driving') return;
    this.s.trips.splice(idx, 1);
    this.log(`Odwołałeś spotkanie z: ${t.client}.`, 'fail');
    this.emit('change');
  },

  fineReason() {
    const p = Object.values(this.currentParts()).map(partById).filter(p => p && p.cat === 'wies');
    if (!p.length) return 'Przekroczenie prędkości';
    const r = pick(p);
    return {
      w_springs: 'Za nisko, panie kierowco. Za nisko.', w_pipe: 'Hałas jak od kombajnu',
      w_led: 'Podświetlenie niehomologowane', w_blacktint: 'Szyby za ciemne, nic nie widać',
      w_blue: 'Niebieskie światła to tylko my mamy', w_spoiler: 'Spojler stwarza zagrożenie',
      w_tape: 'Dach z taśmy to nie dach', w_horn: 'Sygnał dźwiękowy niezgodny z przepisami',
      w_sub: 'Zakłócanie ciszy nocnej', w_zipties: 'Zderzak trzyma się na słowo honoru',
      w_goldcaps: 'Kołpak odpadł i uderzył radiowóz', w_tree5: 'Ograniczona widoczność przez choinki',
      w_jdm: 'Naklejki zasłaniają tablicę'
    }[r.id] || 'Pan wie, za co.';
  },

  /* ================= AKCJE ================= */
  spend(amount, forced) {
    if (!forced && this.s.money < amount) return false;
    this.s.money = Math.max(0, this.s.money - amount);
    this.s.stats.spent += amount;
    return true;
  },
  addRep(r) {
    const before = this.rankIndex();
    this.s.rep += r;
    const after = this.rankIndex();
    if (after > before) {
      if (after === DATA.ranks.length - 1) this.s.stats.prezesCount++;
      this.emit('rankup', DATA.ranks[after]);
    }
  },
  addBuff(type, mult, seconds, label) {
    this.s.buffs.push({ type, mult, left: seconds, total: seconds, label });
    this.emit('change');
  },
  log(text, kind) {
    this._logSeq = (this._logSeq || 0) + 1;
    this.s.log.unshift({ t: text, k: kind || '', i: Date.now().toString(36) + this._logSeq });
    if (this.s.log.length > 30) this.s.log.length = 30;
    this.emit('log');
  },
  payFine(f) { this.spend(f, true); this.s.stats.fines++; this.s.stats.finesPaid += f; },

  sendSms() {
    if (this.s.smsCd > 0) return false;
    const n = this.smsAmount();
    this.s.leads += n;
    this.s.stats.sms++;
    this.s.smsCd = this.smsCooldown();
    this.log(`SMS „Szanowny Panie, mamy ofertę…” — odpisało ${n} osób.`, '');
    this.emit('change');
    this.checkAchievements();
    return true;
  },
  buyLeads(n) {
    const cost = n * this.leadCost();
    if (!this.spend(cost)) { this.emit('toast', { text: 'Za mało pieniędzy na leady', kind: 'bad' }); return false; }
    this.s.leads += n;
    this.s.stats.leadsBought += n;
    this.emit('change');
    return true;
  },
  maxLeadsAffordable() { return Math.floor(this.s.money / this.leadCost()); },
  autoBuyLeads() {
    if (!this.s.upgrades.crm || !this.s.settings.autoLeads) return false;
    const want = Math.max(10, Math.ceil(this.autoCallRate() * 10));
    const n = Math.min(want, Math.floor(this.s.money * 0.1 / this.leadCost()));
    if (n < 1) return false;
    this.s.money -= n * this.leadCost();
    this.s.stats.spent += n * this.leadCost();
    this.s.leads += n;
    this.s.stats.leadsBought += n;
    return true;
  },

  refuel(liters) {
    const st = this.carStats();
    const space = st.tank - this.s.fuel;
    if (space <= 0.01) { this.emit('toast', { text: 'Bak pełny. Nie lej na buty.' }); return false; }
    let l = Math.min(space, liters || space);
    const price = this.fuelPrice();
    if (this.s.money < l * price) l = Math.floor(this.s.money / price * 10) / 10;
    if (l <= 0) { this.emit('toast', { text: 'Nie stać cię nawet na litr.', kind: 'bad' }); return false; }
    this.spend(l * price);
    this.s.stats.fuelSpent += l * price;
    this.s.fuel += l;
    this.emit('change');
    return true;
  },
  refuelCost() { return Math.max(0, this.carStats().tank - this.s.fuel) * this.fuelPrice(); },
  autoRefuel(force) {
    if (!this.s.upgrades.fuelcard || !this.s.settings.autoFuel) return;
    const st = this.carStats();
    if (force || this.s.fuel < st.tank * 0.2) {
      const price = this.fuelPrice();
      const l = Math.min(st.tank - this.s.fuel, this.s.money / price);
      if (l > 0.1) { this.s.money -= l * price; this.s.stats.spent += l * price; this.s.stats.fuelSpent += l * price; this.s.fuel += l; }
    }
  },

  buyUpgrade(id) {
    const u = upgradeById(id);
    if (this.s.upgrades[id] >= u.max) return false;
    const cost = this.upgradeCost(id);
    if (!this.spend(cost)) { this.emit('toast', { text: 'Za mało pieniędzy', kind: 'bad' }); return false; }
    this.s.upgrades[id]++;
    this.emit('toast', { text: `${u.name} — poziom ${this.s.upgrades[id]}`, kind: 'good' });
    this.emit('change');
    this.checkAchievements();
    return true;
  },
  buyCar(id) {
    const c = carById(id);
    if (this.s.cars[id]) return false;
    if (!this.spend(c.price)) { this.emit('toast', { text: 'Bank nie da kredytu handlowcowi na stażu', kind: 'bad' }); return false; }
    this.s.cars[id] = { parts: {} };
    this.s.stats.carsBought++;
    this.selectCar(id, true);
    this.emit('toast', { text: `${c.name} jest twój.`, kind: 'good' });
    this.emit('change');
    this.checkAchievements();
    return true;
  },
  selectCar(id, silent) {
    if (!this.s.cars[id]) return;
    if (this.s.trips.some(t => t.state === 'driving')) { this.emit('toast', { text: 'Jesteś w trasie. Przesiądziesz się po spotkaniu.', kind: 'bad' }); return; }
    this.s.car = id;
    this.s.fuel = Math.min(this.s.fuel, carById(id).tank);
    if (!silent) this.emit('toast', { text: `Jeździsz teraz: ${carById(id).name}` });
    this.emit('change');
  },
  buyPart(pid) {
    const p = partById(pid);
    const parts = this.currentParts();
    if (parts[p.slot] === pid) return false;
    if (!this.spend(p.price)) { this.emit('toast', { text: 'Za mało pieniędzy na tę część', kind: 'bad' }); return false; }
    const old = parts[p.slot] ? partById(parts[p.slot]) : null;
    let refund = 0;
    if (old) { refund = Math.floor(old.price * 0.3); this.s.money += refund; }
    parts[p.slot] = pid;
    this.s.stats.partsBought++;
    this.s.fuel = Math.min(this.s.fuel, this.carStats().tank);
    this.emit('toast', { text: `Zamontowano: ${p.name}${old ? ` (stara część poszła za ${fmtMoney(refund)})` : ''}`, kind: 'good' });
    this.emit('change');
    this.checkAchievements();
    return true;
  },
  removePart(slot) {
    const parts = this.currentParts();
    const p = partById(parts[slot]);
    if (!p) return;
    const refund = Math.floor(p.price * 0.3);
    this.s.money += refund;
    delete parts[slot];
    this.emit('toast', { text: `Zdjęto: ${p.name} (+${fmtMoney(refund)} z OLX)` });
    this.emit('change');
  },

  /* ================= PRZEBRANŻOWIENIE ================= */
  canRebirth() {
    const ind = this.ind();
    if (this.s.industry >= DATA.industries.length - 1) return false;
    return this.s.money >= ind.reqMoney && this.s.rep >= ind.reqRep;
  },
  rebirthPreview() {
    const s = this.s, ind = this.ind(), next = DATA.industries[s.industry + 1];
    const st = this.carStats();
    const ratioNext = st.prestige / next.expPrestige;
    return {
      ind, next,
      moneyAfter: s.money * 0.5, moneyLost: s.money * 0.5,
      leadsLost: s.leads + s.inbox.length, repLost: s.rep, rankLost: this.rank().name,
      multNow: this.rebirthMult(), multAfter: this.rebirthMult(s.rebirths + 1),
      dealNow: this.commission() * MANUAL_MULT,
      dealAfter: next.commission * this.rebirthMult(s.rebirths + 1) * (1 + 0.03 * s.upgrades.phone) * this.achMult() * MANUAL_MULT,
      callNow: Math.min(0.95, Math.min(0.9, ind.chance * 1.6) * this.courseMult()),
      callAfter: Math.min(0.95, Math.min(0.9, next.chance * 1.6) * this.courseMult()),
      closeNow: Math.min(0.97, 0.5 + 0.35 * st.prestige / ind.expPrestige),
      closeAfter: Math.min(0.97, 0.5 + 0.35 * ratioNext),
      prestigeOk: ratioNext >= 1, prestige: st.prestige,
      leadCostNow: ind.leadCost, leadCostAfter: next.leadCost,
      driveAfter: this.driveTime(next.distance, st)
    };
  },
  rebirth() {
    if (!this.canRebirth()) return false;
    const s = this.s;
    s.money *= 0.5;
    s.leads = 10;
    s.rep = 0;
    s.industry++;
    s.rebirths++;
    s.inbox = [];
    s.trips = [];
    s.callActive = null;
    s.acc = { calls: 0, deals: 0, ads: 0, inbox: 0 };
    s.buffs = [];
    s.log = [];
    this.log(`Witamy w branży <b>${this.ind().name}</b>. Znowu Stażysta, ale z mnożnikiem ×${fmtNum(this.rebirthMult(), 2)}.`, 'good');
    this.emit('rebirth');
    this.checkAchievements();
    Save.save(s);
    return true;
  },

  /* ================= PĘTLA ================= */
  tick(dt, offline) {
    const s = this.s;
    if (!offline) s.stats.playTime += dt;
    if (s.smsCd > 0) s.smsCd = Math.max(0, s.smsCd - dt);

    // buffy
    if (s.buffs.length) {
      s.buffs.forEach(b => b.left -= dt);
      const n = s.buffs.length;
      s.buffs = s.buffs.filter(b => b.left > 0);
      if (s.buffs.length !== n && !offline) this.emit('change');
    }
    const eff = offline ? OFFLINE_EFF : 1;

    // reklama → leady
    const ads = this.adsRate();
    if (ads > 0) {
      s.acc.ads += ads * dt * eff;
      const n = Math.floor(s.acc.ads);
      if (n) { s.leads += n; s.acc.ads -= n; }
    }

    // skrzynka: wygasanie + dopełnianie z puli leadów (tylko gdy grasz)
    if (!offline) {
      let changed = false;
      s.inbox.forEach(l => l.ttl -= dt);
      const before = s.inbox.length;
      s.inbox = s.inbox.filter(l => l.ttl > 0);
      if (s.inbox.length !== before) { s.stats.expired += before - s.inbox.length; changed = true; }
      if (s.inbox.length < this.inboxMax()) {
        s.acc.inbox = (s.acc.inbox || 0) + dt;
        if (s.acc.inbox >= INBOX_REFILL) {
          s.acc.inbox = 0;
          if (s.leads < 1) this.autoBuyLeads();
          if (s.leads >= 1) { s.leads -= 1; s.inbox.push(this.makeLead()); changed = true; }
        }
      }
      if (changed) this.emit('inbox');
    }

    // rozmowa w toku
    if (s.callActive) {
      s.callActive.left -= dt;
      if (s.callActive.left <= 0) this.finishCall();
    }

    // trasa: pierwsze spotkanie z kalendarza
    if (s.trips.length) {
      const t = s.trips[0];
      if (t.state !== 'driving') this.startTrip(t);
      if (t.state === 'driving') {
        t.left -= dt;
        if (t.left <= 0) this.finishTrip(t);
      }
    }

    // zespół dzwoni sam (z puli leadów, bazowa prowizja)
    const rate = this.autoCallRate();
    if (rate > 0) {
      if (s.leads < rate * 2) this.autoBuyLeads();
      s.acc.calls += rate * dt * eff;
      const calls = Math.min(Math.floor(s.acc.calls), Math.floor(s.leads));
      s.acc.calls -= Math.floor(s.acc.calls);
      if (calls > 0) {
        s.leads -= calls;
        s.stats.calls += calls;
        s.acc.deals += calls * this.teamChance();
        const deals = Math.floor(s.acc.deals);
        s.acc.deals -= deals;
        s.stats.fails += calls - deals;
        if (deals > 0) {
          const comm = this.commission() * deals;
          s.money += comm;
          s.stats.earned += comm;
          s.stats.deals += deals;
          s.stats.autoDeals += deals;
          this.addRep(this.ind().rep * 0.02 * deals); // reputację buduje się osobiście, zespół daje głównie kasę
        }
      }
    }
    this.autoRefuel();

    // eventy (tylko gdy grasz)
    if (!offline) {
      s.eventTimer -= dt;
      if (s.eventTimer <= 0) { s.eventTimer = rand(360, 590); this.triggerEvent(); }
    }
  },

  triggerEvent(forceId) {
    const ctx = { s: this.s, G: this, ind: this.ind(), st: this.carStats() };
    let pool = DATA.events.filter(e => (!e.ind || e.ind === ctx.ind.id) && (!e.cond || e.cond(ctx)));
    if (forceId) pool = DATA.events.filter(e => e.id === forceId);
    if (!pool.length) return;
    const weighted = pool.map(e => [e, (e.good ? 1.2 : 1) * (e.ind ? 1.5 : 1) * (e.cond && ctx.st.respect > 15 ? 1.3 : 1)]);
    let r = Math.random() * weighted.reduce((a, [, w]) => a + w, 0), ev = weighted[0][0];
    for (const [e, w] of weighted) { r -= w; if (r <= 0) { ev = e; break; } }
    const result = ev.run(ctx);
    this.s.stats.events++;
    this.log(`<b>${ev.title}</b>: ${result}`, ev.good ? 'good' : 'bad');
    this.emit('event', { ev, result });
    this.checkAchievements();
  },

  offlineProgress() {
    const s = this.s;
    const away = Math.min(OFFLINE_MAX, (Date.now() - (s.lastSeen || Date.now())) / 1000);
    if (away < 60) return null;
    const before = { money: s.money, deals: s.stats.deals };
    const steps = Math.ceil(away / 5);
    for (let i = 0; i < steps; i++) this.tick(away / steps, true);
    return { away, money: s.money - before.money, deals: s.stats.deals - before.deals };
  },

  checkAchievements() {
    let changed = false;
    for (const a of DATA.achievements) {
      if (!this.s.achievements[a.id] && a.check(this.s)) {
        this.s.achievements[a.id] = Date.now();
        changed = true;
        this.emit('achievement', a);
      }
    }
    if (changed) this.emit('change');
  }
};
