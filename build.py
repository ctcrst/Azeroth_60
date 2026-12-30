"""Rebuild index.html offline from the reviewed source sheets and bundled art.
No installation or build step is needed to read the book.
"""
import base64
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
WEB = ROOT / 'web'
FONT = ROOT / 'fonts'
ART = ROOT / 'plates'
STYLES = ('base','atlas','reading','gallery','journal','radio')
SCRIPTS = ('library','icons','book','atlas','reading','gallery','journal','radio','app')
SECTIONS = ('places','quests','instances','acts','sets','classes','tales','items','relics','loot','ranks','sources')


def read(path):
    return path.read_text(encoding='utf-8')


def raw(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def inline_json(obj):
    text = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return text.replace('<', r'\u003c').replace('>', r'\u003e').replace('&', r'\u0026')


def render():
    book = {n:json.loads(read(ROOT / 'data' / (n+'.json'))) for n in SECTIONS}
    book['refs'] = book.pop('sources')
    images = {p.relative_to(ART).with_suffix('').as_posix(): 'data:image/webp;base64,'+raw(p)
              for p in sorted(ART.rglob('*.webp'))}
    css, credits = [], [read(ROOT/'LICENSE'), read(ROOT/'NOTICE.md')]
    for alias,name in [('Folio','notoserifsc'),('Letter','cinzel'),('Ink','mashanzheng')]:
        url = 'data:font/woff2;base64,'+raw(FONT/(name+'.woff2'))
        css.append(f'@font-face{{font-family:{alias};src:url({url}) format("woff2");font-display:swap}}')
        credits.append(name+'\n'+read(FONT/(name+'-OFL.txt')))
    app = '\n'.join(read(WEB/(n+'.js')) for n in SCRIPTS)
    style = '\n'.join(read(WEB/(n+'.css')) for n in STYLES)
    for tile in ('grain','sea'):
        style = style.replace('@@'+tile.upper()+'@@','url('+images.pop(tile)+')')
    if re.search(r'</script',app,re.I) or re.search(r'</style',style,re.I):
        raise ValueError('unescaped closing tag in source')
    # Store only the small shell again, not the art, fonts or the current DOM.
    # The browser can now re-create the exact public edition even from a personal copy.
    layout = read(WEB/'layout.html').replace('@@LICENSES@@',escape('\n\n'.join(credits)))
    parts = {'BOOK':inline_json(book), 'IMAGES':inline_json(images),
             'STYLE':'\n'.join([*css, style]), 'APP':"'use strict';\n"+app+'\n',
             'STENCIL':inline_json(layout), 'MEMORY':''}
    return re.sub(r'@@([A-Z]+)@@',lambda m:parts[m[1]],layout)


if __name__=='__main__':
    result = render().encode('utf-8')
    (ROOT/'index.html').write_bytes(result)
    print(f'index.html · {len(result):,} bytes · {len(list(ART.rglob("*.webp")))} plates')
