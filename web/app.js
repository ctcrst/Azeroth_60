const catalogue=[];
function record(path,name,kind,terms,icon){
  const normalize=s=>s.toLowerCase().normalize('NFKC').replace(/[\s·，、.‘’'：]/g,'');
  catalogue.push({path,name,kind,tag:normalize(name),hay:normalize([name,kind,terms].join(' ')),icon});
}
for(const p of places)record('map/'+p.id,p.name,'地图 · '+p.type,[p.en,p.area,p.story,p.memory,p.hook].join(' '),typeIcons[p.type]);
for(const q of quests)record('quest/'+q.id,q.name,q.cls?occupation(q.cls).name+'试炼':'任务手札',[q.intro,q.people,q.steps.map(s=>s.title+' '+s.body).join(' '),({axe:'旋风斧',marshal:'黑龙门 奥妮克希亚 联盟',rexxar:'黑龙门 奥妮克希亚 部落',charger:'圣骑士战马',staff:'祈福 咒逐',bow:'史诗弓 叶子',gong:'安其拉开门 敲锣',fordring:'弗丁'})[q.id]||''].join(' '),'book');
for(const a of acts){record('act/'+a.id,a.name,'远征 · '+a.tier,a.body.join(' '),'swords');for(const b of a.bosses)record(`act/${a.id}/${a.bosses.indexOf(b)+1}`,b.name,a.tier+' · '+b.area,b.text,'swords');}
for(const d of instances)record('instance/'+d.id,d.name,d.group+' 人副本',d.aliases+' '+d.key+' '+d.route,'dungeon');
for(const [i,r] of relics.entries())record('item/'+r.id,items[r.id].name,'藏品 · '+r.alias,relicIndex[i],'shield');
for(const k of classes)record('gear/'+k.id,k.name+' · 五代同堂',k.en,k.roles+' '+k.body,'helm');
for(const s of sets)record('set/'+s.id,s.name,occupation(s.cls).name+' · '+s.tier,s.en+' '+s.tier+' '+s.side+' '+occupation(s.cls).name+(s.cls===4?' 潜行者':''),'helm');
for(const t of tales)record('tale/'+t.id,t.name,t.kind,t.body+' '+t.tip,'fire');
for(const [n,it] of Object.entries(items))if(!relic(n))record('item/'+n,it.name,rankFor(n)?'R14 · 军械库':it.slot||'物品',n+' '+(loot[n]?.source||'')+' '+it.stats,'shield');
function showResults(){
  const terms=$('#query').value.toLowerCase().normalize('NFKC').trim().split(/\s+/).map(s=>s.replace(/[·，、.‘’'：]/g,''));
  const result=terms[0]?catalogue.filter(item=>terms.every(t=>item.hay.includes(t))).map(o=>{
    const t=terms[0],n=o.tag;return {...o,priority:n===t?0:n.startsWith(t)?1:n.includes(t)?2:o.kind.toLowerCase().includes(t)?3:o.path.startsWith('item/')&&relic(o.path.slice(5))?4:5};
  }).sort((a,b)=>a.priority-b.priority):['map/stv','item/19019','quest/fordring','act/3','set/217','map/darrow'].map(p=>catalogue.find(r=>r.path===p));
  $('#results').innerHTML=`<p class="count">${terms[0]?`找到 ${result.length} 条${result.length>70?' · 显示前 70 条，请再加一个关键词':''}`:'你还记得吗？'}</p>`+result.slice(0,70).map(o=>go(o.path,`${ico(o.icon)}<b>${esc(o.name)}</b><small>${esc(o.kind)}</small>${ico('right',15)}`,'result')).join('')+(result.length?'':'<p class="empty">没找到这一页。试试“爱与家庭”、“黑上”或“T3 战士”。</p>');
}
actions.search=()=>{
  showModal('search','全书搜索',`<div class="find">${ico('search',22)}<input id="query" autocomplete="off" type="search" aria-label="搜索全书" placeholder="地名、人物、装备、首领或简称…" autofocus></div><div id="results"></div>`,'search-modal');
  $('#query').focus();$('#query').addEventListener('input',showResults);showResults();
};
actions.about=()=>{
  const intro=[39,40,48,23,137,49,1,24,156,160,157,187];
  showModal('about','编者记 · 六十级，到此为止',`<div class="prose"><p class="lead">${'2005 年 4 月 26 日，国服公测。那天我们还不知道，路边一次临时组队，可以让两个相隔很远的人记住彼此很多年。'}</p>
    <p>这册非官方全景志，写到经典旧世 1.11 的纳克萨玛斯与 T3。五幕依照装备体验编排，不等于补丁顺序。地图是双大陆旅行示意，标的是故事地点，不是精确坐标；副本等级是常见走访范围。团本之外另收录二十人本、荣誉装备与生活片段。</p>
    <p>故事里的对白是情景重述，玩家片段是合成的场景，没有借用真实玩家身份。套装为手绘意象；展签收录旧世属性快照，数值可能因当年的补丁调整而不同。职业搭配和团队分工只是例子。每一页都允许你有不同的回忆。</p>
    <h3>把书留在硬盘里</h3><p>点「另存离线版」可选空白版或私人纪念版。纪念版能带上原声、照片与私人手记，请勿公开上传。没有音频时，电台保持安静。也可在「我的足迹」单独备份或迁移手记。</p>
    ${button('pack',ico('download')+'另存离线版','','btn gold')}
    <h3>翻阅方法</h3><p>按 / 或 ⌘/Ctrl + K 搜索；Esc 合上浮窗。地图可拖动、双击、双指或 + / − 缩放，方向键移图，0 回全图。读任务时按左右键翻页。</p>
    <h3>资料和授权</h3><p>史料与数值采用旧世补丁、官方回顾及 Classic 数据库。仅点击下列外部资料时联网。World of Warcraft © Blizzard Entertainment, Inc. 本项目与暴雪娱乐无隶属关系。</p>
    <div class="refs open">${sourceLinks(intro)}</div>
    <details><summary>全书索引 · ${Object.keys(refs).length} 条</summary><div class="find">${ico('search')}<input type="search" id="reference-filter" placeholder="查标题、物品名或编号" aria-label="筛选来源"></div><div class="refs open" id="ref-list"></div></details>
    <details><summary>MIT 许可、字体与第三方声明</summary>${$('#credits').innerHTML}</details></div>`);
  const filter=$('#reference-filter');function filterRefs(){const q=filter.value.trim().toLowerCase();$('#ref-list').innerHTML=sourceLinks(Object.keys(refs).filter(k=>!q||k.includes(q)||refs[k].label.toLowerCase().includes(q)))||'未找到这条资料。';}
  filter.addEventListener('input',filterRefs);filterRefs();
};
$('#skip').addEventListener('click',e=>{e.preventDefault();main.focus();});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-go],[data-act],[data-tag]');if(!b || b.disabled)return;
  if(b.dataset.go){
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const dest=b.dataset.go;
    if(dest.startsWith('map/')&&player.booted){
      const p=place(dest.slice(4));if(p)followScene(p.sound,true);
    }
    e.preventDefault();navigate(dest);return;
  }
  if(b.dataset.tag){toggleMark(b.dataset.tag,+b.dataset.value);return;}
  const handler=actions[b.dataset.act];if(handler)handler(b,e);
});
document.addEventListener('keydown',e=>{
  if(e.isComposing || e.altKey || e.defaultPrevented)return;
  const editable=e.target.matches('input,select,textarea,[contenteditable=true]');
  if(dialog.open){
    if(modal==='search'&&e.target.id==='query'&&['Enter','ArrowDown'].includes(e.key)){
      const hit=$('#results a');if(!hit)return;e.preventDefault();e.key==='Enter'?hit.click():hit.focus();
    }else if(modal==='search' && e.target.matches('.result') && ['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();const a=e.key==='ArrowUp'?e.target.previousElementSibling:e.target.nextElementSibling;
      (a?.matches('a')?a:$('#query')).focus();
    }
    return;
  }
  if(editable)return;
  if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){e.preventDefault();actions.search();return;}
  if(e.metaKey||e.ctrlKey)return;
  if(view==='quest'&&lookup(quests,id)&&['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    const control=e.key==='ArrowRight'?'.page-turn [data-act=forward], .page-turn [data-go]':'.page-turn [data-act=backpage]';
    $(control,main)?.click();
  } else if(view==='map')atlasKey(e);
});
window.addEventListener('hashchange',renderPage);
if('scrollRestoration' in history)history.scrollRestoration='manual';
mast();initPlayer();renderPage();if(firstMessage)toast(firstMessage);
