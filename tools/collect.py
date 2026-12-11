#!/usr/bin/env python3
"""AoE2 Speider - samler ranked-kamper fra spillets offentlige API og teller
seire/tap per civ, map og ratingnivaa for kamper etter siste patch.

Bruk:  python3 collect.py OUT.json [--players N] [--patch-epoch E] [--patch-name P]
Lagrer framdrift i OUT.json.state, saa et avbrutt lop fortsetter der det slapp.
Kjores ogsaa av den daglige GitHub-jobben.
"""
import json, os, re, sys, time, urllib.parse, urllib.request, argparse, datetime, concurrent.futures as cf

API = 'https://aoe-api.worldsedgelink.com/community/leaderboard/'
UA = 'AoE2-Speider/1.0 (hobby civ statistics; github.com/ClaudHally-code/aoe2-speider)'
LADDERS = {'1v1': 3, 'team': 4}
TYPES = {6: '1v1', 7: '2v2', 8: '3v3', 9: '4v4'}
RENAME = {'Indians': 'Hindustanis'}
BATCH = 20          # spillere per forespørsel
PAUSE = 0.6         # sekunder mellom forespørsler per arbeider
WORKERS = 2


def get(path, **q):
    url = API + path + '?' + urllib.parse.urlencode(dict(title='age2', **q))
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:  # nettfeil: vent og prøv igjen
            err = e
            time.sleep(3 * (attempt + 1))
    raise RuntimeError('API-feil: %s (%s)' % (err, path))


def bucket(r):
    if r is None: return None
    return 'lav' if r < 1100 else 'mid' if r < 1500 else 'hoy'


def clean_map(m):
    m = (m or '').rsplit('/', 1)[-1]
    m = re.sub(r'\.rms\d*$', '', m, flags=re.I)
    m = re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', m.replace('_', ' ')).strip()
    return ' '.join(w[:1].upper() + w[1:] for w in m.split(' ')) or 'Ukjent'


