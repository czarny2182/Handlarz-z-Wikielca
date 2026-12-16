/* Handlowiec Simulator — start, pętla gry, autosave, service worker */
'use strict';

(function () {
  const loaded = Save.load();
  Game.s = loaded || defaultState();
  const fresh = !loaded;

  // pasek zakładek z ikonami
  document.getElementById('tabbar').innerHTML = [
    ['office', 'building', 'Biuro'], ['garage', 'car', 'Garaż'], ['shop', 'bag', 'Sklep'],
    ['industry', 'chart', 'Branże'], ['stats', 'gauge', 'Statystyki']
  ].map(([id, ic, label], i) => `<button data-tab="${id}" class="${i ? '' : 'active'}">${icon(ic)}<span>${label}</span></button>`).join('');

  UI.init();

  if (fresh) {
    Game.log('Pierwszy dzień w pracy. Szef dał ci Borę, 30 leadów i powiedział: „Dzwoń”. Wybierz klienta.', 'good');
    UI.render();
  } else {
    const off = Game.offlineProgress();
    if (off && (off.money > 0 || off.deals > 0)) UI.showOffline(off);
  }

  // --- pętla symulacji ---
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 5) {
      // karta była w tle — nadrabiamy jak offline
      Game.s.lastSeen = Date.now() - dt * 1000;
      const off = Game.offlineProgress();
      if (off && off.money > 0 && off.away > 120) UI.showOffline(off);
      dt = 0;
    }
    acc += dt;
    while (acc >= TICK) { Game.tick(TICK); acc -= TICK; }
    UI.frame(acc);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // UI na żywo
  setInterval(() => { UI.updateLive(); Game.checkAchievements(); }, 250);

  // autosave co 10 s + przy chowaniu aplikacji
  setInterval(() => Save.save(Game.s), 10000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) Save.save(Game.s); // po powrocie pętla sama nadrobi czas (dt > 5 s)
  });
  window.addEventListener('pagehide', () => Save.save(Game.s));

  // --- PWA: service worker ---
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      try { navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW:', err)); } catch (err) { console.warn('SW:', err); }
    });
  }

  window.Game = Game; // do debugowania w konsoli
})();
