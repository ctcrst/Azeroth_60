const moods=['未标记','打过','围观过','听说过','留下阴影'];
let brush=1,tableView='all';
function tagPicker(key){return `<div class="tag-picker"><small>我的亲历 <span>· 再点取消</span></small><div>${moods.slice(1).map((txt,i)=>`<button type="button" data-tag="${key}" data-value="${i+1}" aria-pressed="${mem.marks[key]===i+1}"><i></i>${txt}</button>`).join('')}</div></div>`;}
function markKey(key){return key[0]==='s'?cloth(key.slice(2))?.name:ins(key.slice(2))?.name;}
function toggleMark(key,value){
  if(!markKey(key)||!Number.isInteger(value)||value<0||value>4)return;
  if(!value||mem.marks[key]===value)delete mem.marks[key];else mem.marks[key]=value;
  const n=mem.marks[key]||0;
  $$('[data-tag]').filter(b=>b.dataset.tag===key).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.value===n)));
  $$('[data-mark]').filter(b=>b.dataset.mark===key).forEach(b=>{b.dataset.mood=String(n);if(b.dataset.act==='paint')b.setAttribute('aria-label',b.dataset.caption+' · '+moods[n]);});
  if(view==='journal')refreshRoll();
  save(view==='journal'?'':markKey(key)+' · '+(n?moods[n]:'已清除标记'));
}
function tile(key,label,caption=label){return button('paint',esc(label),`data-mark="${key}" data-mood="${mem.marks[key]||0}" data-caption="${esc(caption)}" aria-label="${esc(caption)} · ${moods[mem.marks[key]||0]}" title="${esc(caption)} · ${moods[mem.marks[key]||0]}"`,'swatch');}
function markCount(){return `${Object.keys(mem.marks).length} / ${sets.length+instances.length} 处已标记`;}
function refreshRoll(){
  $('#count-all').textContent=markCount();const all=Object.values(mem.marks);
  $$('[data-act=brush]').forEach(b=>{$('small',b).textContent=all.filter(v=>v===+b.dataset.n).length;b.setAttribute('aria-pressed',String(+b.dataset.n===brush));});
  $$('.swatch').forEach(b=>{b.title=b.dataset.caption+' · '+moods[+b.dataset.mood];});
  $('#marked-list').innerHTML=Object.entries(mem.marks).filter(([,n])=>tableView==='all'||n===Number(tableView)).map(([k,n])=>{
    const obj=k[0]==='s'?cloth(k.slice(2)):ins(k.slice(2));if(!obj)return '';
    return go((k[0]==='s'?'set/':'instance/')+obj.id,`<small data-mood="${n}">${moods[n]}</small>${obj.tier?occupation(obj.cls).name+' · '+obj.tier+' ':''}${obj.name}${ico('right',13)}`,'marked-item');
  }).join('')||'<p class="muted">这一页还没有留下颜色。</p>';
}
actions.brush=b=>{brush=+b.dataset.n;refreshRoll();};
actions.paint=b=>toggleMark(b.dataset.mark,brush);
function palettePanel(){
  const tiers=['T0','T0.5','T1','T2','T2.5','T3','ZG','AQ20','联盟','部落'];
  return `<section class="palette-panel"><div class="heading"><h2>亲历涂色盘</h2><b></b><span id="count-all">${markCount()}</span></div>
    <p class="muted">选一种颜色，再点下面的副本或套装。再涂同一种颜色就能擦去。最右两列是两方的 R12–13 军装。</p>
    <div class="brushes">${moods.slice(1).map((x,i)=>button('brush',`<i></i>${x}<small></small>`,`data-value="${i+1}" data-n="${i+1}" aria-pressed="${brush===i+1}"`,'brush')).join('')}</div>
    <h3>地下城</h3><div class="paint-dungeons">${instances.filter(d=>d.group<=10).map(d=>tile('d:'+d.id,d.name)).join('')}</div>
    <h3>团队副本</h3><div class="paint-dungeons raids">${instances.filter(d=>d.group>10).map(d=>tile('d:'+d.id,d.name)).join('')}</div>
    <h3>套装陈列 <small>· 点职业名回到五代对比</small></h3>
    <div class="paint-scroll"><div class="paint-grid"><span></span>${tiers.map(t=>`<span>${t}</span>`).join('')}
    ${classes.map(c=>go('gear/'+c.id,c.name,'plain',`style="color:${c.color}"`)+tiers.map(t=>{
      const s=sets.find(x=>x.cls===c.id&&(x.tier===t||x.side===t));return s?tile('s:'+s.id,s.name,c.name+' '+t+' '+s.name):'<span aria-label="该阵营没有该职业">—</span>';
    }).join('')).join('')}</div></div>
    <div class="heading"><h2>当年走到哪儿</h2><b></b><select id="mood-filter" aria-label="筛选亲历记录">${['全部颜色',...moods.slice(1)].map((v,i)=>`<option value="${i||'all'}" ${tableView===String(i)?'selected':''}>${v}</option>`).join('')}</select></div>
    <div id="marked-list"></div></section>`;
}
function memoryField(key,label,hint,n,rows=0){
  return `<label class="form-row"><span>${label}</span>${rows?`<textarea id="${key}" maxlength="${n}" placeholder="${hint}" rows="${rows}">${esc(mem[key])}</textarea>`:`<input id="${key}" placeholder="${hint}" maxlength="${n}" autocomplete="off" value="${esc(mem[key])}">`}</label>`;
}
function photoSection(){return `<div class="photo-inner">${mem.photo?`<img src="${mem.photo}" alt="我珍藏的旧照片">`:art('inn','炉边，留给一张旧合影')}<div class="photo-actions">${button('pick-photo',ico('photo',16)+(mem.photo?'换一张':'放一张合影'),'','btn')}${mem.photo?button('remove-photo','移除','','btn'):''}</div></div>`;}
function journal(){
  const placesSaved=unique([...mem.pins,...Object.keys(mem.notes)]).filter(k=>place(k));
  const stories=quests.filter(q=>q.id in mem.chapters);
  sheet(`<div class="journal-head">${head('My days in Azeroth','我的足迹')}<div class="actions">${button('download',ico('download',16)+'导出足迹')}${button('restore',ico('upload',16)+'导入足迹')}${button('pack',ico('book',17)+'另存纪念版','','btn gold')}</div></div>
  <div class="entry-spread framed"><div class="personal"><div class="line-between"><h2>那年，我在这里。</h2><small id="storage" role="status">${storageStatus()}</small></div>
    <div class="nameplate">${memoryField('realm','服务器','我第一次上线的地方',60)}${memoryField('hero','角色名','当时大家叫我…',40)}${memoryField('guild','公会','名字上面的那行字',70)}</div>
    ${memoryField('roll','公会点名册 · 那几个忘不掉的 ID','那个每次都最后下线的团长，那个给我做第一只包的人……',3000,3)}
    ${memoryField('letter','给当年的自己写封信','那一年，我把炉石绑在了……',5000,4)}</div>
    <aside id="snapshot">${photoSection()}</aside></div>
    <p class="editorial-note">手记只写入当前浏览器，不会上传。换设备、换路径、清理浏览器前请先导出。足迹文件包含照片与手记，不含音乐；另存纪念版会把本次导入的原声也装进一份 HTML。</p>
    ${palettePanel()}
    ${titleLine('夹在地图里的明信片',placesSaved.length+' 处')}
    <div class="saved-grid">${placesSaved.map(k=>go('map/'+k,`${art(place(k).art,'')}<div><h3>${place(k).name}</h3><p>${esc(mem.notes[k]||place(k).memory)}</p></div>`,'saved-place')).join('')||link('map','回到地图，点画片上的书签收藏一处地方','tag')}</div>
    ${titleLine('手札书签',mem.complete.length+' / '+quests.length+' 篇读完')}
    <div class="chapter-links">${stories.map(q=>link('quest/'+q.id,q.name+' · '+(mem.complete.includes(q.id)?'已读完':fmt(mem.chapters[q.id]+1)+' / '+fmt(q.steps.length)),'scroll')).join('')||link('quest','从第一条任务开始','book')}</div>
    <div class="chapter-foot"><small>这份日记属于你。带有照片、ID 或原声的副本，请自己留存。</small>${button('about','编者记与授权','','plain')}</div>`,'journal');
  for(const key of ['hero','guild','realm','roll','letter'])$('#'+key).addEventListener('input',e=>{mem[key]=e.target.value;save();});
  $('#mood-filter').addEventListener('change',e=>{tableView=e.target.value;refreshRoll();});refreshRoll();
}
renderers.journal=journal;
actions['pick-photo']=()=>$('#photo').click();
let photoVersion=0;
actions['remove-photo']=()=>{photoVersion++;mem.photo='';save();$('#snapshot').innerHTML=photoSection();};
$('#photo').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const version=++photoVersion;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>25*1024*1024){toast('请选择 25 MB 以内的 JPG、PNG 或 WebP 照片。');return;}
  const url=URL.createObjectURL(file);
  try{
    const im=new Image();im.src=url;await im.decode();
    if(version!==photoVersion)return;
    let scale=Math.min(1,1440/im.width,1440/im.height);
    const canvas=document.createElement('canvas');let photo='';
    do{
      canvas.width=Math.max(1,Math.round(im.width*scale));canvas.height=Math.max(1,Math.round(im.height*scale));
      canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);
      photo=canvas.toDataURL('image/jpeg',.84);scale*=.72;
    }while(photo.length>1500000&&scale>.03);
    if(photo.length>1600000||photo.length<40)throw Error('无效照片');
    mem.photo=photo;save('已将合影缩印到这一页。');if($('#snapshot'))$('#snapshot').innerHTML=photoSection();
  }catch{if(version===photoVersion)toast('没能读出这张图，请换一张 JPG、PNG 或 WebP。');}finally{URL.revokeObjectURL(url);}
});
actions.download=()=>download(new Blob([JSON.stringify(mem,null,2)],{type:'application/json'}),'艾泽拉斯·我的足迹.json');
actions.restore=()=>$('#import').click();
let incoming=null,importVersion=0;
$('#import').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;incoming=null;
  const version=++importVersion;
  try{
    if(file.size>5*1024*1024)throw Error('备份过大');
    const raw=JSON.parse(await file.text());
    if(!raw||['marks','notes','chapters'].some(k=>!raw[k]||typeof raw[k]!=='object'||Array.isArray(raw[k]))||
      !Array.isArray(raw.pins)||!Array.isArray(raw.complete)||['hero','realm','guild','letter','roll','photo'].some(k=>typeof raw[k]!=='string'))throw Error('结构不符');
    const candidate=cleanMemory(raw,book);
    if(raw.photo){
      if(!candidate.photo)throw Error('照片格式不符');
      const photo=new Image();photo.src=candidate.photo;await photo.decode();
    }
    if(version!==importVersion)return;
    incoming=candidate;incoming.copy=mem.copy;
    showModal('restore','导入足迹',`<p class="prose">${esc(incoming.hero||'未署名的旅人')} · ${Object.keys(incoming.marks).length} 个标记 · ${Object.keys(incoming.notes).length} 条地标手记</p><p class="muted">会替换本机的角色、照片、进度、音量设置与手记，不会替换已导入的音频。建议先导出当前足迹。</p><div class="actions section-gap">${button('download','备份当前足迹')}${button('close','取消')}${button('confirm-import','确认替换','','btn gold')}</div>`);
  }catch{if(version===importVersion)toast('不是有效的足迹备份。请选本页导出的 JSON 文件。');}
});
actions['confirm-import']=()=>{
  if(!incoming)return;
  photoVersion++;mem=incoming;incoming=null;player.audio.volume=mem.volume;
  closeModal();renderPage();save('已导入足迹。');
};
