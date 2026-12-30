"""Viewport regression: real rendered dimensions, map text and control occlusion."""
from pathlib import Path
from playwright.sync_api import sync_playwright

SIZES=[(320,640),(360,764),(375,720),(390,844),(414,896),(431,850),(512,880),
       (660,900),(768,1024),(920,820),(923,764),(1024,768),(1121,710),
       (1200,780),(1280,720),(1366,768),(1440,900),(1536,864),(1920,1080),(2048,1320)]


def examine():
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        tab=browser.new_page()
        tab.context.set_offline(True)
        tab.goto(Path('index.html').resolve().as_uri())
        errors=[]
        for w,h in SIZES:
            tab.set_viewport_size({'width':w,'height':h})
            issues=tab.evaluate('''async()=>{
              const routes=['map/sw','map/naxx','act/1','act/5','instance','instance/ony','gear/1','gear/2/honor','gear/11/side','gear/3/cases','gear/4','set/518','set/217','item/19019','item/23054','quest','quest/fordring','quest/darrow','tale','tale/last','journal'];
              const findings=[];
              await document.fonts.ready;
              for(const key of routes){
                [view,id='',part='']=key.split('/');
                document.body.dataset.view=view;
                if(view!=='map')leaveAtlas();
                renderers[view]();updateDeck();
                if(document.documentElement.scrollWidth>innerWidth+1)findings.push(key+' document +'+(document.documentElement.scrollWidth-innerWidth));
                for(const selector of ['.mast','nav','.deck','.layers','.acts-bar','.class-strip','.journal-head','.gear-tabs','.page-turn','.act-hero','.figure-card','.slot-link']){
                  const el=$(selector);
                  if(el&&el.scrollWidth>el.clientWidth+2)findings.push(key+' '+selector+' +'+(el.scrollWidth-el.clientWidth));
                }
                if(view==='map'){
                  atlas.routes=id==='naxx';updateLayers();
                  const controls=$$('.map-index,.shuffle,.zoom-controls,.chart-title,.continent,.windrose,#route-note:not([hidden])').map(el=>el.getBoundingClientRect());
                  const cross=(l,r)=>Math.min(l.right,r.right)-Math.max(l.left,r.left)>1 && Math.min(l.bottom,r.bottom)-Math.max(l.top,r.top)>1;
                  const labels=$$('.pin.named:not([hidden]) span').map(el=>[el.textContent,el.getBoundingClientRect()]);
                  for(let i=0;i<labels.length;i++){
                    const [name,rect]=labels[i];
                    const other=labels.slice(i+1).find(b=>cross(rect,b[1]));
                    if(controls.some(b=>cross(rect,b)))findings.push(key+' covered '+name);
                    if(other)findings.push(key+' collision '+name+'/'+other[0]);
                  }
                  const chart=$('#chart').getBoundingClientRect();
                  if(!$('.pin.active.named'))findings.push(key+' unnamed active pin');
                  for(const [name,b] of labels){if(b.left<chart.left+2||b.right>chart.right-2)findings.push(key+' cut '+name);}
                  for(const site of places){
                    atlas.site=site.id;placeLabels();
                    const pin=$('.pin.active.named:not([hidden])');
                    if(!pin){findings.push(key+' missing '+site.name);continue;}
                    const b=$('span',pin).getBoundingClientRect(),mark=pin.getBoundingClientRect();
                    if(controls.some(c=>cross(c,b)))findings.push(key+' covered active '+site.name);
                    if(controls.some(c=>cross(c,mark)))findings.push(key+' covered pin '+site.name);
                    if(b.left<chart.left+2||b.right>chart.right-2||b.top<chart.top+2||b.bottom>chart.bottom-2)findings.push(key+' cut active '+site.name);
                  }
                }
              }
              for(const show of [actions.about,actions.radio,actions.pack,actions.search,actions.sites]){
                show();if(dialog.scrollWidth>dialog.clientWidth+1)findings.push('oversize dialog '+modal);closeModal();
              }
              return [...new Set(findings)];
            }''')
            if issues: print(w,h,issues[:10],flush=True)
            errors.extend(issues)
        browser.close()
        print('checked',len(SIZES),'viewports; layout problems:',len(errors))
        assert not errors


if __name__=='__main__':examine()
