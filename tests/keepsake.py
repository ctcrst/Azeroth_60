"""Exercises journal transfer, local-only data, and marks through visible controls."""
import argparse
import io
import json
import tempfile
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect


def run(engine):
    qa=Path('.qa')
    qa.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=qa) as td, sync_playwright() as pw:
        browser=getattr(pw,engine).launch()
        tab=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True,has_touch=True)
        tab.context.set_offline(True)
        errors=[]
        tab.on('pageerror',lambda e:errors.append(str(e)))
        tab.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
        tab.set_default_timeout(6500)
        url=Path('index.html').resolve().as_uri()
        tab.goto(url+'#map/darrow',timeout=60000)
        def act(name):tab.locator('[data-act="'+name+'"]:visible').first.click()
        def nav(name):tab.locator('nav [data-go="'+name+'"]').click()
        def restore(obj):
            tab.locator('#import').set_input_files({'name':'手记.json','mimeType':'application/json','buffer':json.dumps(obj).encode()})
        def paint(key):tab.locator(f'[data-act=paint][data-mark="{key}"]').click()
        note='那一晚\n<只剩一个人> & “回来吧”'
        act('write');tab.locator('#memo').fill(note);act('save-note')
        expect(tab.locator('.own-words')).to_have_text(note)
        act('bookmark')
        nav('journal')
        expect(tab.locator('[data-act=paint]')).to_have_count(115)
        tab.locator('#realm').fill('测试区')
        tab.locator('#hero').fill('旧照片')
        tab.locator('#letter').fill('回到这里。')
        buf=io.BytesIO()
        Image.new('RGB',(2000,860),(170,210,230)).save(buf,format='PNG')
        tab.locator('#photo').set_input_files({'name':'合影.png','mimeType':'image/png','buffer':buf.getvalue()})
        picture=tab.locator('#snapshot img[src^="data:image/jpeg;"]')
        expect(picture).to_be_visible()
        assert 0 < picture.evaluate('el=>el.decode().then(()=>el.naturalWidth)') < 2000
        for val, key in enumerate(['s:523','d:mc','d:zg','d:naxx'],1):
            tab.locator('[data-act=brush][data-n="'+str(val)+'"]').click()
            paint(key)
        expect(tab.locator('#count-all')).to_contain_text('4 / 115')
        tab.locator('#mood-filter').select_option('4')
        expect(tab.locator('.marked-item')).to_have_count(1)
        paint('d:naxx');expect(tab.locator('.marked-item')).to_have_count(0)
        paint('d:naxx')
        with tab.expect_download() as ready:act('download')
        backup=Path(td,'book.json');ready.value.save_as(backup)
        copy=json.loads(backup.read_text(encoding='utf-8'))
        assert copy['notes']=={'darrow':note} and copy['pins']==['darrow']
        assert copy['marks']=={'s:523':1,'d:mc':2,'d:zg':3,'d:naxx':4}
        assert copy['photo'].startswith('data:image/jpeg;base64,') and 'songs' not in copy
        act('remove-photo');expect(picture).to_have_count(0)
        tab.locator('#hero').fill('不该丢失')
        restore({**copy,'marks':[]})
        expect(tab.locator('#toast')).to_contain_text('不是有效',timeout=1500)
        expect(tab.locator('dialog')).not_to_be_visible()
        restore({'v':1,'hero':'不完整'})
        expect(tab.locator('#toast')).to_contain_text('不是有效')
        expect(tab.locator('#hero')).to_have_value('不该丢失')
        restore(copy);expect(tab.locator('dialog')).to_be_visible()
        tab.keyboard.press('Escape');expect(tab.locator('#hero')).to_have_value('不该丢失')
        copy['marks']['d:evil']=3
        copy['marks']['s:526']=99
        copy['notes']['darrow']='</textarea><img src=x onerror=alert(1)>'
        copy['hero']='<img src=x onerror=alert(1)>'
        restore(copy);act('confirm-import');tab.reload(timeout=60000)
        expect(picture).to_be_visible();expect(tab.locator('#hero')).to_have_value(copy['hero'])
        expect(tab.locator('#count-all')).to_contain_text('4 / 115')
        tab.locator('[data-go="map/darrow"]').first.click()
        expect(tab.locator('.own-words')).to_have_text(copy['notes']['darrow'])
        tab.go_back();expect(tab.locator('#hero')).to_have_value(copy['hero'])
        tab.go_forward();expect(tab.locator('#site-name')).to_have_text('达隆郡')
        act('write');expect(tab.locator('#memo')).to_have_value(copy['notes']['darrow'])
        expect(tab.locator('img[src=x]')).to_have_count(0)
        assert not errors,errors
        print(engine,'journal: 115 tiles, 4 moods, photo, export/restore, history and escaping OK')
        browser.close()

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--engine',default='chromium',choices=['chromium','webkit','firefox'])
    run(p.parse_args().engine)
