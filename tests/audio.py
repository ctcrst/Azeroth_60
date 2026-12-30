"""Offline player QA. The only test input is an in-memory WAV full of zeroes."""
import argparse
import base64
import io
import json
import re
import tempfile
import wave
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def silence(seconds):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(8000)
        wav.writeframes(bytes(16000 * seconds))
    return buf.getvalue()


def run(engine):
    qa = Path('.qa')
    qa.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=qa) as td, sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        tab = browser.new_page(accept_downloads=True, viewport={'width':1112, 'height':808})
        tab.context.set_offline(True)
        errors, calls = [], []
        tab.on('pageerror', lambda e: errors.append(str(e)))
        tab.on('request', lambda r: calls.append(r.url[:120]) if r.url.startswith('http') else None)
        tab.set_default_timeout(6000)
        tab.goto(Path('index.html').resolve().as_uri(), timeout=60000)
        action = lambda key: tab.locator(f'[data-act="{key}"]:visible').last.click()
        def until(expr, arg=None):
            # Avoid wait_for_function: its eval() is forbidden by the real CSP.
            tab.evaluate('''arg=>new Promise((resolve,reject)=>{
              const deadline=performance.now()+8000;
              function test(){
                if (''' + expr + ''')return resolve(true);
                if (performance.now()>deadline)return reject(new Error('playback or route timed out'));
                requestAnimationFrame(test);
              } test();
            })''', arg)
        def route(target):
            tab.evaluate('p=>location.hash=p', target)
            until('position===arg', target)
        def save(key):
            with tab.expect_download(timeout=18000) as saved:
                action(key)
            file = Path(td, saved.value.suggested_filename)
            saved.value.save_as(file)
            return file
        assert tab.evaluate('!audio.currentSrc && audio.paused && player.rows.length===0')
        for target, scene in [('tale/ab','arathi'), ('tale/azuregos','azshara'),
                              ('map/arathi','highlands'), ('map/darrow','darrow'),
                              ('instance/mc','mc'), ('instance/bwl','bwl'), ('map/elwynn','elwynn')]:
            route(target)
            assert tab.evaluate('player.scene') == scene, target
        action('radio')
        expect(tab.locator('#quiz-start')).to_be_disabled()
        wav = silence(14)
        songs = [{'name': n, 'mimeType': 'audio/wav', 'buffer': wav}
                 for n in ['01 Stormwind.wav', '奥格瑞玛.wav', '未分类 <x>.wav']]
        tab.locator('#files').set_input_files(songs)
        rows = tab.locator('.track-row')
        expect(rows).to_have_count(3)
        tab.locator('#files').set_input_files(songs)
        expect(tab.locator('#radio-status')).to_contain_text('本次加入 0 首')
        expect(rows).to_have_count(3)
        assert tab.evaluate('player.rows.map(m=>m.scene)') == ['stormwind','orgrimmar','other']
        rows.nth(2).locator('select').select_option('opening')
        tab.locator('#follow').check()
        rows.first.locator('[data-act=track]').click()
        until('!audio.paused && audio.currentTime>0.03')
        assert tab.evaluate("document.querySelector('.radio-cover img').src === pictures.stormwind")
        action('next-track')
        assert tab.evaluate("document.querySelector('.radio-cover img').src === pictures.orgrimmar")
        action('prev-track')
        until('!audio.paused && audio.currentTime>0.03')
        action('close')
        tab.locator('#deck [data-act=toggle]').click()
        until('audio.paused')
        tab.locator('#deck [data-seek]').evaluate('(el)=>{el.value=500;el.dispatchEvent(new Event("input",{bubbles:true}))}')
        assert 6.5 < tab.evaluate('audio.currentTime') < 7.5
        action('next-track')
        until('player.index===1 && !audio.paused')
        route('map/sw')
        until('player.index===0 && !audio.paused')
        route('map/org')
        until('player.index===1 && !audio.paused')
        action('radio')
        action('quiz')
        expect(tab.locator('.guess-option')).to_have_count(3)
        assert not any(s['name'] in tab.locator('body').inner_text() for s in songs)
        until('!audio.paused && audio.currentTime>0')
        tab.evaluate('audio.currentTime=8.1')
        until('audio.paused')
        tab.locator('.guess-option').first.click()
        expect(tab.locator('#reveal')).to_be_visible()
        action('close')
        route('journal')
        message = '</script><img src=x onerror=alert(1)>'
        tab.locator('#hero').fill(message)
        tab.locator('#letter').fill('留在地图里的名字。')
        action('pack')
        private = save('make-copy')
        html = private.read_text(encoding='utf-8')
        payload = re.search(r'<script type="application/json" id="keepsake">(.*?)</script>', html, re.S)[1]
        assert '<' not in payload
        data = json.loads(payload)
        assert data['mem']['hero'] == message and len(data['songs']) == 3
        assert all(base64.b64decode(m['data']) == wav for m in data['songs'])
        assert data['songs'][2]['scene']=='opening'
        tab.goto(private.resolve().as_uri()+'#journal', timeout=60000)
        expect(tab.locator('#hero')).to_have_value(message)
        assert tab.evaluate('player.rows.length===3 && audio.paused')
        action('toggle')
        until('!audio.paused && audio.currentTime>0')
        action('toggle')
        action('pack')
        public = save('blank-copy')
        clean = public.read_text(encoding='utf-8')
        assert '留在地图里的名字。' not in clean and '未分类 <x>.wav' not in clean
        assert '<script type="application/json" id="keepsake"></script>' in clean
        assert public.read_bytes() == Path('index.html').read_bytes(), 'blank copy must match the release, byte for byte'
        fresh = browser.new_page()
        fresh.context.set_offline(True)
        fresh.goto(public.resolve().as_uri()+'#journal', timeout=60000)
        expect(fresh.locator('#hero')).to_have_value('')
        assert fresh.evaluate('player.rows.length===0 && !mem.photo && !mem.letter && storage')
        fresh.close()
        # The downloaded public file works even when browser storage is unavailable.
        tab.add_init_script('Object.defineProperty(window,"localStorage",{get(){throw new Error("denied")}})')
        tab.goto(public.resolve().as_uri()+'#journal', timeout=60000)
        expect(tab.locator('#hero')).to_have_value('')
        assert tab.evaluate('player.rows.length===0 && storage===false')
        assert not errors and not calls, (errors, calls)
        print(engine, 'offline player, scene changes, guessing, private/public round trips: OK')
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--engine', default='chromium', choices=['chromium','webkit','firefox'])
    run(parser.parse_args().engine)
