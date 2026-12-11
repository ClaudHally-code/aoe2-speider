#!/usr/bin/env python3
"""Ser etter ny patch-data i SiegeEngineers/aoe2techtree og oppdaterer app/data.

    python3 tools/update_data.py      (skriver changed/patch/date til GITHUB_OUTPUT)
"""
import json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'app', 'data')


def out(k, v):
    print('%s=%s' % (k, v))
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a') as f: f.write('%s=%s\n' % (k, v))


def main():
    meta = json.load(open(os.path.join(DATA, 'meta.json'), encoding='utf-8'))
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['git', 'clone', '-q', '--depth', '50', 'https://github.com/SiegeEngineers/aoe2techtree.git', tmp], check=True)
        sha, date, msg = subprocess.run(['git', '-C', tmp, 'log', '-1', '--format=%H%x09%cs%x09%s', '--', 'data/data.json'],
                                        check=True, capture_output=True, text=True).stdout.strip().split('\t', 2)
        if sha == meta.get('sha') or date <= meta.get('date', ''):
            out('changed', 'false'); out('patch', meta['patch']); out('date', meta['date']); return
        m = re.search(r'(\d{5,7})', msg)
        patch = m.group(1) if m else date
        subprocess.run(['git', '-C', tmp, 'checkout', '-q', sha], check=True)
        subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'tools', 'make_meta.py'), tmp, DATA, patch, sha, date], check=True)
    d = json.load(open(os.path.join(DATA, 'data.json'), encoding='utf-8'))
    if len(d.get('civs', {})) < 40: raise SystemExit('Ny datafil ser feil ut (for få civs). Avbryter.')
    out('changed', 'true'); out('patch', patch); out('date', date)


if __name__ == '__main__':
    main()
