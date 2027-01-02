const typeIcons={'主城':'city','野外':'field','港口':'port','副本':'dungeon','战火':'swords'};
const palette={'主城':'city','野外':'field','港口':'harbor','副本':'raid','战火':'battle'};
const voyages=[
  ['darn','aub','客船','鲁瑟兰村 → 奥伯丁','M230 132 Q348 140 316 252'],
  ['aub','wet','客船','奥伯丁 → 米奈希尔港','M316 252 C251 69 740 180 1080 518'],
  ['wet','thera','客船','米奈希尔港 → 塞拉摩','M1080 518 Q847 761 538 676'],
  ['ratchet','bay','客船','棘齿城 → 藏宝海湾','M535 551 Q742 909 1114 994'],
  ['org','uc','飞艇','奥格瑞玛 → 幽暗城外','M559 409 Q707 220 1086 245'],
  ['org','stv','飞艇','奥格瑞玛 → 格罗姆高','M559 409 Q986 576 1150 920'],
  ['uc','stv','飞艇','幽暗城外 → 格罗姆高','M1086 245 Q835 594 1150 920'],
  ['sw','if','地铁','暴风城 → 铁炉堡','M1103 793 Q1096 654 1181 592']
];
const atlas={site:'sw',kind:'全部',routes:false,baseW:0,baseH:0,x:0,y:0,zoom:1,watch:null};
const siteQuest={sw:'marshal',if:'upgrade',org:'rexxar',westfall:'defias',elwynn:'defias',blackrock:'wind',wpl:'fordring',epl:'fordring',strat:'upgrade',scholo:'charger',darrow:'darrow',dire:'water',cross:'totem',ratchet:'axe',fel:'bow',winter:'bow',moon:'seal',aq:'gong',silithus:'gong',deso:'rexxar'};
const siteTale={stv:'fish',bay:'fish',org:'auction',if:'forge',azshara:'azuregos',blasted:'kazzak',hills:'rank',av:'av',warsong:'wsg',arathi:'ab',dusk:'dragons',ashen:'dragons',wet:'flight',thera:'bandage',zg:'roll',naxx:'last',elwynn:'inn',blackrock:'dkp',aub:'flight'};
const siteAct={naxx:5,aq:4,blackrock:2,ony:3,scholo:1,strat:1};
const continent=p=>p.x<501?'卡利姆多':'东部王国';
function atlasList(){return places.filter(p=>atlas.kind==='全部'||atlas.kind===p.type);}
function availableSites(){return atlasList().filter(p=>p.id!==atlas.site);}
function leaveAtlas(){atlas.watch?.disconnect();atlas.watch=null;}
function mapShell(){
  main.innerHTML=`<section class="atlas"><div class="map-shell framed">
    <div class="chart" id="chart" tabindex="0" aria-label="艾泽拉斯地图，方向键平移，加减键缩放">
      <div class="surface" id="surface">${art('atlas','卡利姆多和东部王国的手绘旅行地图','ocean')}
        <svg class="voyages" viewBox="0 0 1002 668" aria-hidden="true" preserveAspectRatio="none">${voyages.map((v,i)=>`<path d="${v[4]}" class="line-${i<4?'ship':i<7?'air':'tram'}"/>`).join('')}</svg>
        <div class="chart-title"><i>WORLD OF</i><b>艾泽拉斯</b><span><em></em> AZEROTH <em></em></span></div>
        <div class="continent west">卡利姆多<small>KALIMDOR</small></div><div class="continent east">东部王国<small>EASTERN KINGDOMS</small></div>
        <span class="maelstrom">无 尽 之 海</span>
        ${places.map(p=>`<a href="#map/${p.id}" class="pin ${palette[p.type]} ${p.side==='联盟'?'blue':p.side==='部落'?'red':''}" id="pin-${p.id}" style="left:${p.x/10.02}%;top:${p.y/6.68}%" data-go="map/${p.id}" title="${p.name} · ${p.type}" aria-label="${p.name}"><i class="pin-glyph">${ico(typeIcons[p.type],18)}</i><span>${p.name}</span></a>`).join('')}
      </div>
      <div class="chart-fade"></div>${corners}
      ${button('sites',ico('list',16)+'<span>地标目录</span> <small>'+places.length+'</small>','aria-label="地标目录"','map-index map-stamp')}
      ${iconBtn('random','dice','随机一站','','shuffle map-stamp',21)}
      <div class="windrose" aria-hidden="true"><span>N</span>${rose()}</div>
      <div class="zoom-controls map-stamp">${iconBtn('in','plus','放大地图')}${iconBtn('out','minus','缩小地图')}${iconBtn('reset','reset','回到全图')}</div>
      <div id="route-note" hidden>${button('routes-help','<span class="route-brief">航线表</span><span class="route-full"><i></i>船 <i></i>飞艇 <i></i>地铁</span>'+ico('right',13),'aria-label="查看交通路线表"','')}</div>
    </div>
    <div class="layers"><div class="filters" role="group" aria-label="地图图层">${['全部','主城','野外','副本','战火','港口'].map(s=>button('layer',s==='全部'?s:`${ico(typeIcons[s],16)}${s}`,`data-kind="${s}"`,'filter')).join('')}</div>
      ${button('routes',ico('route')+'<span>航线</span>','title="显示或隐藏交通线"','filter route-toggle')}
    </div>
  </div><section class="inspector framed" id="inspector" aria-label="地标明信片"></section></section>`;
  const chart=$('#chart');attachPan(chart);atlas.watch=new ResizeObserver(layoutChart);atlas.watch.observe(chart);window.addEventListener('resize', layoutChart);requestAnimationFrame(layoutChart);setInterval(layoutChart, 500);
}
function layoutChart(){
  const box=$('#chart');if(!box)return;
  let w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;
  // Lock the surface to the atlas image's 3:2 aspect (2048x1365) so the
  // map is never squashed; letterbox inside the chart instead.
  const AR=2048/1365;
  if(w/h>AR) w=Math.round(h*AR); else h=Math.round(w/AR);
  const last=atlas.baseW||w;
  atlas.baseW=w;atlas.baseH=h;
  box.classList.toggle('short',atlas.baseH<660);
  box.classList.toggle('icon-only',atlas.baseH<555);
  atlas.x*=atlas.baseW/last;atlas.y*=atlas.baseW/last;
  positionChart();placeLabels();
}
function positionChart(){
  const box=$('#chart'),s=$('#surface');if(!s||!box)return;
  const width=atlas.baseW*atlas.zoom,height=atlas.baseH*atlas.zoom;
  const mx=Math.max(0,(width-box.clientWidth)/2),my=Math.max(0,(height-box.clientHeight)/2);
  atlas.x=limit(atlas.x,-mx,mx);atlas.y=limit(atlas.y,-my,my);
  s.style.width=`${width}px`;s.style.height=`${height}px`;
  s.style.transform=`translate3d(${(box.clientWidth-width)/2+atlas.x}px,${(box.clientHeight-height)/2+atlas.y}px,0)`;
  box.classList.toggle('can-pan',atlas.zoom>1.01);
  $('#chart [data-act=out]').disabled=atlas.zoom<=1;
  $('#chart [data-act=in]').disabled=atlas.zoom>=4;
}
function placeLabels(){
  const s=$('#surface');if(!s)return;
  const w=atlas.baseW*atlas.zoom,h=atlas.baseH*atlas.zoom;
  const compact=w<660,tiny=w<510;
  const priority=p=>p.id===atlas.site?0:p.rank===1&&p.type==='主城'?1:p.rank+1;
  const ps=atlasList().sort((a,b)=>priority(a)-priority(b));
  // Controls sit on the frame, not on the moving map. Measure both in map coordinates.
  const origin=s.getBoundingClientRect();
  const bounds=el=>{const b=el.getBoundingClientRect();return [b.left-origin.left,b.top-origin.top,b.right-origin.left,b.bottom-origin.top];};
  const frame=bounds($('#chart'));
  const fixed=$$('.map-index,.shuffle,.zoom-controls,.chart-title,.continent,.windrose,#route-note:not([hidden])').map(bounds);
  const overlaps=(r,q,gap=3)=>r[0]<q[2]+gap&&r[2]+gap>q[0]&&r[1]<q[3]+gap&&r[3]+gap>q[1];
  const visible=b=>b[0]>frame[0]+4&&b[2]<frame[2]-4&&b[1]>frame[1]+4&&b[3]<frame[3]-4;
  for(const p of places){
    const a=$('#pin-'+p.id);a.hidden=!ps.includes(p);
    if(p.id!==atlas.site){a.classList.remove('active');a.removeAttribute('aria-current');}
  }
  const centers=[],dots=[],labels=[];
  for(const p of ps){
    const a=$('#pin-'+p.id),on=p.id===atlas.site,mainPin=on||p.rank===1||atlas.kind!=='全部'||w>1650||p.rank===2&&w>1050;
    const size=on?(tiny?25:37):mainPin?(tiny?17:compact?22:p.type==='主城'?31:p.rank===2?22:26):(tiny?6:compact?8:p.rank===2?13:8);
    const x=p.x*w/1002,y=p.y*h/668,margin=size/2;
    const overlap=centers.some(c=>Math.hypot(x-c[0],y-c[1])<margin+c[2]+(tiny?3:1));
    const box=[x-margin,y-margin,x+margin,y+margin];
    if(!on&&(overlap||fixed.some(q=>overlaps(box,q,0)))){a.hidden=true;continue;}
    a.classList.toggle('dot',!mainPin);
    if(on){a.classList.add('active');a.setAttribute('aria-current','location');}
    a.classList.toggle('saved',mem.pins.includes(p.id));a.style.setProperty('--pin',size+'px');
    a.dataset.side=p.align;a.classList.remove('named');
    a.tabIndex=mainPin?0:-1;
    if(mainPin)centers.push([x,y,margin,p,a,on,box]);else dots.push([a,box]);
  }
  for(const [x,y,r,p,a,on] of centers){
    if(a.hidden)continue;
    const font=on?(tiny?13:18):tiny?11:compact?12:p.type==='主城'?16:p.rank===2?12:14;
    a.style.setProperty('--label',font+'px');
    const L=font*p.name.length*1.015+2,H=font*1.25+1,D=r+(on?(tiny?6:9):5);
    const options={L:[x-L-D,y-H/2],R:[x+D,y-H/2],T:[x-L/2,y-H-D],B:[x-L/2,y+D]};
    const candidates=unique([p.align,'R','L','B','T']).map(side=>{
      const [l,t]=options[side];return {side,rect:[l,t,l+L,t+H]};
    }).filter(({rect})=>visible(rect)&&!fixed.some(q=>overlaps(rect,q))&&!labels.some(q=>overlaps(rect,q)));
    const covers=(rect,c)=>c[4]!==a&&!c[4].hidden&&overlaps(rect,c[6]);
    // Give the chosen place priority over nearby pins only if all clear sides are taken.
    const pick=candidates.find(({rect})=>!centers.some(c=>covers(rect,c)))||(on&&candidates[0]);
    if(!pick)continue;
    if(on)for(const c of centers)if(covers(pick.rect,c))c[4].hidden=true;
    a.dataset.side=pick.side;a.classList.add('named');labels.push(pick.rect);
  }
  for(const [a,box] of dots)if(labels.some(q=>overlaps(box,q,1)))a.hidden=true;
}
function zoomTo(value,x=0,y=0){
  const scale=limit(value,1,4),ratio=scale/atlas.zoom;
  atlas.x=x+(atlas.x-x)*ratio;atlas.y=y+(atlas.y-y)*ratio;atlas.zoom=scale;positionChart();placeLabels();
}
function focusSite(p){
  if(atlas.zoom<=1)return;
  atlas.x=(.5-p.x/1002)*atlas.baseW*atlas.zoom;atlas.y=(.5-p.y/668)*atlas.baseH*atlas.zoom;positionChart();placeLabels();
}
function attachPan(chart){
  let origin=null,dragged=false;const touches=new Map();
  function point(e){const rect=chart.getBoundingClientRect();return [e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2];}
  function gesture(){
    const [a,b]=[...touches.values()];if(!a)return null;
    const [x,y]=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a;
    return {x,y,d:b?Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])):0,tx:atlas.x,ty:atlas.y,z:atlas.zoom};
  }
  chart.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target.closest('button'))return;
    if(!touches.size)dragged=false;
    touches.set(e.pointerId,point(e));origin=gesture();
  });
  chart.addEventListener('pointermove',e=>{
    if(!touches.has(e.pointerId)||!origin)return;
    touches.set(e.pointerId,point(e));const now=gesture();const dx=now.x-origin.x,dy=now.y-origin.y;
    if(!dragged&&Math.hypot(dx,dy)<5&&!now.d)return;
    dragged=true;chart.setPointerCapture(e.pointerId);
    const scale=origin.d?limit(origin.z*now.d/origin.d,1,4):origin.z;
    atlas.x=now.x+(origin.tx-origin.x)*scale/origin.z;atlas.y=now.y+(origin.ty-origin.y)*scale/origin.z;
    atlas.zoom=scale;positionChart();if(now.d)placeLabels();
  });
  function release(e){
    // Touch capture transfers from the pin to the chart during a drag.
    if(e.type==='lostpointercapture'&&e.target!==chart)return;
    if(!touches.delete(e.pointerId))return;
    origin=gesture();if(dragged&&!touches.size)placeLabels();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])chart.addEventListener(type,release);
  chart.addEventListener('pointerleave',e=>{if(!chart.hasPointerCapture(e.pointerId)&&e.pointerType==='mouse')release(e);});
  chart.addEventListener('click',e=>{if(dragged&&e.detail&&!e.target.closest('button')){e.preventDefault();e.stopPropagation();}dragged=false;},true);
  chart.addEventListener('dblclick',e=>{if(!e.target.closest('button,a'))zoomTo(atlas.zoom>=3.8?1:atlas.zoom*1.6,...point(e));});
  chart.addEventListener('wheel',e=>{if(e.metaKey)return;e.preventDefault();zoomTo(atlas.zoom*Math.exp(-limit(e.deltaY,-150,150)*.0029),...point(e));},{passive:false});
}
function atlasKey(e){
  const move={ArrowUp:[0,65],ArrowDown:[0,-65],ArrowLeft:[65,0],ArrowRight:[-65,0]}[e.key];
  if(move&&atlas.zoom>1){e.preventDefault();atlas.x+=move[0];atlas.y+=move[1];positionChart();placeLabels();}
  if('+-=0'.split('').includes(e.key)){e.preventDefault();zoomTo(e.key==='0'?1:atlas.zoom*(e.key==='-'?.75:1.34));}
}
actions.in=()=>zoomTo(atlas.zoom*1.4);actions.out=()=>zoomTo(atlas.zoom/1.4);actions.reset=()=>zoomTo(1);
actions.random=()=>navigate('map/'+random(availableSites()).id);
actions.layer=b=>{
  atlas.kind=b.dataset.kind===atlas.kind?'全部':b.dataset.kind;zoomTo(1);
  if(!atlasList().some(p=>p.id===atlas.site))navigate('map/'+atlasList()[0].id);else updateLayers();
};
function updateLayers(){
  $$('[data-kind]',$('.filters')).forEach(x=>x.setAttribute('aria-pressed',String(atlas.kind===x.dataset.kind)));
  $('#surface').classList.toggle('show-routes',atlas.routes);$('#route-note').hidden=!atlas.routes;
  $('[data-act="routes"]').setAttribute('aria-pressed',String(atlas.routes));placeLabels();
}
actions.routes=()=>{atlas.routes=!atlas.routes;updateLayers();};
actions['routes-help']=()=>showModal('routes','穿越无尽之海',`<p class="muted">旧世船、飞艇与矿道地铁的主要往返线。图上只标方向，停靠点以文字为准。</p>${voyages.map(([a,b,t,n])=>`<div class="route-row"><b>${t}</b>${go('map/'+a,n.split(' → ')[0],'plain')}${ico('route')}${go('map/'+b,n.split(' → ')[1],'plain')}</div>`).join('')}${citation([48])}`);
actions.sites=()=>{
  showModal('sites','地标目录',`<div class="find">${ico('search')}<input type="search" id="site-search" aria-label="查找地点" placeholder="找一个地方，或输入联盟、部落、港口…" autofocus></div><div id="site-list"></div>`);
  const field=$('#site-search');field.focus();function list(){
    const q=field.value.toLowerCase().trim();const hits=places.filter(p=>[p.area,p.en,p.name,p.type,p.side,continent(p)].join(' ').toLowerCase().includes(q));
    $('#site-list').innerHTML=['卡利姆多','东部王国'].map(h=>{
      const rows=hits.filter(p=>continent(p)===h);return rows.length?titleLine(h,rows.length+' 处')+`<div class="site-grid">${rows.map(p=>go('map/'+p.id,`${ico(typeIcons[p.type],16)}${p.name}${mem.pins.includes(p.id)?ico('tag',13,true):''}`,'site-hit')).join('')}</div>`:'';
    }).join('')||'<p class="empty">没有匹配的地标。试试用全书搜索找任务和副本。</p>';
  }
  field.addEventListener('input',list);list();
};
function inspector(p){
  const ps=atlasList(),index=ps.indexOf(p),step=d=>'map/'+ps[(ps.length+index+d)%ps.length].id;
  const around=instances.filter(d=>d.place===p.id),q=lookup(quests,siteQuest[p.id])||quests.find(q=>q.steps.some(c=>c.place===p.id)),t=lookup(tales,siteTale[p.id]);
  const chapter=siteAct[p.id];const pinned=mem.pins.includes(p.id);
  const related=[q?link('quest/'+q.id,q.name,'book'):'',chapter?link('act/'+chapter,'第'+['','一','二','三','四','五'][chapter]+'幕 · '+acts[chapter-1].tier,'swords'):'',t?link('tale/'+t.id,t.name,'fire'):'',...around.map(d=>link('instance/'+d.id,d.name,'dungeon'))].filter(Boolean);
  const holder=$('#inspector');holder.innerHTML=`<div class="postcard"><div class="scene">
    ${button('enlarge',art(p.art,p.name+' · 旅途手绘')+ico('zoom',17),`aria-label="放大${p.name}画片" data-art="${p.art}" data-caption="${p.name}"`,'enlarge')}
    <span class="badge ${p.side==='联盟'?'alliance':p.side==='部落'?'horde':''}">${ico(typeIcons[p.type],17)}${p.side} · ${p.type}</span>
    ${button('bookmark',ico('tag',19,pinned),`title="收藏地标" aria-label="收藏${p.name}" aria-pressed="${pinned}"`,'ribbon')}
  </div><article class="letterpress">
    <div class="place-title"><h1 id="site-name" class="${p.name.length>6?'long':''}">${p.name}</h1>${iconBtn('scene','music','收听此地原声',`data-scene="${p.sound}"`,'scene-play',18)}</div>
    <div class="site-en latin">${p.en}</div>
    <div class="geo">${ico('pin',14)}${continent(p)}<i> / </i>${p.area}</div>
    <blockquote>${p.memory}</blockquote>
    <p>${p.story}</p>
    <h3>${ico('quill',17)}当年在这里</h3><p>${p.hook}</p>
    ${related.length?`<div class="site-links">${related.join('')}</div>`:''}
    ${mem.notes[p.id]?`<p class="own-words">${esc(mem.notes[p.id])}</p>`:''}
    ${citation(p.refs)}
  </article></div><div class="turn-site">${go(step(-1),ico('left',19),'iconbtn','aria-label="上一处"')}
    <span class="serial">${fmt(index+1)} <small>/ ${fmt(ps.length)}</small></span>
    ${button('write',ico('quill',16)+(mem.notes[p.id]?'编辑手记':'写下回忆'),'','write-link')}${go(step(1),ico('right',19),'iconbtn','aria-label="下一处"')}</div>`;
}
actions.enlarge=b=>showModal('art',b.dataset.caption,art(b.dataset.art,b.dataset.caption),'lightbox');
actions.bookmark=()=>{
  const p=place(atlas.site),on=mem.pins.includes(p.id);
  mem.pins=on?mem.pins.filter(k=>k!==p.id):mem.pins.concat(p.id);
  const b=$('[data-act=bookmark]');b.setAttribute('aria-pressed',String(!on));b.innerHTML=ico('tag',19,!on);placeLabels();
  save(on?'已移出地标收藏':p.name+' · 已夹进我的足迹');
};
actions.write=()=>{
  const p=place(atlas.site);
  showModal('note',p.name+' · 我的手记',`<label class="form-row">留给那年在这里的自己<textarea autocomplete="off" id="memo" maxlength="1200" rows="7" placeholder="还记得在这里遇见的那个人吗？" autofocus>${esc(mem.notes[p.id])}</textarea></label><div class="actions">${button('save-note',ico('quill')+'收进足迹','','btn gold')}${button('close','先不写了')}</div>`);
};
actions['save-note']=()=>{
  const key=atlas.site,text=$('#memo').value.trim();
  if(text)mem.notes[key]=text;else delete mem.notes[key];
  closeModal();inspector(place(key));save(text?'这段回忆留在了本页和「我的足迹」里。':'已清空该地手记');
};
renderers.map=()=>{
  const p=place(id)||place(atlas.site)||places[0];atlas.site=p.id;
  if(!atlasList().includes(p))atlas.kind='全部';
  if(!$('#chart'))mapShell();inspector(p);layoutChart();updateLayers();focusSite(p);if(player.booted)followScene(p.sound);
};
