"""Regression checks for reader interactions, disk limits and interrupted imports."""
import argparse
import io
import json
import unittest
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright, expect
from audio import silence


def blank_image(color):
    stream = io.BytesIO()
    Image.new('RGB', (220, 128), color).save(stream, 'PNG')
    return {'name':'photo.png', 'mimeType':'image/png', 'buffer':stream.getvalue()}


def recording(tag):
    # Both valid, equally long WAVs are silent; only their metadata differs.
    raw = bytearray(silence(1)) + b'JUNK\x04\x00\x00\x00' + tag
    raw[4:8] = (len(raw)-8).to_bytes(4,'little')
    return {'name':'Stormwind.wav', 'mimeType':'audio/wav', 'buffer':bytes(raw)}


class Reader(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = getattr(cls.pw, engine).launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.ctx = self.browser.new_context(viewport={'width':1100,'height':840},has_touch=True)
        self.ctx.set_offline(True)
        self.tab = self.ctx.new_page()
        self.errors = []
        self.tab.on('pageerror',lambda e:self.errors.append(str(e)))
        self.tab.on('request',lambda r:self.errors.append(r.url[:90]) if r.url.startswith('http') else None)
        self.tab.set_default_timeout(4500)

    def tearDown(self):
        self.ctx.close()
        self.assertEqual(self.errors,[])

    def go(self,path):
        self.tab.goto(Path('index.html').resolve().as_uri()+'#'+path,timeout=60000)

    def test_completed_quest_right_arrow(self):
        self.go('quest/darrow')
        tab = self.tab
        tab.locator('.step').last.click()
        tab.keyboard.press('ArrowRight')
        tab.locator('[data-go="quest/darrow"]').first.click()
        tab.locator('.page-turn a').wait_for()
        target = tab.locator('.page-turn a').get_attribute('href')
        tab.keyboard.press('ArrowRight')
        tab.wait_for_url('**'+target, timeout=2000)
        self.assertEqual(tab.evaluate('location.hash'), target)

    def test_share_boss(self):
        self.go('act/5/1')
        tab = self.tab
        second = tab.locator('.boss').nth(1)
        label = second.inner_text()
        second.click()
        expect(tab.locator('#boss-text h3')).to_have_text(label)
        self.assertEqual(tab.evaluate('location.hash'), '#act/5/2')
        tab.reload(timeout=60000)
        expect(tab.locator('#boss-text h3')).to_have_text(label)

    def test_unsaved_note_announced(self):
        self.go('map/darrow')
        tab = self.tab
        tab.evaluate('()=>{Storage.prototype.setItem=()=>{throw new DOMException("Full","QuotaExceededError")}}')
        for number in [1,2]:
            tab.locator('[data-act=write]').click()
            tab.locator('#memo').fill('第'+str(number)+'封信')
            tab.locator('[data-act=save-note]').click()
            self.assertIn('导出',tab.locator('#toast').inner_text())
            self.assertTrue(tab.locator('#toast.show').count())
        tab.locator('nav [data-go=journal]').click()
        expect(tab.locator('#storage')).to_contain_text('导出')
        expect(tab.locator('.saved-place')).to_contain_text('第2封信')

    def test_stale_tab_cannot_erase_letter(self):
        self.go('journal')
        first=self.tab
        second=self.ctx.new_page()
        second.goto(first.url,timeout=60000)
        first.locator('#letter').fill('还记得那次组队吗？')
        expect(first.locator('#storage')).to_have_text('已记在本机')
        self.assertTrue(second.evaluate('JSON.parse(localStorage.getItem(storageKey)).letter.length>0'))
        second.locator('nav [data-go=quest]').click()
        second.locator('[data-go="quest/fordring"]').first.click()
        expect(second.locator('.steps')).to_be_visible()
        first.reload(timeout=60000)
        expect(first.locator('#letter')).to_have_value('还记得那次组队吗？',timeout=1200)
        second.locator('nav [data-go=journal]').click()
        second.locator('#letter').fill('这是另一个窗口的手记')
        expect(second.locator('#storage')).to_contain_text('导出')
        self.assertEqual(second.evaluate('mem.letter'),'这是另一个窗口的手记')
        with second.expect_download() as saved:
            second.locator('[data-act=download]').click()
        backup=json.loads(saved.value.path().read_text(encoding='utf-8'))
        self.assertEqual(backup['letter'],'这是另一个窗口的手记')
        first.reload(timeout=60000)
        expect(first.locator('#letter')).to_have_value('还记得那次组队吗？')
        second.reload(timeout=60000)
        expect(second.locator('#letter')).to_have_value('还记得那次组队吗？')
        expect(second.locator('#storage')).to_have_text('已记在本机')

    def test_removed_photo_stays_removed(self):
        self.go('journal')
        tab = self.tab
        tab.locator('#photo').set_input_files(blank_image('blue'))
        tab.locator('[data-act=remove-photo]').wait_for()
        tab.evaluate('''()=>{
          const decode=HTMLImageElement.prototype.decode;
          HTMLImageElement.prototype.decode=async function(){
            await decode.call(this);
            await new Promise(resolve=>{window.resumeDecode=resolve});
          };
        }''')
        tab.locator('#photo').set_input_files(blank_image('red'))
        tab.evaluate('new Promise(ok=>{function ready(){if(window.resumeDecode)ok(true);else requestAnimationFrame(ready)}ready()})')
        tab.locator('[data-act=remove-photo]').click()
        tab.evaluate('()=>{resumeDecode();return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))}')
        self.assertEqual(tab.locator('#snapshot img[src^="data:image/jpeg"]').count(),0)
        self.assertFalse(tab.evaluate('!!mem.photo'))

    def test_distinct_files_same_name_and_length(self):
        self.go('map/sw')
        tab = self.tab
        tab.locator('#files').set_input_files([recording(b'AAAA'),recording(b'BBBB')])
        tab.locator('#radio-status').wait_for()
        self.assertEqual(tab.locator('.track-row').count(),2)
        self.assertEqual(tab.evaluate('Promise.all(player.rows.map(r=>r.blob.slice(-4).text()))'),['AAAA','BBBB'])

    def test_manual_assignment_survives_reimport(self):
        self.go('map/sw')
        tab = self.tab
        tab.locator('#files').set_input_files(recording(b'AAAA'))
        tab.locator('[data-assign="0"]').select_option('opening')
        tab.locator('[data-act=close]').click()
        tab.locator('#files').set_input_files(recording(b'AAAA'))
        tab.locator('#radio-status').wait_for()
        self.assertEqual(tab.evaluate('player.rows.map(t=>t.scene)'),['opening'])

    def test_invalid_journal_cannot_replace_current(self):
        self.go('journal')
        tab = self.tab
        tab.locator('#hero').fill('仍然在这里')
        for data in [{'v':1,'hero':'','marks':{},'pins':[]},
                     {**tab.evaluate('mem'),'photo':'data:image/jpeg;base64,QUJDRA=='}]:
            tab.evaluate('document.querySelector("#toast").textContent=""')
            tab.locator('#import').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
            tab.locator('dialog[open],#toast.show:not(:empty)').first.wait_for()
            self.assertFalse(tab.locator('dialog').is_visible())
            self.assertIn('不是有效',tab.locator('#toast').inner_text())
            expect(tab.locator('#hero')).to_have_value('仍然在这里')

    def test_continuous_touch_drag_starting_on_pin(self):
        if engine!='chromium':self.skipTest('Real touch sequence uses Chromium CDP')
        self.go('map/if')
        tab = self.tab
        tab.locator('[data-act=in]').click()
        tab.evaluate('document.fonts.ready.then(()=>true)')
        xy = tab.locator('#pin-if').bounding_box()
        x,y = xy['x']+xy['width']/2,xy['y']+xy['height']/2
        session = tab.context.new_cdp_session(tab)
        def touch(kind,delta=0):
            points=[] if kind in ('touchEnd','touchCancel') else [{'x':x+delta,'y':y,'id':1}]
            session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
            tab.evaluate('new Promise(ok=>requestAnimationFrame(()=>ok(true)))')
        touch('touchStart')
        for delta in (-15,-30,-55,-80,-105):touch('touchMove',delta)
        touch('touchEnd')
        self.assertLessEqual(tab.evaluate('atlas.x'),-98)
        self.assertEqual(tab.evaluate('atlas.site'),'if')
        touch('touchStart');touch('touchMove',20);touch('touchCancel')
        tab.locator('[data-act=reset]').tap();tab.locator('#pin-org').tap()
        expect(tab.locator('#site-name')).to_have_text('奥格瑞玛')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--engine',default='chromium',choices=['chromium','webkit','firefox'])
    engine=parser.parse_args().engine
    unittest.main(argv=['reader'],verbosity=2)
