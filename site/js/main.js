// ================= INTRO + BOOT + HOME WIRING =================
INTRO_ON = false; // declared in core.js so earlier scripts can read it
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const Intro = {
  play(force, opt = {}) {
    const st = store.get(), today = todayKey();
    if (!force && (!SET.intro || RM || st.introDay === today)) return Promise.resolve();
    const short = !force && !!st.introDay; st.introDay = today; store.set(st);
    const D = short ? [.6, 2.6, .7, 1] : [.9, 4.2, 1.1, 1.5]; // splash, descend, hold, ascend (seconds)
    const T = D.reduce((a, b) => a + b, 0);
    INTRO_ON = true; $('#home').style.visibility = 'hidden';
    const ov = $('#intro'); ov.className = 'on'; let done = false, zoneShown = '';
    return new Promise(res => {
      const end = () => { if (done) return; done = true; INTRO_ON = false; Scene.stopScript(); Scene.jump(-70); Scene.wake(0); ov.className = ''; $('#home').style.visibility = ''; $('#home').animate([{ opacity: 0, transform: 'translateY(30px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,1.2,.3,1)' }); removeEventListener('keydown', end); res(); };
      ov.onclick = end; addEventListener('keydown', end);
      Scene.play(t => {
        if (t < D[0]) return opt.fall ? lerp(-520, 30, Math.pow(t / D[0], 2)) : lerp(-70, 30, ease(t / D[0]));
        if (t < D[0] + D[1]) return lerp(30, 7000, ease((t - D[0]) / D[1]));
        if (t < D[0] + D[1] + D[2]) { Scene.wake(Math.min(1, (t - D[0] - D[1]) / D[2])); return 7000 + Math.sin(t * 20) * 3; }
        if (t < T) { Scene.wake(0); return lerp(7000, -70, ease((t - D[0] - D[1] - D[2]) / D[3])); }
        setTimeout(end, 0); return null;
      });
      SFX.ensure();
      const tick = () => {
        if (done) return; const m = Math.max(0, Scene.cam);
        $('#inDepth').textContent = fmt(m) + ' m';
        const z = [...ZONES].reverse().find(z => m >= z[0] - 1); const nm = m < 5 ? 'THE SURFACE' : z ? z[1] : '';
        if (nm !== zoneShown) { zoneShown = nm; const el = $('#inZone'); el.textContent = nm; el.animate([{ opacity: 0, letterSpacing: '.6em' }, { opacity: 1, letterSpacing: '.24em' }], { duration: 260, fill: 'forwards' }); }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  },
};
function homeButtons() {
  try { NameNudge.paint(); } catch (e) {}
  $('#pearlHud').textContent = fmt(Shop.pearls);
}
$('#battleBtn').addEventListener('click', () => Duel.open());
$('#partyBtn').addEventListener('click', () => { Net.detect().then(() => Party.open()); });
$('#dexOpen').addEventListener('click', () => Dex.open());
$('#shopBtn').addEventListener('click', () => Shop.open());
$('#statsBtn').addEventListener('click', () => Stats.open());
$('#moreBtn').addEventListener('click', moreModal);
$('#pearlBtn').addEventListener('click', () => Shop.open());
$('#setBtn').addEventListener('click', settingsModal);
$('#challengeBtn').addEventListener('click', () => Duel.open());
function route() {
  const h = location.hash;
  if (Duel.fromHash(h)) return;
  let m = /^#party-([A-Z]{4})$/.exec(h); if (m) { history.replaceState(null, '', location.pathname); Net.detect().then(on => on ? Party.joinOnline(m[1]) : toast('That party room needs the online server.')); return; }
  m = /^#fl-([A-Z0-9]{6})$/i.exec(h); if (m) { Leagues.fromHash(m[1].toUpperCase()); return; }
  m = /^#join-([A-Z]{4})$/.exec(h); if (m) { history.replaceState(null, '', location.pathname); Net.detect().then(on => on ? Duel.joinOnline(m[1]) : toast('That battle room needs the online server.')); }
}
addEventListener('hashchange', route);
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try {
    const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.register('sw.js').then(r => r.update && r.update()).catch(() => {});
    // a new version took over: reload once, but only while sitting on the home screen
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadController || reloaded) return; const go = () => { if (!G && !INTRO_ON && !(typeof Party !== 'undefined' && Party.mode) && !(typeof Origin !== 'undefined' && Origin.phase !== 'off')) { reloaded = true; location.reload(); } else setTimeout(go, 4000); }; go(); });
  } catch (e) {}
}
(async () => {
  try {
    $('#loadTxt').textContent = 'filling the ocean…';
    Net.detect();
    await loadData();
    $('#loadTxt').textContent = 'releasing the Magikarp…';
    $('#logo').innerHTML = 'POKRILLION'.split('').map((ch, i) => `<span style="--i:${i}" class="${i === 1 ? 'o' : ''}">${ch}</span>`).join('');
    Scene.init(); Shop.applyLook(); renderHome(); show('home'); setHud(); homeButtons();
    const L = $('#load'); L.style.opacity = 0; setTimeout(() => L.remove(), 650);
    const hadHash = !!location.hash;
    await Intro.play(false);
    route();
    if (!hadHash && !$('#modal').classList.contains('show')) Tutorial.maybe();
    try { Maint.start(); } catch (e) {}
    try { NameGate.check(); CloudSave.pull(); } catch (e) {}
  } catch (e) { console.error(e); $('#loadTxt').textContent = 'Could not load the ocean: ' + e.message; }
})();
