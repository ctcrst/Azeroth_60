// A single local transport shared by the footer, map, radio and listening quiz.
// No built-in source. The file itself, not an approximation, is what gets played.
const player={audio:$('#audio'),rows:[],index:-1,url:'',scene:'opening',quiz:null,offset:0,notice:'',packing:false,booted:false};
const sceneName=id=>RecordShelf.scenes.find(s=>s[0]===id)?.[1]||'未归档';
const coverFor=key=>places.find(p=>p.sound===key)?.art||({mc:'mc',bwl:'bwl',plague:'plague',arathi:'westfall'})[key]||'inn';
const currentTrack=()=>player.rows[player.index];
const knownScenes=()=>unique(player.rows.map(r=>r.scene).filter(s=>s!=='other'));
const ONE_MB=1024*1024, BLOCK=24;
const clock=t=>Number.isFinite(t)?fmt(Math.floor(t/60))+':'+fmt(Math.floor(t%60)):'--:--';
const sizeLabel=n=>n>=ONE_MB?(n/ONE_MB).toFixed(1)+' MB':Math.ceil(n/1024)+' KB';
const rowSize=row=>row.blob?.size||0;
const totalSize=()=>player.rows.reduce((n,row)=>n+rowSize(row),0);
const arm=()=>`<span class="record-disc" aria-hidden="true"><i></i></span>`;
const transport=()=>`<div class="transport">${iconBtn('prev-track','prev','上一首')}${iconBtn('toggle','play','播放','','play-button',21)}${iconBtn('next-track','next','下一首')}</div>`;
const seekLine=()=>`<div class="timeline"><time data-time>00:00</time><div class="scale"><input type="range" min="0" max="1000" value="0" aria-label="播放进度" data-seek></div><time data-end>--:--</time></div>`;
const amp=()=>`<div class="amplifier">${iconBtn('mute','volume','静音')}<input type="range" min="0" max="100" value="70" aria-label="音量" data-volume></div>`;
function sayRadio(msg){
  player.notice=msg;
  if($('#radio-status'))$('#radio-status').textContent=msg;else if(msg)toast(msg);
}
function trackButton(b,name,title){
  if(b.title===title)return;
  b.innerHTML=ico(name,b.classList.contains('play-button')?21:19);b.title=title;b.setAttribute('aria-label',title);
}
function seekState(){
  const a=player.audio,d=a.duration,can=Number.isFinite(d)&&d>0 && !player.quiz;
  const progress=can?Math.round(a.currentTime/d*1000):0;
  $$('[data-time]').forEach(t=>t.textContent=can?clock(a.currentTime):'00:00');
  $$('[data-end]').forEach(t=>t.textContent=can?clock(d):'--:--');
  $$('[data-seek]').forEach(input=>{
    input.disabled=!can;input.value=progress;input.style.setProperty('--level',progress/10+'%');
    input.setAttribute('aria-valuetext',can?clock(a.currentTime)+' / '+clock(d):'未播放');
  });
}
function updateDeck(){
  const row=currentTrack(),a=player.audio,mute=mem.volume===0||a.muted,hidden=!!player.quiz;
  const label=hidden?'听前奏 · 猜地图':row?sceneName(row.scene):'怀旧电台';
  const sub=hidden?'第 '+fmt(player.quiz.round)+' 题':row?row.name:sceneName(player.scene)+' · 等待导入游戏原声';
  const cover=$('.radio-cover .art');
  if(cover){
    const artKey=coverFor(row?.scene||player.scene);
    if(cover.dataset.cover!==artKey){cover.src=pictures[artKey];cover.dataset.cover=artKey;}
  }
  $$('[data-station]').forEach(n=>n.textContent=label);
  $$('[data-track-name]').forEach(n=>{n.textContent=sub;n.title=sub;});
  $$('[data-act=toggle]').forEach(b=>{
    const paused=a.paused||a.ended;
    trackButton(b,paused?'play':'pause',!row?'打开电台，导入游戏原声':paused?'播放':'暂停');b.disabled=hidden;
  });
  $$('[data-act=prev-track],[data-act=next-track]').forEach(b=>b.disabled=hidden||player.rows.length<2);
  $$('[data-volume]').forEach(input=>{
    const v=Math.round(mem.volume*100);input.value=v;input.style.setProperty('--level',v+'%');
  });
  $$('[data-act=mute]').forEach(b=>trackButton(b,mute?'mute':'volume',mute?'恢复声音':'静音'));
  $$('.track-row').forEach(el=>{
    const on=+el.dataset.row===player.index;
    el.classList.toggle('current',on);const btn=$('[data-act=track]',el);
    trackButton(btn,on&&!a.paused?'pause':'play',on&&!a.paused?'暂停此曲':'播放此曲');
  });
  const names=$('#shelf-label');if(names)names.textContent=player.rows.length?`曲目单 · ${player.rows.length}`:'导入原声';
  const shortcut=$('.deck-tool');
  if(shortcut)shortcut.classList.toggle('has-rows',!!row);
  document.body.classList.toggle('playing',!a.paused);seekState();
}
function unload(){
  const a=player.audio;a.pause();a.removeAttribute('src');a.load();
  if(player.url.startsWith('blob:'))URL.revokeObjectURL(player.url);
  player.url='';player.index=-1;
}
function ensureBlob(row){
  if(row.blob||!row.url||row.loading)return;
  row.loading=true;
  fetch(row.url).then(r=>{if(!r.ok)throw Error('audio fetch failed');return r.blob();})
    .then(blob=>{row.blob=blob;row.loading=false;updateDeck();})
    .catch(()=>{row.loading=false;});
}
function playbackError(){
  if(!player.url)return;
  if(player.quiz){endQuiz();radioPanel();}
  sayRadio('浏览器未能解码这份录音。请检查文件，或选择本机可播放的音频格式。');
}
function cue(index,play=false,restart=false){
  const row=player.rows[index],a=player.audio;if(!row)return;
  // Start the file immediately; fetching a Blob must not lose the user gesture.
  ensureBlob(row);
  if(index!==player.index||!player.url||a.error){
    unload();player.index=index;
    player.url=row.blob?URL.createObjectURL(row.blob):row.url||'';
    a.src=player.url;
  }else if(restart||a.ended)a.currentTime=0;
  if(play){
    const loaded=player.url;
    a.play().catch(err=>{
      if(loaded!==player.url||err.name==='AbortError'||a.error)return;
      if(err.name==='NotAllowedError')sayRadio('浏览器需要一次点击。按播放键即可收听。');else playbackError();
    });
  }
  updateDeck();
}
function followScene(scene,force=false){
  player.scene=scene;
  if(player.quiz||(!force&&!mem.follow))return;
  if(!force&&currentTrack()?.scene===scene)return;
  const next=player.rows.findIndex(t=>t.scene===scene);
  if(next>=0)cue(next,true,true);
}
actions.scene=b=>{
  const scene=b.dataset.scene;player.scene=scene;
  const n=player.rows.findIndex(t=>t.scene===scene);
  if(n<0){player.notice='还没有「'+sceneName(scene)+'」的录音。导入后可在曲目旁指定地点。';radioPanel();return;}
  cue(n,true,true);toast('正在收听 · '+sceneName(scene));
};
actions.toggle=()=>{
  if(!player.rows.length){if(modal==='radio')$('#files').click();else radioPanel();return;}
  if(!player.audio.paused)player.audio.pause();else cue(Math.max(0,player.index),true);
};
actions.mute=()=>{
  const a=player.audio;
  if(!mem.volume){mem.volume=.7;a.volume=mem.volume;a.muted=false;save();}else a.muted=!a.muted;
  updateDeck();
};
function stepTrack(delta){
  const count=player.rows.length;if(!count)return;
  const target=(player.index+delta+count)%count;
  cue(target,true,true);
  if(modal==='radio' && !player.quiz && Math.floor(target/BLOCK)!==Math.floor(player.offset/BLOCK)){
    player.offset=target-target%BLOCK;drawRows();
  }
}
actions['next-track']=()=>stepTrack(1);actions['prev-track']=()=>stepTrack(-1);
actions.track=b=>{const n=+b.dataset.n;if(n===player.index)actions.toggle();else cue(n,true);};
actions.drop=b=>{
  const n=+b.dataset.n,active=n===player.index;
  if(active)unload();else if(n<player.index)player.index--;
  player.rows.splice(n,1);
  if(active&&player.rows.length)cue(Math.min(n,player.rows.length-1));
  player.offset=Math.max(0,Math.min(player.offset,Math.floor((player.rows.length-1)/BLOCK)*BLOCK));
  radioPanel();sayRadio('已从本次曲目单移除，硬盘上的文件不变。');
};
actions.files=()=>$('#files').click();actions.folder=()=>$('#folder').click();
// Only compare likely duplicates; two tracks can share a name, scene and size.
// The scene is editable, and is deliberately not part of a track's identity.
async function sameRecording(a,b){
  if(a.size!==b.size)return false;
  for(let start=0;start<a.size;start+=ONE_MB){
    const [x,y]=await Promise.all([a,b].map(async blob=>new Uint8Array(await blob.slice(start,start+ONE_MB).arrayBuffer())));
    if(x.length!==y.length)return false;
    for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;
  }
  return true;
}
let imports=Promise.resolve();
function addFiles(list){
  if(player.packing)return;
  const files=Array.from(list);
  imports=imports.then(()=>importTracks(files)).catch(()=>sayRadio('无法读取录音，本次未加入曲目。'));
}
async function importTracks(files){
  const limitRows=1500,before=player.rows.slice(),rows=before.slice(),first=before.length;
  let skipped=0;
  filesLoop:for(const f of files){
    const type=RecordShelf.kind(f.name);
    if(!type||!f.size||rows.length>=limitRows){skipped++;continue;}
    const blob=f.slice(0,f.size,type);
    for(const r of rows){
      if(r.blob&&r.name===f.name&&r.blob.size===f.size&&await sameRecording(r.blob,blob)){
        skipped++;continue filesLoop;
      }
    }
    rows.push({name:f.name,scene:RecordShelf.match(f.webkitRelativePath||f.name),blob});
  }
  if(before.length!==player.rows.length||before.some((r,i)=>r!==player.rows[i]))return importTracks(files);
  endQuiz();player.rows.push(...rows.slice(first));
  if(!first&&player.rows.length){
    const found=player.rows.findIndex(r=>r.scene===player.scene);
    cue(Math.max(0,found));
  }
  player.offset=player.rows.length>first?first-first%BLOCK:player.offset;
  player.notice=`本次加入 ${player.rows.length-first} 首`+(skipped?`，跳过 ${skipped} 个重复、空白、格式不符或超过 ${limitRows} 首的文件`:'')+'。只在本机读取。';
  if(!modal||modal==='radio')radioPanel();else{updateDeck();toast(player.notice);}
}
function options(scene){return RecordShelf.scenes.map(([id,name])=>`<option value="${id}"${scene===id?' selected':''}>${name}</option>`).join('');}
function drawRows(){
  const start=player.offset,rows=player.rows,box=$('#track-list');if(!box)return;
  box.innerHTML=rows.slice(start,start+BLOCK).map((r,i)=>{
    const n=start+i;
    return `<div class="track-row" data-row="${n}">${iconBtn('track','play','播放此曲',`data-n="${n}"`)}<span title="${esc(r.name)}">${esc(r.name)}<small>${r.blob?sizeLabel(r.blob.size):'原声'}</small></span>
      <select data-assign="${n}" aria-label="第 ${n+1} 首对应的地点">${options(r.scene)}</select>${iconBtn('drop','close','从本页移除此曲',`data-n="${n}"`)}</div>`;
  }).join('');
  box.scrollTop=0;
  const pager=$('#track-pages');pager.innerHTML=rows.length<=BLOCK?'':iconBtn('track-page','left','前一页曲目',`data-by="-1" ${start===0?'disabled':''}`)+`<span>${start+1} — ${Math.min(start+BLOCK,rows.length)} / ${rows.length}</span>`+iconBtn('track-page','right','后一页曲目',`data-by="1" ${start+BLOCK>=rows.length?'disabled':''}`);
  updateDeck();refreshQuizButton();
}
actions['track-page']=b=>{player.offset+=BLOCK*+b.dataset.by;drawRows();};
function refreshQuizButton(){
  const count=knownScenes().length;
  $('#quiz-start').disabled=count<2;
  $('#quiz-tip').textContent=count<2?'归档两个不同地点后开启':`从 ${count} 处录音里听前 8 秒`;
}
function radioPanel(){
  const amount=player.rows.length;
  const locationArt=coverFor(currentTrack()?.scene||player.scene);
  showModal('radio','怀旧电台',`<div class="radio-cover">${art(locationArt,'')}<div class="on-air">${arm()}<div><small class="latin">Azeroth &nbsp; · &nbsp; 60</small><h3 data-station></h3><p data-track-name></p></div></div></div>
    <div class="mix">${transport()}${seekLine()}${amp()}</div>
    <div class="local-tools"><div class="actions">${button('files',ico('music',17)+'选择原声','','btn gold')}${'webkitdirectory' in $('#folder')?button('folder',ico('folder',17)+'选文件夹'):''}</div><label><input id="follow" type="checkbox" ${mem.follow?'checked':''}> 跟随地图切歌</label></div>
    <p class="muted small-hint">${amount?`已加入 ${amount} 首 · ${sizeLabel(totalSize())}。可在每首右边改地点，未匹配时保留当前曲。`:'从硬盘选择或拖入你有权使用的旧世原声。按中英文文件名与文件夹匹配地点，支持 MP3、M4A、FLAC、WAV、OGG 等，播放取决于浏览器。'}</p>
    <div id="radio-status" role="status">${esc(player.notice)}</div>
    <div id="track-list"></div><div id="track-pages"></div>
    <div class="radio-end"><div>${button('quiz',ico('dice',18)+'听前奏猜地图','id="quiz-start"','plain')}<small id="quiz-tip"></small></div>${button('pack',ico('download',16)+'另存纪念版')}</div>
    <p class="muted small-hint">不附带或下载原声，不上传文件。导入的音乐在关页后不保留，想留住它们，请另存私人纪念版。</p>`,'radio-modal');
  $('#follow').addEventListener('change',e=>{mem.follow=e.target.checked;save();followScene(player.scene);});
  $('#track-list').addEventListener('change',e=>{
    if(!e.target.matches('[data-assign]'))return;
    const row=player.rows[+e.target.dataset.assign];row.scene=e.target.value;refreshQuizButton();updateDeck();
    sayRadio('已把这一首标为「'+sceneName(row.scene)+'」。');
  });
  drawRows();
}
actions.radio=radioPanel;
function shuffle(list){
  const result=list.slice();
  for(let i=result.length-1;i>0;i--){const n=Math.floor(Math.random()*(i+1));[result[i],result[n]]=[result[n],result[i]];}
  return result;
}
function endQuiz(){
  if(!player.quiz)return;
  const {before,at}=player.quiz;player.quiz=null;player.audio.pause();
  if(before>=0){
    cue(before);if(Number.isFinite(at))player.audio.currentTime=at;
  }
  updateDeck();
}
function beginQuiz(){
  const scenes=knownScenes(),old=player.quiz;if(scenes.length<2)return;
  const answer=random(scenes.filter(k=>k!==old?.answer));
  const choices=shuffle([answer,...shuffle(scenes.filter(k=>k!==answer)).slice(0,3)]);
  const target=random(player.rows.map((r,n)=>r.scene===answer?n:-1).filter(n=>n>=0));
  player.quiz={before:old?.before??player.index,at:old?.at??player.audio.currentTime,
    round:(old?.round||0)+1,score:old?.score||0,answer,target,done:false};
  const q=player.quiz;
  showModal('radio','听前奏猜地图',`<div class="guess"><div class="latin">${fmt(q.round)} &nbsp; / &nbsp; Where are we?</div>${arm()}<h3>还记得这是哪里吗？</h3>
    <p class="muted">只听开头八秒 · 已答对 ${q.score} 题</p><div class="guess-grid">${choices.map(s=>button('guess',sceneName(s),`data-answer="${s}"`,'btn guess-option')).join('')}</div>
    <p id="radio-status" role="status"></p><div id="reveal" hidden></div>
    <div class="actions">${button('quiz-back','回电台')}${button('again',ico('reset',15)+'重听')}${button('quiz','下一题','id="quiz-next" hidden','btn gold')}</div></div>`);
  cue(target,true,true);
}
actions.quiz=beginQuiz;
actions.again=()=>cue(player.quiz.target,true,true);
actions['quiz-back']=()=>{endQuiz();radioPanel();};
actions.guess=b=>{
  const q=player.quiz;if(!q||q.done)return;
  player.audio.pause();q.done=true;
  const hit=q.answer===b.dataset.answer;if(hit)q.score++;
  $$('.guess-option').forEach(el=>{el.disabled=true;el.classList.toggle('right-answer',el.dataset.answer===q.answer);});
  const note=$('#reveal');note.hidden=false;
  note.textContent=(hit?'答对了！':'这一次是')+sceneName(q.answer)+' · '+player.rows[q.target].name;
  $('#quiz-next').hidden=false;$('#quiz-next').focus();
};
function initPlayer(){
  const a=player.audio;a.volume=mem.volume;
  if(Array.isArray(unpacked?.songs))for(const song of unpacked.songs){
    try{player.rows.push(RecordShelf.unpack(song));}catch{firstMessage='跳过了无法还原的音轨。其他内容照常打开。';}
  }
  unpacked=null;
  $('#deck').innerHTML=`${button('radio',arm()+'<span><b data-station>怀旧电台</b><small data-track-name></small></span>','aria-label="怀旧电台 · 打开曲目单"','deck-readout')}
    ${transport()}${seekLine()}${amp()}${button('radio',ico('radio',19)+'<span id="shelf-label">导入原声</span>','aria-label="原声曲目与导入"','btn deck-tool')}`;
  a.addEventListener('error',playbackError);
  for(const e of ['pause','play','loadedmetadata','durationchange','emptied'])a.addEventListener(e,updateDeck);
  a.addEventListener('timeupdate',()=>{if(player.quiz&&a.currentTime>=8)a.pause();seekState();});
  a.addEventListener('ended',()=>{if(player.quiz||!player.rows.length)return;if(player.rows.length>1)stepTrack(1);else updateDeck();});
  for(const id of ['files','folder'])$('#'+id).addEventListener('change',e=>{
    const files=Array.from(e.target.files);e.target.value='';if(files.length)addFiles(files);
  });
  document.addEventListener('input',e=>{
    if(e.target.matches('[data-volume]')){mem.volume=+e.target.value/100;a.muted=false;a.volume=mem.volume;save();updateDeck();}
    if(e.target.matches('[data-seek]') && Number.isFinite(a.duration)){a.currentTime=a.duration*+e.target.value/1000;seekState();}
  });
  document.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault();});
  document.addEventListener('drop',e=>{
    if(!e.dataTransfer?.files.length)return;e.preventDefault();
    if(modal&&modal!=='radio')return;
    addFiles(e.dataTransfer.files);
  });
  if(player.rows.length){
    const opening=player.rows.findIndex(t=>t.scene==='opening');
    cue(opening>=0?opening:0,true,true);
  }
}

