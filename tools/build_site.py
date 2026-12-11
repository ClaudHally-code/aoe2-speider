#!/usr/bin/env python3
"""Bygger nettstedet til AoE2 Speider.

    python3 tools/build_site.py [OUT]     (standard: _site)

Leser appen fra app/ og nettfilene fra web/, og lager:
  OUT/index.html ...           nettversjonen (installerbar, virker uten nett)
  OUT/nedlasting/AoE2-Speider.html   alt i én fil, til nedlasting
  OUT/version.json             versjon, patch og når rangeringen ble laget
"""
import base64, hashlib, json, os, re, shutil, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP, WEB = os.path.join(ROOT, 'app'), os.path.join(ROOT, 'web')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '_site'))
SCRIPTS = ['engine.js', 'strategy.js', 'live.js', 'ui.js']
DATA = ['data.json', 'strings.json', 'meta.json', 'ranks.json']
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; "
       "connect-src 'self' https://data.aoe2companion.com https://api.github.com https://raw.githubusercontent.com; "
       "manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'")


def read(p, mode='r'):
    with open(p, mode, **({} if 'b' in mode else {'encoding': 'utf-8'})) as f: return f.read()


def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb' if isinstance(s, bytes) else 'w', **({} if isinstance(s, bytes) else {'encoding': 'utf-8'})) as f: f.write(s)


def sub1(pat, rep, s, what):
    s2, n = re.subn(pat, rep, s, count=1, flags=re.S)
    if n != 1: raise SystemExit('Fant ikke %s i index.html' % what)
    return s2


def strip_artifact_bits(h):
    h = sub1(r'\s*<script type="application/json" id="claude-artifacts-manifest">.*?</script>', '', h, 'Claude-manifestet')
    h = sub1(r'\s*<link rel="preconnect" href="https://fonts.googleapis.com">', '', h, 'font-preconnect')
    h = sub1(r'\s*<link href="https://fonts.googleapis.com/[^"]*" rel="stylesheet">', '', h, 'Google-fonter')
    return h


def app_version():
    m = re.search(r"APP_VERSION = '([^']+)'", read(os.path.join(APP, 'ui.js')))
    return m.group(1) if m else '?'


