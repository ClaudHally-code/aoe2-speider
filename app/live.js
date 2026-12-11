/* AoE2 Speider – live-modus og selvoppdatering av patch-data.
   Virker bare i den installerte PC-appen (Claude desktop), og bare etter at brukeren har slått det på.
   Nettkall gjøres med curl mot tre faste adresser. Ingenting leses fra spillet eller spillets minne. */
(function () {
  'use strict';
  var LSK = 'aoe2speider.live', DK = 'aoe2speider.data';
  var HOSTS = ['data.aoe2companion.com', 'api.github.com', 'raw.githubusercontent.com'];
  var UA = 'AoE2-Speider/1.0 (personlig verktoy)';
  var NORMAL = { width: 1240, height: 860, minWidth: 380, minHeight: 420 };
  var OVER = { alwaysOnTop: true, width: 430, height: 780, minWidth: 380, minHeight: 420 };

  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var cfg = read(LSK) || {};
  function write() { try { localStorage.setItem(LSK, JSON.stringify(cfg)); } catch (e) { /* uten lagring virker alt, men valg huskes ikke */ } }

  var WEB = !!window.AOE_STANDALONE;
  var st = { web: WEB, ready: false, app: false, desktop: null, installState: 'unavailable', perm: 'unknown', platform: '', error: '', lastPoll: 0, match: null, raw: '', busy: false, dataMsg: '', tmp: '' };
  var cb = { change: function () {}, match: function () {}, data: function () {} };
  var timer = null, running = false, lastKey = '', turboUntil = 0;
  var TURBO_MS = 5 * 60 * 1000, FAST = 5000, SLOW = 20000;

  function clock() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function allowed(url) { try { var u = new URL(url); return u.protocol === 'https:' && HOSTS.indexOf(u.hostname) >= 0; } catch (e) { return false; } }

  async function tmpPath(name) {
    if (!st.tmp) st.tmp = await st.desktop.os.tmpdir();
    return st.tmp.replace(/[\\/]+$/, '') + (st.platform === 'win32' ? '\\' : '/') + name;
  }
  function runCurl(args, ms) {
    return new Promise(function (res, rej) {
      var done = false, err = '', p;
      function end(code) {
        if (done) return; done = true;
        if (code === 0) res(); else rej(new Error('curl avsluttet med kode ' + code + (err ? ': ' + err.slice(0, 160) : '')));
      }
      try { p = st.desktop.childProcess.spawn(st.platform === 'win32' ? 'curl.exe' : 'curl', args); } catch (e) { rej(e); return; }
      p.stderr.on('data', function (c) { err += c; });
      p.on('error', function (e) { if (!done) { done = true; rej(e); } });
      p.on('exit', end); p.on('close', end);
      setTimeout(function () {
        if (done) return; done = true;
        try { p.kill().catch(function () {}); } catch (e) { /* allerede avsluttet */ }
        rej(new Error('tidsavbrudd etter ' + Math.round(ms / 1000) + ' s'));
      }, ms);
    });
  }
  async function getText(url, file) {
    if (!allowed(url)) throw new Error('adressen er ikke på listen over tillatte');
    if (!st.app) {
      if (!WEB) throw new Error('nettkall er ikke tilgjengelig her');
      var r = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }
    var path = await tmpPath(file);
    await runCurl(['-sS', '-L', '--fail', '--max-time', '25', '-A', UA, '-H', 'Accept: application/json', '-o', path, url], 30000);
    return st.desktop.fs.readFile(path, 'utf8');
  }
  async function getJson(url, file) {
    var t = await getText(url, file);
    st.raw = String(t).slice(0, 700);
    return JSON.parse(t);
  }

  /* ---- Spillerprofil ---- */
  async function searchProfile(name) {
    name = String(name || '').trim().slice(0, 40);
    if (!name) return [];
    var j = await getJson('https://data.aoe2companion.com/api/profiles?search=' + encodeURIComponent(name) + '&page=1', 'aoe2speider-profiles.json');
    var arr = Array.isArray(j) ? j : (j.profiles || j.players || j.items || []);
    return arr.slice(0, 12).map(function (p) {
      return { id: String(p.profileId != null ? p.profileId : (p.profile_id != null ? p.profile_id : p.id)), name: String(p.name || p.alias || ''), country: String(p.country || ''), games: p.games || p.totalGames || null };
    }).filter(function (p) { return /^\d+$/.test(p.id); });
  }
  function setProfile(id, name) {
    id = String(id || '').trim();
    if (!/^\d{1,12}$/.test(id)) return false;
    cfg.profileId = id; cfg.profileName = String(name || '').slice(0, 60); write();
    lastKey = ''; st.match = null;
    if (running) poll();
    cb.change();
    return true;
  }

  /* ---- Pågående kamp ---- */
  function pickMatch(j, pid) {
    var arr = Array.isArray(j) ? j : (j.matches || j.items || j.data || []);
    for (var i = 0; i < arr.length && i < 5; i++) {
      var m = arr[i]; if (!m) continue;
      var players = [];
      (m.teams || []).forEach(function (t, ti) { (t.players || []).forEach(function (p) { players.push({ p: p, team: t.teamId != null ? t.teamId : ti }); }); });
      if (!players.length) (m.players || []).forEach(function (p, pi) { players.push({ p: p, team: p.team != null && p.team >= 0 ? p.team : 'solo' + pi }); });
      var me = players.find(function (x) { return String(x.p.profileId != null ? x.p.profileId : x.p.profile_id) === pid; });
      if (!me) continue;
      var started = m.started ? Date.parse(m.started) : 0, finished = m.finished ? Date.parse(m.finished) : 0;
      var civ = function (x) { return String(x.p.civName || x.p.civ || x.p.civilization || ''); };
      var info = function (x) { return { name: String(x.p.name || ''), civ: civ(x), rating: x.p.rating != null ? Number(x.p.rating) : null }; };
      return {
        id: String(m.matchId || m.match_id || m.id || started), ongoing: !finished && (!started || Date.now() - started < 4 * 3600e3), started: started,
        map: String(m.mapName || m.map || ''), mode: String(m.leaderboardName || m.gameModeName || ''),
        me: info(me),
        allies: players.filter(function (x) { return x !== me && x.team === me.team; }).map(info),
        enemies: players.filter(function (x) { return x.team !== me.team; }).map(info)
      };
    }
    return null;
  }
  async function poll() {
    if (st.busy || !cfg.profileId || !(st.app || WEB)) return;
    st.busy = true;
    try {
      var j = await getJson('https://data.aoe2companion.com/api/matches?profile_ids=' + cfg.profileId + '&page=1', 'aoe2speider-matches.json');
      var m = pickMatch(j, String(cfg.profileId));
      st.lastPoll = Date.now(); st.error = ''; st.match = m;
      if (m) { var key = m.id + ':' + m.ongoing; if (key !== lastKey) { lastKey = key; if (m.ongoing) turboUntil = 0; cb.match(m); } }
    } catch (e) {
      st.error = 'Henting av kamp feilet: ' + e.message;
      if (/429/.test(e.message)) { turboUntil = 0; st.error += ' (tjenesten ber oss vente litt, hurtigsjekk er stoppet)'; }
    }
    st.busy = false; cb.change();
  }
  /* Vanlig: hvert 20. sekund. «Klar for game»: hvert 5. sekund i 5 minutter, eller til kampen er funnet. */
  function turboLeft() { return Math.max(0, turboUntil - Date.now()); }
  function schedule() {
    if (timer) clearTimeout(timer);
    if (!running) return;
    timer = setTimeout(function () { Promise.resolve(poll()).then(schedule, schedule); }, turboLeft() ? FAST : SLOW);
  }
  function start() { stop(); running = true; Promise.resolve(poll()).then(schedule, schedule); }
  function stop() { running = false; if (timer) clearTimeout(timer); timer = null; }
  /* Mobil setter appen på pause i bakgrunnen. Sjekk med en gang når den vises igjen. */
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && running) Promise.resolve(poll()).then(schedule, schedule); });
  function turbo(on) {
    turboUntil = on === false ? 0 : Date.now() + TURBO_MS;
    if (turboUntil && !running && (st.app || WEB) && cfg.profileId) { cfg.on = true; write(); start(); }
    else if (running) { if (turboUntil) Promise.resolve(poll()).then(schedule, schedule); else schedule(); }
    cb.change();
  }

  async function enable() {
    if (WEB && !st.app) { cfg.on = true; write(); st.error = ''; start(); cb.change(); return; }
    if (!st.app) return;
    st.error = '';
    try { var r = await st.desktop.permissions.request(['full-access']); st.perm = r['full-access']; }
    catch (e) { st.error = 'Kunne ikke be om tilgang: ' + e.message; }
    if (st.perm === 'granted') { cfg.on = true; write(); start(); checkData(false); }
    else if (!st.error) st.error = 'Live-modus trenger tillatelsen «full access» for å kunne kjøre curl. Den ble ikke gitt.';
    cb.change();
  }
  function disable() { cfg.on = false; write(); stop(); cb.change(); }

  /* ---- Ny patch-data fra aoe2techtree ---- */
  async function checkData(force) {
    if (!((st.app && st.perm === 'granted') || (WEB && !st.app))) { st.dataMsg = 'Automatisk oppdatering krever den installerte appen med live-modus slått på.'; cb.change(); return; }
    st.dataMsg = 'Ser etter ny patch-data …'; cb.change();
    try {
      var c = await getJson('https://api.github.com/repos/SiegeEngineers/aoe2techtree/commits?path=data/data.json&per_page=1', 'aoe2speider-commit.json');
      var top = c && c[0];
      if (!top || !/^[0-9a-f]{40}$/.test(top.sha || '')) throw new Error('uventet svar fra GitHub');
      var date = String(top.commit.committer.date || '').slice(0, 10), msg = String(top.commit.message || '').split('\n')[0].slice(0, 120);
      var cur = window.AoeDataInfo || {};
      if (!force && (top.sha === cur.sha || date <= cur.date)) { st.dataMsg = 'Du har siste data (patch ' + cur.patch + ', ' + cur.date + '). Sjekket kl. ' + clock() + '.'; cb.change(); return; }
      var base = 'https://raw.githubusercontent.com/SiegeEngineers/aoe2techtree/' + top.sha + '/data/';
      var d = JSON.parse(await getText(base + 'data.json', 'aoe2speider-data.json'));
      var s = JSON.parse(await getText(base + 'locales/en/strings.json', 'aoe2speider-strings.json'));
      if (!d.civs || !d.data || !d.data.Unit || Object.keys(d.civs).length < 40) throw new Error('datafilen har et uventet format');
      var mm = /(\d{5,7})/.exec(msg);
      var ov = { sha: top.sha, date: date, patch: mm ? mm[1] : date, msg: msg, data: d, strings: s };
      try { localStorage.setItem(DK, JSON.stringify(ov)); } catch (e) { /* brukes uansett til appen lukkes */ }
      st.dataMsg = 'Ny patch-data lastet: ' + ov.patch + ' (' + date + ').';
      cb.data(ov);
    } catch (e) { st.dataMsg = 'Kunne ikke oppdatere: ' + e.message; }
    cb.change();
  }

  /* ---- Vindu: alltid øverst ---- */
  function same(a, b) { a = a || {}; return Object.keys(b).every(function (k) { return a[k] === b[k]; }) && !!a.alwaysOnTop === !!b.alwaysOnTop; }
  async function applyWindowMode(fromClick) {
    if (!st.app) return;
    try {
      var now = Date.now(); cfg.tries = (cfg.tries || []).filter(function (t) { return now - t < 60000; });
      if (cfg.tries.length >= 3) return;
      if (cfg.mode === 'overlay' && !fromClick && (await st.desktop.permissions.state('overlay')) !== 'granted') { cfg.mode = 'normal'; write(); }
      var cur = await st.desktop.window.getOptions();
      var want = cfg.mode === 'overlay' ? OVER : ((cur.options || {}).alwaysOnTop ? NORMAL : null);
      if (!want || same(cur.options, want)) return;
      cfg.tries.push(now); write();
      await st.desktop.window.setOptions(want);
    } catch (e) {
      if (fromClick) { st.error = 'Kunne ikke endre vinduet: ' + e.message; cfg.mode = 'normal'; write(); cb.change(); }
    }
  }
  function setOverlay(on) { cfg.mode = on ? 'overlay' : 'normal'; cfg.tries = []; write(); return applyWindowMode(true); }

  function drawIcon() {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');
      x.fillStyle = '#1d5cab'; x.beginPath(); x.roundRect(8, 8, 240, 240, 48); x.fill();
      x.fillStyle = '#f4f6f8'; x.beginPath(); x.moveTo(128, 44); x.lineTo(200, 70); x.lineTo(200, 132); x.quadraticCurveTo(200, 190, 128, 216); x.quadraticCurveTo(56, 190, 56, 132); x.lineTo(56, 70); x.closePath(); x.fill();
      x.strokeStyle = '#1d5cab'; x.lineWidth = 16; x.lineCap = 'round';
      x.beginPath(); x.moveTo(96, 96); x.lineTo(160, 168); x.moveTo(160, 96); x.lineTo(96, 168); x.stroke();
      st.desktop.app.dock.setIcon(c.toDataURL('image/png')).catch(function () {});
    } catch (e) { /* ikonet er ikke viktig */ }
  }

  async function install() {
    try {
      var d = st.desktop; if (!d || !d.install) return;
      var r = st.installState === 'installed' && d.install.open ? await d.install.open() : await d.install.request();
      if (r === 'installed') st.installState = 'installed';
      if (r === 'failed' || r === 'unavailable') st.error = 'Installasjonen lot seg ikke starte herfra. Bruk «Install as app» i menyen til siden i Claude-appen.';
    } catch (e) { st.error = 'Installasjon feilet: ' + e.message; }
    cb.change();
  }

  async function init(callbacks) {
    Object.assign(cb, callbacks || {});
    var d = null;
    if (window.claude && typeof window.claude.use === 'function') {
      try { d = await window.claude.use('desktop'); } catch (e) { d = null; }
    }
    st.desktop = d; st.ready = true;
    if (d && d.fs) {
      st.app = true;
      try { st.platform = await d.os.platform(); } catch (e) { st.platform = ''; }
      drawIcon();
      try { st.perm = await d.permissions.state('full-access'); } catch (e) { st.perm = 'unavailable'; }
      applyWindowMode(false);
      if (cfg.on && st.perm === 'granted') { start(); checkData(false); }
    } else if (d && d.install) {
      try { st.installState = await d.install.state(); } catch (e) { st.installState = 'unavailable'; }
    }
    /* Nettversjonen får ny patch-data fra nettstedet selv, så den spør ikke GitHub ved oppstart. */
    if (WEB && !st.app) { if (cfg.on) start(); if (!window.AOE_HOSTED) checkData(false); }
    cb.change();
  }

  window.Live = {
    init: init, state: st, cfg: cfg, enable: enable, disable: disable, searchProfile: searchProfile, setProfile: setProfile,
    poll: poll, checkData: checkData, setOverlay: setOverlay, install: install, pickMatch: pickMatch,
    storedData: function () { return read(DK); }, isOn: function () { return running; }, turbo: turbo, turboLeft: turboLeft
  };
})();
