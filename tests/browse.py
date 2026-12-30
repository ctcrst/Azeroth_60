"""Run on a clean, disconnected file:// copy, or with --url against Pages."""
from playwright.sync_api import sync_playwright, expect
import argparse, tempfile, shutil
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument('--engine',default='chromium',choices=['chromium','webkit','firefox'])
p.add_argument('--url');p.add_argument('--mobile',action='store_true');p.add_argument('--screens',action='store_true')
args=p.parse_args()
qa=Path('.qa');qa.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(dir=qa) as td,sync_playwright() as pw:
    browser=getattr(pw,args.engine).launch()
    path=Path(td,'那一年 · 60 级.html');shutil.copy('index.html',path)
    size={'width':390,'height':844} if args.mobile else {'width':1440,'height':930}
    page=browser.new_page(viewport=size,has_touch=args.mobile)
    if not args.url:page.context.set_offline(True)
    errors=[];traffic=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:280]) if m.type=='error' else None)
    page.on('request',lambda r:traffic.append(r.url[:170]) if r.url.startswith('http') else None)
    page.set_default_timeout(10000);page.goto(args.url or path.absolute().as_uri(),wait_until='load',timeout=70000)
    def snap(name):
        page.evaluate('document.fonts.ready.then(()=>true)')
        page.evaluate('Promise.all(Array.from(document.images,i=>i.decode())).then(()=>true)')
        if args.screens:page.screenshot(path=str(qa/(name+('-mobile' if args.mobile else '')+'.png')),timeout=30000)
        delta=page.evaluate('document.documentElement.scrollWidth-innerWidth');assert delta<2,(name,delta)
    def act(key):page.locator(f'[data-act="{key}"]:visible').first.click()
    def go(url):
        scope='dialog ' if page.locator('dialog').is_visible() else ''
        page.locator(f'{scope}[data-go="{url}"]:visible').first.click()
    def visible(t):expect(page.get_by_text(t,exact=True).first).to_be_visible(timeout=6000)
    def nav(view):page.locator(f'nav [data-go^="{view}"]').click()
    try:
        expect(page.locator('#site-name')).to_have_text('暴风城');snap('atlas')
        page.locator('#pin-org').click();expect(page.locator('#site-name')).to_have_text('奥格瑞玛')
        act('sites');page.locator('#site-search').fill('达隆');go('map/darrow');expect(page.locator('#site-name')).to_have_text('达隆郡')
        act('bookmark');expect(page.locator('[data-act=bookmark]').first).to_have_attribute('aria-pressed','true')
        go('quest/darrow');visible('小屋里还有人');snap('quest')
        act('forward');visible('怎么给孩子回信');act('forward');visible('英雄和恶魔的遗物')
        nav('act');visible('还差一个，马上出发');snap('act')
        go('act/5');visible('浮空城下的最后一张合影');visible('克尔苏加德');snap('naxx')
        go('instance/naxx');page.locator('[data-tag="d:naxx"][data-value="4"]').click()
        expect(page.locator('[data-go="item/22691"]').first).to_be_visible()
        expect(page.locator('[data-go="item/22632"]').first).to_contain_text('埃提耶什')
        for dungeon, item in [('mc',19019),('bwl',19364)]:
            page.evaluate('id=>location.hash="instance/"+id',dungeon)
            expect(page.locator(f'[data-go="item/{item}"]').first).to_be_visible()
        nav('gear');expect(page.locator('.figure-card')).to_have_count(5);snap('gear')
        go('gear/8');visible('霜火');act('upgrade');visible('巫师')
        go('set/526');page.locator('[data-tag="s:526"][data-value="1"]').click();visible('打过')
        page.locator('.slot-entry [data-go^="item/"]').first.click();expect(page.locator('.tooltip')).to_be_visible()
        act('search');page.locator('#query').fill('风剑');page.locator('#results [data-go="item/19019"]').first.click();visible('雷霆之怒，逐风者的祝福之剑');snap('wind')
        nav('tale');go('tale/al');visible('兄弟会之剑，分给谁')
        nav('journal');page.locator('#hero').fill('测试角色 <一道光>');page.locator('#guild').fill('一支队伍');page.locator('#roll').fill('第一个一起做任务的朋友');snap('journal')
        page.reload();expect(page.locator('#hero')).to_have_value('测试角色 <一道光>')
        expect(page.locator('[data-mark="s:526"]').first).to_have_attribute('data-mood','1')
        expect(page.locator('[data-mark="d:naxx"]').first).to_have_attribute('data-mood','4')
        go('map/darrow');expect(page.locator('[data-act=bookmark]').first).to_have_attribute('aria-pressed','true')
        go('quest/darrow');visible('英雄和恶魔的遗物')
        act('radio');expect(page.locator('dialog')).to_be_visible();snap('radio');page.keyboard.press('Escape')
        print(args.engine,size,'live' if args.url else 'offline','passed, requests:',len(traffic))
        if not args.url:assert not traffic,traffic
        assert not errors,errors
    finally:
        if errors:print('browser errors:',errors[:6])
        if not page.is_closed() and args.screens:page.screenshot(path=str(qa/('last-state-'+('mobile' if args.mobile else 'desktop')+'.png')),timeout=30000)
        browser.close()
