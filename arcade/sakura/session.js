// Share the arcade's exclusive credit lock, age confirmation and break timer.
(() => {
  'use strict';
  const gate = document.getElementById('safety');
  const enter = document.getElementById('enter');
  const cabinet = document.getElementById('cabinet');
  cabinet.inert = true;
  gate.oncancel = e => e.preventDefault();
  const blocked = message => {
    cabinet.inert = true;
    document.getElementById('notice').textContent = 'Partie en pause';
    document.getElementById('gate-copy').textContent = message;
    enter.textContent = 'Réessayer';
    enter.onclick = () => location.reload();
    if (!gate.open) gate.showModal();
  };
  function script(name) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = name;
      el.onload = resolve;
      el.onerror = reject;
      document.head.append(el);
    });
  }
  function start() {
    let storage = null;
    try { localStorage.getItem('c4free.rounds.v3'); storage = localStorage; } catch {}
    let wallet;
    try { wallet = Arcade.wallet(storage); }
    catch { blocked('Impossible de lire les crédits locaux. Le solde a été conservé.'); return; }
    let adult = false;
    try { adult = sessionStorage.getItem('c4free.adult') === 'yes'; } catch {}
    if (!adult) {
      gate.showModal();
      enter.onclick = () => {
        try { sessionStorage.setItem('c4free.adult','yes'); } catch {}
        adult = true;
        gate.close();
        if (ready) cabinet.inert = false;
      };
    }
    let ready = false;
    window.sakuraSession = {wallet, storage, blocked, allowed:() => adult && ready && !gate.open};
    Promise.resolve(window.sakuraReady)
      .then(() => script('game.js'))
      .then(() => {
        if (!window.WAR_HOOKS || !document.getElementById('strip-4')) throw Error();
        // Finish choosing a renderer before enabling the first paid spin.
        if (window.PIXI) return script('stage.js').catch(() => {});
      })
      .then(() => {
        ready = true;
        cabinet.inert = !adult;
      })
      .catch(() => blocked('La borne ne peut pas charger ses fichiers. Vérifie ta connexion et réessaie.'));
    addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  }
  if (navigator.locks) {
    navigator.locks.request('c4free.rounds.v3', {ifAvailable:true}, lock => {
      if (!lock) return blocked('Une autre partie est ouverte. Termine-la avant de revenir ici.');
      return new Promise(release => {
        addEventListener('pagehide', release, {once:true});
        start();
      });
    }).catch(() => blocked('Impossible de réserver le solde local.'));
  } else start();
})();
