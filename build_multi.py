"""Build multi-file index.html: shell + loader. Assets stay as separate files
(plates/*.webp, music96/*.mp3, web/*.js|css, data/*.json) for GitHub Pages."""
import json, re
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WEB = ROOT / 'web'
SECTIONS = ('places','quests','instances','acts','sets','classes','tales','items','relics','loot','ranks','sources')
STYLES = ('base','atlas','reading','gallery','journal','radio')

def read(p):
    return p.read_text(encoding='utf-8')

def inline_json(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c').replace('>', r'\u003e').replace('&', r'\u0026')

def render():
    layout = read(WEB / 'layout.html')
    # credits: LICENSE + NOTICE + font OFL
    credits = [read(ROOT / 'LICENSE'), read(ROOT / 'NOTICE.md')]
    for name in ('notoserifsc', 'cinzel', 'mashanzheng'):
        credits.append(name + '\n' + read(ROOT / 'fonts' / (name + '-OFL.txt')))
    layout = layout.replace('@@LICENSES@@', escape('\n\n'.join(credits)))
    # shell: loader fills STYLE/BOOK/IMAGES/MUSIC/STENCIL/APP at runtime
    for key in ('STYLE', 'BOOK', 'IMAGES', 'MUSIC', 'STENCIL', 'APP'):
        layout = layout.replace('@@' + key + '@@', '')
    music_names = [p.name for p in sorted((ROOT / 'music96').glob('*.mp3'),
        key=lambda p: int(''.join(ch for ch in p.name.split('.')[0] if ch.isdigit()) or 0))]
    mpq_names = [p.name for p in sorted((ROOT / 'music96-mpq').glob('*.mp3'))]
    loader = """
<script>
(async () => {
  window.addEventListener('error', e => { window.__loaderErr = e.message + ' @ ' + e.lineno; });
  const SECTIONS = %s;
  const book = {};
  for (const n of SECTIONS) book[n] = await (await fetch('data/' + n + '.json')).json();
  book.refs = book.sources; delete book.sources;
  const plates = %s;
  const images = {};
  for (const k of plates) images[k] = 'plates/' + k + '.webp';
  const musicFiles = %s;
  const music = {};
  for (const n of musicFiles) music[n] = 'music96/' + n;
  for (const n of %s) music[n] = 'music96-mpq/' + n;
  let css = '@font-face{font-family:Folio;src:url(fonts/notoserifsc.woff2) format("woff2");font-display:swap}'
    + '@font-face{font-family:Letter;src:url(fonts/cinzel.woff2) format("woff2");font-display:swap}'
    + '@font-face{font-family:Ink;src:url(fonts/mashanzheng.woff2) format("woff2");font-display:swap}\\n';
  for (const n of %s) css += await (await fetch('web/' + n + '.css')).text() + '\\n';
  const app = (await Promise.all(%s.map(n => fetch('web/' + n + '.js').then(r => r.text())))).join('\\n');
  document.getElementById('archive').textContent = %s;
  document.getElementById('images').textContent = JSON.stringify(images);
  document.getElementById('music').textContent = JSON.stringify(music);
  document.getElementById('page-css').textContent = css;
  document.getElementById('stencil').textContent = %s;
  const engine = document.getElementById('engine');
  engine.textContent = "'use strict';\\n" + app + '\\n';
})();
</script>
""" % (
        json.dumps(SECTIONS),
        json.dumps([p.relative_to(ROOT / 'plates').with_suffix('').as_posix()
                    for p in sorted((ROOT / 'plates').rglob('*.webp'))]),
        json.dumps(music_names),
        json.dumps(mpq_names),
        json.dumps(STYLES),
        json.dumps(('library','icons','book','atlas','reading','gallery','journal','radio','app')),
        "JSON.stringify(book).replace(/</g, '\\\\u003c').replace(/>/g, '\\\\u003e').replace(/&/g, '\\\\u0026')",
        json.dumps(inline_json(layout)),
    )
    return layout.replace('</body>', loader + '</body>')

if __name__ == '__main__':
    result = render().encode('utf-8')
    (ROOT / 'index.html').write_bytes(result)
    print(f'index.html shell · {len(result):,} bytes (assets separate)')
