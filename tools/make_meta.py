#!/usr/bin/env python3
"""Compile aoe2techtree's per-civ tree files into one small meta.json.
Usage: python3 -I make_meta.py <aoe2techtree repo dir> <out dir> <patch label> <commit sha> <commit date>
Copies data.json and the English strings next to it."""
import json, glob, collections, sys, shutil, os
repo, out, patch, sha, date = sys.argv[1:6]
nodes = {'Unit': {}, 'Tech': {}, 'Building': {}}
civ_types = {}
for f in sorted(glob.glob(os.path.join(repo, 'data/trees/*.json'))):
    civ = os.path.basename(f)[:-5]
    t = json.load(open(f))
    for n in t['units_techs'] + t['buildings']:
        k = n['use_type']
        if k not in nodes or n['node_status'] == 'NotAvailable':
            continue
        m = nodes[k].setdefault(str(n['node_id']), {'n': n['name'], 'h': n['help_string_id'],
            'a': collections.Counter(), 'b': collections.Counter(), 'l': collections.Counter(), 't': collections.Counter(), 'c': 0})
        m['a'][n['age_id']] += 1
        m['b'][n['building_id']] += 1
        m['l'][n['link_id'] if n['link_node_type'] in ('Unit', 'UnitUpgrade', 'UniqueUnit', 'RegionalUnit') or k != 'Unit' else None] += 1
        m['t'][n['node_type'] or ''] += 1
        m['c'] += 1
        # per-civ exceptions: a civ gets this node in a different age than most
        m.setdefault('civAge', {})[civ] = n['age_id']
for k in nodes:
    for i, m in nodes[k].items():
        age = m['a'].most_common(1)[0][0]
        m['x'] = {c.title(): a for c, a in m.pop('civAge').items() if a != age}
        if not m['x']:
            del m['x']
        m['a'] = age
        m['b'] = m['b'].most_common(1)[0][0]
        m['l'] = m['l'].most_common(1)[0][0]
        m['t'] = m['t'].most_common(1)[0][0]
meta = {'patch': patch, 'sha': sha, 'date': date, 'source': 'https://github.com/SiegeEngineers/aoe2techtree', 'nodes': nodes}
os.makedirs(out, exist_ok=True)
json.dump(meta, open(os.path.join(out, 'meta.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
d = json.load(open(os.path.join(repo, 'data/data.json')))
json.dump(d, open(os.path.join(out, 'data.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
s = json.load(open(os.path.join(repo, 'data/locales/en/strings.json')))
# keep only what the app reads: civ names, civ descriptions and unit names
keep = set()
for c in d['civs'].values():
    keep.add(str(c['name_string_id'])); keep.add(str(c['help_string_id']))
for u in d['data']['Unit'].values():
    keep.add(str(u.get('LanguageNameId')))
s = {k: v for k, v in s.items() if k in keep}
json.dump(s, open(os.path.join(out, 'strings.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('units', len(nodes['Unit']), 'techs', len(nodes['Tech']), 'buildings', len(nodes['Building']))
