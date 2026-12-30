"""A reader can follow an artifact, find its parts and travel backwards to the finished item."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright, expect


def run(engine):
    with sync_playwright() as pw:
        browser=getattr(pw,engine).launch()
        tab=browser.new_page(viewport={'width':1080,'height':760})
        tab.context.set_offline(True)
        errors=[]
        tab.on('pageerror',lambda e:errors.append(str(e)))
        tab.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
        tab.set_default_timeout(5000)
        tab.goto(Path('index.html').resolve().as_uri()+'#gear/1/cases',timeout=60000)
        expect(tab.locator('.treasure')).to_have_count(130)
        def follow(n):tab.locator('main [data-go="item/'+str(n)+'"]').first.click()
        query=tab.locator('#relic-search')
        assert query.count()==1,'missing case filter'
        query.fill('不存在的龙');expect(tab.locator('.treasure:visible')).to_have_count(0)
        query.fill('迦顿 18563');expect(tab.locator('.treasure:visible')).to_have_count(1)
        follow(18563);expect(tab.locator('.exhibit-text')).to_contain_text('迦顿男爵')
        follow(19019);expect(tab.locator('.tooltip h1')).to_contain_text('雷霆之怒')
        expect(tab.locator('.exhibit-text [data-go="item/18564"]')).to_contain_text('右脸')
        follow(18564);expect(tab.locator('.exhibit-text')).to_contain_text('加尔')
        tab.locator('main [data-go="gear/1/cases"]').first.click()
        query.fill('');tab.locator('[data-pick="传说与遗物"]').click()
        follow(22632);follow(22631)
        expect(tab.locator('.tooltip')).to_contain_text('牧师版')
        expect(tab.locator('.exhibit-text')).to_contain_text('牧师版')
        tab.goto(Path('index.html').resolve().as_uri()+'#set/523')
        expect(tab.locator('#bonuses .lit')).not_to_have_count(0)
        tab.locator('[data-act=pieces]').click();expect(tab.locator('#bonuses .lit')).to_have_count(0)
        tab.locator('[data-act=piece]').first.click();expect(tab.locator('#bonuses')).to_contain_text('1 / 9')
        tab.locator('[data-act=pieces]').click();expect(tab.locator('#bonuses')).to_contain_text('9 / 9')
        assert not errors,errors
        print(engine,'gallery: combined search, related items, class variants and fitting OK')
        browser.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--engine',default='chromium',choices=['chromium','webkit','firefox'])
    run(parser.parse_args().engine)
