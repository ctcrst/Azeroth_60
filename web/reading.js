const numerals=['','一','二','三','四','五','六','七','八','九','十'];
const roman=['','I','II','III','IV','V'];
const actName=['','地下城','熔火之心','黑翼之巢','安其拉','纳克萨玛斯'];
let storyFilter='全部',taleFilter='全部',bossNum=0;
const pageIntro=(prefix,title,desc,artwork)=>`<div class="page-intro">${head(prefix,title,desc)}${art(artwork,'','intro-art')}</div>`;
const catalogFilter=(rows,filter,action)=>`<div class="catalog-filter">${['全部',...unique(rows.map(x=>x.kind))].map(k=>button(action,k,`data-pick="${k}" aria-pressed="${filter===k}"`,'filter')).join('')}</div>`;
function cards(rows,filter,isQuest){
  return `<div class="read-grid">${rows.filter(row=>filter==='全部'||row.kind===filter).map(r=>{
    const page=isQuest?(mem.chapters[r.id]||0):0;
    const detail=isQuest?(mem.complete.includes(r.id)?'已读完':(r.id in mem.chapters?'读至 '+(page+1)+' / ':'共 ')+r.steps.length+' 节'):r.kind;
    const site=isQuest?place(r.steps[page].place):null;
    const label=isQuest?(r.cls?occupation(r.cls).name:r.kind):'';
    const scene=({darrow:'darrow',fordring:'plague',gong:'aq',marshal:'stormwind',bow:'felwood',staff:'plague',wind:'mc',defias:'westfall',charger:'scarlet',rexxar:'barrens',poison:'dusk',steed:'blackrock',water:'ruins',seal:'coast',totem:'thunder',axe:'alterac',upgrade:'ironforge'})[r.id];
    return go((isQuest?'quest/':'tale/')+r.id,`<div class="cover">${art(isQuest?scene||site.art:r.art,'')}<div>${isQuest?`<span>${label}</span>`:''}<small>${detail}</small></div></div><div class="caption"><h3>${r.name}</h3><p>${isQuest?r.intro:r.line}</p></div>`,'read-card');
  }).join('')}</div>`;
}
function questIndex(){
  sheet(pageIntro('The quest log · '+fmt(quests.length),'任务手札','曾为半张画像跑过一座城，为一封信坐过两次船。把任务日志再翻开一次，这回不赶着交。','darrow')+catalogFilter(quests,storyFilter,'filter-q')+'<div id="cards">'+cards(quests,storyFilter,true)+'</div><p class="editorial-note">对话与内心独白均为情景重述，不是游戏逐字原文。读到哪一节，书签就停在哪一节。</p>','library');
}
function taleIndex(){
  sheet(pageIntro('By the hearth · '+fmt(tales.length),'炉边旧事','从语音频道里的分装争论，到一条安安静静的钓鱼线。旅店里总有空位。','inn')+catalogFilter(tales,taleFilter,'filter-t')+'<div id="cards">'+cards(tales,taleFilter,false)+'</div><p class="editorial-note">记忆取材于旧世玩家共同经历，轶事为情景虚构，不指向真实玩家与公会。</p>','library');
}
actions['filter-q']=b=>{storyFilter=b.dataset.pick;questIndex();};
actions['filter-t']=b=>{taleFilter=b.dataset.pick;taleIndex();};
function direction(dest,label,cls='plain'){return go(dest,ico('back',16)+label,cls);}
function docPicture(key,title){return button('enlarge',art(key,title)+ico('zoom',18),`data-art="${key}" data-caption="${title}" aria-label="放大${title}画片"`,'enlarge');}
function spread(q){
  const k=mem.chapters[q.id]||0,s=q.steps[k],p=place(s.place),last=k===q.steps.length-1,done=mem.complete.includes(q.id);
  const cover=q.id==='gong'&&k===0?'aq':p.art;
  const next=quests[(quests.indexOf(q)+1)%quests.length];
  const nextBtn=last&&done?go('quest/'+next.id,'下一篇 · '+next.name+ico('arrow',16),'btn gold'):button('forward',(last?'合上手札':'下一节')+ico(last?'check':'arrow',17),'','btn gold');
  sheet(`<div class="crumb">${direction('quest','任务手札')}<span>${q.cls?occupation(q.cls).name+' · ':''}${q.kind}</span></div>
    <div class="spread framed"><div class="left-leaf">${docPicture(cover,p.name)}<div class="leaf-info"><div class="latin">QUEST &nbsp; ${fmt(quests.indexOf(q)+1)} / ${quests.length}</div><h1>${q.name}</h1><p>${q.intro}</p><p class="people">${ico('person',15)}${q.people}</p><div class="steps">${q.steps.map((c,n)=>button('leaf',`<sup>${fmt(n+1)}</sup><span>${c.title}</span>${n===k?ico('right',15):''}`,`data-n="${n}" aria-pressed="${n===k}"`,'step')).join('')}</div></div></div>
    <article class="paper right-leaf">${corners}<div class="paper-core">
      <div class="paper-top"><span>第${numerals[k+1]}节</span>${link('map/'+p.id,p.name,'pin')}</div>
      <h2>${s.title}</h2>${ornament}<blockquote>“${s.line}”<footer>—— ${s.speaker} <small>· 情景重述</small></footer></blockquote>
      <p class="chapter-body">${s.body}</p><details class="aside-note"><summary>${ico('quill',16)} 翻看页边的批注</summary><p>${s.detail}</p></details>
      ${q.item&&last?link('item/'+q.item,items[q.item].name,'shield'):''}
      ${citation(q.refs)}</div><div class="page-turn">${button('backpage',ico('left',17)+'上一节',!k?'disabled':'','plain')}<span>${fmt(k+1)} / ${fmt(q.steps.length)}</span>${nextBtn}</div>
    </article></div>`, 'reader');followScene(p.sound);
  const step=$('.step[aria-pressed=true]'),rail=step.parentElement;
  if(rail.scrollWidth>rail.clientWidth){
    rail.scrollLeft=step.getBoundingClientRect().left-rail.getBoundingClientRect().left+(step.offsetWidth-rail.clientWidth)/2;
  }
}
function turnPage(n){
  const q=lookup(quests,id);if(!q)return;
  mem.chapters[id]=limit(n,0,q.steps.length-1);save();spread(q);updateDeck();
  if(innerWidth<=760) $('.right-leaf').scrollIntoView({block:'start'});else window.scrollTo(0,0);
}
actions.leaf=b=>turnPage(+b.dataset.n);
actions.backpage=()=>turnPage((mem.chapters[id]||0)-1);
actions.forward=()=>{
  const q=lookup(quests,id);if(!q)return;const at=mem.chapters[id]||0;
  if(at===q.steps.length-1){if(!mem.complete.includes(id))mem.complete.push(id);save('「'+q.name+'」已读完。',true);navigate('quest');}
  else turnPage(at+1);
};
renderers.quest=()=>{const q=lookup(quests,id);if(!q){questIndex();return;}if(!(q.id in mem.chapters)){mem.chapters[q.id]=0;save();}spread(q);};
function pathTitle(page){const [v,k,section]=page.split('/');
  if(v==='gear')return section==='honor'?'旧军衔与 R14 军械库':section==='side'?'二十人团本套装':(occupation(k)?.name||'九职业')+' · 五代同堂';
  if(v==='item')return items[k].name;if(v==='act')return actName[k];if(v==='map')return place(k).name;if(v==='journal')return '写下他们的名字';
  if(v==='tale')return lookup(tales,k).name;
  if(v==='quest')return lookup(quests,k).name;if(v==='instance')return ins(k).name;return '翻开下一页';}
