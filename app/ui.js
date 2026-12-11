/* AoE2 Speider – grensesnitt. Skrevet slik at også nybegynnere skal forstå hva hver del viser. */
(function () {
  'use strict';
  var A = window.AOE, Live = window.Live;
  var LS = 'aoe2speider.v1';
  var APP_VERSION = '1.26', APP_DATE = '11.12.2026';
  var VIEWS = ['kamp', 'folkeslag', 'kontre', 'oppgraderinger', 'rangering', 'live'];
  var DEF_T = ['Franks', 'Mayans', 'Mongols', 'Teutons'], DEF_F = ['Britons', 'Goths', 'Persians', 'Byzantines'];
  var app = document.getElementById('app');
  var model = null, shipped = null;
  var saved = (function () { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } })();
  function four(arr, first, def) { var o = []; for (var i = 0; i < 4; i++) o.push((arr && arr[i]) || (i === 0 && first) || def[i]); return o; }
  function cnt(n) { n = +n; return n >= 1 && n <= 4 ? n : 3; }
  var S = {
    view: 'kamp', team: four(saved.team, saved.me, DEF_T), foes: four(saved.foes, saved.en, DEF_F), nT: cnt(saved.nT), nF: cnt(saved.nF),
    focus: +saved.focus || 0, map: ['open', 'closed', 'water'].indexOf(saved.map) >= 0 ? saved.map : 'open', mapName: saved.mapName || '', fold: {}, scope: 'meg', names: {}, civ: null, unit: 'Knight', vs: 'Pikeman', upCiv: null, upLine: null, q: '', tab: 0, profiles: null, searching: false, liveNote: ''
  };

  var CLASS_NO = { 1: 'Infantry', 2: 'Heavy Warships', 5: 'Elephants', 8: 'Mounted Units', 11: 'Buildings', 13: 'Stone Defense', 14: 'Predator Animals', 15: 'Archers', 16: 'Ships', 17: 'Rams', 18: 'Trees', 19: 'Unique Units', 20: 'Siege Weapons', 21: 'Standard Buildings', 22: 'Walls & Gates', 23: 'Gunpowder Units', 25: 'Monks', 26: 'Castles', 27: 'Spearmen', 28: 'Cavalry Archers', 29: 'Shock Infantry', 30: 'Camels', 32: 'Condottieri', 34: 'Fishing Ships', 35: 'Mamelukes', 36: 'Heroes', 37: 'Heavy Siege', 38: 'Skirmishers', 40: 'Houses' };
  var BLD_ORDER = ['Barracks', 'Archery Range', 'Stable', 'Siege Workshop', 'Castle', 'Monastery'];
  var GRADE_WORD = { S: 'Toppnivå', A: 'Sterk', B: 'Grei', C: 'Svak', D: 'Veldig svak' };
  var LVL = { krit: ['Kritisk', 'bad'], viktig: ['Viktig', 'warn'], tips: ['Tips', 'acc'] };

  /* ---------- Forklaringer som vises når man holder pekeren over «!» ---------- */
  var GL = '<div class="lg"><span class="g gS">S</span><span><b>Toppnivå.</b> Komplett eller nesten komplett linje, og civen har egne bonuser som gjør uniten bedre enn hos andre.</span></div>' +
    '<div class="lg"><span class="g gA">A</span><span><b>Sterk.</b> Komplett: siste trinn og alle viktige upgrades, men ingen eller liten bonus.</span></div>' +
    '<div class="lg"><span class="g gB">B</span><span><b>Grei.</b> Mangler én eller to upgrades, eller siste trinn.</span></div>' +
    '<div class="lg"><span class="g gC">C</span><span><b>Svak.</b> Mangler flere viktige ting. Fungerer tidlig, faller av sent.</span></div>' +
    '<div class="lg"><span class="g gD">D</span><span><b>Veldig svak.</b> Unngå som main army.</span></div>';
  var COSTL = '<div class="lg"><span class="sw cF"></span><span>Rød = Food</span></div><div class="lg"><span class="sw cW"></span><span>Brun = Wood</span></div><div class="lg"><span class="sw cG"></span><span>Gul = Gold</span></div><div class="lg"><span class="sw cS"></span><span>Grå = Stone</span></div>';
  var TIPS = {
    grades: '<b class="t">Hva betyr bokstavene?</b>Bokstaven sier hvor god en unit er <i>for akkurat denne civen</i>, sammenlignet med samme unit hos andre civs.' + GL + 'Den regnes ut fra tre ting: om civen får siste trinn i linja, om det har de viktige upgradene, og om det har egne bonuser for uniten.',
    prio: '<b class="t">Fargene i prioriteringslista</b><div class="lg"><span class="mark bad">Kritisk</span><span>Rød. Gjør dette først. Avgjør ofte kampen.</span></div><div class="lg"><span class="mark warn">Viktig</span><span>Gul. Gjør dette så snart det kritiske er på plass.</span></div><div class="lg"><span class="mark acc">Tips</span><span>Blå. Nyttig å vite, men haster ikke.</span></div>Tallet viser rekkefølgen.',
    map: '<b class="t">Kart</b>Karttypen endrer strategien. På åpent landkart lønner tidlig attack seg. På lukket kart er basene beskyttet, så Fast Castle og boom er normalt. På vannkart avgjør Ships ofte, og dem dekker ikke appen.<br><br>Styrker, svakheter og counter er de samme uansett kart.',
    setup: '<b class="t">Slik velger du</b>Grønn ramme er ditt team, rød ramme er enemies. Trykk 1 til 4 for antall spillere på hver side. Du er alltid øverst på ditt team. Hold pekeren over «i» ved en civ for det viktigste om det.<br><br>«Min opponent» er den du står rett overfor på kartet. Din personlige plan regnes mot den spilleren, mens teamets plan regnes mot alle.',
    rec: '<b class="t">Slik leser du anbefalingen</b><div class="lg"><span class="mark good">Main army</span><span>Uniten du bør lage mest av.</span></div><div class="lg"><span class="mark acc">Støtte</span><span>Billige units du blander inn mot bestemte trusler.</span></div><div class="lg"><span class="mark">Siege</span><span>Siege Weapons som hjelper mot armyen deres.</span></div><div class="lg"><span class="mark bad">Ikke lag</span><span>Normalt bra for din civ, men trader dårlig mot denne enemyen.</span></div>Bokstaven viser hvor god uniten er hos din civ (S er best, D er dårligst).',
    threat: '<b class="t">Enemyens styrker</b>Unitene enemyens civ er best på i gjeldende patch, sterkeste øverst. Det er disse du mest sannsynlig møter.' + GL + 'Appen ser ikke kampen din. Scout alltid for å se hva de faktisk lager.',
    gaps: '<b class="t">Enemyens svakheter</b>Ting som mangler i tech-treet deres, med hva det betyr for deg. Viktigste øverst. Dette er muligheter du kan utnytte.',
    mine: '<b class="t">Dine styrker og svakheter</b>Styrker er unit lines din civ er best på. Svakheter er viktige units eller upgrades du ikke har. Gjelder uansett hvem du møter.' + GL,
    answers: '<b class="t">Hva lager du mot hva?</b>Venstre kolonne er en unit enemyen kan lage. Midten er dine beste svar, beste først. Bokstaven viser hvor god svar-uniten er hos din civ.' + GL,
    upg: '<b class="t">Upgrades</b>Tallet viser rekkefølgen innenfor hver Age. «Kjøpes i» er buildingen du klikker på for å finne den. Rødt kryss og gjennomstreking betyr at din civ ikke har upgraden.<div class="lg"><span class="tag good">unit-upgrade</span><span>Gjør alle unitene i linja til neste trinn.</span></div><div class="lg"><span class="tag acc">Unique Tech</span><span>Finnes bare hos din civ. Kjøpes i Castle.</span></div><b class="t" style="margin-top:8px">Prisfarger</b>' + COSTL,
    watch: '<b class="t">Enemyens mottrekk</b>Når du lager armyen appen anbefaler, er dette de beste svarene enemyen har. Ser du disse unitene, må du blande inn støtte-units eller bytte army.',
    assign: '<b class="t">Hvem tar hva?</b>Hver rad er en unit enemy team sannsynligvis lager. «Best svar» er spilleren på ditt team som har den sterkeste counter-uniten. «Reserve» er nest best.<div class="lg"><span class="mark bad">Svak dekning</span><span>Ingen på teamet har et godt svar. Vær ekstra forsiktig.</span></div>',
    roles: '<b class="t">Anbefalt army per spiller</b>Regnet mot <i>hele</i> enemy team, ikke bare én opponent. «Sterkest på» viser hvilken type army civen er best på. I team games lønner det seg at teamet har både Cavalry og ranged units.',
    matrix: '<b class="t">Slik leser du tabellen</b>Les radvis: raden mot kolonnen.<div class="lg"><span class="g m2">+2</span><span>Mørk grønn: vinner klart.</span></div><div class="lg"><span class="g m1">+1</span><span>Lys grønn: vinner litt.</span></div><div class="lg"><span class="g m0">·</span><span>Grå: jevnt.</span></div><div class="lg"><span class="g m-1">−1</span><span>Gul: taper litt.</span></div><div class="lg"><span class="g m-2">−2</span><span>Rød: taper klart.</span></div>Gjelder når begge bruker like mye ressurser.',
    stats: '<b class="t">Hva betyr tallene?</b><b>HP</b> er hvor mye skade uniten tåler. <b>Attack</b> er skade per treff. <b>Armor</b> trekkes fra enemyens attack: første tall gjelder melee, andre gjelder pierce (arrows). <b>Range</b> er hvor langt den skyter. <b>Speed</b>: 1,0 er omtrent en Villager, 1,35 er en Knight.<br><br><b>Bonus damage</b> er ekstra skade mot bestemte typer. Det er derfor Spearmen slår Cavalry.<b class="t" style="margin-top:8px">Prisfarger</b>' + COSTL,
    duel: '<b class="t">Duellen</b>To units slåss mot hverandre med spillets egen skadeformel. «Ressurs for ressurs» betyr at begge sider bruker like mye Food, Wood og Gold, så den billige uniten får være flere.<br><br>Upgrades, bonuser, range og mikro er ikke med.',
    strat: '<b class="t">Slik leser du strategien</b>Tre faser: early game (Dark og Feudal Age), mid game (Castle Age) og late game (Imperial Age). Hver fase har én anbefalt plan med tidspunkt, ressurser og steg.<div class="lg"><span class="mark bad">Attack</span><span>Du skal gjøre skade hos enemyen.</span></div><div class="lg"><span class="mark acc">Økonomi</span><span>Du bygger opp Villagers og buildings før du slåss.</span></div><div class="lg"><span class="mark">Defence</span><span>Du svarer på det enemyen gjør.</span></div>Ressursene står i prioritert rekkefølge, 1 er viktigst.' + COSTL + 'Den røde boksen er en <i>gjetning</i> på hva enemyen gjør, basert på civen. Scout for å se om den stemmer. Bondetall og minutter er vanlige tommelfingerregler.',
    overview: '<b class="t">Oversikten</b>Grønn ramme er ditt team, rød er enemies.<br><br><b>Team Bonus</b> er en fordel civen gir til <i>alle</i> på teamet sitt, også seg selv. Les Team Bonuses til enemies: de sier ofte hva teamet deres satser på.<br><br><b>Best på</b> er de to sterkeste unitene med karakter.' + GL,
    combo: '<b class="t">Team-combos</b>En combo er noe to eller flere civs får til sammen, eller noe én civ får tidligere enn alle andre.<br><br>Grønn boks: combos teamet ditt kan bruke. Rød boks: combos enemies har, med hvordan dere forsvarer dere.<div class="lg"><span class="mark bad">Kritisk</span><span>Kan avgjøre kampen tidlig.</span></div><div class="lg"><span class="mark warn">Viktig</span><span>Tydelig fordel.</span></div><div class="lg"><span class="mark acc">Tips</span><span>Liten fordel, greit å vite.</span></div>Combos finnes automatisk fra bonuser og tech-trær i gjeldende patch.',
    civcard: '<b class="t">Kortene</b>Hvert kort viser de tre unitene civen er best på, med karakter og kort begrunnelse.' + GL + 'Klikk på et kort for full forklaring.',
    rank: '<b class="t">Tier list</b>Sortert etter vinnerprosent, justert for antall kamper. Trykk på en civ for styrker, svakheter og counter.<div class="lg"><span class="g gS">S</span><span>Blant de klart beste akkurat nå.</span></div><div class="lg"><span class="g gA">A</span><span>Bedre enn de fleste.</span></div><div class="lg"><span class="g gB">B</span><span>Midt på treet, rundt 50 %.</span></div><div class="lg"><span class="g gC">C</span><span>Svakere enn de fleste.</span></div><div class="lg"><span class="g gD">D</span><span>Blant de klart svakeste akkurat nå.</span></div>Tier sammenligner civene med hverandre, og krever at forskjellen er merkbar (minst 1,5 prosentpoeng for S og D).Grønn kant: civ på ditt team. Rød kant: enemy.',
    quick: '<b class="t">Hurtigoversikt</b>Det viktigste for akkurat dette gamet, kort nok til å lese midt i kampen. Trykk på en unit for counter og stats. Detaljene står lenger ned på siden.',
    lines: '<b class="t">Unit lines</b>En unit line er én unit med upgradene sine, for eksempel Knight → Cavalier → Paladin. Karakteren gjelder det siste trinnet civen kan nå.' + GL
  };

  /* ---------- Hjelpere ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function persist() { try { localStorage.setItem(LS, JSON.stringify({ team: S.team, foes: S.foes, nT: S.nT, nF: S.nF, focus: S.focus, map: S.map, mapName: S.mapName || '' })); } catch (e) { /* valg huskes ikke uten lagring */ } }
  function fmtDate(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : (d || ''); }
  function civTip(key) { return '<button type="button" class="tip" data-civtip="' + esc(key) + '" aria-label="Kort om civen">i</button>'; }
  function tip(id) { return '<button type="button" class="tip" data-tip="' + id + '" aria-label="Forklaring">!</button>'; }
  function g(l) { return '<span class="g g' + l.grade + '" title="' + GRADE_WORD[l.grade] + '">' + l.grade + '</span>'; }
  function gw(l) { return '<span class="gw g' + l.grade + '"><b>' + l.grade + '</b>' + GRADE_WORD[l.grade] + '</span>'; }
  function ub(name) { return '<button class="unit" data-unit="' + esc(name) + '" title="Se stats og counter for ' + esc(name) + '">' + esc(name) + '</button>'; }
  function cost(c) {
    if (!c) return '';
    var o = [['Food', 'F', 'Food'], ['Wood', 'W', 'Wood'], ['Gold', 'G', 'Gold'], ['Stone', 'S', 'Stone']].filter(function (k) { return c[k[0]]; })
      .map(function (k) { return '<i class="c' + k[1] + '" title="' + k[2] + '"></i>' + c[k[0]]; }).join('');
    return o ? '<span class="cost">' + o + '</span>' : '<span class="cost">gratis</span>';
  }
  /* Pris med både fargeprikk og ord, for bobler og forklaringer. */
  function costW(c) {
    if (!c) return '';
    var o = [['Food', 'F', 'Food'], ['Wood', 'W', 'Wood'], ['Gold', 'G', 'Gold'], ['Stone', 'S', 'Stone']].filter(function (k) { return c[k[0]]; })
      .map(function (k) { return '<span style="white-space:nowrap"><i class="c' + k[1] + '" style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px"></i>' + c[k[0]] + ' ' + k[2] + '</span>'; }).join(' + ');
    return o || 'gratis';
  }
  function age(a) { return A.AGE[a] || ''; }
  function civOpts(sel) { return model.list.map(function (c) { return '<option value="' + esc(c.key) + '"' + (c.key === sel ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join(''); }
  function intro(title, text) { return '<section class="intro"><h1>' + title + '</h1><p>' + text + '</p></section>'; }
  function card(cls, title, sub, body, tipId) { return '<section class="card ' + cls + '"><h2>' + title + (tipId ? tip(tipId) : '') + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + body + '</section>'; }
  /* Kort som kan slås sammen. Appen husker hvilke som er åpne. */
  function fold(id, defOpen, cls, title, sub, body, tipId) {
    var open = S.fold[id] !== undefined ? S.fold[id] : defOpen;
    return '<details class="card fold ' + cls + '" data-fold="' + id + '"' + (open ? ' open' : '') + '><summary><h2>' + title + (tipId ? tip(tipId) : '') + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</summary>' + body + '</details>';
  }
  function foldCards(prefix, openCount) { var k = 0; return function (cls, title, sub, body, tipId) { k++; return fold(prefix + k, k <= openCount, cls, title, sub, body, tipId); }; }
  function legend() {
    return '<div class="chips" style="align-items:center"><span class="small muted">Karakterer:</span>' + ['S', 'A', 'B', 'C', 'D'].map(function (k) { return '<span class="gw g' + k + '"><b>' + k + '</b>' + GRADE_WORD[k] + '</span>'; }).join('') + tip('grades') + '</div>';
  }
  function lineMeta(civ, l) {
    var out = '<span class="tag">' + esc(A.ROLE_NAME[l.role] || '') + '</span> ';
    var a = civ.unitAge(l.chain[0]);
    if (a) out += '<span class="tag">fra ' + esc(age(a)) + '</span> ';
    if (l.unique) out += '<span class="tag acc">Unique Unit</span> ';
    else if (l.regional) out += '<span class="tag">Regional Unit</span> ';
    return out;
  }
  /* Kort begrunnelse for karakteren, på norsk. */
  function shortWhy(l) {
    var p = [];
    if (l.fullTop) p.push('får ikke ' + l.fullTop);
    if (l.missing.length) p.push('mangler ' + l.missing.length + (l.missing.length === 1 ? ' upgrade' : ' upgrades'));
    if (!l.fullTop && !l.missing.length) p.push(l.unique ? 'Unique Unit, alle upgrades' : 'komplett');
    if (l.bonus.length) p.push(l.bonus.length + (l.bonus.length === 1 ? ' bonus' : ' bonuser'));
    else if (!l.fullTop && !l.missing.length) p.push('ingen bonus');
    return p.join(', ');
  }
  /* Full begrunnelse: hvorfor akkurat denne karakteren. */
  function whyGrade(civ, l, maxBonus) {
    var h = '<ul class="clean small" style="margin-top:4px">';
    if (l.unique) h += '<li>Unique Unit som bare ' + esc(civ.name) + ' kan lage.</li>';
    if (l.fullTop) h += '<li><span class="tag bad">minus</span> Stopper på ' + esc(l.top.name) + '. Får ikke siste trinn (' + esc(l.fullTop) + ').</li>';
    else if (!l.unique && l.chain.length > 1) h += '<li><span class="tag good">pluss</span> Når siste trinn i linja (' + esc(l.top.name) + ').</li>';
    if (l.missing.length) h += '<li><span class="tag bad">minus</span> Mangler ' + (l.missing.length === 1 ? 'upgraden ' : 'upgradene ') + esc(l.missing.join(', ')) + '.</li>';
    else h += '<li><span class="tag good">pluss</span> Har alle viktige upgrades.</li>';
    if (l.bonus.length) l.bonus.slice(0, maxBonus || 3).forEach(function (b) { h += '<li><span class="tag acc">bonus</span> <span class="en">' + esc(b) + '</span></li>'; });
    else h += '<li class="muted">Ingen egne bonuser for denne uniten.</li>';
    return h + '</ul>';
  }
  function prioHtml(items) {
    return '<ol class="prio">' + items.map(function (it, i) {
      var L = LVL[it.lvl];
      return '<li class="p-' + it.lvl + '"><span class="pn">' + (i + 1) + '</span><div><span class="mark ' + L[1] + '">' + L[0] + '</span><div class="ph">' + it.head + '</div><div class="pt">' + it.text + '</div></div></li>';
    }).join('') + '</ol>';
  }
  function plain(arr) { return arr.map(function (x) { return esc((x.line || x).top.name); }).join(' + '); }
  function bestAnswer(civ, role) {
    var b = null;
    civ.lines.forEach(function (l) { var m = A.M(l.role, role); if (m > 0 && A.ROLES.indexOf(l.role) >= 0 && (!b || m * l.score > b.v)) b = { v: m * l.score, l: l }; });
    return b ? b.l : null;
  }
  function meCiv() { return model.civs[S.team[0]]; }
  function enCiv() { return model.civs[S.foes[Math.min(S.focus, S.nF - 1)]]; }
  function teamCivs() { return S.team.slice(0, S.nT).map(function (k) { return model.civs[k]; }); }
  function foeCivs() { return S.foes.slice(0, S.nF).map(function (k) { return model.civs[k]; }); }

  /* Boble med det viktigste om en civ (vises ved peker over kort eller «i»). */
  function civBubble(c) {
    var st = A.strategy(model, c, null, { map: S.map }), t0 = c.threats[0];
    var roles = t0 ? A.ROLES.map(function (r) { return { r: r, m: A.M(r, t0.line.role) }; }).filter(function (x) { return x.m > 0; }).sort(function (a, b) { return b.m - a.m || (A.TRASH[b.r] ? 1 : 0) - (A.TRASH[a.r] ? 1 : 0); }).slice(0, 2) : [];
    var bon = [];
    c.threats.forEach(function (t) { t.line.bonus.forEach(function (b) { if (bon.indexOf(b) < 0 && bon.length < 2 && !/^Team Bonus/.test(b)) bon.push(b); }); });
    if (!bon.length) bon = c.bonuses.slice(0, 2);
    return '<div class="hd">' + emblem(c, 28) + esc(c.name) + ' <span class="tag">' + esc(c.kind) + '</span></div>' +
      '<div class="k">Best på</div>' + c.threats.slice(0, 3).map(function (t) { return '<div class="lg">' + g(t.line) + '<span><b>' + esc(t.line.top.name) + '</b> <span class="muted">' + esc(shortWhy(t.line)) + '</span></span></div>'; }).join('') +
      '<div class="k">Svakheter</div>' + (c.gaps.length ? '<ul>' + c.gaps.slice(0, 3).map(function (x) { return '<li>' + esc(x.text) + '</li>'; }).join('') + '</ul>' : '<span class="muted">Ingen tydelige.</span>') +
      '<div class="k">Typisk plan</div>' + esc(st.early.plan.short) + ' → ' + esc(st.mid.plan.name) + ' → ' + esc(st.late.plan.name) +
      (roles.length ? '<div class="k">Slå dem med</div>Mot ' + esc(t0.line.top.name) + ': ' + roles.map(function (x) { return esc(A.ROLE_NAME[x.r]) + ' (' + esc(A.ROLE_EX[x.r] || '') + ')'; }).join(' eller ') : '') +
      (bon.length ? '<div class="k">Viktigste bonuser, slik de står i spillet</div><ul class="en">' + bon.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' : '');
  }

  /* Egne våpenskjold for hver civ. Tegnet for appen: farger og mønster regnes ut fra navnet, symbolet fra typen civ.
     Spillets egne emblemer er Microsofts og brukes ikke. */
  var GLYPH = {
    Infantry: '<path d="M12 14L28 30M28 14L12 30M10.5 19.5L15.5 14.5M29.5 19.5L24.5 14.5"/>',
    Cavalry: '<path d="M13 31V20a7 7 0 0 1 14 0V31"/><path d="M11 31h4M25 31h4"/>',
    Archer: '<path d="M14 12Q29 22 14 32M14 12V32M9 22H30M30 22l-4-3M30 22l-4 3"/>',
    'Cavalry Archer': '<path d="M13 32V22a7 7 0 0 1 14 0V32"/><path d="M8 15H31M31 15l-4-3M31 15l-4 3"/>',
    Gunpowder: '<circle cx="20" cy="22" r="4.2" fill="currentColor"/><path d="M20 11v4M20 29v4M9 22h4M27 22h4M12.2 14.2l2.8 2.8M25 27l2.8 2.8M27.8 14.2L25 17M15 27l-2.8 2.8"/>',
    Defensive: '<path d="M13 32V15H16V18.5H18.5V15H21.5V18.5H24V15H27V32Z"/>',
    Naval: '<circle cx="20" cy="12" r="2.2"/><path d="M20 14.2V32M14.5 19H25.5M11.5 25Q12.5 32 20 32Q27.5 32 28.5 25"/>',
    Siege: '<path d="M12 32L20 20L28 32M20 20L30 12M20 20L14 25"/><circle cx="30" cy="12" r="1.8" fill="currentColor"/>',
    Elephant: '<path d="M14 13Q9 26 18 32M26 13Q31 26 22 32"/>',
    Camel: '<path d="M9 31Q12 13 18 22Q20 26 22 22Q28 13 31 31"/>',
    Monk: '<path d="M20 11Q28 21 24.5 28Q20 34 15.5 28Q12 21 20 11Z"/>',
    other: '<path d="M20 12L29 22L20 32L11 22Z"/>'
  };
  function emblem(c, size) {
    var hsh = 0, k = c.key, i;
    for (i = 0; i < k.length; i++) hsh = (hsh * 31 + k.charCodeAt(i)) >>> 0;
    var h1 = hsh % 360, h2 = (h1 + 120 + (hsh >>> 9) % 120) % 360, pat = (hsh >>> 5) % 3;
    var a = 'hsl(' + h1 + ',58%,36%)', b = 'hsl(' + h2 + ',52%,27%)';
    var kind = (c.kind || '').split(' and ')[0].replace('Foot ', '');
    var gl = GLYPH[kind] || GLYPH.other;
    var second = pat === 0 ? '<path d="M20 3H36V24C36 34 28 41 20 44Z" fill="' + b + '"/>' : pat === 1 ? '<path d="M4 3H36V13H4Z" fill="' + b + '"/>' : '<path d="M4 26H36C35 35 28 41 20 44C12 41 5 35 4 26Z" fill="' + b + '"/>';
    return '<svg class="emb" width="' + size + '" height="' + Math.round(size * 1.15) + '" viewBox="0 0 40 46" aria-hidden="true"><path d="M4 3H36V24C36 34 28 41 20 44C12 41 4 34 4 24Z" fill="' + a + '"/>' + second +
      '<path d="M4 3H36V24C36 34 28 41 20 44C12 41 4 34 4 24Z" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="2"/><g fill="none" stroke="#f6f7f9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" color="#f6f7f9">' + gl + '</g></svg>';
  }

  /* ================= INFO OM ENHETER, OPPGRADERINGER OG BYGNINGER ================= */
  var ROLE_DESC = {
    inf: 'Melee-units til fots. Billige i Gold og gode mot buildings og billige units, men trege.',
    spear: 'Billige Spearmen som ikke koster Gold. Laget for å stoppe Cavalry.',
    pike: 'Infantry med bonus mot Cavalry, som også tåler vanlig melee.',
    shock: 'Raskt Infantry med høy pierce armor som løper inn på ranged units og Siege Weapons.',
    rinf: 'Infantry som kaster våpen. Gjør melee damage på avstand.',
    archer: 'Ranged units til fots. Mye skade på avstand, men tåler lite.',
    skirm: 'Billige ranged units som ikke koster Gold. Laget for å slå andre ranged units.',
    gun: 'Ranged units med høy skade per skudd, særlig mot Infantry. Trege og upresise.',
    ca: 'Mounted ranged units. Raske og vanskelige å fange, men dyre.',
    lc: 'Billig, raskt Cavalry som ikke koster Gold. Brukes til scouting og raid.',
    hc: 'Raskt og sterkt melee Cavalry. Dyrt i Gold.',
    camel: 'Cavalry med bonus damage mot andre Mounted Units.',
    ele: 'Enormt sterke, men trege og dyre melee-units.',
    elea: 'Ranged units på Elephant. Tåler svært mye, men er trege og dyre.',
    ram: 'Siege Weapons mot buildings. Har svært god armor mot arrows, men dør mot melee.',
    mango: 'Siege Weapons med blast damage mot tette grupper.',
    scorp: 'Siege Weapons som skyter gjennom flere units på rekke.',
    bbc: 'Gunpowder-Siege med lang range mot buildings og andre Siege Weapons.',
    monk: 'Converter fiendens units, helbreder dine egne og henter Relics.',
    treb: 'Siege Weapons med svært lang range mot buildings. Må pakkes ut før det skyter.',
    special: 'Special unit.'
  };
  var BLD_NO = {
    'Barracks': 'Her lager du Infantry: Militia-line, Spearman-line og Eagle-units.',
    'Archery Range': 'Her lager du Archers, Skirmishers, Cavalry Archers og Hand Cannoneers.',
    'Stable': 'Her lager du Scout Cavalry, Knights, Camels og Battle Elephants.',
    'Siege Workshop': 'Her lager du Rams, Mangonels, Scorpions og Bombard Cannons.',
    'Blacksmith': 'Her kjøper du attack og armor til unitene dine.',
    'University': 'Her kjøper du Ballistics, Chemistry, Siege Engineers og upgrades til buildings.',
    'Monastery': 'Her lager du Monks og kjøper Monk-upgrades.',
    'Castle': 'Sterk defensive building. Her lager du Unique Unit og Trebuchet, og kjøper Unique Techs.',
    'Town Center': 'Her lager du Villagers og går til neste Age.',
    'Market': 'Her kjøper og selger du ressurser, og lager Trade Carts til handel med teammates.',
    'Dock': 'Her lager du Fishing Ships og Warships.',
    'Farm': 'Villagers høster Food her. Varer lenge, men må bygges på nytt når den er tom.',
    'House': 'Gir plass til 5 flere units (population).',
    'Mill': 'Villagers leverer Food her. Bygg den ved Forage Bushes og Farms.',
    'Lumber Camp': 'Villagers leverer Wood her. Bygg den inntil skogen.',
    'Mining Camp': 'Villagers leverer Gold og Stone her. Bygg den inntil gruvene.',
    'Palisade Wall': 'Billig Wall av tre. Stopper tidlige attack fra Scout Cavalry og Militia.',
    'Stone Wall': 'Sterk Wall av stein. Må rives med Siege Weapons eller mye melee.',
    'Watch Tower': 'Tower som skyter arrows. Beskytter Villagers ved ressursene.'
  };
  var RES_NO = {
    'Food': 'Samles fra Sheep, Boar, Deer, Forage Bushes, fisk og Farms. Leveres i Town Center eller Mill. Trengs til Villagers, de fleste units og for å gå opp i Age.',
    'Wood': 'Hogges fra trær og leveres i Lumber Camp. Trengs til buildings, Farms, Archers og Siege Weapons.',
    'Gold': 'Graves fra Gold Mines og leveres i Mining Camp. I late game kommer Gold fra Relics og Trade Carts. Trengs til de sterkeste unitene og de fleste upgrades.',
    'Stone': 'Graves fra Stone Mines og leveres i Mining Camp. Trengs til Castles, Town Centers, Towers og Stone Walls.'
  };
  var TECH_MORE = {
    'Loom': 'Villagers får mer HP og armor. Kjøp tidlig hvis du blir angrepet.', 'Wheelbarrow': 'Villagers går raskere og bærer mer.', 'Hand Cart': 'Villagers går enda raskere og bærer mye mer.',
    'Town Watch': 'Buildingene dine ser lenger.', 'Town Patrol': 'Buildingene dine ser enda lenger.',
    'Double-Bit Axe': 'Villagers på Wood jobber raskere. Første økonomi-upgrade du bør kjøpe.', 'Bow Saw': 'Villagers på Wood jobber raskere.', 'Two-Man Saw': 'Villagers på Wood jobber raskere.',
    'Horse Collar': 'Farms gir mer Food før de må bygges på nytt.', 'Heavy Plow': 'Farms gir mer Food.', 'Crop Rotation': 'Farms gir enda mer Food.',
    'Gold Mining': 'Villagers på Gold jobber raskere.', 'Gold Shaft Mining': 'Villagers på Gold jobber raskere.', 'Stone Mining': 'Villagers på Stone jobber raskere.', 'Stone Shaft Mining': 'Villagers på Stone jobber raskere.',
    'Masonry': 'Buildings får mer HP og armor.', 'Architecture': 'Buildings får enda mer HP og armor.', 'Fortified Wall': 'Stone Walls og porter tåler mye mer.',
    'Guard Tower': 'Towers dine blir sterkere.', 'Keep': 'Towers dine blir enda sterkere.', 'Bombard Tower': 'Låser opp Bombard Towers. Krever Chemistry.',
    'Heated Shot': 'Towers gjør mye mer skade på Ships.', 'Murder Holes': 'Towers og Castles kan skyte på units som står helt inntil.', 'Arrowslits': 'Towers gjør mer skade.',
    'Treadmill Crane': 'Villagers bygger raskere.', 'Hoardings': 'Castles får mer HP.', 'Sappers': 'Villagers gjør mye mer skade på buildings.', 'Spies/Treason': 'Viser hva enemyen ser, eller hvor kongen er.',
    'Herbal Medicine': 'Units inne i buildings helbredes raskere.', 'Caravan': 'Trade Carts og Trade Cogs går raskere, så handel gir mer Gold.', 'Coinage': 'Lavere avgift når du sender ressurser til teammates.',
    'Banking': 'Ingen avgift når du sender ressurser til teammates.', 'Guilds': 'Lavere avgift når du kjøper og selger på markedet.'
  };
  var ALIAS = { 'Rams': 'Battering Ram', 'Ram': 'Battering Ram', 'Camels': 'Camel Rider', 'Towers': 'Watch Tower', 'Tower': 'Watch Tower', 'Pikemen': 'Pikeman', 'Crossbowmen': 'Crossbowman', 'Long Swordsmen': 'Long Swordsman', 'Two-Handed Swordsmen': 'Two-Handed Swordsman', 'Spearmen': 'Spearman', 'Men-at-Arms': 'Man-at-Arms', 'Scouts': 'Scout Cavalry', 'Eagles': 'Eagle Warrior' };
  var IDX = null, IDX_RE = null;
  function buildIndex() {
    IDX = {};
    model.unitList.forEach(function (x) { IDX[x.name] = { k: 'u', n: x.name }; });
    Object.keys(model.techByName).forEach(function (n) { if (/ Age$/.test(n) || IDX[n]) return; IDX[n] = { k: 't', n: n }; });
    Object.keys(BLD_NO).forEach(function (n) { if (!IDX[n]) IDX[n] = { k: 'b', n: n }; });
    Object.keys(RES_NO).forEach(function (n) { if (!IDX[n]) IDX[n] = { k: 'r', n: n }; });
    Object.keys(ALIAS).forEach(function (a) { if (IDX[ALIAS[a]]) IDX[a] = IDX[ALIAS[a]]; });
    var names = Object.keys(IDX).filter(function (n) { return n.length >= 4; }).sort(function (a, b) { return b.length - a.length; }).map(function (n) { return n.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); });
    IDX_RE = new RegExp('(?<![A-Za-zÆØÅæøå])(' + names.join('|') + ')(s)?(?![A-Za-zæøå])(?! Age)', 'g');
  }
  function refOf(text) { if (!IDX_RE) return null; IDX_RE.lastIndex = 0; var m = IDX_RE.exec(text); return m ? IDX[m[1]] : null; }
  function bldLabel(n) { return n || 'ukjent building'; }
  function techWhat(n) {
    if (A.TECH_WHY[n]) return { no: A.TECH_WHY[n] };
    if (TECH_MORE[n]) return { no: TECH_MORE[n] };
    var found = null;
    model.list.some(function (c) { return c.uniqueTechs.some(function (t) { if (t.name === n || A.norm(t.name).slice(0, 7) === A.norm(n).slice(0, 7)) { found = { en: t.text, civ: c.name }; return true; } return false; }); });
    return found || {};
  }
  /* Én linje: hvor man får tak i det, og hva det koster. */
  function whereText(it) {
    if (!it) return '';
    if (it.k === 't') { var t = model.techByName[it.n]; return it.n + ' kjøpes i ' + bldLabel(t.bld) + ' fra ' + age(t.age) + ' og koster ' + A.costText(t.cost) + '.'; }
    if (it.k === 'r') return '';
    if (it.k === 'b') return it.n + ' kan bygges fra ' + age(model.bldAge(it.n)) + ' og koster ' + A.costText(model.bldCost(it.n)) + '.';
    var x = findUnit(it.n); if (!x) return '';
    if (x.isUpg && x.parent != null && model.units[x.parent]) return it.n + ' er en upgrade av ' + model.units[x.parent].name + '. Den kjøpes i ' + bldLabel(x.bldName) + ' fra ' + age(x.age) + ' og koster ' + A.costText(x.upgCost) + '. Hver unit koster ' + A.costText(x.cost) + '.';
    return it.n + ' lages i ' + bldLabel(x.bldName) + ' fra ' + age(x.age) + ' og koster ' + A.costText(x.cost) + ' per unit.';
  }
  function whereHtml(text) {
    var it = refOf(text); if (!it) return '';
    var w = it.k === 't' ? techWhat(it.n) : null;
    return '<div class="s"><b class="lab">Hva og hvor</b> ' + (w && w.no ? esc(w.no) + ' ' : '') + esc(whereText(it)) + '</div>';
  }
  function haveLine(has) { var me = meCiv(); return '<div class="k">Har du den?</div>' + (has(me) ? '<span class="mark good">Ja</span> ' + esc(me.name) + ' har den.' : '<span class="mark bad">Nei</span> ' + esc(me.name) + ' har den ikke.'); }
  function techBubble(n) {
    var t = model.techByName[n]; if (!t) return '';
    var w = techWhat(n), cnt = model.list.filter(function (c) { return c.hasTech(n); }).length;
    return '<div class="hd">' + esc(n) + ' <span class="tag">' + (t.type === 'UniqueTech' ? 'Unique Tech' : 'upgrade') + '</span></div>' +
      '<div class="k">Hva den gjør</div>' + (w.no ? esc(w.no) : w.en ? '<span class="en">' + esc(w.en) + '</span>' + (w.civ ? ' <span class="muted">(' + esc(w.civ) + ')</span>' : '') : '<span class="muted">Ingen kort forklaring lagt inn.</span>') +
      '<div class="k">Hvor du kjøper den</div>' + esc(bldLabel(t.bld)) + ', fra ' + esc(age(t.age)) + '.' + (model.bldAge(t.bld) ? ' Buildingen kan bygges fra ' + esc(age(model.bldAge(t.bld))) + '.' : '') +
      '<div class="k">Pris</div>' + costW(t.cost) + (t.time ? ' <span class="muted">· ' + t.time + ' sekunder å forske</span>' : '') +
      '<div class="k">Hvem har den?</div>' + cnt + ' av ' + model.list.length + ' civs.' + haveLine(function (c) { return c.hasTech(n); });
  }
  function bldBubble(n) {
    return '<div class="hd">' + esc(n) + ' <span class="tag">building</span></div><div class="k">Hva den er</div>' + esc(BLD_NO[n] || '') +
      '<div class="k">Når og pris</div>Kan bygges fra ' + esc(age(model.bldAge(n)) || '?') + '. ' + costW(model.bldCost(n));
  }
  function unitBubble(n) {
    var x = findUnit(n); if (!x) return '';
    var isRole = A.ROLES.indexOf(x.role) >= 0;
    var rel = isRole ? A.ROLES.map(function (r) { return { r: r, m: A.M(x.role, r), b: A.M(r, x.role) }; }) : [];
    var good = rel.filter(function (q) { return q.m > 0; }).sort(function (a, b) { return b.m - a.m; }).slice(0, 3);
    var bad = rel.filter(function (q) { return q.b > 0; }).sort(function (a, b) { return b.b - a.b; }).slice(0, 3);
    var bonus = x.attacks.filter(function (a) { return a.Class !== 3 && a.Class !== 4 && a.Class !== 31 && a.Amount > 0 && CLASS_NO[a.Class]; }).slice(0, 4);
    var par = x.isUpg && x.parent != null ? model.units[x.parent] : null;
    function rl(q) { return esc(A.ROLE_NAME[q.r]) + ' <span class="muted">(' + esc(A.ROLE_EX[q.r] || '') + ')</span>'; }
    return '<div class="hd">' + esc(n) + ' <span class="tag acc">' + esc(A.ROLE_NAME[x.role] || '') + '</span></div>' +
      '<div class="k">Hva den er</div>' + esc(ROLE_DESC[x.role] || '') +
      '<div class="k">Hvor du får den</div>' + (par ? 'Upgrade av ' + esc(par.name) + '. Kjøpes i ' + esc(bldLabel(x.bldName)) + ' fra ' + esc(age(x.age)) + ' for ' + costW(x.upgCost) + '. Alle ' + esc(par.name) + ' blir da ' + esc(n) + '.'
        : 'Lages i ' + esc(bldLabel(x.bldName)) + ', fra ' + esc(age(x.age) || '?') + '.') +
      '<div class="k">Pris per unit</div>' + costW(x.cost) + (x.train ? ' <span class="muted">· ' + x.train + ' sekunder å lage</span>' : '') +
      '<div class="k">Stats uten upgrades</div><div class="st"><span>HP<b>' + x.hp + '</b></span><span>Attack<b>' + x.atk + '</b></span><span>Armor<b>' + x.ma + ' / ' + x.pa + '</b></span><span>Range<b>' + (x.range || 'melee') + '</b></span><span>Speed<b>' + x.speed + '</b></span><span>Reload (sek)<b>' + (x.reload || '–') + '</b></span></div>' +
      (bonus.length ? '<div class="k">Bonus damage</div>' + bonus.map(function (a) { return '+' + a.Amount + ' mot ' + esc(CLASS_NO[a.Class]); }).join(', ') : '') +
      (good.length ? '<div class="k">Effektiv mot</div>' + good.map(rl).join(', ') : '') +
      (bad.length ? '<div class="k">Dårlig mot</div>' + bad.map(rl).join(', ') : '') +
      '<div class="k">Hvem har den?</div>' + (x.civs.length > 6 ? x.civs.length + ' av ' + model.list.length + ' civs.' : esc(x.civs.join(', ') || 'Ingen') + '.') + haveLine(function (c) { return c.units.some(function (o) { return o.name === n; }); }) +
      '<div class="small muted" style="margin-top:8px">Klikk for full side med duell og counter-tabell.</div>';
  }
  /* Gjør alle navn på units, upgrades og buildings i teksten om til ord man kan holde pekeren over. */
  var SKIP_TAG = { SUMMARY: 1, BUTTON: 1, SELECT: 1, OPTION: 1, A: 1, INPUT: 1, TEXTAREA: 1, CODE: 1, PRE: 1, H1: 1, TH: 1 };
  var SKIP_CLS = /(^| )(tip|unit|ti|mark|tag|gw|g|lbl|k|lab|sidet|ph0|pn|n|cost|stat|cnt)( |$)/;
  function linkify(root) {
    if (!IDX_RE) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      if (n.nodeValue.length < 4) return NodeFilter.FILTER_REJECT;
      for (var e = n.parentNode; e && e !== root; e = e.parentNode) { if (SKIP_TAG[e.tagName] || SKIP_CLS.test(typeof e.className === 'string' ? e.className : '')) return NodeFilter.FILTER_REJECT; }
      return NodeFilter.FILTER_ACCEPT;
    } });
    var nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(function (n) {
      var t = n.nodeValue, m, last = 0, frag = null;
      IDX_RE.lastIndex = 0;
      while ((m = IDX_RE.exec(t))) {
        var it = IDX[m[1]]; if (!it) continue;
        frag = frag || document.createDocumentFragment();
        if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
        var s = document.createElement('span'); s.className = 'ti'; s.textContent = m[0];
        if (it.k === 'u') s.dataset.unit = it.n; else if (it.k === 't') s.dataset.tech = it.n; else if (it.k === 'r') s.dataset.res = it.n; else s.dataset.bld = it.n;
        frag.appendChild(s); last = m.index + m[0].length;
      }
      if (frag) { if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last))); n.parentNode.replaceChild(frag, n); }
    });
  }

  /* ================= STRATEGI ================= */
  function phaseHtml(n, label, ages, x, en) {
    var p = x.plan, sc = /Attack|Avgjørelse/.test(p.stance) ? 'bad' : /Økonomi/.test(p.stance) ? 'acc' : '';
    var h = '<div class="phase"><div class="ph0"><span class="n">' + n + '</span>' + label + ' <span style="font-weight:500;letter-spacing:0;text-transform:none">' + ages + '</span></div>' +
      '<h3>' + esc(p.name) + '</h3><div><span class="mark ' + sc + '">' + esc(p.stance) + '</span></div><p>' + esc(p.what) + '</p>' +
      (x.why.length ? '<div class="k">Hvorfor denne planen</div><ul>' + x.why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="k">Når</div><p>' + esc(p.when) + '</p>' +
      '<div class="k">Ressurser, viktigst først</div><ul class="eco">' + p.eco.map(function (e, i) { return '<li><span class="rk">' + (i + 1) + '</span><span class="rs c' + e[0] + '"></span><span>' + esc(e[1]) + '</span></li>'; }).join('') + '</ul>' +
      '<div class="k">Slik gjør du</div><ol>' + p.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      (x.alt && !(S.map === 'closed' && x.alt.stance === 'Attack') ? '<p class="small muted">Alternativ: ' + esc(x.alt.name) + '.</p>' : '');
    if (x.foe && en) h += '<div class="foebox"><b>Forvent fra ' + esc(en.name) + ': ' + esc(x.foe.name) + '</b><ul>' + (x.foe.tips || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    return h + '</div>';
  }
  function stratHtml(me, en) {
    var s = A.strategy(model, me, en, en ? { map: S.map } : null), h = '';
    if (en && S.map === 'water') h += '<div class="stance warn"><span class="mark warn">Vannkart</span><span class="big">Docks og Warships avgjør ofte</span><p>Appen dekker ikke Ships. Bruk rådene under for landkampen, og prioriter Dock og Fishing Ships tidlig.</p></div>';
    else if (en && S.map === 'closed') h += '<p class="note" style="margin:0 0 10px">Tilpasset lukket kart: Fast Castle og boom prioriteres.</p>';
    if (s.stance) h += '<div class="stance ' + s.stance.cls + '"><span class="mark ' + (s.stance.cls || 'acc') + '">Hovedlinje</span><span class="big">' + esc(s.stance.label) + '</span><p>' + esc(s.stance.why) + '</p></div>';
    h += '<div class="phases">' + phaseHtml(1, 'Early game', 'Dark og Feudal Age', s.early, en) + phaseHtml(2, 'Mid game', 'Castle Age', s.mid, en) + phaseHtml(3, 'Late game', 'Imperial Age', s.late, en) + '</div>';
    if (s.forward) h += '<div class="fwd"><h3><span class="mark warn">' + (s.forward.strong ? 'Sterkt trekk for ' + esc(me.name) : 'Aggressivt alternativ') + '</span>Castle ved basen deres</h3><p>' + esc(s.forward.text) + '</p><p class="en small">' + esc(s.forward.why) + '</p><ol>' + s.forward.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>';
    return h + '<p class="note" style="margin:12px 0 0">Bondetall og minutter er vanlige tommelfingerregler. Prisene er grunnpriser fra patch ' + esc(model.meta.patch) + ', før bonuser.</p>';
  }

  /* ================= KAMP ================= */
  function setupHtml() {
    function counts(attr, n) { return '<span class="chips">' + [1, 2, 3, 4].map(function (i) { return '<button class="chip num' + (i === n ? ' on' : '') + '" data-' + attr + '="' + i + '" aria-label="' + i + ' spillere">' + i + '</button>'; }).join('') + '</span>'; }
    var h = '<div class="setup"><div class="side mine"><div class="sidehead"><span class="sidet">Ditt team</span>' + counts('nt', S.nT) + '</div>';
    for (var i = 0; i < S.nT; i++) h += '<div class="slot' + (i === 0 ? ' me' : '') + '"><label for="t' + i + '">' + (i === 0 ? 'Du' : 'Teammate ' + i) + '</label><select id="t' + i + '" data-team="' + i + '">' + civOpts(S.team[i]) + '</select>' + emblem(model.civs[S.team[i]], 26) + civTip(S.team[i]) + '</div>';
    h += '</div><button class="btn" data-act="swap" title="Bytt side" aria-label="Bytt side" style="align-self:center">⇄</button><div class="side foe"><div class="sidehead"><span class="sidet">Enemies</span>' + counts('nf', S.nF) + '</div>';
    var f = Math.min(S.focus, S.nF - 1);
    for (var j = 0; j < S.nF; j++) {
      h += '<div class="slot' + (j === f ? ' focus' : '') + '"><label for="f' + j + '">Enemy ' + (j + 1) + '</label><select id="f' + j + '" data-foe="' + j + '">' + civOpts(S.foes[j]) + '</select>' + emblem(model.civs[S.foes[j]], 26) + civTip(S.foes[j]) +
        (S.nF > 1 ? '<button class="chip' + (j === f ? ' on' : '') + '" data-focus="' + j + '">' + (j === f ? '<span class="nl">Min opponent</span><span class="ns">Valgt</span>' : 'Velg') + '</button>' : '<span></span>') + '</div>';
    }
    h += '</div></div>';
    var maps = [['open', 'Åpent landkart', 'Arabia og lignende'], ['closed', 'Lukket kart', 'Arena, Black Forest, Fortress'], ['water', 'Vann eller hybrid', 'Islands, Four Lakes']];
    h += '<div class="maprow"><span class="lbl">Kart</span>' + (S.mapName ? '<span class="mapname" title="Fra Live">' + esc(S.mapName) + ' →</span>' : '') + maps.map(function (m) { return '<button class="chip' + (S.map === m[0] ? ' on' : '') + '" data-map="' + m[0] + '">' + m[1] + ' <span class="muted" style="font-weight:400">· ' + m[2] + '</span></button>'; }).join('') + tip('map') + '</div>';
    return h;
  }

  function overviewHtml(team, foes) {
    function col(list, mine) {
      var f = Math.min(S.focus, S.nF - 1);
      return '<div class="side ' + (mine ? 'mine' : 'foe') + '"><div class="sidet">' + (mine ? 'Ditt team' : 'Enemies') + '</div>' + list.map(function (c, i) {
        var st = A.strategy(model, c, null, { map: S.map });
        return '<div class="ovc"><div class="t">' + emblem(c, 30) + esc(c.name) + ' ' + (mine && i === 0 ? '<span class="mark acc">Du</span> ' : '') + (!mine && i === f && list.length > 1 ? '<span class="mark bad">Din opponent</span> ' : '') + '<span class="tag">' + esc(c.kind) + '</span></div><dl class="kv">' +
          '<dt>Team Bonus</dt><dd class="en">' + esc(c.team.join(' ') || 'ingen') + '</dd>' +
          '<dt>Best på</dt><dd>' + c.threats.slice(0, 2).map(function (t) { return '<span style="white-space:nowrap">' + g(t.line) + ' ' + esc(t.line.top.name) + '</span>'; }).join(' &nbsp; ') + '</dd>' +
          '<dt>' + (mine ? 'Typisk plan' : 'Forvent') + '</dt><dd>' + esc(st.early.plan.short) + ' → ' + esc(st.mid.plan.name) + '</dd>' +
          (c.gaps[0] ? '<dt>' + (mine ? 'Svakhet' : 'Utnytt') + '</dt><dd>' + esc(cap(c.gaps[0].text)) + '</dd>' : '') + '</dl></div>';
      }).join('') + '</div>';
    }
    return '<div class="grid2">' + col(team, true) + col(foes, false) + '</div>';
  }

  function comboHtml(list, mine) {
    if (!list.length) return '<p class="muted" style="margin:0">Ingen spesielle combos funnet for disse civene.</p>';
    return '<ol class="prio">' + list.map(function (c, i) {
      var L = LVL[c.lvl], steps = mine ? c.useSteps : c.bewareSteps;
      return '<li class="p-' + c.lvl + '"><span class="pn">' + (i + 1) + '</span><div><span class="mark ' + L[1] + '">' + L[0] + '</span> ' + c.who.map(function (w) { return '<span class="tag">' + esc(w.name) + '</span>'; }).join(' ') +
        '<div class="ph">' + esc(c.title) + '</div><div class="pt">' + esc(mine ? c.use : c.beware) + '</div>' + (c.en ? '<div class="pt en muted">' + esc(c.en) + '</div>' : '') +
        (steps.length ? '<div class="pt"><b>' + (mine ? 'Slik gjør dere' : 'Slik forsvarer dere dere') + ':</b><ol style="margin:4px 0 0;padding-left:20px">' + steps.map(function (x) { return '<li style="display:list-item;padding:0;background:none;border:0;margin:2px 0">' + esc(x) + '</li>'; }).join('') + '</ol></div>' : '') + '</div></li>';
    }).join('') + '</ol>';
  }

  function personalPrio(me, en, r, T) {
    var it = [], c0 = r.core[0], st = A.strategy(model, me, en, { map: S.map });
    it.push({ lvl: 'krit', head: esc(st.stance.label) + ': åpne med ' + esc(st.early.plan.short), text: esc(st.early.plan.when) + ' Se hele strategien under.' });
    A.combos(model, [en]).filter(function (c) { return c.lvl !== 'tips'; }).slice(0, 2).forEach(function (c) { it.push({ lvl: c.lvl, head: 'Obs: ' + esc(c.title) + (c.who.length === 1 && c.title.indexOf(c.who[0].name) < 0 ? ' fra ' + esc(c.who[0].name) : ''), text: esc(c.beware) + (c.bewareSteps[0] ? ' ' + esc(c.bewareSteps[0]) : '') }); });
    if (c0) it.push({ lvl: 'krit', head: 'Lag ' + plain(r.core), text: (c0.beats.length ? 'Slår ' + c0.beats.map(function (t) { return esc(t.line.top.name); }).join(', ') + '. ' : '') + 'Dette er main armyen din mot ' + esc(en.name) + '.' });
    var w0 = r.watch[0];
    if (w0) {
      var ans = bestAnswer(me, w0.theirs.role);
      it.push({ lvl: 'krit', head: 'Pass på ' + esc(w0.theirs.top.name), text: esc(w0.theirs.top.name) + ' slår ' + esc(w0.mine.top.name) + ' (' + esc(w0.why) + ').' + (ans ? ' Svar med ' + esc(ans.top.name) + '.' : ' Du har ingen god counter, så unngå åpen kamp mot dem.') });
    }
    if (c0) {
      var plan = A.upgradePlan(model, me, c0.line, {});
      var steps = plan[2].concat(plan[3]).filter(function (s) { return s.have && s.kind === 'tech'; }).slice(0, 2);
      if (steps.length) it.push({ lvl: 'viktig', head: 'Kjøp først: ' + steps.map(function (s) { return esc(s.name); }).join(', så '), text: esc(steps[0].why) + ' Se hele rekkefølgen lenger ned.' });
    }
    if (r.support[0] && r.support[0].beats[0]) it.push({ lvl: 'viktig', head: 'Bland inn ' + esc(r.support[0].line.top.name), text: 'Mot ' + esc(r.support[0].beats[0].line.top.name) + ': ' + esc(A.why(r.support[0].line.role, r.support[0].beats[0].line.role)) + '.' });
    if (en.gaps[0]) it.push({ lvl: 'viktig', head: 'Utnytt: ' + esc(en.name) + ' ' + esc(en.gaps[0].text.charAt(0).toLowerCase() + en.gaps[0].text.slice(1)), text: esc(en.gaps[0].exploit) });
    if (r.avoid[0]) it.push({ lvl: 'tips', head: 'Ikke lag ' + esc(r.avoid[0].line.top.name), text: 'Trader dårlig mot ' + r.avoid[0].loses.map(function (t) { return esc(t.line.top.name); }).join(', ') + '.' });
    if (T && T.members[0].r.core[0] && c0 && T.members[0].r.core[0].line !== c0.line)
      it.push({ lvl: 'tips', head: 'Mot hele enemy team er ' + esc(T.members[0].r.core[0].line.top.name) + ' tryggere', text: 'Planen over gjelder opponenten din. Blir kampen en team game midt på kartet, tåler ' + esc(T.members[0].r.core[0].line.top.name) + ' mer av det resten av teamet deres lager.' });
    return it;
  }
  function teamPrio(T, foes, cMine, cFoe) {
    var it = [], a0 = T.assign[0], n = foes.length;
    cFoe.filter(function (c) { return c.lvl === 'krit'; }).slice(0, 2).forEach(function (c) { it.push({ lvl: 'krit', head: 'Obs hos enemies: ' + esc(c.title) + ' (' + c.who.map(function (w) { return esc(w.name); }).join(' + ') + ')', text: esc(c.beware) + (c.bewareSteps[0] ? ' ' + esc(c.bewareSteps[0]) : '') + ' Se «Teamets plan».' }); });
    if (cMine[0] && cMine[0].lvl !== 'tips') it.push({ lvl: cMine[0].lvl, head: 'Team-combo dere kan bruke: ' + esc(cMine[0].title), text: esc(cMine[0].use) });
    function who(b) { return esc(b.civ.name) + (b.isMe ? ' (du)' : ''); }
    if (a0) it.push({ lvl: 'krit', head: 'Farligst: ' + esc(a0.threat.line.top.name) + ' fra ' + a0.threat.owners.map(function (o) { return esc(o.name); }).join(' og '),
      text: a0.best.length ? who(a0.best[0]) + ' har det beste svaret: ' + esc(a0.best[0].line.top.name) + ' (' + esc(a0.best[0].why) + ').' : 'Ingen på teamet har en god counter. Unngå åpen kamp og bruk buildings og Siege.' });
    T.assign.slice(1).filter(function (a) { return a.weak; }).slice(0, 2).forEach(function (a) {
      it.push({ lvl: 'krit', head: 'Svak dekning mot ' + esc(a.threat.line.top.name), text: a.best.length ? 'Beste svar på teamet er ' + who(a.best[0]) + ' med ' + esc(a.best[0].line.top.name) + ', men det er ikke en sterk counter. Hjelp hverandre.' : 'Ingen på teamet har en counter. Unngå åpen kamp mot dem.' });
    });
    var txt = { cav: 'Wall tidlig, og ha Spearmen eller Camels klare. Ranged units uten beskyttelse blir ridd ned.', arch: 'Skirmishers, Mangonels og raskt Cavalry vinner. Tregt Infantry uten Siege blir skutt ned.', inf: 'Ranged units, Hand Cannoneers og Scorpions vinner. Hold avstand og kjemp ved egne buildings.' };
    ['cav', 'arch', 'inf'].forEach(function (k) {
      if (n >= 2 && T.pattern[k] >= Math.ceil(n * 0.6)) it.push({ lvl: 'viktig', head: 'Enemies er tunge på ' + A.CAT_NAME[k] + ' (' + T.pattern[k] + ' av ' + n + ')', text: txt[k] });
    });
    if (T.members.length > 1) {
      var keys = T.members.map(function (m) { return m.fit.key; }), allSame = keys.every(function (k) { return k === keys[0]; });
      it.push({ lvl: 'viktig', head: 'Fordel rollene', text: T.members.map(function (m) { return '<b>' + esc(m.civ.name) + (m.isMe ? ' (du)' : '') + '</b>: ' + A.CAT_NAME[m.fit.key] + ' (' + esc(m.fit.line.top.name) + ')'; }).join(', ') + '.' +
        (allSame ? ' Alle er sterkest på ' + A.CAT_NAME[keys[0]] + '. Minst én bør lage noe annet, ellers counterer enemyen hele teamet med én unit.' : '') });
    }
    if (T.shared[0]) it.push({ lvl: 'tips', head: 'Felles svakhet hos ' + T.shared[0].n + ' av ' + n + ': ' + esc(T.shared[0].g.text.charAt(0).toLowerCase() + T.shared[0].g.text.slice(1)), text: esc(T.shared[0].g.exploit) });
    return it;
  }

  /* Hurtigoversikt: svarene man trenger midt i et game, på én skjerm. */
  function quickHtml(me, en, r, team, foes, T) {
    var opt = { map: S.map }, s = A.strategy(model, me, en, opt), se = A.strategy(model, en, me, opt);
    var closed = S.map === 'closed', water = S.map === 'water', ep = s.early.plan, atk = ep.stance === 'Attack' && !closed, foeAtk = se.early.plan.stance === 'Attack' && !closed;
    var mi = S.mapName ? mapInfo(S.mapName) : null, mnote = mi && mi.note ? mi.note : closed ? 'Lukket kart: Fast Castle og boom lønner seg mer enn early rush.' : water ? 'Vannkart: Docks og Warships avgjør ofte. Appen dekker ikke Ships.' : '';
    var mainL = r.core[0] && r.core[0].line;
    var gu = function (l) { return '<span class="nw">' + g(l) + ' ' + ub(l.top.name) + '</span>'; };
    /* Én tydelig boks per tema, i den rekkefølgen man trenger dem i et game. */
    var n = 0, box = function (kind, title, body, extra) { n++; return '<section class="qs qs-' + kind + '"><h3><span class="qn">' + n + '</span>' + title + (extra || '') + '</h3>' + body + '</section>'; };
    var h = '';

    /* 1. Early strategi: det første du må vite når gamet starter. */
    var early = '<div class="qverdict ' + (atk ? 'yes' : 'no') + '"><b>' + (atk ? 'ANGRIP' : 'BOOM') + '</b><span>' +
      (atk ? esc(ep.short) + (ep.root ? ' med ' + ub(ep.root) : '') : closed ? 'Fast Castle, ingen early attack' : esc(ep.short)) + '</span></div>' +
      (mnote ? '<div class="qline map"><span class="qk">Map</span><span><b>' + esc(S.mapName || (closed ? 'Lukket kart' : water ? 'Vannkart' : 'Åpent kart')) + '</b> · ' + esc(mnote) + '</span></div>' : '') +
      (foeAtk ? '<div class="qwarn">⚠ ' + esc(en.name) + ' angriper trolig tidlig: ' + esc(se.early.plan.short) + (se.early.plan.root ? ' (' + ub(se.early.plan.root) + ')' : '') + '</div>' : '') +
      '<div class="qplan"><div class="now"><span class="qph">Early</span>' + (closed && ep.stance === 'Attack' ? 'Boom / Fast Castle' : esc(ep.short)) + '</div><div><span class="qph">Mid</span>' + esc(s.mid.plan.name) + '</div><div><span class="qph">Late</span>' + esc(s.late.plan.name) + '</div></div>';
    h += box('strat', 'Early strategi', early, s.stance ? ' <span class="mark ' + (s.stance.cls || 'acc') + '">' + esc(s.stance.label) + '</span>' : '');

    /* 2. Fokus: hva du lager og de viktigste punktene, kort. */
    var foc = mainL ? '<div class="qline big"><span class="qk">Lag</span><span>' + gu(mainL) + (r.support[0] ? ' + ' + gu(r.support[0].line) : '') + '</span></div>' : '';
    if (r.avoid[0]) foc += '<div class="qline"><span class="qk">Ikke lag</span><span>' + ub(r.avoid[0].line.top.name) + '</span></div>';
    var pr = personalPrio(me, en, r, T).filter(function (x) { var t = x.head.replace(/<[^>]+>/g, ''); return !/^Lag |^Ikke lag |^Bland inn /.test(t) && !(s.stance && t.indexOf(s.stance.label) === 0) && t.indexOf(ep.short) < 0; }).slice(0, 2);
    foc += pr.map(function (x) { return '<div class="qpr p-' + x.lvl + '">' + x.head + '</div>'; }).join('');
    if (T && T.members.length > 1) foc += '<div class="qroles">' + T.members.map(function (m) { return '<span class="qrole' + (m.isMe ? ' me' : '') + '">' + emblem(m.civ, 18) + '<b>' + esc(m.civ.name) + (m.isMe ? ' (du)' : '') + '</b> ' + ub(m.fit.line.top.name) + '</span>'; }).join('') + '</div>';
    h += box('focus', 'Fokus', foc);

    /* 3. Bonuser: Team Bonuses, med ★ på dem som treffer unitene i dette gamet. */
    var words = function (lines) { var w = []; lines.forEach(function (l) { if (!l) return; [l.rootName, l.top.name].forEach(function (nm) { String(nm || '').toLowerCase().split(/[^a-z]+/).forEach(function (x) { if (x.length > 3 && ['elite', 'heavy', 'light'].indexOf(x) < 0) w.push(x); }); }); }); return w; };
    var myW = words((T ? T.members.map(function (m) { return m.fit.line; }) : []).concat(r.core.map(function (c) { return c.line; }), r.support.map(function (c) { return c.line; })));
    var foeW = words([].concat.apply([], foes.map(function (c) { return c.threats.slice(0, 3).map(function (t) { return t.line; }); })));
    var hits = function (txt, w) { var t = txt.toLowerCase(); return w.some(function (x) { return t.indexOf(x) >= 0 || t.indexOf(x.replace(/s$/, '')) >= 0; }); };
    var tb = function (list, w, mark) {
      return list.map(function (c) {
        var txt = c.team.join(' ') || 'ingen', star = c.team.length && hits(txt, w);
        return { star: star, html: '<div class="qtb' + (star ? ' star' : '') + '">' + emblem(c, 18) + '<b>' + esc(c.name) + '</b> <span class="en">' + esc(txt) + '</span>' + (star ? ' <span class="qstar">★ ' + mark + '</span>' : '') + '</div>' };
      }).sort(function (a, b) { return (b.star ? 1 : 0) - (a.star ? 1 : 0); }).map(function (x) { return x.html; }).join('');
    };
    h += box('bonus', 'Team Bonuses', '<div class="qcols"><div class="qside mine"><span class="qsh">Ditt team</span>' + tb(team, myW, 'treffer armyen deres') + '</div><div class="qside foe"><span class="qsh">Enemies</span>' + tb(foes, foeW, 'styrker armyen deres') + '</div></div>');

    /* 4. Counters: de farligste unitene fra HVER enemy, med ditt beste svar. I team games kommer trusselen ofte fra en annen enn opponenten din. */
    var cnt = '';
    if (T && T.assign[0] && foes.length > 1) {
      var a0 = T.assign[0];
      cnt += '<div class="qwarn">⚠ Farligst: ' + ub(a0.threat.line.top.name) + ' (' + a0.threat.owners.map(function (o) { return esc(o.name); }).join(', ') + ')' + (a0.best.length ? ' → ' + esc(a0.best[0].isMe ? 'du' : a0.best[0].civ.name) + ' lager ' + ub(a0.best[0].line.top.name) : ' → ingen god counter på teamet') + '</div>';
    }
    cnt += foes.map(function (c) {
      var rr = c === en ? r : A.matchup(me, c);
      var items = rr.answers.slice(0, foes.length > 1 ? 2 : 4).map(function (a) {
        return '<div class="qc"><span class="qcv">' + ub(a.threat.line.top.name) + '</span><span class="arr">→</span><span>' + (a.best.length ? a.best.slice(0, 2).map(function (b) { return gu(b.line); }).join(' <span class="muted">eller</span> ') : '<span class="mark bad">Ingen god counter</span>') + '</span></div>';
      }).join('');
      return foes.length > 1 ? '<div class="qcf"><div class="qcfh">' + emblem(c, 18) + '<b>' + esc(c.name) + '</b></div>' + items + '</div>' : items;
    }).join('');
    h += box('counter', foes.length > 1 ? 'Counters mot hver enemy' : 'Counters mot ' + esc(en.name), cnt);

    /* 5. Forvent fra enemies */
    h += box('expect', 'Forvent fra enemies', foes.map(function (c) {
      var st = c === en ? se : A.strategy(model, c, null, opt);
      return '<div class="qexp">' + emblem(c, 18) + '<b>' + esc(c.name) + '</b> <span>' + esc(st.early.plan.short) + ' → ' + esc(st.mid.plan.name) + '</span> <span class="qbest">' + c.threats.slice(0, 2).map(function (t) { return gu(t.line); }).join(' ') + '</span></div>';
    }).join(''));

    /* 6. Svakheter */
    var sw = [];
    if (en.gaps[0] && en.gaps[0].imp >= 3) sw.push('<div class="qsw good"><b>Utnytt:</b> ' + esc(cap(en.gaps[0].text)) + '</div>');
    if (me.gaps[0] && me.gaps[0].imp >= 3) sw.push('<div class="qsw bad"><b>Din svakhet:</b> ' + esc(cap(me.gaps[0].text)) + '</div>');
    if (sw.length) h += box('weak', 'Svakheter', sw.join(''));

    return '<section class="card quick"><h2>Hurtigoversikt <span class="tag">' + esc(me.name) + ' mot ' + esc(en.name) + (S.mapName ? ' · ' + esc(S.mapName) : '') + '</span>' + tip('quick') + '<button type="button" class="btn arstart" data-act="autoscroll" title="Ruller rolig nedover planen mens du spiller">' + (AR.isOn() ? 'Stopp auto-rull' : '▶ Auto-rull') + '</button></h2><div class="qstack">' + h + '</div></section>';
  }

  /* Live-linje på Kamp-siden: status og «Klar for game»-knappen. */
  function mmss(ms) { var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function liveBar() {
    var st = Live.state, cfg = Live.cfg;
    if (!(st.app || st.web)) return '<div id="livebar" hidden></div>';
    if (!cfg.profileId) return '<div id="livebar" class="livebar"><span class="dot"></span><span class="lbtxt">Vil du at civene fylles inn automatisk når du starter et game?</span><a class="btn pri" href="#live">Legg inn spillernavn</a></div>';
    var on = Live.isOn(), left = Live.turboLeft(), m = st.match;
    var txt = !on ? 'Live er av' : left ? 'Ser etter kampen din hvert 5. sekund · ' + mmss(left) + ' igjen' : m && m.ongoing ? 'I kamp: fylt inn automatisk' : 'Live: venter på kamp (sjekker hvert 20. sekund)';
    var btn = left ? '<button class="btn" data-act="turbooff">Stopp</button>' : '<button class="btn pri" data-act="turbo">Klar for game</button>';
    return '<div id="livebar" class="livebar' + (left ? ' fast' : '') + '"><span class="dot' + (on ? ' on' : '') + '"></span><span class="lbtxt">' + esc(txt) + (st.error ? ' <span class="tag bad">feil, se Live</span>' : '') + '</span>' + btn + '</div>';
  }
  function updLiveBar() { var el = document.getElementById('livebar'); if (el) el.outerHTML = liveBar(); }
  /* Kjente maps: type og et kort råd. Ukjente maps (f.eks. Megarandom) endrer ikke valget ditt. */
  var MAPS = [
    [/^(michi|black ?forest)$/, 'closed', 'Skog skiller lagene: ingen early attack. Boom, gå Castle Age og bruk Siege Onager eller Trebuchet for å kutte gjennom. Forvent tunge units senere: Elephants, Siege og Monks.'],
    [/^arena$/, 'closed', 'Stone Walls fra start: early rush gir lite. Boom, Fast Castle, og bruk Monks eller Siege til å bryte inn. Forvent tunge units senere: Elephants, Siege og Monks.'],
    [/^(fortress|hideout|fortified ?clearing|enclosed|hill ?fort|amazon ?tunnel|kawasan|cenotes)$/, 'closed', 'Vegger eller tett skog: Fast Castle og boom lønner seg mer enn early rush.'],
    [/^(islands|team ?islands|archipelago|pacific ?islands|bog ?islands|water ?nomad|baltic|scandinavia|migration|mediterranean|four ?lakes|coastal|coastal ?forest|rivers|nile ?delta|yucatan|sea ?of ?ice)$/, 'water', 'Vannkart: Docks og Warships avgjør ofte. Appen dekker ikke Ships.'],
    [/^(nomad|land ?nomad|golden ?pit|arabia|arabian ?desert|steppe|mongolia|highland|budapest|african ?clearing|atacama|acropolis|cliffbound|gold ?rush|lombardia|valley|alpine ?lakes|kilimanjaro|serengeti|ghost ?lake|mountain ?pass|land ?madness|socotra|haboob|wolf ?hill|runestones|marketplace|sacred ?springs|crater|morass|frigid ?lake|hamburger|ravines|kawasan ?valley)$/, 'open', '']
  ];
  function mapInfo(name) {
    var n = String(name || '').replace(/\.rms\d*$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').toLowerCase().trim();
    for (var i = 0; i < MAPS.length; i++) if (MAPS[i][0].test(n)) return { type: MAPS[i][1], note: MAPS[i][2] };
    return null;
  }

  /* Bred skjerm: civ-valg og Hurtigoversikt i en fast kolonne til venstre, detaljene ruller til høyre. */
  function setHeadH() { var hd = document.querySelector('header.top'); if (hd) document.documentElement.style.setProperty('--headh', hd.offsetHeight + 'px'); }
  window.addEventListener('resize', setHeadH);
  function kwrap(x) { return x.replace('<!--KSIDE-->', '<div class="kgrid"><div class="kside">').replace('<!--KMAIN-->', '</div><div class="kmain">') + '</div></div>'; }

  function vKamp() {
    var me = meCiv(), en = enCiv(), r = A.matchup(me, en);
    var team = teamCivs(), foes = foeCivs(), teamMode = S.nT > 1 || S.nF > 1;
    var T = teamMode ? A.team(team, foes) : null;
    var h = intro('Kampplan: ' + team.map(function (c) { return esc(c.name); }).join(', ') + ' mot ' + foes.map(function (c) { return esc(c.name); }).join(', '),
      'Denne siden gir deg strategi, army og upgrades for akkurat denne kampen, og sier hva du må passe på. Les ovenfra: det viktigste står øverst. Hold pekeren over ' + tip('grades') + ' for forklaring av farger og bokstaver, og over alle ord med prikket strek for å se hva uniten eller upgraden gjør, hva den koster og hvor du får den.');
    h += liveBar();
    if (S.liveNote) h += '<div class="banner"><b>Live:</b> <span>' + esc(S.liveNote) + '</span></div>';
    h += '<!--KSIDE-->' + card('', '1. Velg civs', 'Sett antall spillere på hver side og velg civs. Alt under oppdateres med en gang.', setupHtml(), 'setup');
    h += quickHtml(me, en, r, team, foes, T) + '<!--KMAIN-->';

    h += card('', '2. Oversikt: Team Bonuses og det viktigste om hver civ', 'Team Bonus til en spiller gjelder alle på teamet. Bonusteksten står på engelsk, som i spillet. Hold pekeren over «i» ved en civ i boksen over for mer.', overviewHtml(team, foes), 'overview');

    /* Viktigst nå */
    var pp = card('info', (teamMode ? '3. Viktigst for deg' : '3. Viktigst akkurat nå') + ' <span class="tag">' + esc(me.name) + ' mot ' + esc(en.name) + '</span>', 'Det du bør gjøre, i prioritert rekkefølge. Rødt først.', prioHtml(personalPrio(me, en, r, T)), 'prio');
    if (teamMode) h += '<div class="grid2">' + pp + card('info', '3. Teamets fokus', 'Det teamet bør være enige om før kampen starter.', prioHtml(teamPrio(T, foes, A.combos(model, team), A.combos(model, foes))), 'prio') + '</div>';
    else h += pp;

    if (teamMode) {
      h += '<div class="tabs" style="margin:4px 0 -4px"><button class="chip' + (S.scope === 'meg' ? ' on' : '') + '" data-scope="meg" style="font-size:15px;padding:7px 16px">Min plan mot ' + esc(en.name) + '</button><button class="chip' + (S.scope === 'lag' ? ' on' : '') + '" data-scope="lag" style="font-size:15px;padding:7px 16px">Teamets plan</button></div>';
      if (S.scope === 'lag') return kwrap(h + teamDetails(T, team, foes));
    }
    return kwrap(h + personalDetails(me, en, r));
  }

  function personalDetails(me, en, r) {
    var card = foldCards('p', narrow() ? 1 : 2);
    var h = card('info', 'Strategi mot ' + esc(en.name) + ': early, mid og late game', 'Én plan for hver fase av kampen: hva du gjør, når du gjør det, og hvilke ressurser du må samle for å få det til.', stratHtml(me, en), 'strat');
    /* Anbefalt army */
    function rec(label, cls, arr, minor) {
      return arr.map(function (x) {
        var l = x.line;
        return '<div class="recline' + (minor ? ' minor' : '') + '"><div class="what"><span class="mark ' + cls + '">' + label + '</span></div><div class="body"><div class="big">' + ub(l.top.name) + ' ' + gw(l) + '</div>' +
          (x.beats.length ? '<div class="s"><b class="lab">Slår</b> ' + x.beats.map(function (t) { return esc(t.line.top.name) + ' (' + esc(A.why(l.role, t.line.role)) + ')'; }).join('; ') + '.</div>' : '') +
          (x.loses.length ? '<div class="s"><b class="lab">' + (cls === 'bad' ? 'Taper mot' : 'Svak mot') + '</b> ' + x.loses.map(function (t) { return esc(t.line.top.name); }).join(', ') + '.</div>' : '') +
          '<div class="s"><b class="lab">Lages i</b> ' + esc(bldLabel(l.chain[0].bldName)) + (me.unitAge(l.chain[0]) ? ', fra ' + esc(age(me.unitAge(l.chain[0]))) : '') + '. ' + costW(l.top.cost) + ' per unit.' + (l.chain.length > 1 ? ' Starter som ' + esc(l.chain[0].name) + ' og upgrades.' : '') + '</div><div class="s"><b class="lab">Type</b> ' + esc(A.ROLE_NAME[l.role]) + '. ' + esc(ROLE_DESC[l.role] || '') + '</div><div class="s"><b class="lab">Karakter ' + l.grade + '</b> ' + esc(cap(shortWhy(l))) + '.</div></div></div>';
      }).join('');
    }
    h += card('rec', 'Anbefaling: denne armyen bør du lage som ' + esc(me.name), 'Valgt fordi den trader best mot det ' + esc(en.name) + ' mest sannsynlig lager. Bokstaven viser hvor god uniten er hos din civ.',
      '<div>' + rec('Main army', 'good', r.core) + rec('Støtte', 'acc', r.support, true) + rec('Siege', '', r.siege, true) + rec('Ikke lag', 'bad', r.avoid, true) + '</div>' +
      '<p class="note" style="margin:10px 0 0">Mot Castles og Walls bruker alle civs Trebuchet.</p>', 'rec');

    /* Enemyens styrker og svakheter */
    h += '<div class="grid2">' + card('bad', 'Styrkene til ' + esc(en.name) + ': dette må du regne med', 'Unitene de er best på, og hvorfor. Den øverste er farligst.',
      '<div class="rows">' + r.threats.map(function (t, i) {
        var l = t.line;
        return '<div class="row">' + gw(l) + '<div class="body"><div class="t">' + ub(l.top.name) + ' ' + (i === 0 ? '<span class="mark bad">Farligst</span> ' : '') + lineMeta(en, l) + '</div>' + whyGrade(en, l, 2) + '</div></div>';
      }).join('') + '</div>', 'threat') +
      card('good', 'Svakhetene til ' + esc(en.name) + ': dette kan du utnytte', 'Hull i tech-treet deres, og hva det betyr for deg.',
        en.gaps.length ? '<div class="rows">' + en.gaps.slice(0, 6).map(function (x, i) {
          return '<div class="row"><div class="body"><div class="t">' + esc(x.text) + (i === 0 ? ' <span class="mark good">Største mulighet</span>' : '') + '</div><div class="s">' + esc(x.exploit) + '</div>' + whereHtml(x.text) + '</div></div>';
        }).join('') + '</div>' : '<p class="muted">Ingen tydelige hull i tech-treet.</p>', 'gaps') + '</div>';

    /* Mine styrker og svakheter */
    var strong = me.lines.filter(function (l) { return l.score >= 100 && l.role !== 'treb'; }).slice(0, 4);
    h += '<div class="grid2">' + card('good', 'Dine styrker som ' + esc(me.name), 'Unitene din civ er best på, uansett enemy.',
      '<div class="rows">' + strong.map(function (l) { return '<div class="row">' + gw(l) + '<div class="body"><div class="t">' + ub(l.top.name) + ' ' + lineMeta(me, l) + '</div><div class="s">' + esc(cap(shortWhy(l))) + '.</div></div></div>'; }).join('') + '</div>' +
      '<p class="note" style="margin:10px 0 0"><button class="unit" data-civ="' + esc(me.key) + '">Se alt om ' + esc(me.name) + '</button></p>', 'mine') +
      card('bad', 'Dine svakheter som ' + esc(me.name), 'Viktige ting som mangler i tech-treet ditt. Enemyen kan utnytte dem.',
        me.gaps.length ? '<ul class="clean">' + me.gaps.slice(0, 6).map(function (x) { var it = refOf(x.text), w = it && it.k === 't' ? techWhat(it.n) : null; return '<li style="margin:6px 0"><b>' + esc(x.text) + '</b>' + (it ? '<div class="small muted">' + (w && w.no ? esc(w.no) + ' ' : '') + 'Andre folkeslag: ' + esc(whereText(it).charAt(0).toLowerCase() + whereText(it).slice(1)) + '</div>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="muted">Ingen tydelige hull.</p>', 'mine') + '</div>';

    /* Svar unit for unit */
    h += card('', 'Hva lager du mot hva?', 'Finn uniten enemyen lager i venstre kolonne. Dine beste svar står til høyre, det beste øverst.',
      '<div class="tw"><table><thead><tr><th>Når ' + esc(en.name) + ' lager</th><th>Lager du</th><th>Hvorfor det virker</th></tr></thead><tbody>' +
      r.answers.map(function (a) {
        var t = a.threat.line;
        if (!a.best.length) return '<tr><td>' + ub(t.top.name) + '</td><td colspan="2"><span class="mark bad">Ingen god counter</span> Unngå åpen kamp, bruk buildings og Siege, og vinn et annet sted på kartet.</td></tr>';
        return '<tr><td>' + ub(t.top.name) + '<div class="small muted">' + esc(A.ROLE_NAME[t.role]) + '</div></td><td>' +
          a.best.map(function (b, i) { return '<div style="min-height:28px">' + g(b.line) + ' ' + ub(b.line.top.name) + (i === 0 ? ' <span class="mark good">Best</span>' : '') + '</div>'; }).join('') + '</td><td class="small">' +
          a.best.map(function (b) { return '<div style="min-height:28px">' + esc(cap(b.why)) + '.</div>'; }).join('') + '</td></tr>';
      }).join('') + '</tbody></table></div>', 'answers');

    /* Upgrades */
    var planLines = r.core.concat(r.support).map(function (x) { return x.line; }).slice(0, 4);
    if (planLines.length) {
      if (S.tab >= planLines.length) S.tab = 0;
      var pl = planLines[S.tab];
      var melee = ['inf', 'spear', 'pike', 'shock', 'hc', 'lc', 'camel', 'ele'].indexOf(pl.role) >= 0;
      var armorFirst = melee && r.rangedShare >= 0.5;
      h += card('', 'Upgrades: kjøp i denne rekkefølgen', 'Velg uniten du lager. Tallene viser rekkefølgen innenfor hver Age, med pris.',
        '<div class="tabs">' + planLines.map(function (l, i) { return '<button class="chip' + (i === S.tab ? ' on' : '') + '" data-tab="' + i + '">' + esc(l.top.name) + '</button>'; }).join('') + '</div>' + planHtml(me, pl, armorFirst) +
        (armorFirst ? '<p class="note" style="margin:10px 0 0">' + esc(en.name) + ' skyter mye. Armor er derfor flyttet foran attack.</p>' : ''), 'upg');
    }

    /* Mottrekk */
    if (r.watch.length) {
      h += card('bad', 'Slik svarer ' + esc(en.name) + ' på armyen din', 'Enemyens beste mottrekk når du lager det appen anbefaler. Ser du disse unitene, må du tilpasse deg.',
        '<div class="rows">' + r.watch.map(function (w) {
          var ans = bestAnswer(me, w.theirs.role);
          return '<div class="row">' + gw(w.theirs) + '<div class="body"><div class="t">' + ub(w.theirs.top.name) + ' slår ' + ub(w.mine.top.name) + '</div><div class="s">' + esc(cap(w.why)) + '.' + (ans ? ' <b class="lab">Ditt svar</b> ' + esc(ans.top.name) + '.' : '') + '</div></div></div>';
        }).join('') + '</div>', 'watch');
    }
    return h;
  }

  function teamDetails(T, team, foes) {
    var card = foldCards('t', narrow() ? 1 : 2);
    var h = '';
    function who(b) { return '<b>' + esc(b.civ.name) + (b.isMe ? ' (du)' : '') + '</b>'; }
    h += card('rec', 'Hvem på teamet tar hva?', 'Hver rad er en unit enemy team sannsynligvis lager, og hvem av dere som har det beste svaret.',
      '<div class="tw"><table><thead><tr><th>De lager</th><th>Best svar</th><th>Reserve</th><th>Hvorfor det virker</th></tr></thead><tbody>' + T.assign.map(function (a, i) {
        var t = a.threat;
        return '<tr><td>' + ub(t.line.top.name) + (i === 0 ? ' <span class="mark bad">Farligst</span>' : '') + '<div class="small muted">' + t.owners.map(function (o) { return esc(o.name); }).join(', ') + '</div></td>' +
          (a.best.length ? '<td>' + who(a.best[0]) + '<div>' + g(a.best[0].line) + ' ' + ub(a.best[0].line.top.name) + (a.weak ? ' <span class="mark bad">Svak dekning</span>' : '') + '</div></td><td>' +
            (a.best[1] ? who(a.best[1]) + '<div>' + g(a.best[1].line) + ' ' + ub(a.best[1].line.top.name) + '</div>' : '<span class="muted">–</span>') + '</td><td class="small">' + esc(cap(a.best[0].why)) + '.</td>'
            : '<td colspan="3"><span class="mark bad">Ingen god counter</span> Unngå åpen kamp mot denne uniten.</td>') + '</tr>';
      }).join('') + '</tbody></table></div>', 'assign');

    h += '<div class="grid2">' + card('good', 'Team-combos dere kan bruke', 'Ting civene på teamet ditt får til sammen, eller tidligere enn alle andre.', comboHtml(A.combos(model, team), true), 'combo') +
      card('bad', 'Team-combos hos enemies: vær obs', 'Det samme hos enemy team, med hvordan dere forsvarer dere.', comboHtml(A.combos(model, foes), false), 'combo') + '</div>';

    h += card('good', 'Anbefalt army for hver spiller på teamet', 'Regnet mot hele enemy team, ikke bare én opponent.',
      '<div class="rows">' + T.members.map(function (m) {
        return '<div class="row">' + emblem(m.civ, 30) + '<div class="body"><div class="t" style="font-size:17px">' + esc(m.civ.name) + (m.isMe ? ' <span class="mark acc">Du</span>' : '') + ' <span class="tag">sterkest på ' + A.CAT_NAME[m.fit.key] + '</span></div>' +
          '<div style="margin-top:4px"><span class="mark good">Main army</span> ' + (m.r.core.length ? m.r.core.map(function (x) { return ub(x.line.top.name) + ' ' + g(x.line); }).join(' + ') : '–') + '</div>' +
          (m.r.support.length ? '<div style="margin-top:4px"><span class="mark acc">Støtte</span> ' + m.r.support.map(function (x) { return ub(x.line.top.name); }).join(', ') + '</div>' : '') +
          (function () { var g0 = A.strategy(model, m.civ, null, { map: S.map }); return '<div style="margin-top:4px"><span class="mark">Plan</span> ' + esc(g0.early.plan.short) + ' → ' + esc(g0.mid.plan.name) + '</div>'; })() +
          (m.r.core[0] && m.r.core[0].beats.length ? '<div class="s" style="margin-top:4px">Slår ' + m.r.core[0].beats.map(function (t) { return esc(t.line.top.name); }).join(', ') + '.</div>' : '') + '</div></div>';
      }).join('') + '</div>', 'roles');

    var cavs = T.members.filter(function (m) { return m.fit.key === 'cav'; }).map(function (m) { return m.civ.name + (m.isMe ? ' (du)' : ''); });
    var shoot = T.members.filter(function (m) { return m.fit.key === 'arch'; }).map(function (m) { return m.civ.name + (m.isMe ? ' (du)' : ''); });
    h += card('info', 'Team-strategi: slik spiller dere sammen', 'Vanlige regler for team games, tilpasset civene på teamet ditt.',
      '<ol class="prio">' + [
        ['krit', 'Flanke lager ranged units, midten lager Cavalry', 'Spillerne ytterst (flanke) møter fienden først og åpner vanligvis med Archers eller Man-at-Arms. Spilleren i midten (pocket) åpner med Scouts og går til Knights.' + (cavs.length ? ' Best i midten hos dere: ' + esc(cavs.join(', ')) + '.' : '') + (shoot.length ? ' Best på flanke: ' + esc(shoot.join(', ')) + '.' : '')],
        ['krit', 'Angrip samme enemy samtidig', 'To som angriper én spiller vinner nesten alltid. Avtal hvem dere går på før Feudal Age.'],
        ['viktig', 'Hjelp den som blir angrepet med army', 'Pocket-spilleren sender Scouts eller Knights til flanken som er under press. Ikke bli hjemme og boom mens teammaten dør.'],
        ['viktig', 'Handel gir Gold i late game', 'Bygg Markets lengst mulig fra hverandre og lag Trade Carts tidlig i Imperial Age. Beskytt handelsruta med Walls.'],
        ['tips', 'Wall som team', 'Én sammenhengende Wall foran hele teamet er billigere og tryggere enn tre separate.']
      ].map(function (x, i) { return '<li class="p-' + x[0] + '"><span class="pn">' + (i + 1) + '</span><div><span class="mark ' + LVL[x[0]][1] + '">' + LVL[x[0]][0] + '</span><div class="ph">' + x[1] + '</div><div class="pt">' + x[2] + '</div></div></li>'; }).join('') + '</ol>', 'prio');

    h += '<div class="grid2">' + card('bad', 'Styrkene til enemy team', 'De to sterkeste unitene hos hver enemy.',
      '<div class="rows">' + foes.map(function (f) {
        return '<div class="row">' + emblem(f, 30) + '<div class="body"><div class="t" style="font-size:16px">' + esc(f.name) + ' <span class="tag">' + esc(f.kind) + '</span></div>' + f.threats.slice(0, 2).map(function (t) {
          return '<div style="margin-top:5px">' + gw(t.line) + ' ' + ub(t.line.top.name) + ' <span class="small muted">' + esc(shortWhy(t.line)) + '</span></div>';
        }).join('') + '</div></div>';
      }).join('') + '</div>', 'threat') +
      card('good', 'Svakhetene til enemy team', 'Felles hull først, deretter det største hullet hos hver enemy.',
        '<div class="rows">' + T.shared.slice(0, 3).map(function (x) {
          return '<div class="row"><div class="body"><div class="t">' + esc(x.g.text) + ' <span class="mark good">' + x.n + ' av ' + foes.length + '</span></div><div class="s">' + esc(x.who.join(', ')) + '. ' + esc(x.g.exploit) + '</div></div></div>';
        }).join('') + foes.filter(function (f) { return f.gaps[0]; }).map(function (f) {
          return '<div class="row"><div class="body"><div class="t">' + esc(f.name) + ': ' + esc(f.gaps[0].text.charAt(0).toLowerCase() + f.gaps[0].text.slice(1)) + '</div><div class="s">' + esc(f.gaps[0].exploit) + '</div></div></div>';
        }).join('') + '</div>', 'gaps') + '</div>';

    return h;
  }

  function planHtml(civ, line, armorFirst) {
    var plan = A.upgradePlan(model, civ, line, { armorFirst: armorFirst });
    var h = '<div class="ages">';
    [2, 3, 4].forEach(function (a) {
      var steps = plan[a], n = 0;
      h += '<div class="age"><h3>' + esc(age(a)) + '</h3>' + (steps.length ? steps.map(function (s) {
        if (s.have) n++;
        return '<div class="step' + (s.have ? '' : ' no') + '"><span class="n">' + (s.have ? n : '✕') + '</span><div><div><span class="nm">' + esc(s.name) + '</span> ' +
          (s.kind === 'unit' ? '<span class="tag good">unit-upgrade</span>' : s.kind === 'unique' ? '<span class="tag acc">Unique Tech</span>' : '') + ' ' + (s.have ? cost(s.cost) : '') + '</div>' + (s.have ? '<div class="s"><b class="lab">Kjøpes i</b> ' + esc(s.kind === 'unit' ? (line.chain[0].bldName || '?') : (s.bld || '?')) + '</div>' : '') +
          '<div class="s' + (s.kind === 'unique' ? ' en' : '') + '">' + (s.have ? esc(s.why) : 'Finnes ikke i tech-treet til ' + esc(civ.name) + '.') + '</div></div></div>';
      }).join('') : '<p class="muted small">Ingenting å kjøpe for denne linja her.</p>') + '</div>';
    });
    return h + '</div>';
  }

  /* ================= FOLKESLAG ================= */
  function civCards() {
    var q = A.norm(S.q);
    var list = model.list.filter(function (c) { return !q || A.norm(c.name).indexOf(q) >= 0 || A.norm(c.kind).indexOf(q) >= 0 || c.units.some(function (u) { return A.norm(u.name).indexOf(q) >= 0; }); });
    if (!list.length) return '<p class="muted">Ingen treff.</p>';
    return list.map(function (c) {
      return '<button class="civ" data-civ="' + esc(c.key) + '"><span class="cvh">' + emblem(c, 34) + '<span><b>' + esc(c.name) + '</b><span class="k" style="display:block">' + esc(c.kind) + '</span></span></span><span class="k" style="margin-top:4px;font-weight:600">Sterkeste units</span>' +
        c.threats.slice(0, 3).map(function (t) { return '<span class="l">' + g(t.line) + '<span><span style="font-weight:600">' + esc(t.line.top.name) + '</span><br><span class="muted">' + esc(shortWhy(t.line)) + '</span></span></span>'; }).join('') + '</button>';
    }).join('');
  }
  function vFolkeslag() {
    if (S.civ && model.civs[S.civ]) return vCiv(model.civs[S.civ]);
    return intro('Civs: hvem er gode på hva?', 'Alle ' + model.list.length + ' civs i patch ' + esc(model.meta.patch) + '. Hvert kort viser de tre unitene civen er best på. Bokstaven er en karakter for hvor god uniten er hos akkurat denne civen, og teksten under sier hvorfor. Hold pekeren over et kort for det aller viktigste. Klikk for alle styrker, svakheter, bonuser og strategi.') +
      '<section class="card">' + legend() + '<p class="small muted" style="margin:8px 0 10px">«Komplett» betyr at civen har siste trinn i linja og alle viktige upgrades. «Bonus» betyr at civen har egne fordeler for uniten, for eksempel mer HP eller lavere pris.</p>' +
      '<input type="search" id="civ-q" placeholder="Søk på civ, type eller unit, f.eks. «camel», «archer», «Huskarl»" value="' + esc(S.q) + '" aria-label="Søk"></section>' +
      '<div class="civgrid" id="civgrid">' + civCards() + '</div>';
  }
  function vCiv(c) {
    var h = '<section class="card"><div class="head"><button class="btn" data-act="back">← Alle civs</button>' + emblem(c, 44) + '<h1>' + esc(c.name) + '</h1><span class="tag">' + esc(c.kind) + '</span><span class="sp"></span>' +
      '<button class="btn pri" data-act="playas" data-key="' + esc(c.key) + '">Jeg spiller ' + esc(c.name) + '</button><button class="btn" data-act="playvs" data-key="' + esc(c.key) + '">Jeg møter ' + esc(c.name) + '</button></div>' +
      '<p class="sub" style="margin:10px 0 8px">Denne siden viser hva ' + esc(c.name) + ' er gode og dårlige på i patch ' + esc(model.meta.patch) + ', og hvorfor. Alt er regnet ut fra tech-treet og bonusene deres.</p>' + legend() + '</section>';
    var strong = c.lines.filter(function (l) { return l.score >= 100 && l.role !== 'treb'; }).slice(0, 6);
    h += '<div class="grid2">' + card('good', 'Styrker: dette er ' + esc(c.name) + ' gode på', 'Unitene med høyest karakter, og hvorfor de får den.',
      '<div class="rows">' + strong.map(function (l) { return '<div class="row">' + gw(l) + '<div class="body"><div class="t">' + ub(l.top.name) + ' ' + lineMeta(c, l) + '</div>' + whyGrade(c, l, 3) + '</div></div>'; }).join('') + '</div>', 'grades') +
      card('bad', 'Svakheter: dette mangler ' + esc(c.name), 'Hull i tech-treet, og hva en enemy kan gjøre med det.',
        c.gaps.length ? '<div class="rows">' + c.gaps.slice(0, 8).map(function (x) { return '<div class="row"><div class="body"><div class="t">' + esc(x.text) + '</div><div class="s">' + esc(x.exploit) + '</div>' + whereHtml(x.text) + '</div></div>'; }).join('') + '</div>' : '<p class="muted">Ingen tydelige hull.</p>', 'gaps') + '</div>';

    h += card('info', 'Slik spiller du ' + esc(c.name) + ': early, mid og late game', 'Den generelle planen for civen, uavhengig av enemy. Under Kamp tilpasses den til den du møter.', stratHtml(c, null), 'strat');

    h += card('rec', 'Slik slår du ' + esc(c.name), 'For hver unit de er sterke på: hvilken type unit som counterer den.',
      '<div class="tw"><table><thead><tr><th>De lager</th><th>Bruk denne typen</th><th>Hvorfor det virker</th></tr></thead><tbody>' + c.threats.map(function (t) {
        var roles = A.ROLES.map(function (r) { return { r: r, m: A.M(r, t.line.role) }; }).filter(function (x) { return x.m > 0; }).sort(function (a, b) { return b.m - a.m || (A.TRASH[b.r] ? 1 : 0) - (A.TRASH[a.r] ? 1 : 0); }).slice(0, 3);
        return '<tr><td>' + ub(t.line.top.name) + '</td><td>' + roles.map(function (x) { return '<div><b>' + esc(A.ROLE_NAME[x.r]) + '</b> <span class="muted small">' + esc(A.ROLE_EX[x.r] || '') + '</span></div>'; }).join('') +
          '</td><td class="small">' + roles.map(function (x) { return '<div>' + esc(cap(A.why(x.r, t.line.role))) + '.</div>'; }).join('') + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="note" style="margin:10px 0 0">Trykk «Jeg møter ' + esc(c.name) + '» for svar tilpasset din egen civ.</p>');

    h += '<div class="grid2">' + card('', 'Bonuser, slik de står i spillet', 'Fordelene bare ' + esc(c.name) + ' har. Teksten er på engelsk, som i spillet.',
      '<ul class="clean en">' + c.bonuses.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' + (c.team.length ? '<p style="margin:10px 0 0"><b>Team Bonus (gjelder hele teamet):</b> <span class="en">' + esc(c.team.join(' ')) + '</span></p>' : '')) +
      card('', 'Unique Units og Unique Techs', 'Units og upgrades ingen andre civs har. De lages og kjøpes i Castle (Castle).',
        '<p style="margin:0 0 8px" class="en">' + esc(c.uuText) + '</p><div class="rows">' + c.uniqueTechs.map(function (t) {
          return '<div class="row"><div class="body"><div class="t">' + esc(t.name) + ' ' + (t.age ? '<span class="tag">' + esc(age(t.age)) + '</span> ' : '') + cost(t.cost) + '</div><div class="s en">' + esc(t.text) + '</div></div></div>';
        }).join('') + '</div>') + '</div>';

    var body = '<div class="tw"><table><thead><tr><th>Karakter</th><th>Linje (første → siste trinn)</th><th>Hvorfor denne karakteren</th></tr></thead><tbody>';
    var sorted = c.lines.slice().sort(function (a, b) { return (BLD_ORDER.indexOf(a.bld) + 99) % 99 - (BLD_ORDER.indexOf(b.bld) + 99) % 99 || b.score - a.score; });
    var lastB = null;
    sorted.forEach(function (l) {
      if (l.bld !== lastB) { lastB = l.bld; body += '<tr><td colspan="3" class="lbl" style="padding-top:14px">Lages i ' + esc(l.bld || 'annet') + '</td></tr>'; }
      body += '<tr><td>' + gw(l) + '</td><td>' + l.chain.map(function (u) { return ub(u.name); }).join(' → ') + '<div class="small muted">' + esc(A.ROLE_NAME[l.role]) + '</div></td><td>' + whyGrade(c, l, 2) + '</td></tr>';
    });
    h += card('', 'Alle unit lines med karakter', 'Hver rad er én unit med upgradene sine. Karakteren gjelder det siste trinnet ' + esc(c.name) + ' kan nå.', body + '</tbody></table></div>', 'lines');
    return h;
  }

  /* ================= KONTRE ================= */
  /* Unit-velger: units samlet i lines (Shotel Warrior → Elite Shotel Warrior), gruppert etter type. */
  var PICK = null;
  function pickData() {
    if (PICK) return PICK;
    var lines = {}, order = A.ROLES.concat(['treb']);
    model.unitList.forEach(function (u) { if (u.role === 'special') return; (lines[u.rootName] = lines[u.rootName] || []).push(u); });
    var secs = {}, lineOf = {};
    Object.keys(lines).forEach(function (rn) {
      var m = lines[rn];
      m.sort(function (a, b) { return a.depth - b.depth || b.civs.length - a.civs.length || a.name.localeCompare(b.name); });
      var root = m[0], civs = {}; m.forEach(function (x) { x.civs.forEach(function (c) { civs[c] = 1; }); });
      var cl = Object.keys(civs).sort(), common = root.civs.length > 5;
      var L = { root: rn, members: m, role: root.role, common: common, bld: root.bldName, age: root.age || 9,
        who: common ? (root.bldName || '') : cl.join(', '), key: A.norm(m.map(function (x) { return x.name; }).join(' ') + ' ' + cl.join(' ') + ' ' + A.ROLE_NAME[root.role]) };
      m.forEach(function (x) { lineOf[x.name] = L; });
      (secs[L.role] = secs[L.role] || []).push(L);
    });
    order.forEach(function (r) { if (secs[r]) secs[r].sort(function (a, b) { return (a.common ? 0 : 1) - (b.common ? 0 : 1) || (a.common ? a.age - b.age : a.who.localeCompare(b.who)) || a.root.localeCompare(b.root); }); });
    return (PICK = { order: order.filter(function (r) { return secs[r]; }), secs: secs, lineOf: lineOf });
  }
  function lineHtml(L, sel, attr) {
    var seen = {}, main = [], vars = [];
    L.members.forEach(function (x) { if (seen[x.depth]) vars.push(x); else { seen[x.depth] = 1; main.push(x); } });
    var btn = function (x) { return '<button class="upu' + (x.name === sel ? ' on' : '') + '" ' + attr + '="' + esc(x.name) + '">' + esc(x.name) + '</button>'; };
    var h = main.map(function (x, i) { return '<span class="upstep">' + (i ? '<span class="arr">→</span>' : '') + btn(x) + '</span>'; }).join('');
    if (vars.length) h += '<span class="upstep var"><span class="arr">variant hos enkelte civs:</span></span>' + vars.map(function (x) { return '<span class="upstep">' + btn(x) + '</span>'; }).join('');
    return h;
  }
  function pickerHtml(sel) {
    var P = pickData(), h = '';
    h += '<div class="uptop"><div class="uptitle"><b>' + (pickTarget === 'vs' ? 'Velg enemy i duellen' : 'Velg unit') + '</b><button class="btn" data-act="pickclose">Lukk</button></div>' +
      '<input type="search" id="upq" placeholder="Filtrer: skriv navn på unit eller civ, for eksempel shotel eller Goths" autocomplete="off" aria-label="Filtrer units">' +
      '<div class="upjump"><span class="lbl">Hopp til</span>' + P.order.map(function (r) { return '<button class="chip" data-pj="' + r + '">' + esc(A.ROLE_NAME[r]) + '</button>'; }).join('') + '</div>' +
      '<p class="upnote">Units på samme rad hører sammen: pilen viser upgraden til neste nivå.</p></div><div class="upbody" id="upbody">';
    P.order.forEach(function (r) {
      var ls = P.secs[r], n = 0; ls.forEach(function (L) { n += L.members.length; });
      h += '<section class="upsec" data-sec="' + r + '"><h3 class="uph"><span>' + esc(A.ROLE_NAME[r]) + '</span><small>' + n + ' units</small></h3>';
      var mode = null;
      ls.forEach(function (L) {
        if (L.common !== mode) { mode = L.common; h += '<div class="upsub">' + (mode ? 'Vanlige units, som mange civs har' : 'Unique og regional units, som bare enkelte civs har') + '</div>'; }
        h += '<div class="upline' + (L.members.some(function (x) { return x.name === sel; }) ? ' cur' : '') + '" data-key="' + esc(L.key) + '"><span class="upwho">' + esc(L.who) + '</span><span class="upch">' + lineHtml(L, sel, 'data-pk') + '</span></div>';
      });
      h += '</section>';
    });
    return h + '<p class="muted" id="upnone" hidden style="padding:14px">Ingen treff.</p><div class="upend"></div></div>';
  }
  var pickTarget = 'unit', upick = document.getElementById('upick'), upbox = document.getElementById('upbox');
  function openPicker(target) {
    pickTarget = target; upbox.innerHTML = pickerHtml(target === 'vs' ? S.vs : S.unit); upick.hidden = false;
    var cur = upbox.querySelector('.upline.cur'), body = document.getElementById('upbody');
    if (cur) { pickScroll(cur.closest('.upsec')); var cr = cur.getBoundingClientRect(), br = body.getBoundingClientRect(); if (cr.bottom > br.bottom - 20) body.scrollTop += cr.top - br.top - 110; }
    var q = document.getElementById('upq'); q.focus();
    q.addEventListener('input', function () { filterPicker(q.value); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var b = bestPick(q.value); if (b) { e.preventDefault(); choosePick(b); } } });
  }
  /* Ruller listen slik at overskriften til typen havner helt øverst. */
  function pickScroll(sec) {
    var body = document.getElementById('upbody'); if (!sec || !body) return;
    body.scrollTop = sec.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
  }
  function closePicker() { upick.hidden = true; upbox.innerHTML = ''; }
  function filterPicker(q) {
    q = A.norm(q); var any = false;
    upbox.querySelectorAll('.upsec').forEach(function (sec) {
      var vis = 0;
      sec.querySelectorAll('.upline').forEach(function (l) { var ok = !q || l.dataset.key.indexOf(q) >= 0; l.hidden = !ok; if (ok) vis++; });
      sec.querySelectorAll('.upsub').forEach(function (s) { var n = s.nextElementSibling, ok = false; while (n && n.classList.contains('upline')) { if (!n.hidden) ok = true; n = n.nextElementSibling; } s.hidden = !ok; });
      sec.hidden = !vis; if (vis) any = true;
    });
    document.getElementById('upnone').hidden = any; document.getElementById('upbody').scrollTop = 0;
  }
  function bestPick(q) {
    q = A.norm(q); if (!q) return null;
    var bs = [].slice.call(upbox.querySelectorAll('.upline:not([hidden]) .upu')), n = function (b) { return A.norm(b.dataset.pk); };
    return (bs.find(function (b) { return n(b) === q; }) || bs.find(function (b) { return n(b).indexOf(q) === 0; }) || bs.find(function (b) { return n(b).indexOf(q) >= 0; }) || bs[0] || { dataset: {} }).dataset.pk || null;
  }
  function choosePick(name) { if (pickTarget === 'vs') S.vs = name; else S.unit = name; closePicker(); persist(); render(); }
  function pickBtn(target, u, label) {
    var L = pickData().lineOf[u.name];
    return '<div class="pick"><span class="lbl">' + label + '</span><button class="upbtn" data-act="pick-' + target + '" aria-haspopup="dialog"><span>' + esc(u.name) + '</span><small>Bytt unit</small></button>' +
      (L && L.members.length > 1 ? '<div class="upsame"><span class="lbl">Samme line</span><span class="upch">' + lineHtml(L, u.name, target === 'vs' ? 'data-pkv' : 'data-pku') + '</span></div>' : '') + '</div>';
  }
  function findUnit(n) { return model.unitList.find(function (u) { return u.name === n; }); }
  function vKontre() {
    var u = findUnit(S.unit) || findUnit('Knight') || model.unitList[0], v = findUnit(S.vs) || findUnit('Pikeman') || model.unitList[1];
    var h = intro('Counter: hva slår hva?', 'Velg en unit for å se hva den er god mot, hva som slår den, og tallene bak. Nederst står en tabell over alle unit-typer mot hverandre.');
    h += '<section class="card"><div class="picker">' + pickBtn('unit', u, 'Valgt unit') + '</div></section>';
    var bonus = u.attacks.filter(function (a) { return a.Class !== 3 && a.Class !== 4 && a.Class !== 31 && a.Amount > 0 && CLASS_NO[a.Class]; });
    var statsCard = card('', 'Grunnstats for ' + esc(u.name), 'Tallene uniten har før upgrades og bonuser. ' + esc(A.ROLE_NAME[u.role]) + (u.bldName ? ', lages i ' + esc(u.bldName) + (u.age ? ' fra ' + esc(age(u.age)) : '') : '') + '.',
      '<div class="head" style="margin-bottom:10px"><span class="tag acc">' + esc(A.ROLE_NAME[u.role]) + '</span><span>Pris: ' + cost(u.cost) + '</span></div>' +
      '<div class="stats">' + [['HP', u.hp], ['Attack', u.atk], ['Armor (melee / pierce)', u.ma + ' / ' + u.pa], ['Range', u.range || 'melee'], ['Speed', u.speed], ['Reload time (sek)', u.reload || '–'], ['Train time', u.train ? u.train + ' s' : '–']]
        .map(function (s) { return '<div class="stat"><span>' + s[0] + '</span><b>' + esc(s[1]) + '</b></div>'; }).join('') + '</div>' +
      (bonus.length ? '<p style="margin:12px 0 0"><b>Bonus damage (ekstra skade mot bestemte typer):</b> ' + bonus.map(function (a) { return '+' + a.Amount + ' mot ' + esc(CLASS_NO[a.Class]); }).join(', ') + '</p>' : '') +
      '<p class="small muted" style="margin:8px 0 0">Kan lages av ' + (u.civs.length > 8 ? u.civs.length + ' civs' : esc(u.civs.join(', ') || 'ingen')) + '.</p>', 'stats');

    if (A.ROLES.indexOf(u.role) >= 0) {
      var rel = A.ROLES.map(function (r) { return { r: r, m: A.M(u.role, r), back: A.M(r, u.role) }; });
      var good = rel.filter(function (x) { return x.m > 0; }).sort(function (a, b) { return b.m - a.m; });
      var bad = rel.filter(function (x) { return x.back > 0; }).sort(function (a, b) { return b.back - a.back; });
      var li = function (x, mine) {
        var w = mine ? A.why(u.role, x.r) : A.why(x.r, u.role), m = mine ? x.m : x.back;
        return '<div class="row"><span class="mark ' + (mine ? 'good' : 'bad') + '" style="' + (m > 1 ? '' : 'opacity:.6') + '">' + (m > 1 ? 'Klart' : 'Litt') + '</span><div class="body"><div class="t">' + esc(A.ROLE_NAME[x.r]) + ' <span class="muted small" style="font-weight:400">f.eks. ' + esc(A.ROLE_EX[x.r] || '') + '</span></div><div class="s">' + esc(cap(w)) + '.</div></div></div>';
      };
      /* Det man oftest slår opp midt i et game: hva counterer uniten enemyen lager? Derfor først. */
      h += '<div class="grid2">' + card('bad', 'Slik counterer du ' + esc(u.name), 'Disse typene slår ' + esc(u.name) + '. Lag dem når enemyen har ' + esc(u.name) + '.', '<div class="rows">' + (bad.map(function (x) { return li(x, false); }).join('') || '<p class="muted">Ingenting spesielt.</p>') + '</div>') +
        card('good', esc(u.name) + ' er sterk mot', 'Lag ' + esc(u.name) + ' når enemyen har disse. «Klart» betyr tydelig fordel, «Litt» betyr liten fordel.', '<div class="rows">' + (good.map(function (x) { return li(x, true); }).join('') || '<p class="muted">Ingenting spesielt.</p>') + '</div>') + '</div>';
    } else {
      h += '<section class="card"><p class="muted" style="margin:0">' + (u.role === 'treb' ? 'Brukes mot buildings på lang avstand. Trenger beskyttelse mot alt Cavalry.' : 'Special unit uten faste counter-regler.') + '</p></section>';
    }

    h += statsCard;
    var d = A.duel(u, v);
    var t = function (x) { return isFinite(x) ? x.toFixed(1) + ' s' : '–'; };
    var verdict = !isFinite(d.ratio) ? 'Kan ikke regnes ut' : d.ratio > 1.15 ? esc(u.name) + ' vinner ressurs for ressurs' : d.ratio < 0.87 ? esc(v.name) + ' vinner ressurs for ressurs' : 'Omtrent jevnt ressurs for ressurs';
    h += card('', 'Duell: ' + esc(u.name) + ' mot ' + esc(v.name), 'Hva skjer når de to slåss med grunnstats? Velg enemy under.',
      '<div class="picker" style="margin-bottom:12px">' + pickBtn('vs', v, 'Enemy i duellen') + '</div>' +
      '<div class="tw"><table><thead><tr><th></th><th>Skade per treff</th><th>Treff for å drepe</th><th>Tid for å drepe</th><th>Pris</th></tr></thead><tbody>' +
      '<tr><td><b>' + esc(u.name) + '</b></td><td>' + d.ab.dmg + '</td><td>' + d.ab.hits + '</td><td>' + t(d.ab.ttk) + '</td><td>' + cost(u.cost) + '</td></tr>' +
      '<tr><td><b>' + esc(v.name) + '</b></td><td>' + d.ba.dmg + '</td><td>' + d.ba.hits + '</td><td>' + t(d.ba.ttk) + '</td><td>' + cost(v.cost) + '</td></tr></tbody></table></div>' +
      '<p style="margin:10px 0 0"><span class="mark acc">Resultat</span> <b>' + verdict + '.</b></p><p class="note" style="margin:8px 0 0">Begge står stille og slåss. Range, fart, mikro, blast damage, upgrades og bonuser er ikke med, så bruk listene over for det taktiske bildet.</p>', 'duel');

    h += card('', 'Hele counter-tabellen: alle typer mot hverandre', 'Les radvis. Grønt betyr at raden vinner over kolonnen, rødt at den taper. Raden for ' + esc(u.name) + ' er markert.',
      '<div class="tw"><table class="mx"><thead><tr><th></th>' + A.ROLES.map(function (r) { return '<th><span>' + esc(A.ROLE_NAME[r]) + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
      A.ROLES.map(function (r) {
        return '<tr' + (r === u.role ? ' class="hl"' : '') + '><th class="r">' + esc(A.ROLE_NAME[r]) + '</th>' + A.ROLES.map(function (c) { var m = A.M(r, c); return '<td class="m' + m + '" title="' + esc(A.ROLE_NAME[r] + ' mot ' + A.ROLE_NAME[c]) + '">' + (m > 0 ? '+' + m : m < 0 ? '−' + (-m) : '·') + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>', 'matrix');

    h += card('', 'Ordliste for nye spillere', 'Ord som går igjen i appen.',
      '<ul class="clean"><li><b>Unit line (for eksempel Knight-line):</b> én unit med upgradene sine, for eksempel Knight → Cavalier → Paladin.</li><li><b>Tech-tre:</b> oversikten over hvilke units og upgrades en civ har. Ingen har alt.</li><li><b>Age:</b> Dark Age, Feudal Age, Castle Age og Imperial Age. Nye units og upgrades låses opp for hver Age. Du går opp i Town Center.</li><li><b>Counter:</b> en unit som slår en annen billig, for eksempel Spearmen mot Cavalry.</li><li><b>Gold-units og trash:</b> sterke units koster Gold. Spearmen, Skirmishers og Scout Cavalry koster ikke Gold og kalles trash. De er viktige i late game når Gold tar slutt.</li><li><b>Pierce armor:</b> armor som bare virker mot arrows. Melee armor virker mot sverd og spyd.</li><li><b>Unique Unit:</b> unit bare én civ har. Lages i Castle.</li><li><b>Mikro:</b> å styre unitene manuelt i kamp, for eksempel skyte og trekke seg unna.</li></ul>');
    return h;
  }

  /* ================= OPPGRADERINGER ================= */
  function vOpp() {
    var c = model.civs[S.upCiv] || meCiv();
    var lines = c.lines.filter(function (l) { return l.role !== 'special'; }).slice().sort(function (a, b) { return (BLD_ORDER.indexOf(a.bld) + 99) % 99 - (BLD_ORDER.indexOf(b.bld) + 99) % 99 || b.score - a.score; });
    var l = lines.find(function (x) { return x.rootName === S.upLine; }) || c.threats[0].line;
    var h = intro('Upgrades: hva kjøper du først?', 'Velg civs og uniten du lager. Du får alle upgradene som gjør uniten bedre, i anbefalt rekkefølge per Age, med pris og forklaring.');
    h += '<section class="card"><div class="picker"><div class="pick"><label for="sel-upciv">Civs</label><select id="sel-upciv">' + civOpts(c.key) + '</select></div>' +
      '<div class="pick"><label for="sel-upline">Uniten du lager</label><select id="sel-upline">' + lines.map(function (x) { return '<option value="' + esc(x.rootName) + '"' + (x === l ? ' selected' : '') + '>' + esc(x.top.name) + ' (' + x.grade + ', ' + GRADE_WORD[x.grade].toLowerCase() + ')</option>'; }).join('') + '</select></div></div></section>';
    h += card('info', l.chain.map(function (u) { return esc(u.name); }).join(' → ') + ' hos ' + esc(c.name) + ' ' + gw(l), 'Hvorfor ' + esc(c.name) + ' får karakteren ' + l.grade + ' på denne linja:', whyGrade(c, l, 4), 'grades');
    h += card('rec', 'Kjøp i denne rekkefølgen', 'Tallene viser rekkefølgen innenfor hver Age. Rødt kryss betyr at ' + esc(c.name) + ' ikke har upgraden.',
      planHtml(c, l, false) + '<p class="note" style="margin:12px 0 0">Kjøp unit-upgraden når du har 8–10 units eller mer. Før det gir flere units mer for pengene.</p>', 'upg');
    h += card('', 'Tommelfingerregler', 'Gjelder for alle civs.', '<ul class="clean"><li>Kjøp bare upgrades til unitene du faktisk lager. Én godt upgradet army slår to halvveis upgradede.</li><li>Attack først mot melee, armor først når enemyen skyter på deg.</li><li>Ballistics og Thumb Ring er verdt mer enn neste armor-nivå for Archers.</li><li>Bloodlines lønner seg fra første Scout Cavalry hvis du blir på Cavalry.</li></ul>');
    return h;
  }

  /* ================= TIER LIST (vinnerprosent fra ranked) ================= */
  var RKS = 'aoe2speider.rk';
  var RANKS = null, RK = (function () { var d = { l: null, lFor: '', m: '*', b: '*', all: false }; try { var o = JSON.parse(localStorage.getItem(RKS)); if (o) { d.l = o.l || null; d.lFor = o.lFor || ''; d.m = o.m || '*'; d.b = o.b || '*'; } } catch (e) { /* uten lagring huskes ikke valgene */ } return d; })();
  var RK_MAPS = 7, MODE_ORDER = ['1v1', '2v2', '3v3', '4v4', 'team'];
  function rkSave() { try { localStorage.setItem(RKS, JSON.stringify({ l: RK.l, lFor: RK.lFor, m: RK.m, b: RK.b })); } catch (e) { /* valg huskes ikke uten lagring */ } }
  function kampKey() { var n = Math.max(S.nT, S.nF); return n + 'v' + n; }
  function rkModes() { return MODE_ORDER.filter(function (k) { return RANKS && RANKS.ladders[k]; }); }
  /* Modus følger Kamp-siden (3 mot 3 gir 3v3), til du velger noe annet selv. Valget gjelder til gamet på Kamp endrer størrelse. */
  function rkLadder() {
    var modes = rkModes(), want = RK.l && RK.lFor === kampKey() ? RK.l : kampKey();
    if (modes.indexOf(want) >= 0) return want;
    if (want !== '1v1' && modes.indexOf('team') >= 0) return 'team';
    return modes[0];
  }
  function modeName(k) { return k === 'team' ? 'Team games' : k; }
  function rkMatchMap(name) {
    var n = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, ''); if (!n || !RANKS) return null;
    var hit = null; rkModes().forEach(function (k) { Object.keys(RANKS.ladders[k].maps).forEach(function (m) { if (!hit && m !== '*' && m.toLowerCase().replace(/[^a-z0-9]/g, '') === n) hit = m; }); });
    return hit;
  }
  function pct(x) { return (x * 100).toFixed(1).replace('.', ','); }
  function rkRows(lad, m, b) {
    var L = RANKS && RANKS.ladders[lad]; if (!L) return null;
    var mp = L.maps[m] || L.maps['*'], cv = (mp && (mp[b] || mp['*'])) || {}, rows = [], tot = 0;
    Object.keys(cv).forEach(function (k) { tot += cv[k][0]; });
    Object.keys(cv).forEach(function (k) {
      var c = model.findCiv(k) || model.civs[k]; if (!c) return;
      var n = cv[k][0], w = cv[k][1], p = w / n;
      /* Små utvalg trekkes mot 50 %, så én heldig uke ikke gir topplassering. */
      var adj = (w + 60) / (n + 120), moe = 1.96 * Math.sqrt(Math.max(p * (1 - p), 0.05) / n);
      rows.push({ c: c, n: n, w: w, p: p, adj: adj, moe: moe, pick: tot ? n / tot : 0 });
    });
    rows.sort(function (a, b) { return b.adj - a.adj; });
    /* Tier etter hvor langt civen ligger fra de andre (z-verdi), men bare når forskjellen også er merkbar. */
    var ok = rows.filter(function (r) { return r.n >= 40; }), mu = 0, sd = 0;
    ok.forEach(function (r) { mu += r.adj / ok.length; });
    ok.forEach(function (r) { sd += (r.adj - mu) * (r.adj - mu) / Math.max(1, ok.length - 1); }); sd = Math.sqrt(sd) || 0.01;
    rows.forEach(function (r, i) {
      var z = (r.adj - mu) / sd; r.rank = i + 1;
      r.tier = r.n < 40 ? null : z >= 1.3 && r.adj >= 0.515 ? 'S' : z >= 0.5 && r.adj >= 0.505 ? 'A' : z <= -1.3 && r.adj <= 0.485 ? 'D' : z <= -0.5 && r.adj <= 0.495 ? 'C' : 'B';
    });
    return { rows: rows, games: tot };
  }
  function vRang() {
    if (!RANKS) return intro('Tier list', 'Vinnerprosent per civ i ranked.') + card('', 'Ingen rangeringsdata ennå', '', '<p style="margin:0">Datafilen med kampstatistikk er ikke lastet. Den kommer med neste oppdatering av appen.</p>');
    var lad = rkLadder(), L = RANKS.ladders[lad];
    var maps = Object.keys(L.maps).filter(function (k) { return k !== '*'; }).sort(function (a, b) { return sum(L.maps[b]) - sum(L.maps[a]); });
    function sum(mp) { var s = 0, cv = mp['*'] || {}; Object.keys(cv).forEach(function (k) { s += cv[k][0]; }); return s; }
    /* Mapet du har valgt, beholdes når du bytter modus. Mangler det data i denne modusen, vises alle maps. */
    var em = RK.m !== '*' && L.maps[RK.m] ? RK.m : '*', missing = RK.m !== '*' && em === '*';
    var R = rkRows(lad, em, RK.b), rows = R.rows;
    var chip = function (attr, val, cur, txt) { return '<button class="chip' + (val === cur ? ' on' : '') + '" ' + attr + '="' + esc(val) + '">' + txt + '</button>'; };
    var bn = RANKS.buckets || {};
    var h = '<section class="intro rkintro"><h1>Tier list</h1><p>Hvilke civs vinner mest i ranked nå. Patch ' + esc(RANKS.patch) + ', ' + R.games.toLocaleString('nb-NO') + ' civ-valg fra ' + Number(RANKS.matches).toLocaleString('nb-NO') + ' kamper. Oppdatert ' + esc(fmtDate(String(RANKS.generated).slice(0, 10))) + '.</p></section>';
    var shownMaps = maps.slice(0, RK_MAPS); if (RK.m !== '*' && shownMaps.indexOf(RK.m) < 0) shownMaps.push(RK.m);
    var mchip = function (m) { return '<button class="chip' + (m === RK.m ? ' on' : '') + (m === RK.m && missing ? ' nodata' : '') + '" data-rkm="' + esc(m) + '">' + esc(m) + '</button>'; };
    var filt = '<section class="card rkfilt">' +
      '<div class="rkf"><span class="lbl">Modus</span><div class="chips">' + rkModes().map(function (k) { return chip('data-rkl', k, lad, k === 'team' ? 'Team' : esc(k)); }).join('') + '</div></div>' +
      '<div class="rkf"><span class="lbl">Map</span><div class="chips">' + chip('data-rkm', '*', RK.m, 'Alle maps') + shownMaps.map(mchip).join('') +
        (maps.length > shownMaps.length ? '<select class="rksel" id="rk-more" aria-label="Flere maps"><option value="">Flere …</option>' + maps.slice(RK_MAPS).filter(function (m) { return shownMaps.indexOf(m) < 0; }).map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('') + '</select>' : '') + '</div></div>' +
      '<div class="rkf"><span class="lbl">Rating</span><div class="chips">' + chip('data-rkb', '*', RK.b, 'Alle') + ['lav', 'mid', 'hoy'].map(function (b) { return chip('data-rkb', b, RK.b, esc(bn[b] || b)); }).join('') + '</div></div>' +
      (missing ? '<p class="small" style="margin:0"><span class="mark warn">Ingen data</span> for ' + esc(RK.m) + ' i ' + esc(modeName(lad)) + ' ennå. Viser alle maps. Valget ditt er husket og brukes igjen i modusene som har data.</p>' : '') + '</section>';
    /* Civene i gamet ditt (fra Kamp-siden) først, så de er raske å finne. */
    var mine = S.team.slice(0, S.nT), foes = S.foes.slice(0, S.nF), byKey = {};
    rows.forEach(function (r) { byKey[r.c.key] = r; });
    var gameCiv = function (k, side) { var r = byKey[k], c = model.civs[k]; if (!c) return ''; return '<button class="rkg ' + side + '" data-civ="' + esc(k) + '">' + emblem(c, 26) + '<span class="rkgn">' + esc(c.name) + '</span>' + (r ? '<span class="rkgp ' + (r.p >= 0.5 ? 'up' : 'dn') + '">' + pct(r.p) + ' %</span>' + (r.tier ? '<span class="g g' + r.tier + '">' + r.tier + '</span>' : '') + '<span class="rkgr">#' + r.rank + '</span>' : '<span class="muted small">ingen data</span>') + '</button>'; };
    h += '<section class="card rkgame"><h2>Civs i gamet ditt</h2><p class="sub">Fra valgene på Kamp-siden. Grønn ramme er ditt team, rød er enemies.</p><div class="rkgw">' +
      mine.map(function (k) { return gameCiv(k, 'me'); }).join('') + '<span class="rkvs">mot</span>' + foes.map(function (k) { return gameCiv(k, 'foe'); }).join('') + '</div></section>';
    h += filt;
    var good = rows.filter(function (r) { return r.tier; }), thin = rows.filter(function (r) { return !r.tier; });
    var maxD = 0.08;
    var row = function (r) {
      var d = Math.max(-maxD, Math.min(maxD, r.p - 0.5)), wbar = Math.abs(d) / maxD * 50;
      var inGame = mine.indexOf(r.c.key) >= 0 ? ' me' : foes.indexOf(r.c.key) >= 0 ? ' foe' : '';
      return '<tr class="rkr' + inGame + '" data-civ="' + esc(r.c.key) + '"><td class="rkn">' + r.rank + '</td><td class="rkc">' + emblem(r.c, 28) + '<span>' + esc(r.c.name) + '</span></td>' +
        '<td class="rkt">' + (r.tier ? '<span class="g g' + r.tier + '">' + r.tier + '</span>' : '') + '</td>' +
        '<td class="rkp"><b class="' + (r.p >= 0.5 ? 'up' : 'dn') + '">' + pct(r.p) + ' %</b><span class="rkbar"><i style="' + (d >= 0 ? 'left:50%' : 'right:50%') + ';width:' + wbar.toFixed(1) + '%" class="' + (d >= 0 ? 'up' : 'dn') + '"></i></span></td>' +
        '<td class="rkm"><span class="rksure ' + (r.moe <= 0.025 ? 'hi' : r.moe <= 0.045 ? 'mid' : 'lo') + '" title="Feilmargin ±' + pct(r.moe) + ' prosentpoeng">' + (r.moe <= 0.025 ? 'Høy' : r.moe <= 0.045 ? 'Middels' : 'Lav') + '</span></td><td class="rkg2">' + r.n.toLocaleString('nb-NO') + '</td></tr>';
    };
    var head = '<thead><tr><th>#</th><th>Civ</th><th>Tier</th><th>Vinner</th><th>Sikkerhet</th><th>Kamper</th></tr></thead>';
    var lim = RK.all || !narrow() ? good.length : 15;
    h += '<section class="card rklist"><h2>' + esc(modeName(lad)) + (em !== '*' ? ' på ' + esc(em) : '') + (RK.b !== '*' ? ', rating ' + esc(bn[RK.b] || RK.b) : '') + tip('rank') + '</h2>' +
      '<div class="tw"><table class="rk">' + head + '<tbody>' + good.slice(0, lim).map(row).join('') + '</tbody></table></div>' +
      (lim < good.length ? '<button class="btn" data-act="rkall" style="margin-top:10px;width:100%">Vis alle ' + good.length + ' civs</button>' : '') +
      (thin.length ? '<p class="small muted" style="margin:12px 0 0">For få kamper til å rangere (under 40): ' + thin.map(function (r) { return esc(r.c.name) + ' (' + r.n + ')'; }).join(', ') + '.</p>' : '') + '</section>';
    h += card('', 'Slik leser du listen', '', '<ul class="clean"><li><b>Vinner</b> er hvor ofte civen vant kampene sine. 50 % er gjennomsnittet. Over 52 % er sterkt, under 48 % er svakt.</li><li><b>Sikkerhet</b> sier hvor mye du kan stole på tallet. <b>Høy</b>: mange kamper, tallet bommer med høyst 2–3 prosentpoeng. <b>Middels</b>: kan bomme med opptil 4–5. <b>Lav</b>: få kamper, se det som en pekepinn. Hold pekeren over for nøyaktig feilmargin.</li><li><b>Tier</b> sammenligner civene med hverandre: S er blant de klart beste, D blant de klart svakeste. Tier og rekkefølgen tar også hensyn til antall kamper: civs med få kamper trekkes mot 50 %, så de ikke havner øverst ved flaks.</li><li>Tallene kommer fra et utvalg ranked-kamper siden patch ' + esc(RANKS.patch) + ', hentet fra spillets offentlige API og regnet ut av appen. Civs som vinner mye, er ofte sterke på akkurat det mapet, men spilleren betyr mer enn civen.</li></ul>');
    return h;
  }

  /* ================= LIVE OG DATA ================= */
  function vLive() {
    var st = Live.state, cfg = Live.cfg, m = model.meta;
    var h = intro('Live og data', 'Legg inn spillernavnet ditt og slå på live-modus, så fyller appen inn civene automatisk når du starter et game.');
    h += '<!--LIVECARD-->';
    h += card('', 'Patch-data: hvor kommer tallene fra?', 'Appen bruker patch ' + esc(m.patch) + ', datert ' + esc(fmtDate(m.date)) + '.' + (m.override ? ' Oppdatert automatisk.' : ''),
      '<p class="small muted" style="margin:0 0 10px">Units, tech-trær, kostnader og bonustekster hentes fra det åpne datasettet til aoe2techtree (SiegeEngineers), som oppdateres ved hver patch. Karakterer, trusler og anbefalinger regnes ut på nytt fra disse dataene hver gang appen starter. Counter-reglene og forklaringene til standard-upgrades (Bloodlines, Bracer og lignende) er skrevet for patch 188329 og endres ikke av seg selv.</p>' +
      '<p style="margin:0 0 10px"><b>App-versjon ' + APP_VERSION + '</b> <span class="muted">(' + APP_DATE + (st.web ? (window.AOE_HOSTED ? ', nettversjon som oppdaterer seg selv' : ', nedlastet fil') : '') + ')</span></p>' +
      '<button class="btn" data-act="checkdata"' + ((st.app && st.perm === 'granted') || st.web ? '' : ' disabled') + '>Se etter ny patch-data nå</button> <span class="small muted">' + esc(st.dataMsg) + '</span>' +
      '<p class="small muted" style="margin:12px 0 0">Spilldata: aoe2techtree av SiegeEngineers (MIT-lisens). Age of Empires II © Microsoft Corporation. AoE2 Speider er et uoffisielt hobbyverktøy laget under Microsofts <a href="https://www.xbox.com/en-US/developers/rules" target="_blank" rel="noopener noreferrer">Game Content Usage Rules</a> og er ikke tilknyttet eller støttet av Microsoft.</p>');

    if (window.AOE_HOSTED) {
      var P = window.AOE_PWA || {};
      h += card('rec', 'Installer som app', 'Få AoE2 Speider med eget ikon og eget vindu. Appen oppdaterer seg selv hver gang den åpnes med nett, og virker også uten nett.',
        (P.installed ? '<p style="margin:0"><span class="mark good">Installert</span> Du bruker appen nå.</p>'
          : P.canInstall ? '<button class="btn pri" data-act="pwainstall">Installer AoE2 Speider</button>'
          : '<p style="margin:0">I Chrome eller Edge: klikk installer-ikonet helt til høyre i adressefeltet, eller åpne menyen og velg «Installer AoE2 Speider». På mobil: velg «Legg til på startskjermen» i nettlesermenyen.</p>') +
        '<p class="small muted" style="margin:10px 0 0">Appen er en nettside som kjører i nettleserens sandkasse. Den installerer ikke noe program, kan ikke lese filene dine og krever ingen konto. <a href="nedlasting/AoE2-Speider.html" download>Last ned som én fil</a> hvis du heller vil ha en kopi som virker helt uten nett.</p>');
    }

    var b = '';
    if (!st.ready) b += '<p class="muted" style="margin:0">Sjekker om appen kjører som PC-app …</p>';
    else if (!st.app && !st.web) {
      b += '<p style="margin:0 0 8px">Live-modus virker bare når AoE2 Speider er installert som PC-app fra Claude-skrivebordsappen, fordi en vanlig nettside ikke får lov til å hente data fra andre nettsteder.</p>';
      if (st.installState === 'available') b += '<button class="btn pri" data-act="install">Installer som PC-app</button>';
      else if (st.installState === 'installed') b += '<button class="btn pri" data-act="install">Åpne PC-appen</button>';
      else b += '<p class="note">Åpne denne siden i Claude-skrivebordsappen og velg «Install as app» i menyen til siden.</p>';
      b += '<p class="small muted" style="margin:10px 0 0">Uten live-modus velger du civs selv under Kamp. Det tar noen sekunder på lasteskjermen.</p>';
    } else {
      var on = Live.isOn();
      b += '<div><span class="lbl">1. Ditt spillernavn</span><p style="margin:4px 0 8px">' + (cfg.profileId ? '<b>' + esc(cfg.profileName || 'Profil') + '</b> <span class="muted">ID ' + esc(cfg.profileId) + '</span>' : '<span class="muted">Ikke valgt ennå. Skriv navnet ditt i AoE2, trykk Søk og velg deg selv i listen. Det lagres på denne enheten.</span>') + '</p>' +
        '<div class="picker"><div class="pick"><label for="prof-q">Søk på spillernavn, eller lim inn profil-ID</label><input type="text" id="prof-q" maxlength="40" placeholder="Navnet ditt i spillet" autocomplete="off"></div><button class="btn" data-act="profsearch"' + (on || st.web ? '' : ' disabled') + '>' + (S.searching ? 'Søker …' : 'Søk') + '</button></div>';
      if (S.profiles) b += '<div class="chips" style="margin-top:10px">' + (S.profiles.length ? S.profiles.map(function (p) { return '<button class="chip" data-prof="' + esc(p.id) + '" data-name="' + esc(p.name) + '">' + esc(p.name) + (p.country ? ' · ' + esc(p.country.toUpperCase()) : '') + (p.games ? ' · ' + esc(p.games) + ' kamper' : '') + '</button>'; }).join('') : '<span class="muted small">Ingen treff. Prøv profil-ID-en fra adressen til profilen din på aoe2companion.com.</span>') + '</div>';
      b += '</div>';
      b += '<div style="margin-top:16px"><span class="lbl">2. Live-modus</span></div><p style="margin:4px 0 10px">Status: ' + (on ? '<span class="mark good">På</span>' : '<span class="mark">Av</span>') + (st.lastPoll ? ' <span class="small muted">sist sjekket ' + esc(new Date(st.lastPoll).toLocaleTimeString('no')) + '</span>' : '') + '</p>';
      if (!on && st.web) b += '<p class="small" style="margin:0 0 10px">Når du slår på, spør appen aoe2companion om kampen din hvert 20. sekund, direkte fra nettleseren. Ingenting installeres, og appen leser ikke spillet.</p><button class="btn pri" data-act="liveon">Slå på live-modus</button>';
      else if (!on) b += '<p class="small" style="margin:0 0 10px">Når du slår på, spør appen om tillatelsen «full access». Den brukes til én ting: å kjøre <code>curl</code> mot data.aoe2companion.com (kampen din) og GitHub (patch-data). Appen leser ikke spillet, minnet eller andre filer, og skriver bare midlertidige nedlastinger i temp-mappen.</p><button class="btn pri" data-act="liveon">Slå på live-modus</button>';
      else b += (Live.turboLeft() ? '<p style="margin:0 0 10px"><span class="mark good">Hurtigsjekk</span> hvert 5. sekund, ' + mmss(Live.turboLeft()) + ' igjen. Stopper av seg selv når kampen er funnet.</p><button class="btn" data-act="turbooff">Stopp hurtigsjekk</button> '
          : '<p class="small" style="margin:0 0 10px">Trykk «Klar for game» rett før du starter et game. Da sjekker appen hvert 5. sekund i 5 minutter, så civene er fylt inn nesten med en gang kampen starter.</p><button class="btn pri" data-act="turbo"' + (cfg.profileId ? '' : ' disabled title="Velg spillerprofil først"') + '>Klar for game</button> ') +
        '<button class="btn" data-act="poll">Sjekk nå</button> <button class="btn" data-act="liveoff">Slå av live-modus</button>' +
        '<p class="small" style="margin:12px 0 0"><label class="archk"><input type="checkbox" data-act="ar-auto"' + (AR.pref.auto ? ' checked' : '') + '> Start auto-rull når et game blir funnet</label> Kamp-siden ruller da rolig nedover planen. Bruker du musa, pauser den, og den fortsetter etter 30 sekunder uten aktivitet.</p>';
      if (st.match) {
        var mt = st.match;
        b += '<div style="margin-top:14px"><span class="lbl">' + (mt.ongoing ? 'Pågående kamp' : 'Siste kamp (ferdig)') + '</span><p style="margin:4px 0 0">' + esc([mt.me.civ].concat(mt.allies.map(function (e) { return e.civ; })).join(', ')) + ' mot ' + esc(mt.enemies.map(function (e) { return e.civ + (e.name ? ' (' + e.name + ')' : ''); }).join(', ')) + (mt.map ? ' på ' + esc(mt.map) : '') + '</p></div>';
      }
      if (st.app) b += '<div style="margin-top:14px"><span class="lbl">Vindu</span><p class="small muted" style="margin:4px 0 8px">«Alltid øverst» gjør vinduet smalt og legger det over spillet. Spillet må stå i vindusmodus uten kant (borderless), ikke eksklusiv fullskjerm.</p>' +
        (cfg.mode === 'overlay' ? '<button class="btn" data-act="overlayoff">Tilbake til vanlig vindu</button>' : '<button class="btn" data-act="overlayon">Alltid øverst, smalt vindu</button>') + '</div>';
    }
    if (st.error) b += '<p class="tag bad" style="margin-top:12px;white-space:normal">' + esc(st.error) + '</p>';
    if ((st.app || st.web) && st.raw) b += '<details style="margin-top:12px"><summary class="small muted">Feilsøking: siste svar fra nettet</summary><pre class="diag">' + esc(st.raw) + '</pre></details>';
    h = h.replace('<!--LIVECARD-->', card('', 'Live-modus: fyll inn civs automatisk', 'Henter kampen du er i, og setter opp begge team for deg, også i team games.', b));

    h += card('', 'Hva live-modus kan og ikke kan', '', '<ul class="clean"><li>Age of Empires II har ikke et offisielt live-API slik League of Legends har. Appen spør derfor fellesskapstjenesten aoe2companion hvert 20. sekund om kampen din.</li><li>Civene dukker normalt opp kort tid etter at kampen har startet. Du ser dem uansett på lasteskjermen, så manuelt valg er like raskt.</li><li>Appen ser ikke hva enemyen bygger underveis. Det må du scoute selv. Anbefalingene viser hva civen er sterkest på i gjeldende patch.</li><li>Tjenesten er uoffisiell og kan endre seg eller være nede. Da virker alt annet i appen som før.</li></ul>');
    return h;
  }

  /* ================= Ruting og hendelser ================= */
  var JUMPS = [[/^1\. Velg/, 'Civs'], [/^Hurtigoversikt/, 'Hurtig'], [/^2\. Oversikt/, 'Oversikt'], [/^3\. Viktigst/, 'Viktigst'], [/^3\. Teamets fokus/, 'Team-fokus'], [/^Strategi mot/, 'Strategi'], [/^Anbefaling: denne armyen|^Anbefalt army/, 'Army'],
    [/^Hva lager du mot hva/, 'Mot hva'], [/^Upgrades: kjøp/, 'Upgrades'], [/^Slik svarer/, 'Deres svar'], [/^Hvem på teamet/, 'Hvem tar hva'], [/^Team-combos dere/, 'Combos'], [/^Team-combos hos/, 'Deres combos'],
    [/^Team-strategi/, 'Team-strategi'], [/^Styrkene/, 'Styrker'], [/^Svakhetene/, 'Svakheter']];
  function render() {
    if (!model) return;
    if (S.view !== 'kamp' && AR.isOn()) AR.stop();
    hideTip();
    var v = S.view;
    document.body.setAttribute('data-view', v);
    setHeadH();
    app.innerHTML = tapText(v === 'folkeslag' ? vFolkeslag() : v === 'kontre' ? vKontre() : v === 'oppgraderinger' ? vOpp() : v === 'rangering' ? vRang() : v === 'live' ? vLive() : vKamp());
    /* Tabeller får kolonnenavn på hver celle, så de kan vises som kort på smal skjerm. */
    Array.prototype.forEach.call(app.querySelectorAll('table:not(.mx)'), function (tb) {
      var hs = [].map.call(tb.querySelectorAll('thead th'), function (th) { return th.textContent.replace(/!\s*$/, '').trim(); });
      if (!hs.length) return; tb.classList.add('stk');
      [].forEach.call(tb.querySelectorAll('tbody tr'), function (tr) { [].forEach.call(tr.children, function (td, i) { td.setAttribute('data-l', hs[i] || ''); }); });
    });
    /* Hurtigvalg til delene på Kamp-siden (vises på smal skjerm). */
    var jump = document.getElementById('jump'), jh = '';
    if (v === 'kamp' && !S.civ) Array.prototype.forEach.call(app.querySelectorAll('.card > h2, .fold > summary > h2'), function (h2, i) {
      var tx = h2.textContent, hit = JUMPS.find(function (j) { return j[0].test(tx); }); if (!hit) return;
      var cardEl = h2.closest('.card'); cardEl.id = 'j' + i; jh += '<button class="chip" data-jump="j' + i + '">' + hit[1] + '</button>';
    });
    jump.innerHTML = jh; jump.hidden = !jh;
    if (v !== 'live') linkify(app);
    Array.prototype.forEach.call(document.querySelectorAll('#nav a'), function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + v); });
    var bb = document.getElementById('backbtn'), top = stack[stack.length - 1];
    bb.hidden = !top;
    if (top) bb.textContent = (narrow() ? '← ' : '← Tilbake til ') + (top.view === 'folkeslag' && top.civ && model.civs[top.civ] ? model.civs[top.civ].name : VNAME[top.view]);
    pills();
  }
  function pills() {
    var m = model.meta, st = Live.state, pl = document.getElementById('pill-live');
    document.getElementById('pill-patch').innerHTML = 'Patch <b>' + esc(m.patch) + '</b> · ' + esc(fmtDate(m.date));
    if ((st.app || st.web) && Live.isOn()) { pl.hidden = false; pl.className = 'pill ' + (st.error ? 'err' : 'live'); pl.textContent = st.error ? 'Live: feil' : Live.turboLeft() ? 'Live: hurtigsjekk ' + mmss(Live.turboLeft()) : (st.match && st.match.ongoing ? 'Live: i kamp' : 'Live: venter på kamp'); }
    else pl.hidden = true;
  }
  /* Navigasjon som husker hvor du var: «tilbake» lander der du kom fra, og hver fane husker sin posisjon. */
  var stack = [], pos = {};
  var VNAME = { kamp: 'Kamp', folkeslag: 'Civs', kontre: 'Counter', oppgraderinger: 'Upgrades', rangering: 'Tier list', live: 'Live og data' };
  function key() { return S.view + (S.view === 'folkeslag' && S.civ ? ':' + S.civ : ''); }
  function leave() { pos[key()] = window.scrollY || document.documentElement.scrollTop || 0; }
  function flashCiv(k, center) {
    var el = null;
    Array.prototype.forEach.call(document.querySelectorAll('.civ'), function (x) { if (x.dataset.civ === k) el = x; });
    if (!el) return;
    if (center) el.scrollIntoView({ block: 'center' });
    el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1800);
  }
  function enter(restore, flash) {
    if (location.hash !== '#' + S.view) { try { location.hash = S.view; } catch (e) { /* hash er valgfritt */ } }
    render();
    var had = pos[key()] != null, y = restore && had ? pos[key()] : 0;
    window.scrollTo(0, y);
    requestAnimationFrame(function () { window.scrollTo(0, y); if (flash) flashCiv(flash, !had); });
  }
  function drill(fn) { leave(); stack.push({ view: S.view, civ: S.civ }); if (stack.length > 40) stack.shift(); fn(); delete pos[key()]; enter(false); }
  function back() {
    var s = stack.pop(); if (!s) return;
    var from = S.view === 'folkeslag' ? S.civ : null;
    leave(); S.view = s.view; S.civ = s.civ;
    enter(true, s.view === 'folkeslag' && !s.civ ? from : null);
  }
  function go(v) { leave(); S.view = v; enter(false); }
  function route() { var hh = (location.hash || '').replace('#', ''); if (VIEWS.indexOf(hh) >= 0) S.view = hh; }
  window.addEventListener('hashchange', function () {
    var hh = (location.hash || '').replace('#', '');
    if (VIEWS.indexOf(hh) < 0 || hh === S.view) return;
    leave(); stack = []; S.view = hh; enter(true);
  });
  document.getElementById('backbtn').addEventListener('click', back);

  /* «!»-forklaringer: vises bare mens pekeren (eller tastaturfokus) er på utropstegnet. */
  var pop = document.createElement('div'); pop.id = 'pop'; pop.hidden = true; pop.setAttribute('role', 'tooltip'); document.body.appendChild(pop);
  function showTip(el) {
    var html = TIPS[el.dataset.tip]; if (!html) return;
    pop.classList.remove('wide'); pop.innerHTML = tapText(html); pop.hidden = false;
    var r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var x = Math.max(12, Math.min(r.left - 8, window.innerWidth - pw - 12)), y = r.bottom + 8;
    if (y + ph > window.innerHeight - 8 && r.top - ph - 8 > 0) y = r.top - ph - 8;
    pop.style.left = x + 'px'; pop.style.top = Math.max(8, y) + 'px';
  }
  function hideTip() { pop.hidden = true; hoverEl = null; }
  var hoverEl = null, touchUI = false;
  var NOHOVER = !!(window.matchMedia && matchMedia('(hover: none)').matches);
  function narrow() { return !!(window.matchMedia && matchMedia('(max-width:720px)').matches); }
  function tapText(s) { return (NOHOVER || touchUI) ? s.replace(/Hold pekeren over/g, 'Trykk på').replace(/hold pekeren over/g, 'trykk på').replace(/Klikk for/g, 'Trykk for') : s; }
  document.addEventListener('pointerdown', function (e) { touchUI = e.pointerType === 'touch' || e.pointerType === 'pen'; }, true);
  function bubbleFor(el) {
    var d0 = el.dataset;
    if (!model) return '';
    if ((d0.civ && el.classList.contains('civ')) || d0.civtip) { var c = model.civs[d0.civ || d0.civtip]; return c ? civBubble(c) : ''; }
    if (d0.tech) return techBubble(d0.tech);
    if (d0.res) return '<div class="hd">' + esc(d0.res) + ' <span class="tag">ressurs</span></div><div class="k">Hvor du får det og hva det brukes til</div>' + esc(RES_NO[d0.res] || '');
    if (d0.bld) return bldBubble(d0.bld);
    if (d0.unit) return unitBubble(d0.unit);
    return '';
  }
  /* Berøringsskjerm: trykk åpner et info-ark nederst i stedet for hover-boble. */
  function openInfo(el) {
    var d0 = el.dataset, html = bubbleFor(el), more = '';
    if (!html) return false;
    if (d0.unit) more = '<button class="btn" data-unit="' + esc(d0.unit) + '">Se counter for ' + esc(d0.unit) + '</button>';
    else if (d0.civtip && model.civs[d0.civtip]) more = '<button class="btn" data-civ="' + esc(d0.civtip) + '">Åpne ' + esc(model.civs[d0.civtip].name) + '</button>';
    openDlg(html, more); return true;
  }
  function showCiv(el) {
    var html = bubbleFor(el);
    if (!html) return;
    pop.classList.add('wide'); pop.innerHTML = html; pop.hidden = false;
    var r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, W = window.innerWidth, H = window.innerHeight, x, y;
    var card0 = el.classList.contains('civ');
    if (card0 && r.right + 10 + pw <= W - 8) { x = r.right + 10; y = r.top; }
    else if (card0 && r.left - 10 - pw >= 8) { x = r.left - 10 - pw; y = r.top; }
    else { x = Math.max(12, Math.min(r.left - 8, W - pw - 12)); y = r.bottom + 8; if (y + ph > H - 8 && r.top - ph - 8 > 0) y = r.top - ph - 8; }
    pop.style.left = x + 'px'; pop.style.top = Math.max(8, Math.min(y, H - ph - 8)) + 'px';
  }
  document.addEventListener('mouseover', function (e) { if (touchUI) return; var c = e.target.closest && e.target.closest('.civ,[data-civtip],.ti,.unit[data-unit]'); if (c && c !== hoverEl) { hoverEl = c; showCiv(c); } });
  document.addEventListener('mouseout', function (e) { if (hoverEl && (!e.relatedTarget || !hoverEl.contains(e.relatedTarget))) hideTip(); });
  document.addEventListener('focusin', function (e) { var c = e.target.closest && e.target.closest('.civ,[data-civtip],.ti,.unit[data-unit]'); if (c && e.target.matches(':focus-visible')) { hoverEl = c; showCiv(c); } });
  document.addEventListener('focusout', function (e) { if (e.target.closest && e.target.closest('.civ,[data-civtip],.ti,.unit[data-unit]')) hideTip(); });
  document.addEventListener('mouseover', function (e) { if (touchUI) return; var t = e.target.closest && e.target.closest('.tip'); if (t) showTip(t); });
  document.addEventListener('mouseout', function (e) { var t = e.target.closest && e.target.closest('.tip'); if (t) hideTip(); });
  document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('tip') && e.target.matches(':focus-visible')) showTip(e.target); });
  document.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('tip')) hideTip(); });
  window.addEventListener('scroll', hideTip, true);

  /* Kort som slås sammen: husk valget. */
  document.addEventListener('toggle', function (e) { var d = e.target; if (d && d.dataset && d.dataset.fold) S.fold[d.dataset.fold] = d.open; }, true);

  /* Info-vindu (brukes av søket for upgrades, buildings og ressurser). */
  var dlg = document.getElementById('dlg'), dlgBody = document.getElementById('dlgbody');
  function openDlg(html, more) { dlgBody.innerHTML = html; document.getElementById('dlgmore').innerHTML = more || ''; dlg.hidden = false; dlg.scrollTop = 0; }
  function closeDlg() { dlg.hidden = true; }

  /* Søk i hele appen. */
  var gs = document.getElementById('gsearch'), gres = document.getElementById('gres'), gList = [];
  var KIND_NAME = { c: 'civ', u: 'unit', t: 'upgrade', b: 'building', r: 'ressurs' };
  function searchAll(q) {
    q = A.norm(q); if (!q || !model) return [];
    var out = [], seen = {};
    model.list.forEach(function (c) { if (A.norm(c.name).indexOf(q) >= 0) out.push({ k: 'c', n: c.key, label: c.name, r: A.norm(c.name).indexOf(q) }); });
    Object.keys(IDX).forEach(function (key) { var it = IDX[key]; if (seen[it.k + it.n] || A.norm(it.n).indexOf(q) < 0) return; seen[it.k + it.n] = 1; out.push({ k: it.k, n: it.n, label: it.n, r: A.norm(it.n).indexOf(q) + (it.k === 'u' ? 0 : 0.5) }); });
    return out.sort(function (a, b) { return a.r - b.r || a.label.length - b.label.length; }).slice(0, 10);
  }
  function showResults() {
    gList = searchAll(gs.value);
    if (!gs.value.trim()) { gres.hidden = true; return; }
    gres.innerHTML = gList.length ? gList.map(function (x, i) { return '<button class="gr' + (i === 0 ? ' on' : '') + '" data-gkind="' + x.k + '" data-gname="' + esc(x.n) + '"><span>' + esc(x.label) + '</span><small>' + KIND_NAME[x.k] + '</small></button>'; }).join('') : '<div class="small muted" style="padding:8px">Ingen treff.</div>';
    gres.hidden = false;
  }
  function pickResult(kind, name) {
    gres.hidden = true; gs.value = ''; gs.blur();
    if (kind === 'c') drill(function () { S.civ = name; S.view = 'folkeslag'; });
    else if (kind === 'u') drill(function () { S.unit = name; S.view = 'kontre'; });
    else if (kind === 't') openDlg(techBubble(name));
    else if (kind === 'b') openDlg(bldBubble(name));
    else if (kind === 'r') openDlg('<div class="hd">' + esc(name) + ' <span class="tag">ressurs</span></div><div class="k">Hvor du får det og hva det brukes til</div>' + esc(RES_NO[name] || ''));
  }
  gs.addEventListener('input', showResults);
  gs.addEventListener('focus', showResults);
  gs.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && gList[0]) { e.preventDefault(); pickResult(gList[0].k, gList[0].n); }
    else if (e.key === 'Escape') { gres.hidden = true; gs.blur(); }
  });
  document.addEventListener('mousedown', function (e) { if (!e.target.closest('.gs')) gres.hidden = true; });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); gs.focus(); }
    if (e.key === 'Escape') { closeDlg(); if (!upick.hidden) closePicker(); }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'rk-more') { if (t.value) { RK.m = t.value; rkSave(); render(); } return; }
    if (t.dataset.team != null) { S.team[+t.dataset.team] = t.value; S.tab = 0; S.liveNote = ''; }
    else if (t.dataset.foe != null) { S.foes[+t.dataset.foe] = t.value; S.tab = 0; S.liveNote = ''; }
    else if (t.id === 'sel-upciv') { S.upCiv = t.value; S.upLine = null; }
    else if (t.id === 'sel-upline') S.upLine = t.value;
    else return;
    persist(); render();
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'civ-q') { S.q = e.target.value; var gr = document.getElementById('civgrid'); if (gr) gr.innerHTML = civCards(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.id === 'prof-q') doProfileSearch();
    if (e.key === 'Escape') hideTip();
  });
  function doProfileSearch() {
    var el = document.getElementById('prof-q'), q = el ? el.value.trim() : '';
    if (!q) return;
    if (/^\d{3,12}$/.test(q)) { Live.setProfile(q, 'Profil ' + q); S.profiles = null; render(); return; }
    S.searching = true; render();
    Live.searchProfile(q).then(function (r) { S.profiles = r; }).catch(function (err) { S.profiles = []; Live.state.error = 'Søk feilet: ' + err.message; }).then(function () { S.searching = false; render(); });
  }
  document.addEventListener('click', function (e) {
    if (touchUI && !e.target.closest('#dlg,#upick')) {
      var tp = e.target.closest('.tip');
      if (tp && TIPS[tp.dataset.tip]) { e.preventDefault(); openDlg(tapText(TIPS[tp.dataset.tip])); return; }
      var ti = e.target.closest('.ti,[data-civtip],.unit[data-unit]');
      if (ti && openInfo(ti)) { e.preventDefault(); return; }
    }
    if (e.target.closest('summary') && e.target.closest('.tip')) { e.preventDefault(); return; }
    var jb = e.target.closest('[data-jump]');
    if (jb) { var jc = document.getElementById(jb.dataset.jump); if (jc) { if (jc.tagName === 'DETAILS') jc.open = true; window.scrollTo(0, jc.getBoundingClientRect().top + window.scrollY - document.querySelector('header.top').offsetHeight - 8); } return; }
    if (e.target.id === 'dlg') { closeDlg(); return; }
    if (e.target.id === 'upick') { closePicker(); return; }
    var t = e.target.closest('[data-unit],[data-civ],[data-act],[data-tab],[data-nt],[data-nf],[data-focus],[data-scope],[data-map],[data-gname],[data-pk],[data-pku],[data-pkv],[data-pj],[data-prof],[data-rkl],[data-rkm],[data-rkb]');
    if (!t) return;
    var d = t.dataset;
    if (d.unit) { closeDlg(); drill(function () { S.unit = d.unit; S.view = 'kontre'; }); return; }
    if (d.civ) { closeDlg(); drill(function () { S.civ = d.civ; S.view = 'folkeslag'; }); return; }
    if (d.tab) { S.tab = +d.tab; render(); return; }
    if (d.nt) { S.nT = cnt(d.nt); S.liveNote = ''; persist(); render(); return; }
    if (d.nf) { S.nF = cnt(d.nf); S.focus = Math.min(S.focus, S.nF - 1); S.liveNote = ''; persist(); render(); return; }
    if (d.focus) { S.focus = +d.focus; S.tab = 0; persist(); render(); return; }
    if (d.scope) { S.scope = d.scope; render(); return; }
    if (d.rkl) { RK.l = d.rkl; RK.lFor = kampKey(); rkSave(); render(); return; }
    if (d.rkm) { RK.m = d.rkm; rkSave(); render(); return; }
    if (d.rkb) { RK.b = d.rkb; rkSave(); render(); return; }
    if (d.map) { S.map = d.map; S.mapName = ''; persist(); render(); return; }
    if (d.pk) { choosePick(d.pk); return; }
    if (d.pku) { S.unit = d.pku; persist(); render(); return; }
    if (d.pkv) { S.vs = d.pkv; persist(); render(); return; }
    if (d.pj) { pickScroll(upbox.querySelector('[data-sec="' + d.pj + '"]')); return; }
    if (d.gname) { pickResult(d.gkind, d.gname); return; }
    if (d.prof) { Live.setProfile(d.prof, d.name); S.profiles = null; render(); return; }
    var a = d.act;
    if (a === 'swap') { var x = S.team; S.team = S.foes; S.foes = x; var n = S.nT; S.nT = S.nF; S.nF = n; S.focus = 0; S.tab = 0; S.liveNote = ''; persist(); render(); }
    else if (a === 'back') { var tp = stack[stack.length - 1]; if (tp && tp.view === 'folkeslag' && !tp.civ) back(); else { var from = S.civ; leave(); S.civ = null; enter(true, from); } }
    else if (a === 'playas') { drill(function () { S.team[0] = d.key; S.upCiv = d.key; S.tab = 0; S.scope = 'meg'; S.view = 'kamp'; }); persist(); }
    else if (a === 'playvs') { drill(function () { S.foes[Math.min(S.focus, S.nF - 1)] = d.key; S.tab = 0; S.scope = 'meg'; S.view = 'kamp'; }); persist(); }
    else if (a === 'liveon') Live.enable();
    else if (a === 'liveoff') Live.disable();
    else if (a === 'poll') Live.poll();
    else if (a === 'turbo') Live.turbo(true);
    else if (a === 'autoscroll') AR.toggle();
    else if (a === 'ar-pause') AR.pause();
    else if (a === 'ar-slower') AR.speed(-1);
    else if (a === 'ar-faster') AR.speed(1);
    else if (a === 'ar-stop') AR.stop();
    else if (a === 'ar-auto') { AR.setAuto(!AR.pref.auto); render(); }
    else if (a === 'turbooff') Live.turbo(false);
    else if (a === 'checkdata') Live.checkData(true);
    else if (a === 'profsearch') doProfileSearch();
    else if (a === 'overlayon') Live.setOverlay(true);
    else if (a === 'overlayoff') Live.setOverlay(false);
    else if (a === 'install') Live.install();
    else if (a === 'dlgclose') closeDlg();
    else if (a === 'pick-unit' || a === 'pick-vs') openPicker(a.slice(5));
    else if (a === 'pickclose') closePicker();
    else if (a === 'pwainstall' && window.AOE_PWA) window.AOE_PWA.install();
    else if (a === 'rkall') { RK.all = true; render(); }
  });

  /* ================= Oppstart ================= */
  function useData(data, strings, meta) {
    model = A.build(data, strings, meta);
    buildIndex();
    window.AoeDataInfo = { sha: meta.sha, date: meta.date, patch: meta.patch };
    for (var i = 0; i < 4; i++) {
      if (!model.civs[S.team[i]]) S.team[i] = model.civs[DEF_T[i]] ? DEF_T[i] : model.list[i].key;
      if (!model.civs[S.foes[i]]) S.foes[i] = model.civs[DEF_F[i]] ? DEF_F[i] : model.list[i + 4].key;
    }
    S.focus = Math.max(0, Math.min(S.focus, S.nF - 1));
    if (!model.civs[S.upCiv]) S.upCiv = S.team[0];
  }
  function withOverride(ov) {
    var meta = Object.assign({}, shipped.meta, { sha: ov.sha, date: ov.date, patch: ov.patch, override: true });
    useData(ov.data, ov.strings, meta);
  }
  function onMatch(m) {
    var me = model.findCiv(m.me.civ);
    var al = m.allies.map(function (e) { return model.findCiv(e.civ); }).filter(Boolean).slice(0, 3);
    var ens = m.enemies.map(function (e) { return model.findCiv(e.civ); }).filter(Boolean).slice(0, 4);
    if (!ens.length) { S.liveNote = 'Fant kampen, men kjente ikke igjen civene (' + m.enemies.map(function (e) { return e.civ; }).join(', ') + '). Velg manuelt.'; render(); return; }
    if (!m.ongoing) { S.liveNote = ''; return; }
    if (me) { S.team[0] = me.key; S.upCiv = me.key; }
    al.forEach(function (c, i) { S.team[i + 1] = c.key; });
    ens.forEach(function (c, i) { S.foes[i] = c.key; });
    S.nT = 1 + al.length; S.nF = ens.length; S.focus = 0; S.tab = 0; S.scope = 'meg';
    S.liveNote = [me ? me.name : m.me.civ].concat(al.map(function (c) { return c.name; })).join(', ') + ' mot ' + ens.map(function (c) { return c.name; }).join(', ') + (m.map ? ' på ' + m.map : '') + '. Fylt inn automatisk.' + (ens.length > 1 ? ' Velg hvem som er opponenten din.' : '');
    if (m.map) { S.mapName = m.map; var mi = mapInfo(m.map); if (mi) S.map = mi.type; var rm = rkMatchMap(m.map); if (rm) { RK.m = rm; RK.l = null; rkSave(); } }
    persist(); go('kamp');
    try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) { /* ikke støttet */ }
    setTimeout(function () { var q = document.querySelector('.quick'); if (q) window.scrollTo(0, q.getBoundingClientRect().top + window.scrollY - document.querySelector('header.top').offsetHeight - 8); if (AR.pref.auto) AR.start(); }, 80);
  }

  /* ================= AUTO-RULL på Kamp-siden =================
     Ruller rolig nedover planen mens du spiller. Rører du mus, tastatur eller skjerm,
     tar du over, og den fortsetter av seg selv etter 30 sekunder uten aktivitet.
     Nederst venter den litt og starter igjen fra Hurtigoversikten. */
  var AR = (function () {
    var KEY = 'aoe2speider.ar', SPEEDS = [[6, 'Svært sakte'], [10, 'Veldig sakte'], [15, 'Sakte'], [20, 'Rolig'], [26, 'Middels']], IDLE = 30000, END = 8000;
    var pref = { auto: true, speed: 2, v: 2 };
    try { var o = JSON.parse(localStorage.getItem(KEY)); if (o) { pref.auto = o.auto !== false; pref.speed = o.v === 2 ? Math.min(4, Math.max(0, +o.speed || 0)) : [2, 4, 4][+o.speed || 0] || 2; } } catch (e) { /* standardvalg */ }
    var on = false, paused = false, idleUntil = 0, endAt = 0, raf = 0, last = 0, acc = 0, mx = -1, my = -1, shown = '';
    function save() { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) { /* huskes ikke */ } }
    function headH() { var h = document.querySelector('header.top'); return h ? h.offsetHeight : 0; }
    function quickTop() { var g = document.querySelector('.kgrid'), wide = g && getComputedStyle(g).display === 'grid', q = wide ? g : document.querySelector('.quick'); return q ? Math.max(0, q.getBoundingClientRect().top + window.scrollY - headH() - 8) : 0; }
    function atBottom() { return window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 2; }
    function secs(t) { return Math.max(0, Math.ceil((t - Date.now()) / 1000)); }
    function tick(t) {
      raf = requestAnimationFrame(tick);
      var dt = last ? Math.min(100, t - last) : 16, now = Date.now(); last = t;
      if (paused) return ui();
      if (idleUntil) { if (now < idleUntil) return ui(); idleUntil = 0; }
      if (endAt) { if (now < endAt) return ui(); endAt = 0; acc = 0; window.scrollTo(0, quickTop()); return ui(); }
      if (atBottom()) { endAt = now + END; return ui(); }
      acc += SPEEDS[pref.speed][0] * dt / 1000;
      var px = Math.floor(acc); if (px >= 1) { acc -= px; window.scrollBy(0, px); }
      ui();
    }
    function activity(e) {
      if (!on) return;
      if (e.target && e.target.closest && e.target.closest('#arpill')) return;
      if (e.type === 'mousemove') { var moved = Math.abs(e.clientX - mx) + Math.abs(e.clientY - my); mx = e.clientX; my = e.clientY; if (moved < 4) return; }
      idleUntil = Date.now() + IDLE; endAt = 0; ui();
    }
    ['wheel', 'pointerdown', 'keydown', 'touchstart', 'mousemove'].forEach(function (ev) { window.addEventListener(ev, activity, { passive: true, capture: true }); });
    function start() { if (S.view !== 'kamp') return; on = true; paused = false; idleUntil = 0; endAt = 0; last = 0; acc = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); ui(); }
    function stop() { on = false; cancelAnimationFrame(raf); raf = 0; ui(); }
    function ui() {
      var el = document.getElementById('arpill');
      if (!on) { if (el) el.hidden = true; shown = ''; return; }
      if (!el) { el = document.createElement('div'); el.id = 'arpill'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
      el.hidden = false;
      var state = paused ? 'Pause' : idleUntil ? 'Du styrer · fortsetter om ' + secs(idleUntil) + ' s' : endAt ? 'Nederst · starter fra toppen om ' + secs(endAt) + ' s' : 'Ruller';
      var key = state + '|' + pref.speed + '|' + paused;
      if (key === shown) return; shown = key;
      el.innerHTML = '<span class="ard' + (paused || idleUntil ? '' : ' on') + '"></span><span class="art">Auto-rull: ' + esc(state) + '</span>' +
        '<button type="button" class="arb" data-act="ar-pause" aria-label="' + (paused ? 'Fortsett' : 'Pause') + '">' + (paused ? '▶' : '❚❚') + '</button>' +
        '<button type="button" class="arb" data-act="ar-slower" aria-label="Saktere"' + (pref.speed === 0 ? ' disabled' : '') + '>−</button>' +
        '<span class="arsp" title="Fart ' + (pref.speed + 1) + ' av ' + SPEEDS.length + '">' + SPEEDS[pref.speed][1] + ' <small>' + (pref.speed + 1) + '/' + SPEEDS.length + '</small></span>' +
        '<button type="button" class="arb" data-act="ar-faster" aria-label="Raskere"' + (pref.speed === SPEEDS.length - 1 ? ' disabled' : '') + '>+</button>' +
        '<button type="button" class="arb" data-act="ar-stop" aria-label="Slå av auto-rull">✕</button>';
    }
    return {
      start: start, stop: stop, isOn: function () { return on; }, pref: pref,
      toggle: function () { if (on) stop(); else start(); },
      pause: function () { paused = !paused; idleUntil = 0; last = 0; shown = ''; ui(); },
      speed: function (d) { pref.speed = Math.min(SPEEDS.length - 1, Math.max(0, pref.speed + d)); save(); shown = ''; ui(); },
      setAuto: function (v) { pref.auto = !!v; save(); }
    };
  })();

  document.addEventListener('aoe-pwa', function () { if (model && S.view === 'live') render(); });

  function loadRanks() {
    var ok = function (j) { if (j && j.ladders) { RANKS = j; if (model && S.view === 'rangering') render(); } };
    if (window.AOE_INLINE) { ok(window.AOE_INLINE.ranks); return; }
    fetch('data/ranks.json').then(function (r) { return r.ok ? r.json() : null; }).then(ok).catch(function () { /* uten rangeringsdata virker resten */ });
  }

  route();
  (window.AOE_INLINE ? Promise.resolve([window.AOE_INLINE.data, window.AOE_INLINE.strings, window.AOE_INLINE.meta]) : Promise.all(['data/data.json', 'data/strings.json', 'data/meta.json'].map(function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); })))
    .then(function (res) {
      shipped = { data: res[0], strings: res[1], meta: res[2] };
      loadRanks();
      var ov = Live.storedData(), used = false;
      if (ov && ov.data && ov.strings && ov.date > shipped.meta.date) { try { withOverride(ov); used = true; } catch (e) { used = false; } }
      if (!used) useData(shipped.data, shipped.strings, shipped.meta);
      render();
      Live.init({
        change: function () { if (S.view === 'live') { var q = document.getElementById('prof-q'), val = q ? q.value : '', foc = q && document.activeElement === q; render(); var q2 = document.getElementById('prof-q'); if (q2) { q2.value = val; if (foc) q2.focus(); } } else { pills(); updLiveBar(); } },
        match: onMatch,
        data: function (ov2) { try { withOverride(ov2); render(); } catch (e) { Live.state.dataMsg = 'Ny data kunne ikke leses: ' + e.message; } }
      });
    })
    .catch(function (err) { app.innerHTML = '<div class="card"><b>Kunne ikke laste patch-data.</b><p class="muted">' + esc(err.message) + '</p><p>Last siden på nytt. Hvis det ikke hjelper, er datafilene ikke publisert sammen med siden.</p></div>'; });
})();
