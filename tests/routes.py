"""Exercise every archive page and verify internal links in the offline production HTML."""
import argparse
from collections import Counter
from pathlib import Path
from playwright.sync_api import sync_playwright


def visit(engine):
    with sync_playwright() as pw:
        browser = getattr(pw, engine).launch()
        page = browser.new_page(viewport={'width':1194,'height':858})
        page.context.set_offline(True)
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)[:220]))
        page.on('console',lambda msg:errors.append(msg.text[:180]) if msg.type=='error' else None)
        page.goto(Path('index.html').resolve().as_uri(),timeout=60000)
        result=page.evaluate('''async()=>{
          const problems=[],seen=new Set(),links=new Set();
          const valid=new Set(['map','act','instance','gear','quest','tale','journal',...catalogue.map(o=>o.path)]);
          for(const c of classes)for(const t of gearTabs)valid.add('gear/'+c.id+(t[0]?'/'+t[0]:''));
          for(const k of valid){
            if(view==='map'&&!k.startsWith('map'))leaveAtlas();
            [view,id='',part='']=k.split('/');position=k;
            try{
              renderers[view]();seen.add(k);
              if(!main.textContent.trim()||main.textContent.includes('undefined'))problems.push(k+' · unreplaced text');
              if($$('img',main).some(el=>!el.src.startsWith('data:image/webp')))problems.push(k+' · bad plate');
              if($$('[data-act]',main).some(b=>typeof actions[b.dataset.act]!=='function'))problems.push(k+' · dead action');
              if($$('[data-go]',main).some(a=>a.innerText.trim()==='翻开下一页'))problems.push(k+' · missing link title');
              if(view==='item'&&!$('.tooltip'))problems.push(k+' · missing tooltip');
              if(view==='set'&&$$('.slot-entry').length!==cloth(id).parts.length)problems.push(k+' · missing slots');
              if(view==='item'&&!$('.exhibit-text h3'))problems.push(k+' · empty inscription');
              else if(view==='item'&&$('.exhibit-text h3').textContent!=='来处')problems.push(k+' · missing origin');
              if(view==='item'&&(!$('.exhibit-text p')||!$('.refs a')))problems.push(k+' · missing citation');
              for(const a of $$('[data-go]',main))links.add(a.dataset.go);
              if(view==='quest'&&id){
                const q=lookup(quests,id);
                for(const [i,s] of q.steps.entries()){
                  mem.chapters[q.id]=i;spread(q);
                  if($('.right-leaf h2').textContent!==s.title)problems.push(k+' · leaf '+i);
                  for(const a of $$('[data-go]',main))links.add(a.dataset.go);
                }
              }
            }catch(err){problems.push(k+' · '+err.message);}
            if(seen.size%55===0)await new Promise(done=>setTimeout(done,0));
          }
          const missing=[...links].filter(x=>!valid.has(x));
          const scenes=new Set(RecordShelf.scenes.map(r=>r[0]));
          for(const p of places)if(!scenes.has(p.sound))problems.push('no scene '+p.id);
          return {visits:seen.size,links:links.size,books:catalogue.length,leaves:quests.reduce((n,q)=>n+q.steps.length,0),missing,problems};
        }''')
        print(engine, {k:v for k,v in result.items() if k!='problems'})
        print('route problems:',len(result['problems']),Counter(p.split(' · ')[-1] for p in result['problems']),result['problems'][:3])
        browser.close()
        assert not errors,errors[:3]
        assert not result['missing'] and not result['problems']


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--engine',default='chromium',choices=['chromium','webkit','firefox'])
    visit(parser.parse_args().engine)