renderers.tale=()=>{
  const t=lookup(tales,id);if(!t){taleIndex();return;}
  const k=tales.indexOf(t),next=tales[(k+1)%tales.length];
  sheet(`<div class="crumb">${direction('tale','炉边旧事')}<span>${t.kind} · ${fmt(k+1)}</span></div>
    <div class="spread framed"><div class="left-leaf still">${docPicture(t.art,t.name)}<div class="leaf-info"><div class="latin">BY THE HEARTH</div><h1>${t.name}</h1><p>${t.line}</p></div></div>
    <article class="paper right-leaf">${corners}<div class="paper-core"><div class="paper-top"><span>${t.kind}</span><small>旧事重述</small></div>${ornament}
    <p class="chapter-body">${t.body}</p><div class="aside-note"><h3>写在页边</h3><p>${t.tip}</p></div>
    ${link(t.page,pathTitle(t.page),'book')}${citation(t.refs)}</div>
    <div class="page-turn">${direction('tale','目录')}<span>${fmt(k+1)} / ${tales.length}</span>${go('tale/'+next.id,'再听一段 '+ico('arrow',17),'btn gold')}</div></article></div>`,'reader');
  const site=t.page.startsWith('map/')?place(t.page.slice(4)):null;
  followScene(({al:'bwl',dkp:'mc',roll:'zg',bomb:'mc',ab:'arathi',forge:'ironforge',bandage:'thera',inn:'inn'})[t.id]||site?.sound||'inn');
};
function actBar(on){return `<div class="acts-bar">${acts.map(a=>go('act/'+a.id,`<span>${roman[a.id]}</span><div><small>${a.tier}</small><b>${actName[a.id]}</b></div>`,'act-tab',`aria-current="${on===a.id?'page':'false'}"`)).join('')}</div>`;}
const heatZones=[['lbrs','黑下'],['ubrs','黑上'],['spire','黑塔沿途'],['strat','斯坦索姆'],['scholo','通灵学院']];
function heatmap(){
  return `${titleLine('地下城掉落路线','T0 · 9 职业')}<p class="muted">数字是该职业在这条路上能找到的不同部件数，颜色越深，可找的部件越多。点格子查来源。</p>
    <div class="heat-scroll"><div class="heat"><span class="th">路线 / 职业</span>${classes.map(c=>go('gear/'+c.id,c.name==='萨满祭司'?'萨满':c.name,'th',`style="color:${c.color}"`)).join('')}
    ${heatZones.map(([code,label])=>`<span>${label}</span>`+classes.map(c=>{
      const set=sets.find(s=>s.cls===c.id&&s.tier==='T0');const n=set.parts.filter(i=>loot[i].place.split(' ').includes(code)).length;
      return button('outfit-route',n||'·',`data-set="${set.id}" data-road="${code}" aria-label="${c.name}，${label}，${n} 件" ${n?'':'disabled'} style="--heat:${Math.min(.95,n*.18)}"`,'cell');
    }).join('')).join('')}</div></div>
    <p class="editorial-note">「黑塔沿途」单列不宜只归给上层或下层的小怪掉落；同件可跨本计入，不表示掉率。黑石深渊是钥匙、捷径和升级线的重要一站，不强算作 T0 掉落。</p>`;
}
actions['outfit-route']=b=>{const s=cloth(b.dataset.set),tag=b.dataset.road;showModal('route',`${occupation(s.cls).name} · ${s.name} / ${heatZones.find(z=>z[0]===tag)[1]}`,s.parts.filter(n=>loot[n].place.split(' ').includes(tag)).map(n=>go('item/'+n,`<b>${items[n].name}</b><small>${loot[n].source}</small>${ico('right')}`,'result')).join('')+`<div class="actions section-gap">${link('set/'+s.id,'查整套部件','helm')}${tag==='spire'?link('map/blackrock','黑石山','map'):link('instance/'+tag,'副本路线','dungeon')}</div>`);};
function instanceIndex(){
  return titleLine('地下城与门钥匙',`${instances.length} 处 · 逐本记录`)+`<p class="muted">挑一扇门，看看谁带了钥匙。等级取常见走访区间，人数按旧世后期常用规模标示。</p>
  <div class="instance-index">${instances.map(d=>go('instance/'+d.id,`<span>${ico(d.group>10?'swords':'lock',16)}${d.name}</span><small>${d.level} 级 · ${d.group} 人</small>`,'door',`data-mark="d:${d.id}" data-mood="${mem.marks['d:'+d.id]||0}"`)).join('')}</div>`;
}
const actExtras=[null,null,
  ['第一张记分表','猜猜看，分装备时，团里最安静的是谁？',['tale/dkp','tale/bomb','quest/staff','quest/bow']],
  ['散团以后的故事','祖尔格拉布是独立的二十人远征。野外六位首领，也不在黑翼的套装掉落表里。',['tale/al','tale/roll','tale/azuregos','tale/kazzak','tale/dragons']],
  ['城墙的两边','黑翼的皮革与钢铁，到了安其拉，变成骨质脊刺、昆虫的复眼和发亮的甲壳。',['instance/aq20','instance/aq40','gear/1/side','quest/gong']],
  ['终章纪念馆','第一次看见有人穿着 T3 站在银行门前，你还记得那个人的名字吗？',['item/22691','item/22632','gear/1','journal']]];