def pick_players(per_ladder, since, log, only=None):
    out = {}
    for lad, lid in LADDERS.items():
        if only and lad not in only: continue
        first = get('getLeaderBoard2', leaderboard_id=lid, sortBy=1, start=1, count=1)
        total = first.get('rankTotal') or 0
        pages = max(1, (total // 200))
        # Jevnt fordelt over hele stigen, saa alle ratingnivaaer er med.
        want, got = per_ladder, []
        npages = min(pages, 40)
        idx = sorted({int(i * pages / npages) for i in range(npages)})
        per = want // len(idx) + 1
        for p in idx:
            lb = get('getLeaderBoard2', leaderboard_id=lid, sortBy=1, start=p * 200 + 1, count=200)
            act = {s['statgroup_id'] for s in lb.get('leaderboardStats', []) if (s.get('lastmatchdate') or 0) >= since}
            page = [g['members'][0]['profile_id'] for g in lb.get('statGroups', []) if g['id'] in act and len(g.get('members', [])) == 1]
            got += page[::max(1, len(page) // per)][:per]
            time.sleep(PAUSE)
        log('%s: %d aktive spillere valgt fra %d (%d sider lest)' % (lad, len(got[:want]), total, len(idx)))
        out[lad] = got[:want]
    return out


def tally(state, mh, races, since):
    seen = state['seen_set']
    for m in mh.get('matchHistoryStats', []):
        lad = TYPES.get(m.get('matchtype_id'))
        if not lad or (m.get('startgametime') or 0) < since or m['id'] in seen: continue
        res = m.get('matchhistoryreportresults') or []
        mem = {x['profile_id']: x for x in (m.get('matchhistorymember') or [])}
        teams = {}
        for r in res: teams.setdefault(r['teamid'], set()).add(r['resulttype'])
        # Bare kamper med en klar vinner (ett lag vant, resten tapte).
        if len(teams) != 2 or any(len(v) != 1 for v in teams.values()) or sorted(next(iter(v)) for v in teams.values()) != [0, 1]: continue
        rats = [mem[r['profile_id']].get('oldrating') for r in res if r['profile_id'] in mem and mem[r['profile_id']].get('oldrating')]
        b = bucket(sum(rats) / len(rats)) if rats else None
        mp = clean_map(m.get('mapname'))
        seen.add(m['id'])
        state['matches'] += 1
        L = state['ladders'].setdefault(lad, {})
        for r in res:
            civ = races.get(r['civilization_id'])
            if not civ: continue
            civ = RENAME.get(civ, civ)
            for mk in (mp, '*'):
                for bk in ((b, '*') if b else ('*',)):
                    c = L.setdefault(mk, {}).setdefault(bk, {}).setdefault(civ, [0, 0])
                    c[0] += 1; c[1] += 1 if r['resulttype'] == 1 else 0


def build(state, args):
    out = {'generated': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'),
           'patch': args.patch_name, 'since': args.patch_epoch, 'matches': state['matches'],
           'players': state['players_done'], 'modes': ['1v1', '2v2', '3v3', '4v4'], 'buckets': {'lav': 'under 1100', 'mid': '1100–1499', 'hoy': '1500+'}, 'ladders': {}}
    for lad, raw in state['ladders'].items():
        maps = {}
        for mk0, bks0 in raw.items():  # slå sammen map-navn som blir like etter opprydding
            mk = mk0 if mk0 == '*' else clean_map(mk0)
            for bk, cv in bks0.items():
                for c, v in cv.items():
                    t = maps.setdefault(mk, {}).setdefault(bk, {}).setdefault(c, [0, 0]); t[0] += v[0]; t[1] += v[1]
        tot = sum(v[0] for v in maps.get('*', {}).get('*', {}).values())
        keep = {}
        for mk, bks in maps.items():
            n = sum(v[0] for v in bks.get('*', {}).values())
            if mk == '*' or n >= max(400, tot * 0.01):
                keep[mk] = {bk: {c: v for c, v in cv.items()} for bk, cv in bks.items()}
        out['ladders'][lad] = {'rows': tot, 'maps': keep}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out'); ap.add_argument('--players', type=int, default=3000)
    ap.add_argument('--patch-epoch', type=int, required=True); ap.add_argument('--patch-name', default='')
    ap.add_argument('--max-minutes', type=float, default=0)
    ap.add_argument('--ladders', default='', help='f.eks. team for bare team-stigen')
    args = ap.parse_args()
    t0 = time.time(); log = lambda s: print(time.strftime('%H:%M:%S'), s, flush=True)
    sf = args.out + '.state'
    state = json.load(open(sf)) if os.path.exists(sf) else None
    if state and state.get('since') != args.patch_epoch: state = None  # ny patch: start på nytt
    races = {r['id']: r['name'] for r in get('getAvailableLeaderboards')['races']}
    if not state:
        pl = pick_players(args.players, args.patch_epoch, log, [x for x in args.ladders.split(',') if x] or None)
        queue = [p for lad in pl.values() for p in lad]
        state = {'since': args.patch_epoch, 'queue': list(dict.fromkeys(queue)), 'players_done': 0, 'matches': 0, 'seen': [], 'ladders': {}}
    state['seen_set'] = set(state.pop('seen', []))

    def save():
        s = dict(state); s['seen'] = sorted(s.pop('seen_set')); json.dump(s, open(sf + '.tmp', 'w')); os.replace(sf + '.tmp', sf)
        json.dump(build(state, args), open(args.out + '.tmp', 'w'), separators=(',', ':'), ensure_ascii=False); os.replace(args.out + '.tmp', args.out)

    def job(ids):
        r = get('getRecentMatchHistory', profile_ids=json.dumps(ids)); time.sleep(PAUSE); return ids, r

    total = state['players_done'] + len(state['queue'])
    with cf.ThreadPoolExecutor(WORKERS) as ex:
        while state['queue']:
            if args.max_minutes and time.time() - t0 > args.max_minutes * 60: log('tidsgrense nådd, lagrer'); break
            chunk = [state['queue'][i:i + BATCH] for i in range(0, min(len(state['queue']), BATCH * WORKERS * 3), BATCH)]
            for ids, r in ex.map(job, chunk):
                tally(state, r, races, args.patch_epoch)
                state['players_done'] += len(ids)
            del state['queue'][:sum(len(c) for c in chunk)]
            save()
            log('spillere %d/%d, kamper %d' % (state['players_done'], total, state['matches']))
    save()
    log('ferdig' if not state['queue'] else 'pause, %d spillere igjen' % len(state['queue']))


if __name__ == '__main__':
    main()
