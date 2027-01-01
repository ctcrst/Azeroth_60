const gearTabs=[['','五代同堂'],['cases','武器与遗物'],['side','二十人套装'],['honor','旧军衔 · R14']];
const tierGuide={
 'T0':['地下城套装','从黑石塔、斯坦索姆和通灵学院收集。腕、腰等部件也会在小怪身上遇见。','act/1'],
 'T0.5':['地下城套装二','1.10 的升级线，先腕，再腰手，继而腿肩鞋，最后换头胸。升级横跨许多地下城。','quest/upgrade'],
 'T1':['熔火之心','熔火之心收集八件。腰带与护腕来自沿路小怪，可在拍卖行遇见。','act/2'],
 'T2':['黑翼之巢、黑龙公主与炎魔','头盔在奥妮克希亚，腿在拉格纳罗斯，余下六件在黑翼之巢。','act/3'],
 'T2.5':['安其拉神庙','五部位，用首领信物、雕像、甲虫与诺兹多姆的子嗣声望换取。不是安其拉废墟的三件套。','act/4'],
 'T3':['纳克萨玛斯','八件用被玷污的部件与材料兑换；第九件是克尔苏加德的戒指，最高套装奖励是八件。','act/5'],
 'R12–13':['旧军衔 · 史诗护甲','手、腿、脚在 R12，头、肩、胸在 R13。R14 的军械另列。','tale/rank'],
 'ZG':['祖尔格拉布','赞达拉部族的五件职业套装，内含护符、饰品与三件防具。','instance/zg'],
 'AQ20':['安其拉废墟','塞纳里奥议会的三件组合，由武器、披风与戒指拼成。','instance/aq20']
};
const rankFor=n=>ranks.find(pair=>pair.includes(Number(n)));
const versions={22632:'德鲁伊',22589:'法师',22631:'牧师',22630:'术士'};
let displayUpgrade=false,relicFilter='全部',relicQuery='',gearMode='',testedPieces=new Set();
const setOf=(cls,tier)=>sets.find(s=>s.cls===Number(cls)&&s.tier===tier);
const classControl=(c,mode)=>`<div class="class-strip" aria-label="选择职业">${classes.map(k=>go(`gear/${k.id}${mode?'/'+mode:''}`,`<i></i>${k.name}`,'class-flag',`aria-current="${k===c?'true':'false'}" style="--class:${k.color}"`)).join('')}</div>`;
const figURL=(s)=>'armory/'+s.id;
const labelRange=s=>unique(s.ranges).join('–');
const badgeHTML=s=>mem.marks['s:'+s.id]?`<em class="medal" data-mood="${mem.marks['s:'+s.id]}">${moods[mem.marks['s:'+s.id]]}</em>`:'';
function figure(s,sub=''){
  return go('set/'+s.id,`<div class="showcase">${corners}<span class="tier">${s.tier}</span>${badgeHTML(s)}${art(figURL(s),s.name+' · 造型意象')}
    <div class="stand"></div></div><div class="figure-title"><h3>${s.name}</h3><span>${sub||s.parts.length+' 件 · 物品等级 '+labelRange(s)}</span></div>`,'figure-card',`data-mark="s:${s.id}" data-mood="${mem.marks['s:'+s.id]||0}"`);
}
function lineUp(c){
  const collection=[displayUpgrade?'T0.5':'T0','T1','T2','T2.5','T3'].map(t=>setOf(c.id,t));
  const other=setOf(c.id,displayUpgrade?'T0':'T0.5');return `<div class="class-history" style="--class:${c.color}"><div><h2>${c.name}</h2><small class="latin">${c.en}</small></div><div><p>${c.line}</p><small>${c.armor}　/　${c.roles}</small></div>
    ${button('upgrade',ico('route',16)+'首列切到 '+other.tier,`aria-pressed="${displayUpgrade}"`,'btn')}</div>
    <div class="lineup">${collection.map(s=>figure(s)).join('')}</div>
    <div class="comparison-tip"><span>${ico('info',14)} 手绘造型意象，不是游戏模型。点任一套，逐件查看属性与出处。</span>${link('set/'+other.id,other.tier+' · '+other.name,'helm')}</div>
    <div class="class-note"><div><h3>那年，你是${c.name}</h3><p>${c.body}</p></div><div>${link('quest/'+c.quest,lookup(quests,c.quest).name,'scroll')}${link('tale/last','炉边点名','quill')}</div></div>
    ${titleLine('一身装备，从哪里来')}
    <div class="tier-roads">${collection.map(s=>go(tierGuide[s.tier][2],`<span class="latin">${s.tier}</span><p>${tierGuide[s.tier][1]}</p>${ico('right',15)}`,'tier-road')).join('')}</div>${citation([24,28,137,49,160])}`;
}
actions.upgrade=()=>{displayUpgrade=!displayUpgrade;const y=window.scrollY;renderers.gear();window.scrollTo(0,y);};
function offshoots(c){return `<div class="offshoots">${['ZG','AQ20'].map(k=>{
  const s=setOf(c.id,k),d=k==='ZG'?'zg':'aq20';return `<section class="side-set framed">${art(k==='ZG'?'ruins':'aq',ins(d).name)}<div><span class="latin">${k} · ${s.parts.length} PIECES</span><h2>${s.name}</h2><p>${tierGuide[k][1]}</p>${link('set/'+s.id,'查看全套','helm')}${link('instance/'+d,ins(d).name,'dungeon')}${tagPicker('s:'+s.id)}</div></section>`;
}).join('')}</div>`;}
function honor(c){
  const uniforms=sets.filter(s=>s.cls===c.id&&s.tier==='R12–13');
  return `<div class="uniforms">${uniforms.map(s=>figure(s,s.side+' · '+s.parts.length+' 件')).join('')}<div class="uniform-note"><span class="latin">The Honor System</span><h2>上周，还差一点。</h2><p>在旧荣誉制度里，军衔会随着相对排名和每周结算变化。统帅与将军先能买到三件，元帅与督军补齐其余三件。再上一阶，才轮到那些总被人围观的武器。</p><p>${uniforms.length===1?'六十级时，'+c.name+'只属于'+uniforms[0].side+'。':'两套同属 '+c.name+'，各有自己的军衔称呼与颜色。'}</p>${link('tale/rank','读一页冲军衔的旧事','book')}</div></div>
    ${titleLine('R14 · 大元帅与高阶督军','双阵营军需展柜')}
    <p class="muted">下面是军衔武器与副手选录，按对应款排在一起，不按当前职业筛掉不能使用的装备。</p>
    <div class="arsenal"><div><b>联盟 · 大元帅</b><small>部位</small><b>部落 · 高阶督军</b></div>${ranks.map(([a,h])=>`<div>${go('item/'+a,items[a].name)}<small>${items[a].slot}</small>${go('item/'+h,items[h].name)}</div>`).join('')}</div>${citation([156])}`;
}
// Original inlaid-metal silhouettes. Every drawing is explanatory, not a game icon.
function engraving(n){
  const slot=items[n].slot;
  const color=({19019:'#8ddcff',17182:'#ff8a36',22691:'#aadc6d',19364:'#ff5646',18608:'#ffeb9e',18609:'#c692f5',18713:'#d9e5a5',21134:'#e1975f',23054:'#9fdcfa',18563:'#7bd3fa',18564:'#7bd3fa',21139:'#89cd72',21138:'#eb5a41',21137:'#76cafa',17204:'#ff8032',18703:'#9cd778',18646:'#fff7b5',18665:'#ad81fd'})[n]||['#91cccc','#adcc83','#82baf2','#d98c62','#b69be7'][n%5];
  let body='';
  const edge=(d,fill='url(#steel'+n+')',stroke='#221b17',width=1.5)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const metal='url(#brass'+n+')';
  const gem=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/10})">${edge('M0-12 10-2 6 8 0 12-7 8-10-3Z',metal)}${edge('M0-8 6-2 4 6-4 6-6-2Z',color,'#483731',.9)}${edge('M0-8 0 2-5-2Z','#fff9','none')}</g>`;
  const both=s=>s+'<g transform="translate(200 0) scale(-1 1)">'+s+'</g>';
  const shaft=(top=42)=>edge(`M96 ${top}h8V175l-4 14-4-14Z`,metal)+Array.from({length:7},(_,i)=>edge(`M95 ${138+5*i}l10-2v3l-10 2Z`,'#4e281e','#221512',.65)).join('')+gem(100,176,6);
  const mirror=s=>`<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
  let angle=0;
  if(n===18563||n===18564){
    body=edge('M114 42 90 10 63 18 35 58 40 131 73 169 107 180 91 136 112 111 94 75Z',metal)+edge('M90 32 49 64 60 116 81 154 74 112 100 108 76 70Z')+edge('M45 83 86 97 71 109 57 104Z',color)+gem(66,55,10)+edge('M89 10 117 47 98 75 121 100 99 133 108 181','none',color,2.5);
    if(n===18564)body=mirror(body);
  }else if(n===18703){
    body=edge('M41 169Q42 122 62 112L54 85 77 58 102 52 106 34 165 21 150 85 133 86 128 111 88 130 75 123Z',metal)+edge('M60 132 85 62 103 68 153 36 120 103 79 111Z',color)+edge('M35 176 153 36 96 113Z')+gem(106,88,8);
  }else if(n===18401||n===22349){
    body=edge('M43 41 60 30 151 30 159 149 141 166 48 171Z')+edge('M39 39 145 27 145 151 38 164Z','#633326')+edge('M53 51 131 40 131 140 53 150Z','#20333a','#d7a458',3)+edge('M92 55 119 89 92 130 66 94Z',metal)+gem(93,91,19);
  }else if(slot==='背包'){
    body=both(edge('M98 22 68 25 56 48 69 51 81 35 101 34Z',metal)+edge('M100 47 50 46 37 67 30 137 48 165 100 171Z','#754936')+edge('M100 55 41 55 49 92 99 113Z',metal)+edge('M56 52 72 53 69 162 53 157Z','#362628')+gem(62,88,8))+gem(100,103,16);
  }else if(slot==='坐骑'){
    body=edge('M56 168 89 108 79 98 54 115 28 99 37 83 76 48 80 19 100 36 109 15 117 37 151 64 174 120 158 110 163 174Z',metal)+edge('M40 91 82 51 109 44 138 83 146 151 79 150 113 91 97 74 51 101Z','#2b3c40')+edge('M46 74 68 101 119 91M104 41 118 87','none','#d7b778',4)+gem(82,66,6)+gem(116,93,12);
  }else if(slot==='手指'){
    body=`<ellipse cx="100" cy="114" rx="47" ry="53" fill="none" stroke="#281c15" stroke-width="19"/><ellipse cx="100" cy="114" rx="47" ry="53" fill="none" stroke="${metal}" stroke-width="16"/>`+both(edge('M100 68 44 104 46 69 62 44 93 47Z',metal))+gem(100,56,35);
  }else if(slot.includes('手部')||slot.includes('拳套')){
    body=Array.from({length:4},(_,i)=>edge(`M${53+22*i} 88v-${38+i%3*9}l9-16 10 8v57Z`)).join('')+edge('M49 66 143 65 151 106 128 142 57 141 26 93 28 64 44 73 59 95Z',metal)+edge('M54 140 135 130 147 165 49 178Z')+gem(99,99,26);
  }else if(slot.includes('头部')||slot.includes('肩部')){
    body=both(edge('M100 40 63 58 50 86 46 149 81 164 72 101 100 109Z')+edge('M100 58 28 30 46 75 88 95 100 158Z',metal)+edge('M78 88 46 76 88 113 83 150 93 157Z','#243434'))+gem(100,72,16);
  }else if(slot==='背部'||slot.includes('腰部')){
    body=both(edge('M100 52 57 47 35 78 28 163 74 148 100 166Z','#4e3941','#c69250',3)+edge('M100 64 51 67 62 124 88 91Z',metal))+gem(100,61,21);
  }else if([17204,18646,18665,21221].includes(n)){
    body=both(edge('M100 40 65 48 46 67 12 66 17 111 51 138 100 159Z',metal)+edge('M101 56 29 91 69 130 101 136Z','#17262a'))+gem(100,94,40)+edge('M100 69 107 89 100 122 93 90Z','#192027');
  }else if(slot.includes('枪')){
    angle=39;body=edge('M92 22H112V124L140 166 128 186 95 165 79 107 94 101Z',metal)+edge('M89 16H116V88H89Z')+edge('M76 100H120L131 179 102 156Z','#693921')+gem(100,102,13);
  }else if(slot.includes('长柄')||slot.includes('魔杖')||n===21175){
    angle=36;body=shaft(45)+both(edge('M100 7 84 49 59 31 71 67 99 84Z')+edge('M100 36 84 63 100 80Z',metal))+gem(100,61,15);
  }else if(['饰品','副手物品','颈部','任务物品'].includes(slot)&&n!==19018){
    body=both(edge('M98 99 33 59 46 98 70 133 88 147 67 113Z',metal))+`<circle cx="100" cy="95" r="46" fill="#16272b" stroke="${color}" stroke-width="2"/>`+both(edge('M100 41 114 81 145 95 114 102 100 149Z',metal))+gem(100,95,24);
  }else if(slot.includes('法杖')){
    angle=36;
    body=shaft(59)+both(edge('M101 79 84 62 67 45 73 26 87 12 89 28 82 37 85 47 100 55Z',metal)+edge('M94 77 73 76 55 56 75 65Z',color))+gem(100,37,21)+gem(100,73,6);
  }else if(slot.includes('弓')||slot.includes('弩')){
    angle=slot.includes('弩')?90:28;
    body=edge('M73 13 Q129 19 125 66L114 84 115 113Q148 152 77 189L91 165Q104 153 103 127L96 105 99 80Q120 41 73 13Z',metal)+edge('M73 13 77 189M39 102H169','none',color,1)+edge('M168 102 151 95 154 102 151 109Z')+gem(110,67,9)+gem(108,132,8);
  }else if(slot.includes('权杖')){
    angle=36;
    const flame=n==17182||n==17193;
    body=shaft()+both(edge('M99 28 49 25 39 40 37 70 51 86 99 82Z',metal)+edge('M88 37 57 33 47 46 50 68 68 76 89 68Z','#49352a')+edge('M96 49 56 43 58 63 96 61Z',color)+(flame?edge('M78 32 56 4 57 30 30 4 42 38 12 30 38 57 7 65 43 70 22 99 52 83 53 105 70 80Z',metal):''))+gem(100,55,26);
  }else if(slot.includes('斧')){
    angle=36;
    body=shaft(17)+both(edge('M100 56 72 35 57 11 39 33 27 56 29 85 46 111 70 81 99 76Z')+edge('M100 57 65 46 55 26 55 51 43 57 42 81 57 73 100 71Z',metal)+edge('M94 63 53 55 60 68Z',color))+gem(100,64,19);
  }else if(slot.includes('盾')){
    body=both(edge('M100 17 34 52 39 119 66 155 100 181Z',metal)+edge('M100 38 48 61 60 124 100 161Z','#254151'))+gem(100,91,32);
  }else{
    angle=36;
    const dagger=slot.includes('匕首'),wide=n==19364||n==22691;
    body=shaft(127)+both(edge(`M100 ${dagger?47:6} ${wide?'78 32 85 55 78 88':'89 40 90 84'} 84 118 100 132Z`)+edge(`M100 ${dagger?55:19} 96 74 91 91 97 116 100 127Z`,color)+edge('M100 134 87 139 64 118 59 95 72 108 90 116 100 110Z',metal)+edge('M100 122 79 117 65 105 81 125Z',color));
    if(n==19019)body+=both(edge('M89 113 65 95 72 79 59 63 78 65 76 35 85 58 84 78 92 91Z',metal)+edge('M86 100 72 93 78 83 67 68 84 76Z',color));
    if(wide)body+=both(edge('M100 100 74 83 78 100 96 119Z',metal));
    if(n===22691)body+=edge('M82 52 63 25 61 70 69 109 99 123 97 97 83 81Z',metal)+gem(90,69,17)+edge('M88 67 94 62 94 72Z','#133223');
    if(n===19364)body+=both(edge('M86 129 46 111 28 81 56 103 40 74 74 98 87 96 78 112Z',metal)+gem(71,107,7));
    body+=gem(100,126,15);
  }
  return `<svg class="engraving" viewBox="0 0 200 200" aria-hidden="true" style="--hue:${color}"><defs><linearGradient id="steel${n}"><stop stop-color="#e2e8ea"/><stop offset=".39" stop-color="#9ab0bd"/><stop offset=".49" stop-color="#f4f8f3"/><stop offset=".5" stop-color="#425063"/><stop offset=".92" stop-color="#92aabb"/><stop offset="1" stop-color="#f5fffd"/></linearGradient><linearGradient id="brass${n}" x2=".3" y2="1"><stop stop-color="#fce9b5"/><stop offset=".36" stop-color="#c3924c"/><stop offset=".7" stop-color="#805127"/><stop offset=".85" stop-color="#dbb668"/><stop offset="1" stop-color="#805a29"/></linearGradient></defs><circle cx="100" cy="100" r="75" fill="none" stroke="${color}" stroke-dasharray="1 5" stroke-opacity=".3"/><g transform="rotate(${angle} 100 100)">${body}</g></svg>`;
}
function gallery(){
  return `<p class="muted">${relics.length} 件展签，点开看数值、来路和那晚的分装故事。纹章按类型绘制，不是游戏原图。</p>
    ${catalogFilter(relics,relicFilter,'filter-relic')}
    <div class="find relic-find">${ico('search',19)}<input id="relic-search" type="search" aria-label="搜索展柜" autocomplete="off" placeholder="搜俗称、出处、属性或编号…" value="${esc(relicQuery)}"><span id="found" role="status"></span></div>
    <div class="treasures">${relics.map(r=>go('item/'+r.id,`${engraving(r.id)}<div><small>${r.kind} / ${items[r.id].slot}</small><h3 class="quality q${items[r.id].q}">${r.alias.split(' · ')[0]}</h3><p>${items[r.id].name}</p></div>`,'treasure')).join('')}</div>
    <p id="no-relics" class="empty" hidden>这只展柜里没有找到。${button('clear-relic','重看所有藏品','','plain')}</p>`;
}
const relicIndex=relics.map(r=>[r.id,r.kind,r.alias,r.source,r.story,items[r.id].name,items[r.id].slot,items[r.id].stats].join(' ').normalize('NFKC').toLowerCase());
function narrowGallery(){
  const terms=relicQuery.normalize('NFKC').trim().toLowerCase().split(/\s+/);
  let count=0;
  $$('.treasure').forEach((tile,i)=>{
    tile.hidden=(relicFilter!=='全部'&&relics[i].kind!==relicFilter)||!terms.every(t=>relicIndex[i].includes(t));
    if(!tile.hidden)count++;
  });
  $('#found').textContent=count+' / '+relics.length;
  $('#no-relics').hidden=count!==0;
  $$('[data-act=filter-relic]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pick===relicFilter)));
}
actions['filter-relic']=b=>{relicFilter=b.dataset.pick;narrowGallery();};
actions['clear-relic']=()=>{relicFilter='全部';relicQuery=$('#relic-search').value='';narrowGallery();};
renderers.gear=()=>{
  const c=occupation(id)||occupation(mem.cls)||classes[0];gearMode=gearTabs.some(x=>x[0]===part)?part:'';
  if(mem.cls!==c.id){mem.cls=c.id;save();}
  sheet(`<div class="gallery-title"><div><span class="latin">THE ARMORY &nbsp; / &nbsp; 60</span><h1>装备典藏</h1></div>
    <div class="gear-tabs">${gearTabs.map(([path,name])=>go('gear/'+c.id+(path?'/'+path:''),name,'filter',`aria-pressed="${gearMode===path}"`)).join('')}</div></div>
    ${gearMode==='cases'?gallery():classControl(c,gearMode)+(gearMode==='honor'?honor(c):gearMode==='side'?offshoots(c):lineUp(c))}`,'gallery');
  if(gearMode==='cases'){
    $('#relic-search').addEventListener('input',e=>{relicQuery=e.target.value;narrowGallery();});
    narrowGallery();
  }
};
const slots=['头部','肩部','胸部','手腕','手部','腰部','腿部','脚','手指','颈部','饰品'];
function dropName(n){
  const v=loot[n];if(!v)return '';
  const loc=ins(v.place);return `${loc?loc.name+' · ':''}${v.source}`;
}
function activeBonus(s){
  const n=testedPieces.size;
  return `<div><span>已选 ${n} / ${s.parts.length} 件</span>${button('pieces',n===s.parts.length?'全部取下':'全套试穿','','plain')}</div>`+s.bonuses.map(([m,text])=>`<p class="${n>=m?'lit':''}"><b>${n>=m?'◆':'◇'} ${m} 件</b>${text}</p>`).join('');
}
function updatePieces(){const s=cloth(id);$('#bonuses').innerHTML=activeBonus(s);$$('.slot-check').forEach(b=>{const on=testedPieces.has(+b.dataset.n);b.setAttribute('aria-pressed',String(on));b.innerHTML=on?ico('check',15):'';});}
actions.piece=b=>{const n=+b.dataset.n;if(testedPieces.has(n))testedPieces.delete(n);else testedPieces.add(n);updatePieces();};
actions.pieces=()=>{const s=cloth(id);testedPieces=new Set(testedPieces.size===s.parts.length?[]:s.parts);updatePieces();};
function setMode(s){return s.tier==='R12–13'?'/honor':['ZG','AQ20'].includes(s.tier)?'/side':'';}
renderers.set=()=>{
  const s=cloth(id);if(!s){renderers.gear();return;}const c=occupation(s.cls),guide=tierGuide[s.tier];testedPieces=new Set(s.parts);
  const order=s.parts.slice().sort((a,b)=>slots.indexOf(items[a].slot.split(' · ')[0])-slots.indexOf(items[b].slot.split(' · ')[0]));
  const hasFig=!!pictures[figURL(s)];
  sheet(`<div class="crumb">${direction('gear/'+s.cls+setMode(s),c.name+' · 装备典藏')}<span>${s.tier}　/　${s.parts.length} 件 · 物品等级 ${labelRange(s)}</span></div>
    <div class="set-view"><div class="set-card framed">${corners}<div class="latin">${s.en}</div><h1>${s.name}</h1>
    ${hasFig?button('enlarge',art(figURL(s),s.name+'手绘意象')+ico('zoom',16),`data-art="${figURL(s)}" data-caption="${s.name} · 造型意象" aria-label="放大套装插画"`,'full-figure'):art(s.tier==='ZG'?'ruins':'aq',s.name)}
    <div class="set-desc"><h3>${guide[0]}</h3><p>${guide[1]}</p>${link(guide[2],pathTitle(guide[2]),'book')}${tagPicker('s:'+s.id)}</div></div>
    <div class="set-data">${titleLine('逐件翻看','勾选部件，试出套装效果')}
      <div class="slot-list">${order.map(n=>`<div class="slot-entry">${button('piece',ico('check',15),`data-n="${n}" aria-label="试穿${items[n].name}" aria-pressed="true"`,'slot-check')}${go('item/'+n,`<div><b class="quality q${items[n].q}">${items[n].name}</b><small>${dropName(n)}</small></div><small>${items[n].slot.split(' · ')[0]} · ${items[n].level}</small>${ico('right',15)}`,'slot-link')}</div>`).join('')}</div>
      <div id="bonuses" aria-live="polite">${activeBonus(s)}</div>${citation([s.ref,24,...s.parts.flatMap(n=>loot[n].refs)])}
    </div></div>`,'collection');
};
function itemCaption(n){
  if(versions[n])return '埃提耶什 · '+versions[n]+'版';
  return [18563,18564,19865,19866].includes(n)?relic(n).alias:items[n].name;
}
function itemInfo(n){
  const it=items[n],lines=it.stats.split('\n');
  return `<div class="tooltip"><h1 class="quality q${it.q}">${it.name}</h1><small>${it.level?'物品等级 '+it.level:''}${versions[n]?' · '+versions[n]+'版':''}</small>${it.slot?`<p class="slot-label">${it.slot}</p>`:''}
    ${lines.map(s=>`<p class="${/^(装备：|命中率：|使用:|击中时)/.test(s)?'effect':''}">${esc(s.replace('命中率：','击中时可能：'))}</p>`).join('')}
    <div class="foot-stat">${it.req?'需要等级 '+it.req:''}<small>ITEM ${n}</small></div></div>`;
}
renderers.item=()=>{
  const n=Number(id),it=items[n];if(!it){renderers.gear();return;}
  const s=sets.find(k=>k.parts.includes(n));
  const rank=rankFor(n),r=relic(n)||relics.find(k=>k.other.includes(n)),direct=r?.id===n;
  const from=s?'set/'+s.id:`gear/${mem.cls}/`+(rank?'honor':'cases');
  const reverse=relics.filter(f=>f.other.includes(n)).map(f=>f.id);
  const pair=unique(rank|| (r?[r.id,...r.other,...reverse]:[])).filter(x=>x!==n);
  const where=s?dropName(n):rank?(rank[0]===n?'联盟 · 大元帅':'部落 · 高阶督军')+'，旧荣誉系统 R14 军需奖励。':direct||versions[n]?r.source.replace('德鲁伊版。',versions[n]?versions[n]+'版。':''):'';
  const desc=rank?'军衔是按周结算的，买下来的武器却可以一直留在背包里。':r?.story||'';
  const back=s?tierGuide[s.tier][2]:rank?'tale/rank':r?.page;
  const icon=s?art(pictures[figURL(s)]?figURL(s):s.tier==='ZG'?'ruins':'aq',s.name):engraving(n);
  sheet(`<div class="crumb">${direction(from,s?'返回套装 · '+s.name:rank?'返回 R14 军械库':'武器与遗物')}<span>展品编号　${n}</span></div>
    <article class="exhibit framed"><div class="display-case">${corners}${icon}<div class="latin">${s?s.tier+' · '+occupation(s.cls).en:rank?'RANK XIV':'ARMORY · '+n}</div>${itemInfo(n)}</div>
    <div class="paper exhibit-text">${corners}${it.icon?`<img class="item-icon q${it.q}" src="${it.icon}" alt="游戏图标" width="64" height="64">`:''}<div class="paper-top">${s?s.name+' · 套装部件':rank?'军需处':direct?r.kind:'数值附页'}<small>LEVEL 60</small></div><h2>${s?it.name:rank?it.name.split('的')[0]:direct?r.alias:it.name}</h2>
    ${where?`<h3>来处</h3><p>${where}</p>`:''}
    ${desc?`<h3>${!direct&&r?'同柜旧事 · '+r.alias.split(' · ')[0]:'当年的一幕'}</h3><p>${desc}</p>`:''}
    ${s?`<p>${tierGuide[s.tier][1]}</p>${link('set/'+s.id,'查看 '+s.name+' 的套装效果','helm')}${tagPicker('s:'+s.id)}`:''}
    ${pair.length?`<h3>${rank?'另一阵营':'同柜藏品'}</h3><div class="actions">${pair.map(n=>link('item/'+n,itemCaption(n))).join('')}</div>`:''}
    ${back?`<div class="section-gap">${link(back,pathTitle(back),'book')}</div>`:''}
    ${citation([it.ref,...(s?loot[n].refs:rank?[156]:r?.refs||[])])}
    <p class="editorial-note">物品等级并非人物等级。${s?'造型为本套装备的意象图。':'纹章为类别示意，不是游戏图标。'}</p>
    </div></article>`,'item-view');
};