function bossText(a){
  const b=a.bosses[bossNum];return `<div><span class="latin">${fmt(bossNum+1)} / ${fmt(a.bosses.length)}</span><small>${b.area}</small></div><h3>${b.name}</h3><p>${b.text}</p>
  ${b.item?link('item/'+b.item,items[b.item].name,'shield'):''}`;
}
function bosses(a){return `${titleLine(a.id===5?'四翼与冰龙巢穴':'首领手记',a.bosses.length+' 场选读')}
  <div class="encounters"><div class="encounter-list">${unique(a.bosses.map(b=>b.area)).map(area=>`<div><small>${area}</small><div>${a.bosses.filter(b=>b.area===area).map(b=>button('boss',b.name,`data-n="${a.bosses.indexOf(b)}" aria-pressed="${b===a.bosses[bossNum]}"`,'boss')).join('')}</div></div>`).join('')}</div><article id="boss-text" aria-live="polite">${bossText(a)}</article></div>`;}
actions.boss=b=>{
  const a=lookup(acts,id)||acts[0];bossNum=+b.dataset.n;
  id=String(a.id);part=String(bossNum+1);position=`act/${id}/${part}`;
  try{history.replaceState(history.state,'','#'+position);}catch{location.replace('#'+position);}
  $$('.boss').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('#boss-text').innerHTML=bossText(a);
  if(innerWidth<=700)$('#boss-text').scrollIntoView({block:'nearest'});
};
renderers.act=()=>{
  const a=lookup(acts,id)||acts[0],k=a.id,e=actExtras[k];bossNum=limit((+part||1)-1,0,a.bosses.length-1);
  const more=e?titleLine(e[0])+`<p class="muted">${e[1]}</p><div class="actions chapter-links">${e[2].map(path=>link(path,pathTitle(path))).join('')}</div>`:'';
  sheet(`<div class="crumb"><span class="latin">The five acts</span>${go('instance',ico('lock',16)+'副本与钥匙 · '+instances.length,'plain')}</div>${actBar(k)}
    <div class="act-hero framed"><div class="act-print">${docPicture(a.art,actName[k])}<div class="act-cover"><span class="latin">${a.en}</span><h1>${a.name}</h1></div></div>
    <article><div class="act-number">第${numerals[k]}幕 <span>${a.tier}</span></div>${a.body.map(t=>`<p>${t}</p>`).join('')}<div class="actions">${link('quest/'+a.quest,lookup(quests,a.quest).name,'book')}${a.item?link('item/'+a.item,relic(a.item).alias.split(' · ')[0],'shield'):''}</div></article></div>
    <div class="doors">${a.instances.map(k=>go('instance/'+k,ico('dungeon',16)+ins(k).name+' '+ico('right',13),'btn')).join('')}</div>
    ${k===1?heatmap():''}${bosses(a)}
    ${titleLine('开荒那一晚','三份分工铭牌')}<div class="roles">${a.roles.map(([r,text],n)=>`<article><h3>${ico(['shield','spark','swords'][n])}${r}</h3><p>${text}</p></article>`).join('')}</div>${more}
    ${k===1?instanceIndex():''}${citation(a.refs)}
    <div class="chapter-foot"><small>按套装体验编排，非版本日历。T0.5 在 1.10 才登场。</small>${k<5?go('act/'+(k+1),'下一幕 · '+actName[k+1]+ico('arrow',17),'btn gold'):go('journal','留下当年的名字'+ico('quill'),'btn gold')}</div>`,'expedition');
  followScene((['','strat','mc','bwl','aq','naxx'])[k]);
  if(part)requestAnimationFrame(()=>$('.encounters')?.scrollIntoView({block:'center'}));
};
const hooks={mc:['wind','bow','staff'],ony:['marshal','rexxar'],bwl:['gong','marshal'],brd:['marshal','upgrade'],ubrs:['rexxar','marshal','upgrade'],scholo:['charger','steed','fordring'],strat:['fordring','upgrade'],dire:['water','steed','charger'],aq40:['gong'],aq20:['gong'],dm:['defias'],lbrs:['rexxar']};
renderers.instance=()=>{
  const d=ins(id);
  if(!d){sheet(direction('act/1','五幕远征')+instanceIndex()+citation([187,188,173,174,175,137,159]));return;}
  const p=place(d.place),a=acts.find(t=>t.instances[0]===d.id)||acts.find(t=>t.instances.includes(d.id))||acts[0];
  const cover=d.id==='aq20'?'aq':d.group===40&&d.id!=='ony'?a.art:p.art;
  const examples=Object.keys(loot).filter(i=>loot[i].place.split(' ').includes(d.id));
  const related=relics.filter(r=>r.source.includes(d.name)||r.page==='instance/'+d.id||r.page==='act/'+a.id&&a.instances[0]===d.id);
  sheet(`<div class="crumb">${direction('instance','副本与钥匙')}<span>${d.aliases.split(' ')[0].toUpperCase()} · ${d.level} 级 · ${d.group} 人</span></div>
    <div class="spread framed"><div class="left-leaf still">${docPicture(cover,d.name)}<div class="leaf-info"><div class="latin">${d.aliases.split(' ')[0]}</div><h1>${d.name}</h1><p>${d.memory}</p>${tagPicker('d:'+d.id)}</div></div>
    <article class="paper right-leaf">${corners}<div class="paper-core"><div class="paper-top"><span>门口集合</span>${link('map/'+p.id,p.name,'pin')}</div><h3>${ico('route')} 走哪条路</h3><p>${d.route}</p><h3>${ico('lock')} 钥匙与门任务</h3><p>${d.key}</p>
    <div class="site-links">${(hooks[d.id]||[]).map(k=>link('quest/'+k,lookup(quests,k).name,'book')).join('')}${link('act/'+a.id,'第'+numerals[a.id]+'幕 · '+a.name,'swords')}</div>
    ${citation(d.refs)}</div></article></div>
    ${related.length?titleLine('与这里有关的旧物')+`<div class="actions">${related.map(r=>link('item/'+r.id,itemCaption(r.id))).join('')}</div>`:''}
    ${examples.length?titleLine('套装索引','含兑换凭证来源')+`<div class="door-loot">${examples.map(k=>go('item/'+k,items[k].name,'plain')).join('')}</div>`:''}`,'reader instance');
  followScene(['mc','bwl','ony','naxx','zg','strat'].includes(id)?id:p.sound);
};
