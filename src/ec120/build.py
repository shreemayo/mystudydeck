#!/usr/bin/env python3
"""Assemble the EC120 final deck.
dist/ec120.html   -> copied to the Study Deck repo root (gated, account sync via /api)
dist/preview.html -> standalone preview (no login, progress in this browser)
dist/data.js      -> data only, for the checks in test_ec120.js"""
import pathlib, sys, shutil
root = pathlib.Path(__file__).parent
dist = root / 'dist'; dist.mkdir(exist_ok=True)
read = lambda n: (root / n).read_text()
DATA = sorted(p.name for p in root.glob('u*.js')) + sorted(p.name for p in root.glob('bank*.js')) + ['figs.js', 'cards.js', 'drills.js', 'sheet.js']
problems = []
for f in DATA:
    t = read(f)
    if '${' in t: problems.append(f + ": contains '${'")
    if '</script' in t.lower(): problems.append(f + ': contains </script')
if problems:
    print('\n'.join(problems)); sys.exit(1)
prelude = 'const R=String.raw;\nconst UNITS=[];const BANK=[];const B=o=>BANK.push(o);const CARDS=[];const C=(t,f,b)=>CARDS.push({t,f,b});const DRILLS=[];const D=o=>DRILLS.push(o);const FIGS={};const SHEET=[];const SHEETX=[];const SHEETP=[];\n'
data = prelude + '\n'.join('/* ---- ' + f + ' ---- */\n' + read(f) for f in DATA)
app = data + '\n' + read('engine.js')
(dist / 'data.cjs').write_text(data + '\nmodule.exports={UNITS,BANK,CARDS,DRILLS,FIGS,SHEET,SHEETX,SHEETP};\n')
(dist / 'app.js').write_text(app)
shell = read('shell.html').replace('/*CSS*/', read('style_base.css') + '\n' + read('style_more.css'))
site = shell.replace('<!--GATE-->', '<script>document.documentElement.classList.add("gate")</script>') \
    .replace('<!--ACCT-->', '') \
    .replace('<!--APP-->', '<script type="text/plain" id="appCode">\n' + app + '\n</script>\n<script>' + read('layer.js') + '</script>')
(dist / 'ec120.html').write_text(site)
preview = shell.replace('<!--GATE-->', '').replace('<!--ACCT-->', '<span>Preview · progress saves in this browser</span>') \
    .replace('<script src="/courses.js"></script>', '').replace('<!--APP-->', '<script>\n' + app + '\n</script>')
(dist / 'preview.html').write_text(preview)
shutil.copy(dist / 'ec120.html', root.parent.parent / 'ec120.html')
print('ok', len(site) // 1024, 'KB site')
