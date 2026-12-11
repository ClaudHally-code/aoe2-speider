/* AoE2 Speider – analysemotor.
   Alt regnes ut fra rå patch-data (aoe2techtree: data.json + strings.json + meta.json),
   så nye patcher, units og civs kommer med uten at denne koden endres. */
(function (global) {
  'use strict';

  var AGE = { 1: 'Dark Age', 2: 'Feudal Age', 3: 'Castle Age', 4: 'Imperial Age' };
  var AGE_SHORT = { 1: 'Dark', 2: 'Feudal', 3: 'Castle', 4: 'Imperial' };

  /* ---------- Roller ---------- */
  var ROLES = ['inf', 'spear', 'pike', 'shock', 'rinf', 'archer', 'skirm', 'gun', 'ca', 'lc', 'hc', 'camel', 'ele', 'elea', 'ram', 'mango', 'scorp', 'bbc', 'monk'];
  var ROLE_NAME = {
    inf: 'Infantry', spear: 'Spearman-line', pike: 'Anti-Cavalry Infantry', shock: 'Shock Infantry',
    rinf: 'Ranged Infantry', archer: 'Foot Archers', skirm: 'Skirmishers', gun: 'Hand Cannoneer-type',
    ca: 'Cavalry Archers', lc: 'Light Cavalry', hc: 'Heavy Cavalry', camel: 'Camels', ele: 'Battle Elephants',
    elea: 'Elephant Archers', ram: 'Rams', mango: 'Mangonel-line', scorp: 'Scorpion-line',
    bbc: 'Bombard Cannons', monk: 'Monks', treb: 'Trebuchets', special: 'Special unit', ship: 'Ships'
  };
  var ROLE_EX = {
    inf: 'Champion, Teutonic Knight', spear: 'Pikeman, Halberdier', pike: 'Kamayuk, Fire Lancer', shock: 'Eagle Warrior, Huskarl',
    rinf: 'Throwing Axeman, Gbeto', archer: 'Crossbowman, Arbalester', skirm: 'Elite Skirmisher', gun: 'Hand Cannoneer, Janissary',
    ca: 'Cavalry Archer, Mangudai', lc: 'Light Cavalry, Hussar', hc: 'Knight, Paladin', camel: 'Camel Rider', ele: 'Battle Elephant',
    elea: 'Elephant Archer', ram: 'Battering Ram', mango: 'Mangonel, Onager', scorp: 'Scorpion', bbc: 'Bombard Cannon', monk: 'Monk'
  };
  /* Counter-matrise: rad mot kolonne, -2 (taper klart) til +2 (vinner klart). Kolonner i ROLES-rekkefølge. */
  var MROWS = {
    inf:    [0, 2, 0, 2, -1, -1, 2, -2, -2, 1, -1, 1, -1, -2, 2, -2, -2, 1, 0],
    spear:  [-2, 0, -1, -1, -2, -2, -1, -2, -1, 1, 2, 1, 2, 0, 1, -2, -2, 0, 0],
    pike:   [0, 1, 0, 0, -1, -2, 0, -2, -1, 2, 2, 1, 2, 0, 1, -2, -2, 0, 0],
    shock:  [-2, 1, -1, 0, -1, 2, 2, -1, 0, 0, -1, -1, -1, 0, 1, 2, 2, 2, 2],
    rinf:   [1, 2, 1, 1, 0, -2, 1, -1, -2, 0, -1, 0, 0, -1, 1, -2, -1, 0, 0],
    archer: [2, 2, 2, -2, 1, 0, -2, 0, 0, -1, -1, 0, 0, -1, -2, -2, 0, 0, 1],
    skirm:  [-2, 1, 0, -2, -1, 2, 0, 1, 1, -2, -2, -2, -2, 1, -2, -2, 0, 0, 0],
    gun:    [2, 2, 2, 1, 1, -1, -1, 0, -1, -1, 0, 0, 1, 0, 0, -2, -1, 0, 0],
    ca:     [2, 2, 2, -1, 2, -1, -2, 1, 0, 0, 0, 1, 2, -1, 0, 1, -1, 1, 1],
    lc:     [-1, -2, -2, 0, 0, 1, 2, 1, 1, 0, -2, -2, -2, 0, 1, 2, 2, 2, 2],
    hc:     [1, -2, -2, 1, 1, 2, 2, 1, 0, 2, 0, -2, -1, 0, 2, 2, 2, 2, -2],
    camel:  [-1, -1, -2, 0, 0, -1, 0, -1, -1, 2, 2, 0, 1, 1, 1, 1, 1, 1, -2],
    ele:    [2, -2, -2, 1, 1, 0, 2, -1, -2, 2, 1, -1, 0, 0, 1, -1, -1, 1, -2],
    elea:   [2, 0, 0, 0, 1, 1, -2, 0, 1, 0, 0, -1, 0, 0, -1, -1, 0, 0, -2],
    ram:    [-2, -2, -2, -1, -1, 0, 0, 0, 0, -2, -2, -2, -2, 0, 0, -1, 1, -1, 0],
    mango:  [2, 2, 2, -1, 2, 2, 2, 2, 0, -2, -2, -2, -1, 1, 1, 0, 1, -2, 1],
    scorp:  [2, 2, 2, 0, 1, 1, 1, 1, 0, -2, -2, -2, -1, 1, 0, -1, 0, -2, 0],
    bbc:    [-1, -1, -1, -2, 0, 0, 0, 0, -1, -2, -2, -2, 0, 0, 1, 2, 2, 0, 0],
    monk:   [1, 0, 0, -2, 0, -1, -1, -1, 0, -2, 2, 1, 2, 2, 0, 1, 0, 0, 0]
  };
  function M(a, b) {
    var r = MROWS[a], i = ROLES.indexOf(b);
    return r && i >= 0 ? r[i] : 0;
  }
  var WHY = {
    'spear>hc': 'bonus damage mot Cavalry og koster ikke Gold', 'spear>ele': 'stor bonus damage mot Elephants', 'spear>lc': 'bonus damage mot Cavalry',
    'spear>camel': 'bonus damage mot Camels', 'pike>hc': 'bonus damage mot Cavalry, og tåler mer enn Spearmen', 'pike>ele': 'bonus damage mot Elephants',
    'pike>lc': 'bonus damage mot Cavalry', 'pike>camel': 'bonus damage mot Camels',
    'archer>inf': 'skyter dem ned før de rekker fram', 'archer>spear': 'Spearmen har nesten ingen pierce armor', 'archer>pike': 'skyter dem ned på avstand',
    'archer>ele': 'trege mål som kan skytes på avstand', 'archer>rinf': 'lengre range', 'archer>monk': 'skyter Monks før de rekker å converte',
    'skirm>archer': 'bonus damage mot Archers, høy pierce armor og koster ikke Gold', 'skirm>ca': 'bonus damage mot Cavalry Archers',
    'skirm>gun': 'bonus damage og lengre range', 'skirm>elea': 'bonus damage mot Archers, billig', 'skirm>spear': 'skyter Spearmen uten å ta skade',
    'hc>archer': 'rask og har god armor mot arrows, rir dem ned', 'hc>skirm': 'skirmishers gjør nesten ingen skade på heavy Cavalry', 'hc>mango': 'rask nok til å nå Siege Weapons',
    'hc>scorp': 'rask nok til å nå Siege Weapons', 'hc>bbc': 'Bombard Cannons er forsvarsløse i melee', 'hc>lc': 'mer HP, armor og attack',
    'hc>inf': 'vinner melee ressurs for ressurs', 'hc>gun': 'rekker fram før de får skutt mange salver', 'hc>shock': 'vinner melee-kampen', 'hc>rinf': 'rir dem ned', 'hc>ram': 'Rams tåler ikke melee',
    'camel>hc': 'bonus damage mot hester og billigere enn Knights', 'camel>lc': 'bonus damage mot hester', 'camel>ca': 'rask nok til å ta dem igjen, bonus damage',
    'camel>ele': 'bonus damage mot Mounted Units', 'camel>elea': 'bonus damage mot Mounted Units',
    'inf>spear': 'Spearmen har ingen bonus mot Infantry', 'inf>skirm': 'skirmishers gjør lite skade på Infantry i melee', 'inf>shock': 'bonus damage mot Eagle-type',
    'inf>ram': 'Infantry river Rams raskt', 'inf>lc': 'vinner melee-kampen', 'inf>camel': 'Camels har ingen bonus mot Infantry', 'inf>bbc': 'Bombard Cannons er forsvarsløse i melee',
    'shock>archer': 'høy pierce armor, løper inn og river dem', 'shock>skirm': 'høy pierce armor', 'shock>mango': 'rask nok til å nå Siege Weapons',
    'shock>scorp': 'rask nok til å nå Siege Weapons', 'shock>bbc': 'Bombard Cannons er forsvarsløse i melee', 'shock>monk': 'bonus damage mot Monks eller for rask å converte',
    'shock>spear': 'vinner melee-kampen', 'shock>ram': 'river Rams',
    'gun>inf': 'stor bonus damage mot Infantry', 'gun>spear': 'bonus damage mot Infantry', 'gun>pike': 'bonus damage mot Infantry', 'gun>shock': 'bonus damage mot Infantry',
    'gun>ele': 'høy skade per skudd mot trege mål', 'gun>rinf': 'lengre range og bonus damage',
    'ca>inf': 'skyter og rir unna, Infantry når aldri fram', 'ca>spear': 'skyter og rir unna', 'ca>pike': 'skyter og rir unna', 'ca>ele': 'Elephants er for trege til å nå dem',
    'ca>hc': 'vinner med god mikro (skyt og ri unna)', 'ca>camel': 'Camels har lav pierce armor', 'ca>rinf': 'lengre range og fart', 'ca>gun': 'rask nok til å unngå salvene',
    'ca>mango': 'rask nok til å unngå steinene', 'ca>bbc': 'Bombard Cannons treffer ikke raske mål', 'ca>monk': 'skyter Monks på avstand',
    'lc>monk': 'bonus damage mot Monks og vanskelig å converte', 'lc>mango': 'billig og rask nok til å nå Siege Weapons', 'lc>scorp': 'rask nok til å nå Siege Weapons',
    'lc>bbc': 'Bombard Cannons er forsvarsløse i melee', 'lc>skirm': 'skirmishers gjør lite skade på Cavalry', 'lc>archer': 'rask, og koster ikke Gold', 'lc>gun': 'rekker fram mellom salvene', 'lc>ca': 'koster ikke Gold og tvinger dem til å flykte', 'lc>ram': 'Rams tåler ikke melee',
    'ele>inf': 'enorm HP og blast damage', 'ele>hc': 'vinner melee mot Knights', 'ele>lc': 'blast damage', 'ele>skirm': 'skirmishers gjør nesten ingen skade', 'ele>shock': 'for mye HP', 'ele>rinf': 'for mye HP', 'ele>ram': 'bonus mot buildings og Siege',
    'mango>archer': 'blast damage knuser tette grupper', 'mango>skirm': 'blast damage knuser tette grupper', 'mango>inf': 'blast damage mot trege grupper',
    'mango>spear': 'blast damage', 'mango>pike': 'blast damage', 'mango>gun': 'blast damage, lengre range', 'mango>rinf': 'blast damage', 'mango>elea': 'trege og store mål', 'mango>scorp': 'lengre range og bonus mot Siege', 'mango>ram': 'bonus damage mot Siege', 'mango>monk': 'treffer Monks på avstand',
    'scorp>inf': 'arrows går gjennom hele rekker', 'scorp>spear': 'arrows går gjennom hele rekker', 'scorp>pike': 'arrows går gjennom hele rekker', 'scorp>ele': 'bonus damage mot Elephants',
    'scorp>archer': 'gjennomgående skade på tette grupper', 'scorp>skirm': 'gjennomgående skade på tette grupper', 'scorp>gun': 'lik range, gjennomgående skade', 'scorp>rinf': 'lengre range', 'scorp>elea': 'bonus damage mot Elephants',
    'bbc>mango': 'lengre range, ett–to skudd per Mangonel', 'bbc>scorp': 'lengre range', 'bbc>ram': 'bonus damage mot Siege',
    'monk>hc': 'converter dyre units', 'monk>ele': 'Elephants er trege og dyre, perfekt å converte', 'monk>elea': 'trege og dyre, perfekt å converte',
    'monk>camel': 'converter dyre units', 'monk>inf': 'trege mål som kan convertes', 'monk>mango': 'kan converte Siege med Redemption',
    'rinf>spear': 'gjør melee damage på avstand', 'rinf>inf': 'kaster mens Infantry går fram', 'rinf>pike': 'gjør melee damage på avstand', 'rinf>shock': 'melee damage ignorerer pierce armor', 'rinf>skirm': 'melee damage ignorerer pierce armor', 'rinf>ram': 'melee damage virker mot Rams',
    'elea>inf': 'tåler mye og skyter Infantry ned', 'elea>archer': 'mye mer HP enn vanlige Archers', 'elea>ca': 'mye mer HP', 'elea>rinf': 'tåler mye',
    'ram>archer': 'nesten immun mot arrows', 'ram>skirm': 'nesten immun mot arrows', 'ram>ca': 'nesten immun mot arrows', 'ram>elea': 'nesten immun mot arrows', 'ram>scorp': 'nesten immun mot arrows'
  };
  function why(a, b) { return WHY[a + '>' + b] || 'god trade ressurs for ressurs'; }

  /* Hvor ofte en rolle er main army (brukes til å veie trusler). */
  var BASE = { inf: 0.82, spear: 0.42, pike: 0.8, shock: 0.95, rinf: 0.8, archer: 1, skirm: 0.48, gun: 0.72, ca: 0.92, lc: 0.6, hc: 1, camel: 0.8, ele: 0.8, elea: 0.75, ram: 0.35, mango: 0.6, scorp: 0.55, bbc: 0.5, monk: 0.42 };
  var CORE = { inf: 1, pike: 1, shock: 1, rinf: 1, archer: 1, gun: 1, ca: 1, hc: 1, camel: 1, ele: 1, elea: 1 };
  var TRASH = { spear: 1, skirm: 1, lc: 1 };
  var SIEGE = { ram: 1, mango: 1, scorp: 1, bbc: 1 };
  var RANGED = { archer: 1, skirm: 1, gun: 1, ca: 1, elea: 1, scorp: 1 };

  /* ---------- Upgrades per rolle ---------- */
  var matk = [['Forging', 1], ['Iron Casting', 1], ['Blast Furnace', 2]];
  var iarm = [['Scale Mail Armor', 1], ['Chain Mail Armor', 1], ['Plate Mail Armor', 2]];
  var carm = [['Scale Barding Armor', 1], ['Chain Barding Armor', 1], ['Plate Barding Armor', 2]];
  var ratk = [['Fletching', 1], ['Bodkin Arrow', 1], ['Bracer', 2]];
  var aarm = [['Padded Archer Armor', 1], ['Leather Archer Armor', 1], ['Ring Archer Armor', 1.5]];
  var cavT = matk.concat(carm, [['Bloodlines', 2], ['Husbandry', 1]]);
  var infT = matk.concat(iarm, [['Squires', 1], ['Arson', 0.5]]);
  var ROLE_TECH = {
    inf: infT, spear: infT, pike: infT, shock: infT, rinf: infT,
    archer: ratk.concat(aarm, [['Thumb Ring', 2], ['Ballistics', 1.5], ['Chemistry', 0.5]]),
    skirm: ratk.concat(aarm, [['Ballistics', 0.5]]),
    gun: aarm.concat([['Chemistry', 1]]),
    ca: ratk.concat(aarm, [['Bloodlines', 2], ['Husbandry', 1], ['Thumb Ring', 2], ['Parthian Tactics', 1.5], ['Ballistics', 1]]),
    lc: cavT, hc: cavT, camel: cavT, ele: cavT,
    elea: ratk.concat(aarm, [['Bloodlines', 1], ['Husbandry', 1], ['Thumb Ring', 1], ['Parthian Tactics', 1]]),
    ram: [['Siege Engineers', 1]], mango: [['Siege Engineers', 1]], scorp: [['Siege Engineers', 1]], bbc: [['Siege Engineers', 1]], treb: [['Siege Engineers', 1]],
    monk: [['Redemption', 2], ['Sanctity', 1.5], ['Fervor', 1], ['Atonement', 1], ['Block Printing', 1.5], ['Illumination', 1], ['Theocracy', 1], ['Devotion', 0.5]]
  };
  /* Prioritert rekkefølge (innenfor hver Age) + hvorfor. */
  var TECH_WHY = {
    'Fletching': '+1 attack og +1 range. Viktigste tidlige kjøp for alt som skyter.',
    'Bodkin Arrow': '+1 attack og +1 range.', 'Bracer': '+1 attack og +1 range. Avgjør Archer-dueller sent.',
    'Padded Archer Armor': '+1/+1 armor. Mest verdt mot andre Archers og skirmishers.', 'Leather Archer Armor': '+1/+1 armor.',
    'Ring Archer Armor': '+1/+2 armor.', 'Thumb Ring': 'Skyter raskere og treffer alltid. Stort løft for Archers.',
    'Ballistics': 'Arrows treffer units i bevegelse. Nødvendig mot Cavalry og mikro.', 'Chemistry': '+1 attack for alt som skyter, og låser opp Gunpowder Units.',
    'Parthian Tactics': 'Mer armor og bonus mot Spearmen for Cavalry Archers.',
    'Bloodlines': '+20 HP på alle Mounted Units. Kjøp tidlig, lønner seg hele kampen.', 'Husbandry': '+10 % speed. Lettere å raide og å rømme.',
    'Forging': '+1 melee attack.', 'Iron Casting': '+1 melee attack.', 'Blast Furnace': '+2 melee attack.',
    'Scale Barding Armor': '+1/+1 armor. Kjøp først når enemyen skyter på deg.', 'Chain Barding Armor': '+1/+1 armor.', 'Plate Barding Armor': '+1/+2 armor.',
    'Scale Mail Armor': '+1/+1 armor. Kjøp først når enemyen skyter på deg.', 'Chain Mail Armor': '+1/+1 armor.', 'Plate Mail Armor': '+1/+2 armor.',
    'Squires': '+10 % speed for Infantry. Kommer fram før de blir skutt.', 'Arson': 'Infantry river buildings mye raskere.', 'Gambesons': '+1 pierce armor for Militia-line.',
    'Siege Engineers': '+1 range og +20 % skade mot buildings for Siege Weapons.',
    'Redemption': 'Monks kan converte Siege Weapons og buildings.', 'Sanctity': '+15 HP for Monks.', 'Fervor': 'Raskere Monks.',
    'Atonement': 'Monks kan converte andre Monks.', 'Block Printing': '+3 range på conversion.', 'Illumination': 'Monks lader opp raskere.',
    'Theocracy': 'Bare én Monk mister troen ved gruppe-conversion.', 'Devotion': 'Egne units er vanskeligere å converte.',
    'Heresy': 'Convertede units dør i stedet for å bytte side.', 'Faith': 'Egne units er mye vanskeligere å converte.',
    'Conscription': 'Militær-buildings produserer 33 % raskere.'
  };
  var ROLE_PRIO = {
    archer: ['Fletching', 'Bodkin Arrow', 'Ballistics', 'Thumb Ring', 'Bracer', 'Chemistry', 'Padded Archer Armor', 'Leather Archer Armor', 'Ring Archer Armor'],
    skirm: ['Fletching', 'Padded Archer Armor', 'Bodkin Arrow', 'Leather Archer Armor', 'Bracer', 'Ring Archer Armor', 'Ballistics'],
    gun: ['Chemistry', 'Padded Archer Armor', 'Leather Archer Armor', 'Ring Archer Armor'],
    ca: ['Bloodlines', 'Fletching', 'Bodkin Arrow', 'Thumb Ring', 'Husbandry', 'Ballistics', 'Bracer', 'Parthian Tactics', 'Chemistry', 'Padded Archer Armor', 'Leather Archer Armor', 'Ring Archer Armor'],
    elea: ['Fletching', 'Bodkin Arrow', 'Bloodlines', 'Husbandry', 'Thumb Ring', 'Bracer', 'Parthian Tactics', 'Padded Archer Armor', 'Leather Archer Armor', 'Ring Archer Armor'],
    hc: ['Bloodlines', 'Forging', 'Scale Barding Armor', 'Iron Casting', 'Chain Barding Armor', 'Husbandry', 'Plate Barding Armor', 'Blast Furnace'],
    inf: ['Forging', 'Scale Mail Armor', 'Arson', 'Squires', 'Gambesons', 'Iron Casting', 'Chain Mail Armor', 'Plate Mail Armor', 'Blast Furnace'],
    spear: ['Squires', 'Scale Mail Armor', 'Chain Mail Armor', 'Forging', 'Iron Casting', 'Plate Mail Armor', 'Blast Furnace'],
    ram: ['Siege Engineers'], mango: ['Siege Engineers'], scorp: ['Siege Engineers'], bbc: ['Chemistry', 'Siege Engineers'], treb: ['Siege Engineers'],
    monk: ['Redemption', 'Sanctity', 'Fervor', 'Block Printing', 'Atonement', 'Illumination', 'Theocracy', 'Devotion']
  };
  ROLE_PRIO.lc = ROLE_PRIO.camel = ROLE_PRIO.ele = ROLE_PRIO.hc;
  ROLE_PRIO.pike = ROLE_PRIO.shock = ROLE_PRIO.rinf = ROLE_PRIO.inf;

  /* ---------- Hjelpere ---------- */
  function stripHtml(t) {
    return String(t || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z]/g, ''); }
  var ROLE_OVERRIDE = {
    'Petard': 'special', 'Flaming Camel': 'special', 'Siege Tower': 'special', 'Villager': 'special', 'Trade Cart': 'special',
    'Trebuchet': 'treb', 'Traction Trebuchet': 'treb', 'Warrior Priest': 'inf', 'Jarl': 'hc', 'Champi Runner': 'shock',
    'Champi Scout': 'shock', 'Champi Warrior': 'shock', 'Tarkan': 'hc'
  };
  function bonusVs(u, cls) {
    for (var i = 0; i < u.attacks.length; i++) if (u.attacks[i].Class === cls) return u.attacks[i].Amount;
    return 0;
  }
  function autoRole(u) {
    var base = u.name.replace(/^(Elite|Heavy|Imperial) /, '');
    if (ROLE_OVERRIDE[base]) return ROLE_OVERRIDE[base];
    var c = u.cls, ranged = u.range >= 2;
    if (c.has(36)) return 'special';
    if (c.has(16) || c.has(2) || c.has(34) || c.has(41) || c.has(60)) return 'ship';
    if (c.has(25)) return 'monk';
    if (c.has(20)) {
      if (c.has(17)) return u.range >= 10 ? 'treb' : (u.atk > 0 ? 'ram' : 'special');
      if (u.range >= 10) return (bonusVs(u, 11) >= 150 && !c.has(23)) ? 'treb' : 'bbc';
      if (u.blast >= 1 && u.range >= 6) return 'mango';
      return ranged ? 'scorp' : 'special';
    }
    if (c.has(5)) return ranged ? 'elea' : 'ele';
    if (c.has(30)) return c.has(28) ? 'ca' : 'camel';
    if (c.has(28)) return c.has(38) ? 'skirm' : 'ca';
    if (c.has(15)) {
      if (c.has(38)) return bonusVs(u, 1) >= 4 ? 'gun' : 'skirm';
      return (c.has(23) || bonusVs(u, 1) >= 4) ? 'gun' : 'archer';
    }
    if (c.has(8)) {
      if (ranged) return 'ca';
      return (!u.cost.Gold || (u.speed >= 1.5 && u.hp < 100)) ? 'lc' : 'hc';
    }
    if (c.has(1)) {
      if (c.has(27)) return 'spear';
      if (u.range >= 3) return 'rinf';
      if (bonusVs(u, 8) >= 5) return 'pike';
      if (u.pa >= 4 || bonusVs(u, 15) >= 4 || (c.has(29) && u.speed >= 1.1 && u.pa >= 2)) return 'shock';
      return 'inf';
    }
    return 'special';
  }

  /* Hvilke units en bonus-setning handler om. */
  var TARGETS = [
    [/Militia-line/i, function (u) { return u.rootName === 'Militia'; }],
    [/Barracks (Units|technolog|upgrades)|Barracks and/i, function (u) { return u.bldName === 'Barracks'; }],
    [/Infantry|Foot Soldiers/i, function (u) { return u.cls.has(1); }],
    [/Spearman-/i, function (u) { return u.rootName === 'Spearman'; }],
    [/Skirmisher/i, function (u) { return u.role === 'skirm'; }],
    [/Foot Archers|Ranged Soldiers/i, function (u) { return u.role === 'archer'; }],
    [/Archery Range|Archery Unit/i, function (u) { return u.bldName === 'Archery Range'; }],
    [/Archer-line/i, function (u) { return u.rootName === 'Archer'; }],
    [/Cavalry Archers|Mounted Archers/i, function (u) { return u.role === 'ca' || u.role === 'elea'; }],
    [/Mounted Units/i, function (u) { return u.cls.has(8) || u.cls.has(30) || u.cls.has(5); }],
    [/(?<!Scout |Guang )Cavalry(?! Arch)(?!-line)|Stable/i, function (u) { return (u.cls.has(8) || u.cls.has(30)) && u.range < 2 && !u.cls.has(20); }],
    [/Knight-line|Cavalier|Paladin/i, function (u) { return u.rootName === 'Knight'; }],
    [/Scout Cavalry/i, function (u) { return u.rootName === 'Scout Cavalry'; }],
    [/Camel/i, function (u) { return u.cls.has(30); }],
    [/Elephant/i, function (u) { return u.cls.has(5); }],
    [/Steppe Lancer/i, function (u) { return u.rootName === 'Steppe Lancer'; }],
    [/Gunpowder|Hand Cannoneer|Chemistry/i, function (u) { return u.cls.has(23); }],
    [/Siege Weapons|Siege Workshop|Siege and|Siege Units/i, function (u) { return u.bldName === 'Siege Workshop' || u.cls.has(20); }],
    [/Scorpion/i, function (u) { return u.rootName === 'Scorpion'; }],
    [/Mangonel-line/i, function (u) { return u.rootName === 'Mangonel'; }],
    [/Trebuchet/i, function (u) { return /Trebuchet/.test(u.name); }],
    [/Battering Ram|\bRams\b/i, function (u) { return u.rootName === 'Battering Ram'; }],
    [/\bMonks?\b|Monastery tech/i, function (u) { return u.role === 'monk'; }],
    [/Eagle/i, function (u) { return u.rootName === 'Eagle Scout'; }]
  ];
  var GENERIC = /Military Units|(?<!Foot |Ranged )\bSoldiers\b|^Units (deal|receive)|Blacksmith (upgrades|and|technolog)|attack upgrade|armor upgrade/i;
  var ECON_ONLY = /^(Start with|Villagers|Farmers|Lumberjacks|Foragers|Shepherds|Hunters|Fishermen|Stone miners|Gold miners|Town Centers|Houses|Farms|Markets?|Docks|Trade|Relics|Mills|Fishing|Advancing|Buildings|Technologies|Resources|Livestock|Economic|Receive|Can build|Do not need)/i;

  function parseCivText(raw) {
    var lines = stripHtml(raw).split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    var out = { kind: '', bonuses: [], uuText: '', techs: [], team: [] }, sec = 'bonus';
    lines.forEach(function (ln, i) {
      if (i === 0 && /civilization/i.test(ln)) { out.kind = ln.replace(/\s*civilization\s*$/i, ''); return; }
      if (/^Unique Units?:/i.test(ln)) { sec = 'uu'; var r = ln.replace(/^Unique Units?:/i, '').trim(); if (r) out.uuText = r; return; }
      if (/^Unique Techs?:/i.test(ln)) { sec = 'tech'; return; }
      if (/^Team Bonus:/i.test(ln)) { sec = 'team'; var t = ln.replace(/^Team Bonus:/i, '').trim(); if (t) out.team.push(t); return; }
      var bullet = /^•/.test(ln), txt = ln.replace(/^•\s*/, '');
      var arr = sec === 'bonus' ? out.bonuses : sec === 'tech' ? out.techs : sec === 'team' ? out.team : null;
      if (sec === 'uu') { out.uuText += (out.uuText ? ' ' : '') + txt; return; }
      if (!bullet && arr.length && sec !== 'team') arr[arr.length - 1] += ' ' + txt; else arr.push(txt);
    });
    return out;
  }

  /* ---------- Modell ---------- */
  function build(data, strings, meta) {
    var U = data.data.Unit, T = data.data.Tech, upg = data.data.unit_upgrades || {};
    var nU = meta.nodes.Unit, nT = meta.nodes.Tech, nB = meta.nodes.Building;
    var units = {}, techByName = {}, techs = {};
    function bname(id) { return (nB[id] || {}).n || ''; }

    Object.keys(T).forEach(function (id) {
      var m = nT[id]; if (!m) return;
      var t = { id: +id, name: m.n, age: m.a, bld: bname(m.b), type: m.t, cost: T[id].Cost || {}, time: T[id].ResearchTime, x: m.x || {} };
      techs[id] = t;
      if (!techByName[t.name] || t.bld !== 'Castle') techByName[t.name] = t;
    });

    function unit(id) {
      id = String(id);
      if (units[id] !== undefined) return units[id];
      var d = U[id]; if (!d) return (units[id] = null);
      var m = nU[id] || {};
      var u = {
        id: +id, name: String(m.n || strings[String(d.LanguageNameId)] || d.internal_name).replace(/\s*\((Packed|Ranged|Focus Fire|Melee)\)/, ''), known: !!nU[id],
        hp: d.HP, atk: d.Attack, ma: d.MeleeArmor, pa: d.PierceArmor, range: d.Range || 0, minRange: d.MinRange || 0,
        speed: d.Speed, reload: d.ReloadTime, delay: d.AttackDelaySeconds || 0, acc: d.AccuracyPercent, los: d.LineOfSight,
        cost: d.Cost || {}, train: d.TrainTime, blast: d.BlastWidth || 0, attacks: d.Attacks || [], armours: d.Armours || [],
        cls: new Set((d.Armours || []).map(function (a) { return a.Class; })),
        age: m.a || 0, bldName: bname(m.b), link: m.l, type: m.t || '', x: m.x || {},
        isUpg: !!upg[id], upgCost: upg[id] ? upg[id].Cost : null
      };
      units[id] = u;
      u.role = autoRole(u);
      var parent = (u.isUpg && u.link != null) ? unit(u.link) : null;
      u.parent = parent ? parent.id : null;
      u.root = parent ? parent.root : u.id;
      u.depth = parent ? parent.depth + 1 : 0;
      u.rootName = parent ? parent.rootName : u.name;
      return u;
    }
    Object.keys(data.civs).forEach(function (c) { data.civs[c].Unit.forEach(unit); });

    /* Lengste generiske kjede per rot (for å måle hvor komplett en linje er). */
    var maxDepth = {}, maxName = {};
    Object.keys(units).forEach(function (id) {
      var u = units[id]; if (!u) return;
      var rootUnique = units[u.root].type === 'UniqueUnit';
      if (rootUnique || u.type !== 'UniqueUnit') { if (u.depth >= (maxDepth[u.root] || 0)) { maxDepth[u.root] = u.depth; maxName[u.root] = u.name; } }
    });

    var civs = {};
    var civKeys = Object.keys(data.civs);
    civKeys.forEach(function (key) {
      var c = data.civs[key];
      var display = strings[String(c.name_string_id)] || key;
      var txt = parseCivText(strings[String(c.help_string_id)] || '');
      var uSet = new Set(c.Unit), tSet = new Set(c.Tech);
      var p = { key: key, name: display, kind: txt.kind, bonuses: txt.bonuses, uuText: txt.uuText, team: txt.team, uSet: uSet, tSet: tSet };
      p.hasTech = function (n) { var t = techByName[n]; return !!t && tSet.has(t.id); };
      p.hasUnit = function (n) { return avail.some(function (u) { return u.name === n; }); };
      p.techAge = function (t) { return (t.x && t.x[key]) || t.age; };
      p.unitAge = function (u) { return (u.x && u.x[key]) || u.age; };

      /* Tilgjengelige land-units, uten duplikater (Krepost/Donjon-kopier). */
      var seen = {}, avail = [];
      c.Unit.map(unit).filter(Boolean).sort(function (a, b) { return (a.bldName === 'Castle' ? 0 : 1) - (b.bldName === 'Castle' ? 0 : 1) || a.id - b.id; })
        .forEach(function (u) {
          if (u.role === 'ship' || u.role === 'special' || seen[u.name]) return;
          seen[u.name] = 1; avail.push(u);
        });
      p.units = avail;

      /* Unike techs med kostnad og Age. */
      var civUT = Object.keys(techs).map(function (k) { return techs[k]; }).filter(function (t) { return t.type === 'UniqueTech' && tSet.has(t.id); }).sort(function (a, b) { return a.age - b.age; });
      p.uniqueTechs = txt.techs.map(function (line, idx) {
        var mm = /^(.*?)\s*\((.*)\)\s*$/.exec(line) || [null, line, ''];
        var nm = mm[1].trim(), t = techByName[nm];
        if (!t) { var nn = norm(nm); Object.keys(techByName).some(function (k) { if (norm(k) === nn || norm(k).slice(0, 8) === nn.slice(0, 8) && techByName[k].type === 'UniqueTech' && tSet.has(techByName[k].id)) { t = techByName[k]; return true; } return false; }); }
        if (!t && civUT.length === txt.techs.length) t = civUT[idx];
        return { name: nm, text: mm[2], age: t ? t.age : 0, cost: t ? t.cost : null, have: t ? tSet.has(t.id) : true };
      });

      /* Bonus-setninger -> hvilke units de løfter. */
      var clauses = [];
      function addClauses(text, src, label) {
        text.split(/;\s*/).forEach(function (cl) {
          var subj = cl.split(/\s+vs\.?\s|\s+from\s|\s+against\s|\s+when\s/i)[0];
          var w = /line of sight/i.test(cl) ? 0.25 : /(train|work|research|built|upgrade)s?\b.*faster|trained at/i.test(cl) ? 0.5 : 1;
          clauses.push({ subj: subj, full: cl.trim(), w: w, src: src, label: label });
        });
      }
      txt.bonuses.forEach(function (b) { if (!ECON_ONLY.test(b) || /Infantry|Cavalry|Archer|Monk|Siege|Gunpowder|Units/i.test(b) && !/^(Villagers|Farmers|Town Centers|Start with|Receive|Buildings)/i.test(b)) addClauses(b, 'bonus', b); });
      p.uniqueTechs.forEach(function (t) { addClauses(t.text, 'tech', t.name + ': ' + t.text); });
      txt.team.forEach(function (b) { addClauses(b, 'team', 'Team Bonus: ' + b); });
      function bonusFor(u) {
        var s = 0, why = [];
        clauses.forEach(function (cl) {
          var hit = TARGETS.some(function (t) { return t[0].test(cl.subj) && t[1](u); }) ||
            avail.some(function (o) { return o.root === u.root && (o.type === 'UniqueUnit' || o.type === 'RegionalUnit') && cl.subj.indexOf(o.name.replace(/^(Elite|Heavy) /, '')) >= 0; });
          var w = cl.w;
          if (!hit && GENERIC.test(cl.subj)) { hit = true; w *= 0.4; }
          if (hit) { s += w; if (why.indexOf(cl.label) < 0) why.push(cl.label); }
        });
        return { s: s, why: why };
      }

      /* Linjer. */
      var byRoot = {};
      avail.forEach(function (u) { (byRoot[u.root] = byRoot[u.root] || []).push(u); });
      p.lines = Object.keys(byRoot).map(function (root) {
        var chain = byRoot[root].sort(function (a, b) { return a.depth - b.depth || (a.type === 'UniqueUnit' ? 1 : -1); });
        var top = chain[chain.length - 1];
        var rootU = units[root];
        var unique = rootU.type === 'UniqueUnit';
        var md = maxDepth[root] || 0;
        var tier = unique ? (chain.length > 1 || md === 0 ? 1 : 0.6) : (top.type === 'UniqueUnit' && top.isUpg ? 1 : (top.depth + 1) / (md + 1));
        var role = top.role;
        var tl = (ROLE_TECH[role] || []).slice();
        if (rootU.name === 'Militia') tl.push(['Gambesons', 1]);
        var have = 0, tot = 0, missing = [];
        tl.forEach(function (t) { if (!techByName[t[0]]) return; tot += t[1]; if (p.hasTech(t[0])) have += t[1]; else missing.push(t[0]); });
        var tf = tot ? have / tot : 1;
        var b = bonusFor(top);
        var siegeLike = SIEGE[role] || role === 'treb';
        var score = (unique ? 100 * (0.5 + 0.5 * tf) * (0.8 + 0.2 * tier) : siegeLike ? 100 * (0.8 * tier + 0.2 * tf) : 100 * (0.45 * tier + 0.55 * tf)) + b.s * 8;
        if (top.type === 'UniqueUnit' && top.isUpg && !unique) score += 4;
        return {
          root: +root, rootName: rootU.name, chain: chain, top: top, role: role, bld: rootU.bldName, unique: unique,
          regional: rootU.type === 'RegionalUnit', tier: tier, techFrac: tf, missing: missing, bonus: b.why, bonusScore: b.s,
          fullTop: (top.depth < md && !(top.type === 'UniqueUnit' && top.isUpg)) ? maxName[root] : null,
          score: Math.round(score), grade: score >= 104 ? 'S' : score >= 90 ? 'A' : score >= 76 ? 'B' : score >= 60 ? 'C' : 'D'
        };
      }).sort(function (a, b) { return b.score - a.score; });
      p.teamClauses = clauses.filter(function (cl) { return cl.src === 'team'; });
      p.line = function (rootName) { return p.lines.find(function (l) { return l.rootName === rootName; }); };

      /* Trusler: det de mest sannsynlig bygger armyen rundt. */
      /* Unike units er ofte grunnen til at civen velges (Persians War Elephant, Mayans Plumed Archer), så de vektes opp.
         Svake lines (B eller dårligere) vektes ned, så en middels Crossbowman ikke havner foran en sterk signatur-unit. */
      var th = p.lines.filter(function (l) { return BASE[l.role]; }).map(function (l) { return { line: l, w: l.score * BASE[l.role] * (l.unique ? 1.05 : l.bonusScore >= 0.5 ? 1 : 0.85) * (l.score < 90 ? 0.9 : 1) * (l.rootName === 'Steppe Lancer' ? 0.8 : 1) }; })
        .sort(function (a, b) { return b.w - a.w; });
      var maxW = th.length ? th[0].w : 1;
      p.threats = th.filter(function (t, i) { return i < 3 || (i < 6 && t.w >= 0.74 * maxW); });
      var sum = p.threats.reduce(function (s, t) { return s + t.w; }, 0) || 1;
      p.threats.forEach(function (t) { t.wn = t.w / sum; });

      p.gaps = findGaps(p);
      civs[key] = p;
    });

    var bldByName = {}, bldAge = {};
    Object.keys(data.data.Building || {}).forEach(function (id) { var n = (nB[id] || {}).n; if (n && !bldByName[n]) { bldByName[n] = data.data.Building[id].Cost || {}; bldAge[n] = nB[id].a; } });
    var list = civKeys.map(function (k) { return civs[k]; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    var allUnits = Object.keys(units).map(function (k) { return units[k]; }).filter(function (u) { return u && u.role !== 'ship' && u.name !== 'Villager'; });
    var byName = {};
    allUnits.sort(function (a, b) { return (a.bldName === 'Castle' ? 0 : 1) - (b.bldName === 'Castle' ? 0 : 1) || a.id - b.id; }).forEach(function (u) { if (!byName[u.name]) byName[u.name] = u; });
    var unitList = Object.keys(byName).map(function (n) { return byName[n]; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    unitList.forEach(function (u) { u.civs = list.filter(function (c) { return c.units.some(function (o) { return o.name === u.name; }); }).map(function (c) { return c.name; }); });

    return {
      civs: civs, list: list, units: units, bldCost: function (n) { return bldByName[n] || null; }, bldAge: function (n) { return bldAge[n] || 0; }, unitList: unitList, techByName: techByName, meta: meta,
      findCiv: function (s) { var n = norm(s); if (!n) return null; return list.find(function (c) { return norm(c.key) === n || norm(c.name) === n; }) || list.find(function (c) { return norm(c.key).indexOf(n) === 0 || n.indexOf(norm(c.name)) === 0; }) || null; }
    };
  }

  /* ---------- Hull i tech-treet ---------- */
  function findGaps(p) {
    var g = [];
    function role(r) { return p.lines.some(function (l) { return l.role === r; }); }
    function add(imp, text, exploit) { g.push({ imp: imp, text: text, exploit: exploit }); }
    var knight = p.line('Knight'), archer = p.line('Archer'), hasCav = role('hc') || role('lc') || role('camel') || role('ele');
    /* Hva civen faktisk bygger armyen rundt. Et hull betyr bare noe hvis det treffer disse unitene. */
    var th = (p.threats || []).map(function (t) { return t.line.role; });
    var thCav = th.some(function (r) { return ['hc', 'lc', 'camel', 'ele'].indexOf(r) >= 0; }), thArch = th.some(function (r) { return ['archer', 'ca', 'elea', 'gun'].indexOf(r) >= 0; });
    var thMelee = th.some(function (r) { return ['inf', 'pike', 'shock', 'hc', 'camel', 'ele', 'lc', 'spear'].indexOf(r) >= 0; });
    var thExpensive = th.some(function (r) { return ['hc', 'ele', 'elea', 'camel'].indexOf(r) >= 0; }) || (p.threats || []).some(function (t) { return t.line.unique; });
    if (!p.hasUnit('Pikeman') && !role('pike')) add(10, 'Mangler Pikeman', 'Knights og annet heavy Cavalry er svært sterkt mot dem allerede i Castle Age.');
    else if (!p.hasUnit('Halberdier') && !role('pike') && !role('camel')) add(8, 'Mangler Halberdier og Camels', 'Paladin, Cavalier og Elephants er vanskelige for dem å stoppe i late game.');
    else if (!p.hasUnit('Halberdier') && !role('pike')) add(5, 'Mangler Halberdier', 'De må bruke Gold (Camels) for å stoppe heavy Cavalry i late game.');
    if (!p.hasUnit('Elite Skirmisher')) add(9, 'Mangler Elite Skirmisher', 'De har ingen billig counter mot Archers. Arbalester og Cavalry Archers blir farlige.');
    if (!knight && !role('hc')) add(7, 'Har ikke heavy Cavalry', 'Archers og Siege Weapons står tryggere mot dem. De mangler også et raskt svar på Mangonels.');
    else if (knight && knight.top.name === 'Knight') add(4, 'Knight-line stopper på Knight', 'Cavalry deres faller av i Imperial Age.');
    if (!p.hasUnit('Crossbowman') && !role('archer')) add(5, 'Har ikke Crossbowman', 'De mangler vanlig avstandsskade i Castle Age. Infantry og Spearmen er tryggere.');
    else if (archer && archer.top.name !== 'Arbalester' && !p.lines.some(function (l) { return l.role === 'archer' && l.unique; })) add(3, 'Mangler Arbalester', 'Archers deres faller av i Imperial Age.');
    if (!p.hasTech('Bracer')) add(thArch ? 6 : 3, 'Mangler Bracer', 'Archers, Towers, Castles og Town Centers har kortere range og mindre skade sent.');
    if (!p.hasTech('Thumb Ring') && (archer || role('ca'))) add(thArch ? 4 : 1, 'Mangler Thumb Ring', 'Archers deres skyter tregere og bommer oftere.');
    if (!p.hasTech('Ballistics')) add(thArch ? 5 : 2, 'Mangler Ballistics', 'Arrows deres bommer på units i bevegelse. Hold Cavalry i fart.');
    if (!p.hasTech('Bloodlines') && hasCav) add(thCav ? 6 : 2, 'Mangler Bloodlines', 'Alle Mounted Units har 20 mindre HP enn normalt.');
    if (!p.hasTech('Husbandry') && hasCav) add(2, 'Mangler Husbandry', 'Cavalry deres er tregere enn ditt.');
    if (!p.hasTech('Plate Barding Armor') && hasCav) add(thCav ? 5 : 2, 'Mangler Plate Barding Armor', 'Cavalry deres har dårligere armor i late game. Archers og Halberdiers trader bedre.');
    if (!p.hasTech('Plate Mail Armor')) add(3, 'Mangler Plate Mail Armor', 'Infantry deres har dårligere armor i late game.');
    if (!p.hasTech('Blast Furnace')) add(thMelee ? 4 : 1, 'Mangler Blast Furnace', 'Melee-unitene deres slår 2 svakere i late game.');
    if (!p.hasTech('Ring Archer Armor') && (archer || role('ca'))) add(2, 'Mangler Ring Archer Armor', 'Ranged units deres tåler mindre mot dine arrows.');
    if (!role('bbc')) add(1, 'Mangler Bombard Cannon', 'Dine Onagers, Scorpions og Trebuchets er vanskeligere for dem å fjerne.');
    if (!p.hasUnit('Onager')) add(4, 'Mangler Onager', 'Store grupper Archers står tryggere mot dem sent.');
    else if (!p.hasUnit('Siege Onager')) add(1, 'Mangler Siege Onager', 'De kan ikke skyte seg gjennom skog, og Siege deres topper ut tidligere.');
    if (!p.hasUnit('Siege Ram') && p.hasUnit('Battering Ram')) add(2, 'Mangler Siege Ram', 'Attack på buildings går tregere sent.');
    if (!p.hasTech('Siege Engineers')) add(2, 'Mangler Siege Engineers', 'Siege Weapons deres har 1 kortere range.');
    if (!p.hasTech('Heresy')) add(thExpensive ? 4 : 1, 'Mangler Heresy', 'Units du converter blir dine. Monks lønner seg mot de dyre unitene deres.');
    if (!p.hasTech('Faith')) add(thExpensive ? 3 : 1, 'Mangler Faith', 'Unitene deres er lettere å converte i late game.');
    if (!p.hasTech('Redemption')) add(2, 'Mangler Redemption', 'Monks deres kan ikke converte Siege Weapons dine.');
    if (!p.hasUnit('Hussar') && !p.hasUnit('Winged Hussar') && p.hasUnit('Scout Cavalry')) add(3, 'Mangler Hussar', 'Trash-Cavalry deres er svakt i late game. Trebuchets og Monks står tryggere.');
    if (!p.hasUnit('Scout Cavalry')) add(3, 'Har ikke Scout Cavalry', 'De mangler billig, rask Cavalry mot Monks og Siege.');
    if (!p.hasUnit('Champion') && !p.hasUnit('Legionary') && p.hasUnit('Militia')) add(2, 'Mangler Champion', 'De har et svakere svar på Eagle-type og billige units sent.');
    return g.sort(function (a, b) { return b.imp - a.imp; });
  }

  /* ---------- Kamp: meg mot enemy ---------- */
  function lineVal(l) { return 0.5 + 0.5 * Math.min(1.1, l.score / 100); }
  function matchup(me, en) {
    var th = en.threats;
    function eff(l) { return th.reduce(function (s, t) { return s + t.wn * M(l.role, t.line.role); }, 0); }
    var mine = me.lines.filter(function (l) { return MROWS[l.role]; }).map(function (l) {
      var e = eff(l);
      return {
        line: l, eff: e, val: 0.6 * e + 2.2 * (Math.min(1.25, l.score / 100) - 0.8) - (e < 0 ? 0.8 : 0),
        beats: th.filter(function (t) { return M(l.role, t.line.role) > 0; }),
        loses: th.filter(function (t) { return M(l.role, t.line.role) < 0; })
      };
    });
    var cores = mine.filter(function (x) { return CORE[x.line.role]; }).sort(function (a, b) { return b.val - a.val; });
    var core = cores.slice(0, 1);
    if (cores.length > 1) {
      var first = core[0];
      var second = cores.slice(1).filter(function (x) { return x.line.role !== first.line.role; }).map(function (x) {
        var cover = th.reduce(function (s, t) { return s + (M(first.line.role, t.line.role) <= 0 && M(x.line.role, t.line.role) > 0 ? t.wn : 0); }, 0);
        return { x: x, cover: cover, v: x.val + cover * 1.2 };
      }).filter(function (c) { return c.cover >= 0.15 && c.x.val > -0.4; }).sort(function (a, b) { return b.v - a.v; })[0];
      if (second) core.push(second.x);
    }
    var support = mine.filter(function (x) { return (TRASH[x.line.role] || x.line.role === 'monk') && x.beats.length; }).map(function (x) {
      return { x: x, v: x.beats.reduce(function (s, t) { return s + t.wn * M(x.line.role, t.line.role); }, 0) * lineVal(x.line) * (x.line.role === 'monk' ? (en.hasTech('Heresy') ? 0.45 : 0.8) : 1) };
    }).sort(function (a, b) { return b.v - a.v; }).filter(function (s) { return s.v > 0.25; }).slice(0, 2).map(function (s) { return s.x; });
    var siege = mine.filter(function (x) { return SIEGE[x.line.role] && x.eff > 0.15; }).sort(function (a, b) { return b.eff * lineVal(b.line) - a.eff * lineVal(a.line); }).slice(0, 2);
    var picked = core.concat(support, siege).map(function (x) { return x.line; });
    var avoid = mine.filter(function (x) { return picked.indexOf(x.line) < 0 && (CORE[x.line.role] || TRASH[x.line.role]) && x.line.score >= 72 && x.eff <= -0.55; })
      .sort(function (a, b) { return a.eff - b.eff; }).slice(0, 3);
    var answers = th.map(function (t) {
      var best = mine.filter(function (x) { return M(x.line.role, t.line.role) > 0; })
        .map(function (x) { return { x: x, v: M(x.line.role, t.line.role) * lineVal(x.line) + (TRASH[x.line.role] ? 0.1 : 0) }; })
        .sort(function (a, b) { return b.v - a.v; }).slice(0, 3)
        .map(function (a) { return { line: a.x.line, m: M(a.x.line.role, t.line.role), why: why(a.x.line.role, t.line.role) }; });
      return { threat: t, best: best };
    });
    var watch = [];
    core.forEach(function (c) {
      en.lines.filter(function (l) { return MROWS[l.role] && M(l.role, c.line.role) > 0; })
        .map(function (l) { return { l: l, v: M(l.role, c.line.role) * lineVal(l) }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 2)
        .forEach(function (o) { watch.push({ mine: c.line, theirs: o.l, why: why(o.l.role, c.line.role) }); });
    });
    var rangedShare = th.reduce(function (s, t) { return s + (RANGED[t.line.role] ? t.wn : 0); }, 0);
    return { threats: th, core: core, support: support, siege: siege, avoid: avoid, answers: answers, watch: watch, rangedShare: rangedShare };
  }

  /* ---------- Oppgraderingsplan for en linje ---------- */
  function upgradePlan(model, civ, line, opts) {
    opts = opts || {};
    var steps = [];
    line.chain.forEach(function (u) {
      if (u.isUpg) steps.push({ kind: 'unit', name: u.name, age: civ.unitAge(u), cost: u.upgCost, have: true, why: 'Upgrader alle ' + line.rootName + '-units til ' + u.name + '.', prio: 0 });
    });
    var prio = (ROLE_PRIO[line.role] || []).slice();
    if (opts.armorFirst) {
      prio.sort(function (a, b) { return (/Armor/.test(b) ? 1 : 0) - (/Armor/.test(a) ? 1 : 0); });
    }
    prio.forEach(function (n, i) {
      var t = model.techByName[n]; if (!t) return;
      if (n === 'Gambesons' && line.rootName !== 'Militia') return;
      steps.push({ kind: 'tech', name: n, age: civ.techAge(t), cost: t.cost, have: civ.hasTech(n), why: TECH_WHY[n] || '', prio: i + 1, bld: t.bld });
    });
    civ.uniqueTechs.forEach(function (t) {
      var hit = line.bonus.some(function (b) { return b.indexOf(t.name + ':') === 0; });
      if (hit) steps.push({ kind: 'unique', name: t.name, age: t.age, cost: t.cost, have: true, why: t.text, prio: 50, bld: 'Castle' });
    });
    var byAge = { 2: [], 3: [], 4: [] };
    steps.forEach(function (s) { var a = Math.min(4, Math.max(2, s.age || 2)); byAge[a].push(s); });
    [2, 3, 4].forEach(function (a) { byAge[a].sort(function (x, y) { return x.prio - y.prio; }); });
    return byAge;
  }

  /* ---------- Duell: ren kamp med grunnstats ---------- */
  function hit(a, b) {
    var d = 0;
    a.attacks.forEach(function (at) {
      var ar = b.armours.find(function (x) { return x.Class === at.Class; });
      if (ar) d += Math.max(0, at.Amount - ar.Amount);
    });
    return Math.max(1, d);
  }
  function costSum(u) { var c = u.cost; return (c.Food || 0) + (c.Wood || 0) + (c.Gold || 0) + (c.Stone || 0); }
  function duel(a, b) {
    function side(x, y) {
      var dmg = hit(x, y), hits = Math.ceil(y.hp / dmg), ttk = x.atk > 0 && x.reload ? (hits - 1) * x.reload + (x.delay || 0) : Infinity;
      return { dmg: dmg, hits: hits, ttk: ttk };
    }
    var ab = side(a, b), ba = side(b, a);
    /* Lanchester-aktig: styrke per ressurs = (skade/sek * HP) / kostnad^2 */
    var ca = costSum(a) || 1, cb = costSum(b) || 1;
    var pa = (ab.dmg / (a.reload || 1)) * a.hp / (ca * ca), pb = (ba.dmg / (b.reload || 1)) * b.hp / (cb * cb);
    return { ab: ab, ba: ba, ratio: pb > 0 ? Math.sqrt(pa / pb) : Infinity, costA: ca, costB: cb };
  }


  /* Hvilke av mottakerens unit lines en Team Bonus fra giveren treffer. */
  function teamBonusLines(from, to) {
    var out = [];
    (from.teamClauses || []).forEach(function (cl) {
      var lines = to.lines.filter(function (l) {
        var u = l.top;
        return TARGETS.some(function (t) { return t[0].test(cl.subj) && t[1](u); }) ||
          l.chain.some(function (o) { return (o.type === 'UniqueUnit' || o.type === 'RegionalUnit') && cl.subj.indexOf(o.name.replace(/^(Elite|Heavy) /, '')) >= 0; });
      });
      if (lines.length) out.push({ clause: cl, lines: lines });
    });
    return out;
  }

  /* ---------- Lag: flere civs på hver side ---------- */
  var CAT = { hc: 'cav', lc: 'cav', camel: 'cav', ele: 'cav', archer: 'arch', ca: 'arch', elea: 'arch', skirm: 'arch', gun: 'arch', inf: 'inf', pike: 'inf', shock: 'inf', rinf: 'inf', spear: 'inf', ram: 'siege', mango: 'siege', scorp: 'siege', bbc: 'siege', monk: 'monk' };
  var CAT_NAME = { cav: 'Cavalry', arch: 'ranged units', inf: 'Infantry', siege: 'Siege', monk: 'Monks' };
  function fitOf(c) {
    var best = { cav: null, arch: null, inf: null };
    c.lines.forEach(function (l) {
      var k = CAT[l.role];
      if (!best.hasOwnProperty(k) || !CORE[l.role]) return;
      if (!best[k] || l.score > best[k].score) best[k] = l;
    });
    var key = ['cav', 'arch', 'inf'].filter(function (k) { return best[k]; }).sort(function (a, b) { return best[b].score - best[a].score; })[0];
    return { key: key, line: best[key], all: best };
  }
  function teamAnalysis(team, foes) {
    var all = [];
    foes.forEach(function (f) { f.threats.forEach(function (t) { all.push({ line: t.line, w: t.w, owner: f }); }); });
    all.sort(function (a, b) { return b.w - a.w; });
    var merged = [];
    all.forEach(function (t) {
      var m = merged.find(function (x) { return x.line.top.name === t.line.top.name; });
      if (m) { m.w += t.w * 0.5; if (m.owners.indexOf(t.owner) < 0) m.owners.push(t.owner); if (t.line.score > m.line.score) m.line = t.line; }
      else merged.push({ line: t.line, w: t.w, owners: [t.owner] });
    });
    merged.sort(function (a, b) { return b.w - a.w; });
    var top = merged.slice(0, Math.min(8, Math.max(4, foes.length * 2)));
    var sum = top.reduce(function (s, t) { return s + t.w; }, 0) || 1;
    top.forEach(function (t) { t.wn = t.w / sum; });
    var lines = [];
    foes.forEach(function (f) { f.lines.forEach(function (l) { lines.push(l); }); });
    var combined = { name: 'enemy team', threats: top, lines: lines, gaps: [], hasTech: function (n) { return foes.every(function (f) { return f.hasTech(n); }); } };
    var members = team.map(function (c, i) { return { civ: c, isMe: i === 0, r: matchup(c, combined), fit: fitOf(c) }; });
    var assign = top.map(function (t) {
      var per = [];
      team.forEach(function (c, i) {
        var b = null;
        c.lines.forEach(function (l) {
          if (!MROWS[l.role]) return;
          var m = M(l.role, t.line.role); if (m <= 0) return;
          var v = m * lineVal(l) + (TRASH[l.role] ? 0.05 : 0);
          if (!b || v > b.v) b = { v: v, civ: c, isMe: i === 0, line: l, m: m, why: why(l.role, t.line.role) };
        });
        if (b) per.push(b);
      });
      per.sort(function (a, b) { return b.v - a.v; });
      return { threat: t, best: per.slice(0, 2), weak: !per.length || per[0].v < 0.95 };
    });
    var pattern = { cav: 0, arch: 0, inf: 0 };
    foes.forEach(function (f) { var k = CAT[f.threats[0].line.role]; if (pattern.hasOwnProperty(k)) pattern[k]++; });
    var gapCount = {};
    foes.forEach(function (f) { f.gaps.forEach(function (g) { (gapCount[g.text] = gapCount[g.text] || { g: g, n: 0, who: [] }); gapCount[g.text].n++; gapCount[g.text].who.push(f.name); }); });
    var need = foes.length > 1 ? Math.max(2, Math.ceil(foes.length * 0.6)) : 99;
    var shared = Object.keys(gapCount).map(function (k) { return gapCount[k]; }).filter(function (x) { return x.n >= need; }).sort(function (a, b) { return b.n * b.g.imp - a.n * a.g.imp; });
    return { combined: combined, members: members, assign: assign, pattern: pattern, shared: shared };
  }

  global.AOE = {
    build: build, matchup: matchup, teamBonusLines: teamBonusLines, team: teamAnalysis, fitOf: fitOf, CAT: CAT, CAT_NAME: CAT_NAME, upgradePlan: upgradePlan, duel: duel, hit: hit, M: M, why: why,
    ROLES: ROLES, ROLE_NAME: ROLE_NAME, ROLE_EX: ROLE_EX, AGE: AGE, AGE_SHORT: AGE_SHORT, TECH_WHY: TECH_WHY, CORE: CORE, TRASH: TRASH, SIEGE: SIEGE,
    stripHtml: stripHtml, norm: norm, costSum: costSum
  };
})(typeof window !== 'undefined' ? window : globalThis);
