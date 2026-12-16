/* Handlowiec Simulator — logika gry */
'use strict';

const FUEL_PRICE = 6.49;   // zł / litr
const TICK = 0.25;         // s, krok symulacji
const OFFLINE_MAX = 4 * 3600;
const OFFLINE_EFF = 0.5;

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

  buffMult(type) {
    return this.s.buffs.filter(b => b.type === type).reduce((m, b) => m * b.mult, 1);
  },

  rankIndex(rep, indIdx) {
    rep = rep === undefined ? this.s.rep : rep;
    const ind = DATA.industries[indIdx === undefined ? this.s.industry : indIdx];
    let r = 0;
    DATA.ranks.forEach((rk, i) => { if (rep >= rk.at * ind.reqRep) r = i; });
    return r;
  },
  rank() { return DATA.ranks[this.rankIndex()]; },

  prestigeFactor(st) {
    st = st || this.carStats();
    const ind = this.ind();
    return Math.min(1.6, Math.max(0.5, 0.5 + 0.5 * st.prestige / ind.expPrestige));
  },
  respectBonus(st) {
    st = st || this.carStats();
    // na wsi szanują tuning — ale tylko w "prostszych" branżach
    const w = [1, 0.7, 0.4, 0.15, 0, 0][this.s.industry];
    return Math.min(0.1, st.respect * 0.002 * w);
  },
  chance() {
    const st = this.carStats();
    const c = this.ind().chance * (1 + 0.08 * this.s.upgrades.course) * this.prestigeFactor(st) * this.buffMult('chance') + this.respectBonus(st);
    return Math.min(0.95, Math.max(0.01, c));
  },
  rebirthMult(n) { return Math.pow(DATA.REBIRTH_MULT, n === undefined ? this.s.rebirths : n); },
  achMult() { return 1 + 0.01 * Object.keys(this.s.achievements).length; },
  speedMult(st) { st = st || this.carStats(); return Math.pow(st.speed / 190, 0.6); },
  commission() {
    const st = this.carStats();
    return this.ind().commission * this.rank().mult * this.rebirthMult() * (1 + 0.03 * this.s.upgrades.phone)
      * this.speedMult(st) * this.achMult() * this.buffMult('commission');
  },
  repGain() {
    return this.ind().rep * (1 + this.carStats().respect / 100);
  },
  fuelPerDeal() { return this.carStats().fuel * this.ind().distance / 100; },
  fuelPrice() { return FUEL_PRICE * this.buffMult('fuelprice'); },
  fineAmount() { return this.ind().fine * this.rebirthMult(); },
  autoCallRate() { return (this.s.upgrades.intern * 0.2 + this.s.upgrades.team * 1.5); },
  adsRate() { return this.s.upgrades.ads * 0.4 * this.buffMult('leads'); },
  smsAmount() { return Math.round((5 + 2 * this.s.industry) * (1 + 0.3 * this.s.upgrades.phone)); },
  smsCooldown() { return Math.max(8, 30 - 2 * this.s.upgrades.phone); },
  leadCost() { return this.ind().leadCost; },

  upgradeCost(id) {
    const u = upgradeById(id);
    const lvl = this.s.upgrades[id];
    return Math.round(u.base * Math.pow(u.growth, lvl));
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
    this.s.log.unshift({ t: text, k: kind || '' });
    if (this.s.log.length > 30) this.s.log.length = 30;
    this.emit('log');
  },
  payFine(f) {
    this.spend(f, true);
    this.s.stats.fines++;
    this.s.stats.finesPaid += f;
  },

  /* Ręczny telefon */
  call() {
    const s = this.s;
    if (s.leads < 1) {
      if (!this.autoBuyLeads(true)) { this.emit('toast', { text: DATA.talk.noleads, kind: 'bad' }); return null; }
    }
    s.leads -= 1;
    s.stats.calls++;
    const ind = this.ind();
    const client = pick(ind.client);
    if (Math.random() < this.chance()) {
      const need = this.fuelPerDeal();
      if (s.fuel < need) this.autoRefuel(true);
      if (s.fuel < need) {
        s.stats.nofuel++;
        this.log(`⛽ ${client}: ${DATA.talk.nofuel}`, 'bad');
        this.emit('call', { ok: false, nofuel: true });
        return { ok: false, nofuel: true };
      }
      const comm = this.commission();
      s.fuel -= need;
      s.stats.fuelL += need;
      s.stats.km += ind.distance;
      s.money += comm;
      s.stats.earned += comm;
      s.stats.deals++;
      if (comm > s.stats.bestDeal) s.stats.bestDeal = comm;
      this.addRep(this.repGain());
      this.log(`✅ ${client} kupuje ${ind.product}: ${pick(DATA.talk.ok)} <b>+${fmtMoney(comm)}</b>`, 'good');
      let fine = null;
      const st = this.carStats();
      if (st.risk > 0 && s.fineCd <= 0 && Math.random() < st.risk / 100) {
        fine = this.fineAmount();
        this.payFine(fine);
        s.fineCd = 10;
        this.log(`🚓 Drogówka zatrzymała cię w drodze do klienta: „${this.fineReason()}”. Mandat <b>−${fmtMoney(fine)}</b>`, 'bad');
        this.emit('toast', { text: `🚓 Mandat: −${fmtMoney(fine)}`, kind: 'bad' });
      }
      this.emit('call', { ok: true, amount: comm, fine });
      this.checkAchievements();
      return { ok: true, amount: comm };
    } else {
      s.stats.fails++;
      this.log(`❌ ${client}: ${pick(DATA.talk.fail)}`, 'fail');
      this.emit('call', { ok: false });
      this.checkAchievements();
      return { ok: false };
    }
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

  sendSms() {
    if (this.s.smsCd > 0) return false;
    const n = this.smsAmount();
    this.s.leads += n;
    this.s.stats.sms++;
    this.s.smsCd = this.smsCooldown();
    this.log(`📨 Wysłałeś SMS-y „Szanowny Panie, mamy ofertę…”. Odpisało <b>${n}</b> osób.`, '');
    this.emit('change');
    this.checkAchievements();
    return true;
  },

  buyLeads(n) {
    const cost = n * this.leadCost();
    if (!this.spend(cost)) { this.emit('toast', { text: 'Za mało kasy na leady', kind: 'bad' }); return false; }
    this.s.leads += n;
    this.s.stats.leadsBought += n;
    this.emit('change');
    return true;
  },
  maxLeadsAffordable() { return Math.floor(this.s.money / this.leadCost()); },

  autoBuyLeads(manual) {
    if (!this.s.upgrades.crm || !this.s.settings.autoLeads) return false;
    const want = Math.max(10, Math.ceil(this.autoCallRate() * 10));
    const budget = this.s.money * 0.1;
    const n = Math.min(want, Math.floor(budget / this.leadCost()));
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
    if (space <= 0.01) { this.emit('toast', { text: 'Bak już pełny. Nie lej na buty.', kind: '' }); return false; }
    let l = Math.min(space, liters || space);
    const price = this.fuelPrice();
    if (this.s.money < l * price) l = Math.floor(this.s.money / price * 10) / 10;
    if (l <= 0) { this.emit('toast', { text: 'Nie stać cię nawet na litr. Pchaj.', kind: 'bad' }); return false; }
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
      const space = st.tank - this.s.fuel;
      const price = this.fuelPrice();
      const l = Math.min(space, this.s.money / price);
      if (l > 0.1) {
        this.s.money -= l * price; this.s.stats.spent += l * price; this.s.stats.fuelSpent += l * price;
        this.s.fuel += l;
      }
    }
  },

  buyUpgrade(id) {
    const u = upgradeById(id);
    if (this.s.upgrades[id] >= u.max) return false;
    const cost = this.upgradeCost(id);
    if (!this.spend(cost)) { this.emit('toast', { text: 'Za mało kasy', kind: 'bad' }); return false; }
    this.s.upgrades[id]++;
    this.emit('toast', { text: `${u.icon} ${u.name}: poziom ${this.s.upgrades[id]}`, kind: 'good' });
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
    this.emit('toast', { text: `🚗 Kupiłeś ${c.name}!`, kind: 'good' });
    this.emit('change');
    this.checkAchievements();
    return true;
  },
  selectCar(id, silent) {
    if (!this.s.cars[id]) return;
    // paliwo zostaje w poprzednim aucie? Nie — przelewamy z kanistra (ile się zmieści)
    this.s.car = id;
    this.s.fuel = Math.min(this.s.fuel, carById(id).tank);
    if (!silent) this.emit('toast', { text: `Przesiadka do: ${carById(id).name}`, kind: '' });
    this.emit('change');
  },

  buyPart(pid) {
    const p = partById(pid);
    const parts = this.currentParts();
    if (parts[p.slot] === pid) return false;
    if (!this.spend(p.price)) { this.emit('toast', { text: 'Za mało kasy na tę część', kind: 'bad' }); return false; }
    const old = parts[p.slot] ? partById(parts[p.slot]) : null;
    let refund = 0;
    if (old) { refund = Math.floor(old.price * 0.3); this.s.money += refund; }
    parts[p.slot] = pid;
    this.s.stats.partsBought++;
    this.s.fuel = Math.min(this.s.fuel, this.carStats().tank);
    this.emit('toast', { text: `🔧 Zamontowano: ${p.name}${old ? ` (stara część sprzedana za ${fmtMoney(refund)})` : ''}`, kind: 'good' });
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
    this.emit('toast', { text: `Zdjęto ${p.name} (+${fmtMoney(refund)} na OLX)`, kind: '' });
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
    const nextPF = Math.min(1.6, Math.max(0.5, 0.5 + 0.5 * st.prestige / next.expPrestige));
    return {
      ind, next,
      moneyNow: s.money, moneyAfter: s.money * 0.5, moneyLost: s.money * 0.5,
      leadsLost: s.leads, repLost: s.rep, rankLost: this.rank().name,
      multNow: this.rebirthMult(), multAfter: this.rebirthMult(s.rebirths + 1),
      commNow: this.commission(),
      commAfter: next.commission * DATA.ranks[0].mult * this.rebirthMult(s.rebirths + 1) * (1 + 0.03 * s.upgrades.phone) * this.speedMult(st) * this.achMult(),
      chanceNow: this.chance(),
      chanceAfter: Math.min(0.95, next.chance * (1 + 0.08 * s.upgrades.course) * nextPF),
      prestigeOk: st.prestige >= next.expPrestige, prestige: st.prestige, nextPF,
      leadCostNow: ind.leadCost, leadCostAfter: next.leadCost,
      fuelAfter: st.fuel * next.distance / 100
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
    s.acc = { calls: 0, deals: 0, ads: 0 };
    s.buffs = [];
    s.log = [];
    this.log(`🎉 Witamy w branży <b>${this.ind().name}</b>! Zaczynasz znowu jako Stażysta, ale z mnożnikiem ×${fmtNum(this.rebirthMult(), 2)}.`, 'good');
    this.emit('rebirth');
    this.checkAchievements();
    Save.save(s);
    return true;
  },

  /* ================= PĘTLA ================= */
  tick(dt, offline) {
    const s = this.s;
    s.stats.playTime += offline ? 0 : dt;
    if (s.smsCd > 0) s.smsCd = Math.max(0, s.smsCd - dt);
    if (s.fineCd > 0) s.fineCd -= dt;

    // buffy
    if (s.buffs.length) {
      s.buffs.forEach(b => b.left -= dt);
      const before = s.buffs.length;
      s.buffs = s.buffs.filter(b => b.left > 0);
      if (s.buffs.length !== before && !offline) this.emit('change');
    }

    const eff = offline ? OFFLINE_EFF : 1;

    // reklama → leady
    const ads = this.adsRate();
    if (ads > 0) {
      s.acc.ads += ads * dt * eff;
      const n = Math.floor(s.acc.ads);
      if (n) { s.leads += n; s.acc.ads -= n; }
    }

    // zespół dzwoni sam
    const rate = this.autoCallRate();
    let res = null;
    if (rate > 0) {
      if (s.leads < rate * 2) this.autoBuyLeads();
      s.acc.calls += rate * dt * eff;
      let calls = Math.floor(s.acc.calls);
      if (calls > 0) {
        calls = Math.min(calls, Math.floor(s.leads));
        s.acc.calls -= Math.floor(s.acc.calls);
        if (calls > 0) {
          s.leads -= calls;
          s.stats.calls += calls;
          s.acc.deals += calls * this.chance();
          let deals = Math.floor(s.acc.deals);
          s.acc.deals -= deals;
          s.stats.fails += calls - deals;
          if (deals > 0) {
            const per = this.fuelPerDeal() * 0.5; // stażyści jeżdżą twoim autem, ale tylko na bliskie spotkania
            if (s.fuel < per * deals) this.autoRefuel(true);
            const can = per > 0 ? Math.floor(s.fuel / per) : deals;
            if (can < deals) { s.stats.nofuel += deals - can; deals = can; }
            if (deals > 0) {
              const comm = this.commission() * deals;
              s.fuel -= per * deals;
              s.stats.fuelL += per * deals;
              s.stats.km += this.ind().distance * 0.5 * deals;
              s.money += comm;
              s.stats.earned += comm;
              s.stats.deals += deals;
              s.stats.autoDeals += deals;
              this.addRep(this.repGain() * 0.25 * deals); // zespół buduje głównie SWOJĄ reputację
              res = { deals, comm };
            }
          }
        }
      }
    }
    this.autoRefuel();

    // eventy (tylko online)
    if (!offline) {
      s.eventTimer -= dt;
      if (s.eventTimer <= 0) {
        s.eventTimer = rand(360, 590);
        this.triggerEvent();
      }
    }
    return res;
  },

  triggerEvent(forceId) {
    const ctx = { s: this.s, G: this, ind: this.ind(), st: this.carStats() };
    let pool = DATA.events.filter(e => (!e.ind || e.ind === ctx.ind.id) && (!e.cond || e.cond(ctx)));
    if (forceId) pool = DATA.events.filter(e => e.id === forceId);
    if (!pool.length) return;
    // lekka przewaga dobrych eventów; wiejski tuning zwiększa szansę na wiejskie zdarzenia
    const weighted = [];
    pool.forEach(e => {
      let w = e.good ? 1.2 : 1;
      if (e.ind) w *= 1.5;
      if (e.cond && ctx.st.respect > 15) w *= 1.3;
      weighted.push([e, w]);
    });
    const total = weighted.reduce((a, [, w]) => a + w, 0);
    let r = Math.random() * total, ev = weighted[0][0];
    for (const [e, w] of weighted) { r -= w; if (r <= 0) { ev = e; break; } }
    const result = ev.run(ctx);
    this.s.stats.events++;
    this.log(`${ev.good ? '🎁' : '⚠️'} <b>${ev.title}</b>: ${result}`, ev.good ? 'good' : 'bad');
    this.emit('event', { ev, result });
    this.checkAchievements();
  },

  offlineProgress() {
    const s = this.s;
    const away = Math.min(OFFLINE_MAX, (Date.now() - (s.lastSeen || Date.now())) / 1000);
    if (away < 60) return null;
    const before = { money: s.money, deals: s.stats.deals, leads: s.leads };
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
