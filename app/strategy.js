/* AoE2 Speider – strategier for early, mid og late game.
   Planene er kjente standardstrategier. Hvilken som velges, og alle priser, regnes ut fra patch-data. */
(function (global) {
  'use strict';
  var A = global.AOE;

  function costText(c) {
    if (!c) return '?';
    var p = [];
    if (c.Food) p.push(c.Food + ' Food'); if (c.Wood) p.push(c.Wood + ' Wood'); if (c.Gold) p.push(c.Gold + ' Gold'); if (c.Stone) p.push(c.Stone + ' Stone');
    return p.join(' + ') || 'gratis';
  }

  var DEFEND = {
    drush: ['Bygg Palisade Walls rundt Villagers på Wood og Gold tidlig.', 'Kjøp Loom og hold Villagers samlet. Flere Villagers sammen slår tre Militia.'],
    maa: ['Wall inn Wood og Gold. Man-at-Arms er trege og kommer seg ikke forbi Walls.', 'Lag noen Archers, eller gå i Town Center og skyt til de trekker seg.'],
    scouts: ['Sett én Spearman ved Wood, én ved Gold og én ved Forage Bushes før de kommer.', 'Mur openingene inn til basen. Scouts kan ikke gjøre noe mot Walls.'],
    archers: ['Lag Skirmishers. De koster ikke Gold og slår Archers.', 'Har du Stable: noen få Scouts jager Archers bort. Kjøp Fletching selv.'],
    eagles: ['Man-at-Arms og Militia slår Eagle Scouts tidlig.', 'Wall basen. Eagles er raske, men kommer ikke gjennom Walls.'],
    fc: ['De har ingen army i Feudal Age. Angrip nå, eller følg dem like raskt til Castle Age.', 'Ha Pikeman-upgraden og Walls klare til Knights kommer rundt minutt 17–19.'],
    knights: ['Kjøp Pikeman-upgraden med en gang du er i Castle Age.', 'Wall helt, og ha én eller to Monks hjemme til å converte Knights.'],
    xbow: ['Skirmishers med Bodkin Arrow, eller egne Knights, slår Crossbowmen.', 'En Mangonel bak Walls dreper tette grupper Archers.'],
    ca: ['Elite Skirmishers er svaret. Lag dem i mengde.', 'Wall, så de ikke kan ri inn blant Villagers dine.'],
    uu: ['Scout etter Castle deres. Rams eller Trebuchet fjerner den.', 'Se på «Hva lager du mot hva?» for svaret på Unique Unit.'],
    eaglesM: ['Long Swordsmen og Knights slår Eagle Warriors.', 'Beskytt Monks og Mangonels. Det er dem Eagles går etter.'],
    ele: ['Pikemen og Monks slår Elephants billig.', 'Ikke møt dem i åpen melee med Cavalry eller Infantry.'],
    camel: ['Camels taper mot Spearmen og Archers.', 'Ikke lag bare Knights mot dem.'],
    boom: ['De bygger økonomi og har lite army. Press nå, ellers får de overtaket senere.', 'Hvis du ikke kan presse: boom like hardt selv.']
  };

  function strategy(model, me, en, opts) {
    var map = (opts && opts.map) || 'open';
    function cu(n) { var u = model.unitList.find(function (x) { return x.name === n; }); return u ? costText(u.cost) : '?'; }
    function cupg(n) { var u = model.unitList.find(function (x) { return x.name === n; }); return u && u.upgCost ? costText(u.upgCost) : '?'; }
    function ct(n) { var t = model.techByName[n]; return t ? costText(t.cost) : '?'; }
    function cb(n) { return costText(model.bldCost(n)); }
    function sc(l, d) { return l ? l.score : d; }
    function bs(l) { return l ? l.bonusScore : 0; }

    /* ---------- Bibliotek ---------- */
    var OPEN = {
      drush: { id: 'drush', name: 'Drush (Militia rush i Dark Age)', short: 'Drush', stance: 'Attack', role: 'inf', root: 'Militia',
        what: 'Tre Militia angriper mens begge fortsatt er i Dark Age. Målet er å forstyrre, ikke å vinne kampen.',
        when: 'Dark Age. Barracks ved ca. 14–15 Villagers, attack rundt minutt 7–8.',
        eco: [['F', 'Food først: Sheep, Boar og Forage Bushes.'], ['W', 'Wood til Barracks (' + cb('Barracks') + ') og Houses.'], ['G', 'Litt Gold: ' + cu('Militia') + ' per Militia.']],
        steps: ['Lag 3 Militia og send dem til Villagers deres på Wood og Gold.', 'Jag Villagers bort fra arbeidet. Ikke slåss mot Villagers i flokk ved Town Center.', 'Klikk Feudal Age mens Militia-ene raider, og følg opp med Archers eller Man-at-Arms.'] },
      maa: { id: 'maa', name: 'Man-at-Arms rush', short: 'Man-at-Arms', stance: 'Attack', role: 'inf', root: 'Militia',
        what: 'Militia upgradet til Man-at-Arms angriper i det du kommer til Feudal Age. De tåler mye mot Villagers og tidlige Archers.',
        when: 'Feudal Age. Gå opp på ca. 20–21 Villagers, med Barracks ferdig og 3–4 Militia underveis.',
        eco: [['F', 'Food til Villagers, Militia og upgraden (' + cupg('Man-at-Arms') + ').'], ['G', 'Gold: 5–6 Villagers på Gold når du klikker Feudal Age.'], ['W', 'Wood til Archery Range eller Blacksmith etterpå.']],
        steps: ['Kjøp Man-at-Arms straks du er i Feudal Age, og gå rett mot Villagers deres på Wood.', 'Kjøp Scale Mail Armor hvis de svarer med Archers.', 'Følg opp med Archers bak, så de ikke får walle seg inn i fred.'] },
      scouts: { id: 'scouts', name: 'Scout rush', short: 'Scout rush', stance: 'Attack', role: 'lc', root: 'Scout Cavalry',
        what: '4–6 Scout Cavalry raider Villagers deres tidlig i Feudal Age. Raskt, krever nesten ikke Gold, og leder over i Knights.',
        when: 'Feudal Age. Gå opp på ca. 19–20 Villagers. Stable straks du er oppe.',
        eco: [['F', 'Food er viktigst: ' + cu('Scout Cavalry') + ' per Scout, pluss Farms.'], ['W', 'Wood til Stable (' + cb('Stable') + ') og Farms. 8–10 Villagers på Wood.'], ['G', 'Nesten ikke Gold før du skal til Castle Age.']],
        steps: ['Bygg Barracks på vei opp, og Stable i det du lander i Feudal Age.', 'Raid Villagers på Wood og Gold. Ri unna Spearmen, ikke slåss mot dem.', 'Kjøp Bloodlines hvis du skal fortsette med Cavalry.', 'Legg 6–8 Villagers på Gold og gå til Castle Age.'] },
      archers: { id: 'archers', name: 'Archer rush', short: 'Archer rush', stance: 'Attack', role: 'archer', root: 'Archer',
        what: 'Archers i gruppe skyter Villagers ved Wood og Gold på avstand. Leder over i Crossbowmen.',
        when: 'Feudal Age. Gå opp på ca. 21–22 Villagers. Archery Range straks du er oppe, og en til like etter.',
        eco: [['G', 'Gold og Wood: ' + cu('Archer') + ' per Archer. 7–9 Villagers på Gold tidlig.'], ['W', 'Wood til to Archery Ranges (' + cb('Archery Range') + ' hver) og Farms.'], ['F', 'Food til Fletching (' + ct('Fletching') + ') og Villagers.']],
        steps: ['Samle 6–8 Archers før du går fram. Få Archers dør mot alt.', 'Kjøp Fletching med en gang.', 'Skyt Villagers, og hold avstand til Town Center.', 'Legg til Skirmishers hvis de svarer med Archers, og Spearmen hvis de svarer med Scouts.'] },
      eagles: { id: 'eagles', name: 'Eagle-rush', short: 'Eagle-rush', stance: 'Attack', role: 'shock', root: 'Eagle Scout',
        what: 'Eagle Scouts er raske og har god armor mot arrows. De raider Villagers og jager Archers.',
        when: 'Feudal Age. Gå opp på ca. 21–22 Villagers.',
        eco: [['G', 'Gold: ' + cu('Eagle Scout') + ' per Eagle Scout. 8 eller flere Villagers på Gold.'], ['F', 'Food til Villagers og Farms.'], ['W', 'Wood til Farms og en ekstra Barracks.']],
        steps: ['Lag Eagle Scouts fra 1–2 Barracks og raid Wood og Gold.', 'Unngå Man-at-Arms og Militia. De slår Eagle Scouts.', 'Gå til Castle Age for Eagle Warrior-upgraden. Da blir de virkelig gode.'] },
      fc: { id: 'fc', name: 'Fast Castle: rett til Castle Age', short: 'Fast Castle', stance: 'Økonomi', role: null,
        what: 'Du hopper over tidlig kamp og kommer først til Castle Age. Sterkt hvis du får være i fred, farlig hvis enemyen angriper tidlig.',
        when: 'Ingen army i Feudal Age. Klikk Castle Age på ca. 27–28 Villagers.',
        eco: [['F', 'Food og Gold: Castle Age koster ' + ct('Castle Age') + '.'], ['G', '6–7 Villagers på Gold når du klikker Feudal Age.'], ['W', 'Wood til full Wall rundt basen. Du har ingen army.']],
        steps: ['Wall basen helt med Palisade Walls før du går opp.', 'Bygg bare de to buildingene du må ha i Feudal Age.', 'Vel oppe: lag army med en gang og bygg flere Town Centers.'] }
    };
    var MID = {
      knights: { id: 'knights', name: 'Knights: press og raid', stance: 'Attack', role: 'hc', root: 'Knight',
        what: 'Knights er raske og har god armor mot arrows. Angrip Villagers flere steder samtidig mens du bygger økonomi bak.',
        when: 'Castle Age, fra første minutt.',
        eco: [['F', 'Food og Gold: ' + cu('Knight') + ' per Knight.'], ['G', '10 eller flere Villagers på Gold.'], ['W', 'Wood til mange Farms.']],
        steps: ['Bygg 2 Stables og lag Knights uten stopp.', 'Raid Villagers. Ikke slåss mot mange Spearmen eller ved Castle deres.', 'Bygg 2 ekstra Town Centers mens Knights holder dem opptatt.', 'Bloodlines først, så armor når de skyter på deg.'] },
      xbow: { id: 'xbow', name: 'Crossbowmen og Siege', stance: 'Attack', role: 'archer', root: 'Archer',
        what: 'Archers dine upgrades og angriper med en gang, mens upgradene gir deg overtak.',
        when: 'Castle Age. De første 3–5 minuttene er de viktigste.',
        eco: [['G', 'Gold og Wood til flere Archers.'], ['F', 'Food til Crossbowman (' + cupg('Crossbowman') + ') og Bodkin Arrow (' + ct('Bodkin Arrow') + ').'], ['W', 'Wood til Siege Workshop og flere Town Centers.']],
        steps: ['Kjøp Crossbowman og Bodkin Arrow straks du er oppe, og angrip før de har mange Knights.', 'Legg til Mangonel eller Rams mot buildings og Skirmishers.', 'Kjøp Ballistics og Thumb Ring når økonomien tåler det.', 'Ha Spearmen foran mot Knights.'] },
      ca: { id: 'ca', name: 'Cavalry Archers', stance: 'Økonomi, så attack', role: 'ca', root: 'Cavalry Archer',
        what: 'Raske ranged units som raider og rømmer. De er dyre, så du må ha god økonomi først.',
        when: 'Midt i Castle Age, etter at du har 3 Town Centers.',
        eco: [['W', 'Wood og Gold: ' + cu('Cavalry Archer') + ' per unit.'], ['G', '12 eller flere Villagers på Gold.'], ['F', 'Food til Bloodlines, Thumb Ring og Villagers.']],
        steps: ['Boom først: 3 Town Centers og Walls.', 'Samle 12–15 før du angriper. Få Cavalry Archers gjør lite.', 'Kjøp Bodkin Arrow, Bloodlines og Thumb Ring.', 'Skyt og ri unna. Unngå Skirmishers i mengde.'] },
      eaglesM: { id: 'eaglesM', name: 'Eagle Warriors og Siege', stance: 'Attack', role: 'shock', root: 'Eagle Scout',
        what: 'Eagle Warriors løper forbi armyen deres og dreper Archers, Monks og Siege Weapons.',
        when: 'Castle Age, så snart upgraden er ferdig.',
        eco: [['G', 'Gold: ' + cu('Eagle Warrior') + ' per Eagle Warrior.'], ['F', 'Food til upgraden (' + cupg('Eagle Warrior') + ') og Villagers.'], ['W', 'Wood til Siege Workshop og Town Centers.']],
        steps: ['Kjøp Eagle Warrior-upgraden straks du er oppe.', 'Raid med Eagles mens Mangonels og Monks tar hovedkampen.', 'Unngå Knights og Long Swordsmen i åpen kamp.'] },
      ele: { id: 'ele', name: 'Battle Elephants', stance: 'Økonomi, så attack', role: 'ele', root: 'Battle Elephant',
        what: 'Enormt sterke i melee, men trege og dyre. Krever boom og beskyttelse mot Monks og Spearmen.',
        when: 'Sent i Castle Age, etter boom.',
        eco: [['F', 'Food og Gold: ' + cu('Battle Elephant') + ' per Elephant.'], ['W', 'Wood til svært mange Farms.'], ['G', 'Gold også til ranged units bak Elephants.']],
        steps: ['Boom til 3 Town Centers først.', 'Ha ranged units eller Scorpions bak som dreper Spearmen og Monks.', 'Gå samlet rett på buildingene deres.'] },
      camel: { id: 'camel', name: 'Camels mot Cavalry deres', stance: 'Defence', role: 'camel', root: 'Camel Rider',
        what: 'Camels slår Knights billig. Sterkt når enemyen satser på Cavalry.',
        when: 'Castle Age, når du ser Stables hos enemyen.',
        eco: [['F', 'Food og Gold: ' + cu('Camel Rider') + ' per Camel.'], ['G', '8–10 Villagers på Gold.'], ['W', 'Wood til Farms og ekstra Town Centers.']],
        steps: ['Lag Camels når du ser at de går for Knights.', 'Camels taper mot Spearmen og Archers. Ha en annen unit ved siden av.', 'Bruk dem til å stoppe raid mens du boomer.'] },
      boom: { id: 'boom', name: 'Boom: 3 Town Centers og defence', stance: 'Økonomi', role: null,
        what: 'Du bygger økonomi i stedet for army, og forsvarer deg med Walls, billige units og Castle.',
        when: 'Castle Age, de første 10 minuttene.',
        eco: [['W', 'Wood: hvert ekstra Town Center koster ' + cb('Town Center') + '.'], ['F', 'Food til Villagers fra alle Town Centers hele tiden.'], ['S', 'Stone til en Castle i defence (' + cb('Castle') + ').']],
        steps: ['Bygg 2 ekstra Town Centers i det du lander i Castle Age.', 'Lag Villagers uten stopp. Mål: over 100 Villagers.', 'Defence med Spearmen, Skirmishers og Walls.', 'Gå til Imperial Age rundt minutt 30–35.'] }
    };

    /* ---------- Hvor godt passer hver opening ---------- */
    function openerFits(c) {
      var o = {}, k = c.kind || '';
      var mil = c.line('Militia'), sco = c.line('Scout Cavalry'), arc = c.line('Archer'), eag = c.line('Eagle Scout'), kn = c.line('Knight');
      if (mil) { o.maa = 66 + 6 * Math.min(2, bs(mil)) + (/Infantry/.test(k) ? 6 : 0); o.drush = o.maa - 3; }
      if (sco) o.scouts = 70 + 6 * Math.min(2, bs(sco)) + (/Cavalry(?! Archer)|Camel|Elephant/.test(k) ? 6 : 0) + 0.2 * (sc(kn, 70) - 90) + (c.hasTech('Bloodlines') ? 2 : 0);
      if (arc) o.archers = 70 + 6 * Math.min(2, bs(arc)) + (/Archer/.test(k) && !/Cavalry Archer/.test(k) ? 6 : 0) + 0.2 * (sc(arc) - 90);
      if (eag) o.eagles = 72 + 6 * Math.min(2, bs(eag)) + 0.2 * (sc(eag) - 90);
      var uu = bestUU(c);
      o.fc = 64 + 0.25 * (Math.max(sc(kn, 60), sc(uu, 60)) - 90);
      return o;
    }
    function bestUU(c) { return c.lines.filter(function (l) { return l.unique && A.CORE[l.role] && l.bld === 'Castle'; })[0] || null; }
    function top(o, skip) { var b = null; Object.keys(o).forEach(function (k) { if (skip && skip[k]) return; if (!b || o[k] > o[b]) b = k; }); return b; }
    function early(c) { var o = openerFits(c); return Math.max.apply(null, Object.keys(o).filter(function (k) { return k !== 'fc'; }).map(function (k) { return o[k]; })); }
    function late(c) {
      var core = c.lines.filter(function (l) { return A.CORE[l.role]; })[0];
      var tr = ['Spearman', 'Skirmisher', 'Scout Cavalry'].map(function (r) { return sc(c.line(r), 50); });
      return 0.6 * sc(core, 70) + 0.4 * (tr[0] + tr[1] + tr[2]) / 3;
    }
    function midFits(c, foe) {
      var o = { boom: 84 }, uu = bestUU(c);
      if (c.hasUnit('Knight')) o.knights = sc(c.line('Knight'));
      if (c.hasUnit('Crossbowman')) o.xbow = sc(c.line('Archer'));
      if (c.line('Cavalry Archer')) o.ca = sc(c.line('Cavalry Archer')) - 8;
      if (c.hasUnit('Eagle Warrior')) o.eaglesM = sc(c.line('Eagle Scout'));
      if (c.line('Battle Elephant')) o.ele = sc(c.line('Battle Elephant')) - 8;
      if (c.line('Camel Rider')) o.camel = sc(c.line('Camel Rider')) - 12;
      if (uu) o.uu = sc(uu) - 3;
      if (foe) Object.keys(o).forEach(function (k) {
        var role = k === 'uu' ? uu.role : (MID[k] || {}).role;
        if (role) o[k] += 9 * foe.threats.reduce(function (s, t) { return s + t.wn * A.M(role, t.line.role); }, 0);
      });
      return o;
    }
    function uuPlan(c) {
      var uu = bestUU(c), n = uu.top.name, base = uu.chain[0].name, res = uu.chain[0].cost.Gold >= (uu.chain[0].cost.Food || 0) ? 'G' : 'F';
      return { id: 'uu', name: 'Castle og Unique Unit: ' + base, stance: 'Attack', role: uu.role, line: uu,
        what: 'Bygg en Castle og lag ' + base + '. Det er en av de sterkeste unitene civen har.',
        when: 'Castle Age. Begynn å grave Stone allerede i Feudal Age.',
        eco: [['S', 'Stone: Castle koster ' + cb('Castle') + '. Legg 6–8 Villagers på Stone.'], [res, base + ' koster ' + costText(uu.chain[0].cost) + ' per unit.'], ['F', 'Food til Villagers og flere Town Centers.']],
        steps: ['Ha steinen klar når du lander i Castle Age.', 'Bygg Castle der den også beskytter ressursene dine, eller framme som press.', 'Lag ' + base + ' uten stopp, og kjøp upgradene i prioritert rekkefølge.' + (n !== base ? ' Elite-upgraden kommer i Imperial Age.' : '')] };
    }
    function midPlan(c, id) { return id === 'uu' ? uuPlan(c) : MID[id]; }

    /* ---------- Velg ---------- */
    var myOpen = openerFits(me), foeOpenId = null, foeMid = null, foeOpen = null;
    /* Lukket kart (Arena, Michi, Black Forest ...): ingen tidlig rush, verken for deg eller enemies. */
    var CLOSED_SKIP = { drush: 1, maa: 1, scouts: 1, archers: 1, eagles: 1 };
    var stance = null;
    if (en) {
      var fo = openerFits(en); if (map === 'closed') fo.fc += 26; foeOpenId = top(fo, map === 'closed' ? CLOSED_SKIP : null) || top(fo); foeOpen = OPEN[foeOpenId];
      foeMid = midPlan(en, top(midFits(en, null)));
      var dE = early(me) - early(en), dL = late(me) - late(en);
      var myLate = me.lines.filter(function (l) { return A.CORE[l.role]; })[0], enLate = en.lines.filter(function (l) { return A.CORE[l.role]; })[0];
      var cmp = 'Din beste late game-army er ' + myLate.top.name + ' (' + myLate.grade + '), deres er ' + enLate.top.name + ' (' + enLate.grade + ').';
      if (dL <= -5 && dE >= -3) stance = { key: 'attack', label: 'Angrip tidlig', cls: 'bad', why: en.name + ' er sterkere i late game. Gjør skade i Feudal og Castle Age, og prøv å avgjøre før Imperial Age. ' + cmp };
      else if (dL >= 5 && dE > 3) stance = { key: 'attack', label: 'Press fra start', cls: 'bad', why: 'Du er sterkere både early og late game. Hold presset oppe hele veien. ' + cmp };
      else if (dL >= 5) stance = { key: 'defend', label: 'Defence og boom', cls: 'acc', why: 'Du er sterkere i late game. Overlev tidlig press, bygg økonomi og vinn i Imperial Age. ' + cmp };
      else if (dL <= -5) stance = { key: 'timing', label: 'Avgjør i Castle Age', cls: 'warn', why: en.name + ' har et lite overtak både early og late game. Åpne med det civen din er best på, wall godt, og legg hovedtyngden i Castle Age. ' + cmp };
      else stance = { key: 'even', label: 'Jevnt: spill på din styrke', cls: '', why: 'Ingen har et klart overtak i noen fase. Åpne med det civen din er best på, og tilpass deg det du scouter. ' + cmp };
      if (map === 'closed') stance = { key: dL <= -5 ? 'timing' : 'defend', label: dL <= -5 ? 'Boom, og avgjør i Castle Age' : 'Boom, og avgjør i late game', cls: dL <= -5 ? 'warn' : 'acc',
        why: 'På lukket kart er basene beskyttet fra start, så tidlig attack lønner seg sjelden. Gå raskt til Castle Age og boom. ' + (dL <= -5 ? en.name + ' er sterkere i late game, så press med Siege og Monks i Castle Age. ' : 'Avgjør med full army og Siege i Imperial Age. ') + cmp };
      Object.keys(myOpen).forEach(function (k) {
        if (OPEN[k].role && foeOpen.role) myOpen[k] += 6 * A.M(OPEN[k].role, foeOpen.role);
        if (k === 'fc') myOpen[k] += (stance.key === 'defend' ? 5 : stance.key === 'attack' ? -6 : 0) - (fo[foeOpenId] >= 78 && foeOpenId !== 'fc' ? 5 : 0);
      });
    }
    if (map === 'closed') myOpen.fc += 26;
    var openId = top(myOpen, map === 'closed' ? CLOSED_SKIP : null) || top(myOpen), openAlt = top(myOpen, (function () { var s = {}; s[openId] = 1; if (openId === 'maa') s.drush = 1; if (openId === 'drush') s.maa = 1; if (map === 'closed') for (var k in CLOSED_SKIP) s[k] = 1; return s; })());
    var mf = midFits(me, en);
    if (stance && stance.key === 'defend') mf.boom += 6;
    if (map === 'closed') mf.boom += 8;
    var midId = top(mf), midAlt = top(mf, (function () { var s = {}; s[midId] = 1; return s; })());

    function openWhy(p) {
      var out = [], l = p.root ? me.line(p.root) : null;
      if (l && l.bonus.length) out.push('Bonus hos ' + me.name + ': «' + l.bonus[0] + '»');
      else if (l) out.push(me.name + ' har ' + l.top.name + ' med karakter ' + l.grade + ' å bygge videre på.');
      else out.push('Passer når du vil raskt til de sterke Castle Age-unitene dine.');
      if (en && p.role && foeOpen.role) {
        var m = A.M(p.role, foeOpen.role);
        if (m > 0) out.push('Trader godt mot det ' + en.name + ' trolig åpner med (' + foeOpen.short + ').');
        else if (m < 0) out.push('Obs: ' + en.name + ' åpner trolig med ' + foeOpen.short + ', som er ubehagelig for denne openingen.');
      }
      return out;
    }
    function midWhy(p) {
      var out = [], l = p.line || (p.root ? me.line(p.root) : null);
      if (l) out.push(l.top.name + ' har karakter ' + l.grade + ' hos ' + me.name + (l.bonus.length ? '. Bonus: «' + l.bonus[0] + '»' : '.'));
      else out.push('Trygt valg når du er sterkere i late game, eller ikke har et klart attack.');
      if (en && p.role) {
        var beats = en.threats.filter(function (t) { return A.M(p.role, t.line.role) > 0; }).map(function (t) { return t.line.top.name; });
        var loses = en.threats.filter(function (t) { return A.M(p.role, t.line.role) < 0; }).map(function (t) { return t.line.top.name; });
        if (beats.length) out.push('Slår ' + beats.join(', ') + ' hos ' + en.name + '.');
        if (loses.length) out.push('Pass på ' + loses.join(', ') + '.');
      }
      return out;
    }

    /* ---------- Late game ---------- */
    var mu = en ? A.matchup(me, en) : null;
    /* Uten opponent: det civen oftest bygger armyen rundt (første trussel), ikke bare høyeste score. */
    var thMain = (me.threats || []).map(function (t) { return t.line; }).filter(function (l) { return A.CORE[l.role] && l.rootName !== 'Camel Scout'; })[0];
    var main = mu && mu.core[0] ? mu.core[0].line : thMain || me.lines.filter(function (l) { return A.CORE[l.role] && l.rootName !== 'Camel Scout'; })[0];
    var trash = ['Spearman', 'Skirmisher', 'Scout Cavalry'].map(function (r) { return me.line(r); }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });
    var sup = mu && mu.support[0] ? mu.support[0].line : trash[0];
    var siege = me.lines.filter(function (l) { return (l.role === 'ram' || l.role === 'mango' || l.role === 'bbc') && l.score >= 76; })[0];
    var impSteps = [];
    if (main) {
      var plan = A.upgradePlan(model, me, main, {})[4].filter(function (s) { return s.have; }).slice(0, 3).map(function (s) { return s.name; });
      if (plan.length) impSteps.push('Kjøp først: ' + plan.join(', ') + '.');
    }
    impSteps.push('Bygg 8–10 produksjons-buildings og bruk ressursene. Penger i banken vinner ingenting.');
    impSteps.push('Bruk Trebuchet mot Castles, og beskytt dem mot Cavalry' + (siege ? '. Legg til ' + siege.top.name + ' mot army og buildings.' : '.'));
    if (trash.length) impSteps.push('Når Gold tar slutt, er dine beste billige units ' + trash.slice(0, 2).map(function (l) { return l.top.name + ' (' + l.grade + ')'; }).join(' og ') + '.');
    var latePlan = {
      id: 'late', name: (main ? main.top.name : 'Main army') + (sup && sup !== main ? ' + ' + sup.top.name : '') + ' + Trebuchet', stance: 'Avgjørelse',
      what: 'Full army med alle upgrades. ' + (main ? main.top.name + ' er main armyen' : '') + (sup && sup !== main ? ', ' + sup.top.name + ' er billig støtte' : '') + ', og Trebuchet tar Castles og Walls.',
      when: 'Imperial Age (koster ' + ct('Imperial Age') + '), vanligvis rundt minutt 30–40.',
      eco: [['G', 'Gold avgjør. I team game: bygg Market og lag Trade Carts. I 1v1: ta Relics og de siste Gold-forekomstene.'], ['F', 'Food og Wood til billige units når Gold tar slutt.'], ['S', 'Stone til Castles som holder viktige deler av kartet.']],
      steps: impSteps,
      why: main ? [main.top.name + ' har karakter ' + main.grade + ' hos ' + me.name + (en && mu.core[0] && mu.core[0].beats.length ? ', og slår ' + mu.core[0].beats.map(function (t) { return t.line.top.name; }).join(', ') + '.' : '.')] : []
    };

    /* ---------- Castle ved basen deres ---------- */
    var uuL = bestUU(me), castleBonus = me.bonuses.concat(me.uniqueTechs.map(function (t) { return t.text; })).filter(function (b) { return /Castles? (cost|\+|work|fire|heal)|Krepost|Donjon/.test(b); })[0];
    var fwd = null;
    if (uuL && (uuL.score >= 104 || castleBonus)) {
      fwd = { strong: !!castleBonus || uuL.score >= 112,
        text: 'Bygg en Castle rett utenfor basen deres tidlig i Castle Age. Den skyter Villagers, og du lager ' + uuL.chain[0].name + ' rett ved dem.',
        why: castleBonus ? 'Bonus hos ' + me.name + ': «' + castleBonus + '»' : uuL.chain[0].name + ' har karakter ' + uuL.grade + ' og lages i Castle.',
        steps: ['Grav Stone fra Feudal Age. Du trenger ' + cb('Castle') + '.', 'Send 6–8 Villagers fram og bygg der de ikke ser det, helst bak skog eller en høyde.', 'Ha armyen din foran byggingen. Mister du Villagers, ligger du langt bak.'] };
    }

    function pack(p, alt, why, def) { return { plan: p, alt: alt, why: why, foe: def }; }
    return {
      stance: stance,
      early: pack(OPEN[openId], openAlt ? OPEN[openAlt] : null, openWhy(OPEN[openId]), en ? { name: foeOpen.name, tips: DEFEND[foeOpenId] } : null),
      mid: pack(midPlan(me, midId), midAlt ? midPlan(me, midAlt) : null, midWhy(midPlan(me, midId)), en ? { name: foeMid.name, tips: DEFEND[foeMid.id] } : null),
      late: pack(latePlan, null, latePlan.why, null),
      forward: fwd
    };
  }

  /* ---------- Team-combos: ting flere civs får til sammen, eller tidligere enn normalt ---------- */
  var EARLY_COUNTER = {
    inf: 'Svar med Archers bak Walls. Unngå å møte dem med Scouts eller eget Infantry.',
    spear: 'Scout rush virker dårlig mot dem. Åpne heller med Archers eller Man-at-Arms.',
    hc: 'Ha Pikemen, Camels eller Monks klare tidlig i Castle Age.',
    gun: 'Skirmishers og Cavalry slår dem. Ikke møt dem med Infantry.',
    ca: 'Lag Elite Skirmishers og wall basen.',
    archer: 'Lag Skirmishers, eller ri dem ned med Cavalry.'
  };
  function earlyTraits(c) {
    var by = {};
    c.units.forEach(function (u) {
      var a = c.unitAge(u);
      if (!u.age || !a || a >= u.age || u.role === 'monk') return;
      (by[u.root] = by[u.root] || []).push({ u: u, age: a });
    });
    return Object.keys(by).map(function (r) {
      var arr = by[r].sort(function (x, y) { return x.age - y.age || x.u.depth - y.u.depth; });
      var groups = {};
      arr.forEach(function (x) { (groups[x.age] = groups[x.age] || []).push(x.u.name); });
      var text = Object.keys(groups).map(function (a) { return groups[a].join(' og ') + ' i ' + A.AGE[a]; }).join(', ');
      return { root: arr[0].u.rootName, role: arr[arr.length - 1].u.role, first: arr[0], text: text };
    });
  }
  function combos(model, civs) {
    var out = [], used = {};
    function names(a) { return a.map(function (c) { return c.name; }).join(' + '); }
    function ram(c) { return c.units.find(function (u) { return u.name === 'Battering Ram' && c.unitAge(u) === 2; }); }
    var traits = civs.map(earlyTraits);

    /* 1. Rams i Feudal Age, gjerne sammen med tidlig Infantry hos en teammate. */
    civs.forEach(function (c, i) {
      var r = ram(c); if (!r) return;
      var partner = null, pUnit = '';
      civs.forEach(function (p, j) {
        if (j === i) return;
        var t = traits[j].find(function (x) { return x.root === 'Militia'; });
        if (t && !partner) { partner = p; pUnit = t.first.u.name; used[j + ':Militia'] = 1; }
      });
      if (!partner) civs.forEach(function (p, j) { if (j !== i && !partner && p.line('Militia') && p.line('Militia').bonusScore >= 1) { partner = p; pUnit = 'Man-at-Arms'; } });
      used[i + ':Battering Ram'] = 1;
      out.push({ lvl: 'krit', who: partner ? [c, partner] : [c], title: 'Ram-attack i Feudal Age',
        use: c.name + ' kan bygge Siege Workshop og Rams allerede i Feudal Age, én Age før alle andre. Rams river Walls, Towers og Town Center' + (partner ? ', mens ' + partner.name + ' beskytter dem med ' + pUnit + (pUnit === 'Long Swordsman' ? ', som de også får én Age for tidlig' : '') + '.' : ', mens resten av armyen beskytter dem.'),
        useSteps: ['Avtal ett mål og gå samtidig, rundt minutt 11–13.', c.name + ': 2–3 Rams (' + costText(r.cost) + ' hver).' + (partner ? ' ' + partner.name + ': ' + pUnit + ' i gruppe.' : ''), 'Rams har svært god armor mot arrows, men dør mot melee. Hold armyen tett inntil dem.', 'Gå rett på Town Center eller produksjons-buildingene.'],
        beware: 'Walls dine stopper dem ikke, og arrows fra Town Center gjør nesten ingen skade på Rams.' + (partner ? ' ' + partner.name + ' følger trolig med ' + pUnit + '.' : ''),
        bewareSteps: ['Slå Rams i melee: Man-at-Arms, Spearmen, Scouts eller Villagers.', 'Lag Archers mot Infantry som følger med.', 'Scout basen til ' + c.name + ' rundt minutt 9–11. Ser du Siege Workshop i Feudal Age, kommer attacket.', 'Si fra til teamet med en gang, og send army til den som blir angrepet.'] });
    });

    /* 2. Andre units som kommer én Age for tidlig. */
    civs.forEach(function (c, i) {
      traits[i].forEach(function (t) {
        if (used[i + ':' + t.root] && t.root === 'Battering Ram') return;
        if (!A.ROLE_NAME[t.role] || t.role === 'ram') return;
        var solo = used[i + ':' + t.root];
        out.push({ lvl: solo ? 'tips' : 'viktig', who: [c], title: 'Tidlig ' + t.first.u.name + ' hos ' + c.name,
          use: c.name + ' får ' + t.text + ', én Age før normalt. Angrip i det vinduet, før enemyen har samme nivå.',
          useSteps: [], beware: c.name + ' får ' + t.text + ', én Age før normalt. ' + (EARLY_COUNTER[t.role] || 'Regn med denne uniten tidligere enn vanlig.'), bewareSteps: [] });
      });
    });

    /* 3. Team Bonus som løfter en teammates sterke unit. */
    var soft = {};
    civs.forEach(function (a, i) {
      civs.forEach(function (b, j) {
        if (i === j) return;
        A.teamBonusLines(a, b).forEach(function (h) {
          if (h.clause.w < 0.5 || /available/.test(h.clause.full) || (h.clause.w < 1 && soft[i])) return;
          var l = h.lines.filter(function (x) { return x.score >= 90 && A.ROLE_NAME[x.role]; }).sort(function (x, y) { return y.score - x.score; })[0];
          if (!l) return;
          if (h.clause.w < 1) soft[i] = 1;
          out.push({ lvl: h.clause.w >= 1 ? 'viktig' : 'tips', who: [a, b], title: 'Team Bonus til ' + a.name + ' løfter ' + l.top.name + ' hos ' + b.name,
            use: b.name + ' har ' + l.top.name + ' med karakter ' + l.grade + ', og får i tillegg Team Bonus fra ' + a.name + '.', en: h.clause.full, useSteps: [],
            beware: 'Regn med flere eller sterkere ' + l.top.name + ' fra ' + b.name + ' enn vanlig.', bewareSteps: [] });
        });
      });
    });

    /* 4. Ting hele teamet får: delte units, Unique Techs med team-effekt, handel og Relics. */
    if (civs.length > 1) civs.forEach(function (c) {
      c.team.forEach(function (b) {
        var m = /^(.+?) (?:upgrade )?available/.exec(b);
        if (m) out.push({ lvl: 'viktig', who: [c], title: 'Hele laget får ' + m[1] + ' fra ' + c.name, use: 'Alle på teamet kan lage uniten, ikke bare ' + c.name + '.', en: b, useSteps: [], beware: 'Alle enemies kan lage ' + m[1] + ', ikke bare ' + c.name + '.', bewareSteps: [] });
        else if (/Trade/.test(b)) out.push({ lvl: 'tips', who: [c], title: 'Bedre handel fra ' + c.name, use: 'Teamet tjener mer på Trade Carts i late game. Bygg Markets tidlig i Imperial Age.', en: b, useSteps: [], beware: 'Enemies tjener mer på handel i late game. Raid handelsruta deres med Light Cavalry.', bewareSteps: [] });
        else if (/Relic/.test(b)) out.push({ lvl: 'tips', who: [c], title: 'Relics er verdt mer med ' + c.name, use: 'Alle på teamet bør hente Relics med Monks tidlig i Castle Age.', en: b, useSteps: [], beware: 'Enemies får mer ut av Relics. Ta dem før de gjør det.', bewareSteps: [] });
      });
      c.uniqueTechs.forEach(function (t) {
        if (/\bteam\b/i.test(t.text)) out.push({ lvl: 'tips', who: [c], title: 'Unique Tech med team-effekt: ' + t.name + ' (' + c.name + ')', use: 'Gjelder hele teamet når ' + c.name + ' har kjøpt den' + (t.age ? ' i ' + A.AGE[t.age] : '') + '.', en: t.text, useSteps: [], beware: 'Gjelder hele enemy team når ' + c.name + ' har kjøpt den' + (t.age ? ' i ' + A.AGE[t.age] : '') + '.', bewareSteps: [] });
      });
    });

    /* 5. Sammensetning: Cavalry + ranged units, og sterk Siege bak en frontlinje. */
    if (civs.length > 1) {
      var fits = civs.map(function (c) { return A.fitOf(c); });
      var cav = civs.filter(function (c, i) { return fits[i].key === 'cav'; }), arch = civs.filter(function (c, i) { return fits[i].key === 'arch'; });
      if (cav.length && arch.length) out.push({ lvl: 'viktig', who: [cav[0], arch[0]], title: 'Cavalry foran, ranged units bak',
        use: names(cav) + ' rir foran og tar Skirmishers og Siege Weapons. ' + names(arch) + ' skyter Spearmen og Infantry bakfra. Sammen dekker de hverandres svakheter.', useSteps: ['Kjemp på samme sted. Hver for seg blir begge countret.'],
        beware: 'De dekker hverandres svakheter. Spearmen alene blir skutt, og Skirmishers alene blir ridd ned.', bewareSteps: ['Dere trenger også en blanding: for eksempel Knights + Skirmishers, eller Spearmen + Mangonels.'] });
      else {
        var k = fits[0].key, same = fits.every(function (f) { return f.key === k; });
        if (same) out.push({ lvl: 'viktig', who: civs, title: 'Alle er sterkest på ' + A.CAT_NAME[k],
          use: 'Teamet er ensidig. Minst én bør lage noe annet, ellers counterer enemies hele teamet med én unit.', useSteps: [],
          beware: 'Enemy team er ensidig. Én counter-unit treffer hele teamet: ' + (k === 'cav' ? 'Spearmen og Camels' : k === 'arch' ? 'Skirmishers og Mangonels' : 'Archers og Hand Cannoneers') + '.', bewareSteps: [] });
      }
      civs.forEach(function (c) {
        var sg = c.lines.filter(function (l) { return (A.SIEGE[l.role] || l.role === 'treb') && l.bonusScore >= 1 && l.score >= 104; })[0];
        var front = civs.filter(function (o) { return o !== c && (A.fitOf(o).key === 'cav' || A.fitOf(o).key === 'inf'); })[0];
        if (sg && front) out.push({ lvl: 'tips', who: [c, front], title: sg.top.name + ' fra ' + c.name + ' bak frontlinja til ' + front.name,
          use: c.name + ' har uvanlig sterk Siege. ' + front.name + ' holder fienden unna mens Siege Weapons gjør skaden.', en: sg.bonus[0], useSteps: [],
          beware: 'Gå rundt frontlinja med raskt Cavalry og ta Siege Weapons først.', bewareSteps: [] });
      });
    }
    var rank = { krit: 0, viktig: 1, tips: 2 };
    return out.sort(function (x, y) { return rank[x.lvl] - rank[y.lvl]; }).slice(0, 8);
  }

  A.strategy = strategy;
  A.combos = combos;
  A.costText = costText;
})(typeof window !== 'undefined' ? window : globalThis);