// Capture only the inert starter template and explicit JSON; never serialize an open UI.
const maxPack=120*ONE_MB;
function packPanel(blank=false){
  const total=totalSize(),over=total>maxPack;
  showModal('pack','带回硬盘',`<div class="prose copy-box"><h3>空白离线版</h3><p>双大陆地图、所有画片和档案都装在一个 HTML 里。没有你的足迹、照片和音乐。</p>
    ${button('blank-copy',ico('download')+'下载空白版','','btn'+(blank?' gold':''))}
    <h3>我的私人纪念版</h3><p>带上 ${Object.keys(mem.marks).length} 个亲历标记、${Object.keys(mem.notes).length} 条地标手记、角色与书签${mem.photo?'、一张合影':''}。${total?`原声 ${player.rows.length} 首，共 ${sizeLabel(total)}，保持原文件音质。`:'尚未导入原声，这一份没有音乐。'}</p>
    ${total?`<label class="include"><input id="include" type="checkbox" ${over?'disabled':'checked'}> 包含当前曲目单${over?'（超过 120 MB，请先精简曲目）':''}</label>`:''}
    <p class="muted">仅供自己留存，内容未加密，请不要公开分享。以后有新记录，需再次另存才能更新文件。${total?'请留足内存，音频装入网页后大小会增加约三分之一。':''}</p>
    ${button('make-copy',ico('book')+'保存私人纪念版','','btn'+(blank?'':' gold'))}
    <p id="copy-status" role="status"></p></div>`);
  if(player.packing)$$('.copy-box button').forEach(b=>b.disabled=true);
}
actions.pack=()=>packPanel();
function storeCopy(json,name){
  if(templateParts.length!==2)throw Error('无法生成独立副本。请先导出足迹。');
  const blob=new Blob([templateParts[0],json,templateParts[1]],{type:'text/html;charset=utf-8'});
  download(blob,name);
}
actions['blank-copy']=()=>{storeCopy('','艾泽拉斯六十级全景志.html');$('#copy-status').textContent='已请求下载空白版，请查看浏览器下载记录。';};
actions['make-copy']=async b=>{
  if(player.packing)return;
  const tracks=$('#include')?.checked?player.rows.map(r=>({...r})):[];
  const span=$('#copy-status');player.packing=true;b.disabled=true;
  span.textContent='正在装订，请不要关闭此页。';
  try{
    if(tracks.length&&totalSize()>maxPack)throw Error('请精简到 120 MB 以内再封存。');
    const snapshot=cleanMemory(mem,book);snapshot.copy=Date.now().toString(36)+Math.random().toString(36).slice(2,10);
    const json=await RecordShelf.portable(tracks,snapshot,(n,all)=>{span.textContent=`正在装订原声 · ${n} / ${all}`;});
    storeCopy(json,'艾泽拉斯六十级全景志·私人纪念版.html');
    span.textContent='已请求下载，请在浏览器下载记录中查看并打开核对。';
    if(!span.isConnected)toast('私人纪念版已生成，请查看下载记录。');
  }catch(err){const msg='没有完成装订，请先单独导出足迹，或减少音轨再试。';span.textContent=msg;if(!span.isConnected)toast(msg);}
  finally{player.packing=false;$$('.copy-box button').forEach(el=>el.disabled=false);}
};

// Built-in 1.0 Classic soundtrack, embedded by build.py as base64 data URIs.
(function loadEmbeddedMusic(){
  let music={};
  try{music=JSON.parse($('#music').textContent||'{}');}catch{}
  const names=Object.keys(music);
  if(!names.length)return;
  player.rows=names.flatMap(name=>{
    const value=music[name];
    const mk=scene=> value.startsWith('data:')
      ? {name,scene,blob:new Blob([new Uint8Array(atob(value.split(',')[1]).split('').map(c=>c.charCodeAt(0)))],{type:'audio/mpeg'})}
      : {name,scene,url:value,blob:null};
    return (RecordShelf.matchAll?RecordShelf.matchAll(name):[RecordShelf.match(name)]).map(mk);
  });
  addEventListener('pointerdown',e=>{
    if(e.target.closest?.('[data-go^="map/"]'))return;
    if(player.scene==='opening'&&player.index>=0&&player.audio.paused)player.audio.play().catch(()=>{});
  },{once:true});
})();