def main():
    if os.path.isdir(OUT): shutil.rmtree(OUT)
    os.makedirs(os.path.join(OUT, 'data'))
    meta = json.loads(read(os.path.join(APP, 'data', 'meta.json')))
    ranks_p = os.path.join(APP, 'data', 'ranks.json')
    ranks = json.loads(read(ranks_p)) if os.path.exists(ranks_p) else None

    # --- filer som kopieres som de er
    for f in SCRIPTS: shutil.copy(os.path.join(APP, f), os.path.join(OUT, f))
    for f in DATA:
        if os.path.exists(os.path.join(APP, 'data', f)): shutil.copy(os.path.join(APP, 'data', f), os.path.join(OUT, 'data', f))
    for f in ['pwa.js', 'manifest.webmanifest']: shutil.copy(os.path.join(WEB, f), os.path.join(OUT, f))
    shutil.copytree(os.path.join(WEB, 'icons'), os.path.join(OUT, 'icons'))
    shutil.copytree(os.path.join(WEB, 'fonts'), os.path.join(OUT, 'fonts'))
    write(os.path.join(OUT, 'config.js'), '/* Nettversjonen: nettkall gjøres med fetch, og nettstedet oppdaterer seg selv. */\nwindow.AOE_STANDALONE = true;\nwindow.AOE_HOSTED = true;\n')
    write(os.path.join(OUT, '.nojekyll'), '')

    # --- index.html for nettstedet
    h = strip_artifact_bits(read(os.path.join(APP, 'index.html')))
    head = ('<meta http-equiv="Content-Security-Policy" content="%s">\n'
            '<meta name="description" content="Kamphjelper for Age of Empires II: DE. Civ-matchups, counter, upgrades og tier list etter siste patch.">\n'
            '<meta name="theme-color" content="#1d5cab">\n<link rel="manifest" href="manifest.webmanifest">\n'
            '<link rel="icon" type="image/png" href="icons/favicon-32.png">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
            '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="AoE2 Speider">\n'
            '<link rel="stylesheet" href="fonts/fonts.css">\n') % CSP
    h = sub1(r'(<title>[^<]*</title>\n?)', lambda m: m.group(1) + head, h, '<title>')
    h = sub1(r'<script src="engine.js"></script>', '<script src="config.js"></script>\n<script src="engine.js"></script>', h, 'engine.js')
    h = sub1(r'<script src="ui.js"></script>', '<script src="ui.js"></script>\n<script src="pwa.js"></script>', h, 'ui.js')
    h = h.replace('content="width=device-width, initial-scale=1"', 'content="width=device-width, initial-scale=1, viewport-fit=cover"')
    if re.search(r'<script>(?!\s*</script>)', h): raise SystemExit('index.html har inline-script, som sikkerhetsregelen blokkerer')
    write(os.path.join(OUT, 'index.html'), h)

    # --- alt i én fil
    fcss = read(os.path.join(WEB, 'fonts', 'fonts.css'))
    fcss = re.sub(r'url\(([^)]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,%s)' % base64.b64encode(read(os.path.join(WEB, 'fonts', m.group(1)), 'rb')).decode(), fcss)
    one = strip_artifact_bits(read(os.path.join(APP, 'index.html')))
    inline = {'data': json.loads(read(os.path.join(APP, 'data', 'data.json'))), 'strings': json.loads(read(os.path.join(APP, 'data', 'strings.json'))), 'meta': meta, 'ranks': ranks}
    boot = 'window.AOE_STANDALONE = true;\nwindow.AOE_INLINE = ' + json.dumps(inline, separators=(',', ':'), ensure_ascii=False).replace('</', '<\\/') + ';\n'
    one = sub1(r'(<title>[^<]*</title>\n?)', lambda m: m.group(1) + '<style>' + fcss + '</style>\n', one, '<title>')
    for f in SCRIPTS:
        js = read(os.path.join(APP, f)).replace('</script', '<\\/script')
        one = sub1(r'<script src="%s"></script>' % re.escape(f), lambda m, js=js, f=f: ('<script>' + boot + '</script>\n' if f == 'engine.js' else '') + '<script>\n' + js + '\n</script>', one, f)
    write(os.path.join(OUT, 'nedlasting', 'AoE2-Speider.html'), one)

    # --- versjon og service worker
    files = sorted(os.path.relpath(os.path.join(d, f), OUT).replace(os.sep, '/') for d, _, fs in os.walk(OUT) for f in fs
                   if not f.startswith('.') and not f.startswith('LICENSE') and 'nedlasting' not in d)
    hsh = hashlib.sha256()
    for f in files: hsh.update(f.encode()); hsh.update(read(os.path.join(OUT, f), 'rb'))
    build = hsh.hexdigest()[:12]
    ver = {'app': app_version(), 'build': build, 'built': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'),
           'patch': meta.get('patch'), 'patchDate': meta.get('date'), 'ranks': ranks and ranks.get('generated'), 'matches': ranks and ranks.get('matches')}
    write(os.path.join(OUT, 'version.json'), json.dumps(ver, indent=1))
    sw = read(os.path.join(WEB, 'sw.js')).replace('__VERSION__', build).replace('__FILES__', json.dumps(['./'] + files + ['version.json']))
    write(os.path.join(OUT, 'sw.js'), sw)
    print('Bygget %s: app %s, build %s, patch %s, %d filer, nedlastingsfil %d kB' % (os.path.relpath(OUT, ROOT), ver['app'], build, ver['patch'], len(files) + 2,
          os.path.getsize(os.path.join(OUT, 'nedlasting', 'AoE2-Speider.html')) // 1024))


if __name__ == '__main__':
    main()
