// A saved memory contains plain data, never HTML, script, or an external locator.
function cleanMemory(source, catalog) {
  if (!source || typeof source!=='object' || Array.isArray(source) || source.v!==1) throw Error('请选择从这本全景志导出的足迹文件');
  const str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
  const map=(o,keyOK,normalize)=>{
    const output=Object.create(null);
    if (o && typeof o==='object' && !Array.isArray(o)) for (const [k,v] of Object.entries(o)) {
      if(!keyOK(k))continue;
      const result=normalize(v,k); if(result!==undefined && result!=='')output[k]=result;
    }
    return output;
  };
  const site=x=>typeof x==='string' && /^[a-z]{1,25}$/.test(x) && (!catalog || catalog.places.some(p=>p.id===x));
  const quest=x=>/^[a-z]{1,24}$/.test(x)&&(!catalog || catalog.quests.some(p=>p.id===x));
  const mark=x=>/^(s:\d{1,4}|d:[a-z0-9]{1,16})$/.test(x)&&(!catalog ||
    (x[0]==='s'?catalog.sets:catalog.instances).some(p=>String(p.id)===x.slice(2)));
  const photo=str(source.photo,1600001);
  return {v:1,copy:/^[0-9a-z]{4,35}$/.test(str(source.copy,40))?source.copy:'',
    hero:str(source.hero,40),guild:str(source.guild,70),realm:str(source.realm,60),roll:str(source.roll,3000),letter:str(source.letter,5000),
    photo:photo.length<=1600000 && /^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$/.test(photo)?photo:'',
    volume:Number.isFinite(source.volume)?Math.min(1,Math.max(0,source.volume)):.7,
    follow:source.follow!==false,cls:[1,2,3,4,5,7,8,9,11].includes(source.cls)?source.cls:1,
    marks:map(source.marks,mark,v=>Number.isInteger(v)&&v>=1&&v<=4?v:undefined),
    pins:Array.isArray(source.pins)?[...new Set(source.pins.filter(site))].slice(0,100):[],
    notes:map(source.notes,site,v=>str(v,1200)),
    chapters:map(source.chapters,quest,(v,k)=>Number.isInteger(v)&&v>=0?Math.min(v,catalog?catalog.quests.find(q=>q.id===k).steps.length-1:9):undefined),
    complete:Array.isArray(source.complete)?[...new Set(source.complete.filter(x=>typeof x==='string'&&quest(x)))].slice(0,30):[]};
}

// DOM services. Save a pristine template, before rendering or inserting any personal data.
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const book=JSON.parse($('#archive').textContent), pictures=JSON.parse($('#images').textContent);
const {places,quests,instances,acts,sets,classes,tales,items,relics,loot,ranks,refs}=book;
const main=$('#main'), dialog=$('#dialog'), panel=$('#panel');
const keepNode=$('#keepsake');
let unpacked=null,firstMessage='';
const keepText=keepNode.textContent.trim();
try{unpacked=keepText && keepText!=='@@MEMORY@@'?JSON.parse(keepText):null;}catch{firstMessage='个人副本有损坏，已打开不含私藏的图册。'}
function releaseTemplate(){
  const blocks={STENCIL:$('#stencil').textContent,STYLE:$('#page-css').textContent,
    BOOK:$('#archive').textContent,IMAGES:$('#images').textContent,APP:$('#engine').textContent};
  return JSON.parse(blocks.STENCIL).split('@@MEMORY@@').map(s=>s.replace(/@@([A-Z]+)@@/g,(_,key)=>blocks[key]));
}
const templateParts=releaseTemplate();
keepNode.textContent='';
const actions=Object.create(null),renderers=Object.create(null);
let view='',id='',part='',position='',modal='',previous='',notified=false;
const lookup=(rows,k)=>rows.find(p=>String(p.id)===String(k));
const place=k=>lookup(places,k), occupation=k=>lookup(classes,k), relic=k=>lookup(relics,k);
const ins=k=>lookup(instances,k), cloth=k=>lookup(sets,k);
const fmt=n=>String(n).padStart(2,'0');
const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
const unique=x=>Array.from(new Set(x));
const random=list=>list[Math.floor(Math.random()*list.length)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(act,label,extra='',cls='btn')=>`<button type="button" class="${cls}" data-act="${act}" ${extra}>${label}</button>`;
const iconBtn=(act,name,label,extra='',cls='iconbtn',size=19)=>button(act,ico(name,size),`title="${esc(label)}" aria-label="${esc(label)}" ${extra}`,cls);
const go=(dest,label,cls='btn',extra='')=>`<a class="${cls}" href="#${dest}" data-go="${dest}" ${extra}>${label}</a>`;
const link=(dest,label,name='')=>go(dest,`${name?ico(name,16):''}<span>${label}</span>${ico('right',14)}`,'link');
const art=(v,alt='',style='')=>`<img class="art ${style}" src="${pictures[v]}" alt="${esc(alt)}" draggable="false" decoding="async">`;
const corners='<i class="angle tl"></i><i class="angle tr"></i><i class="angle bl"></i><i class="angle br"></i>';
const head=(label,title,blurb='')=>`<header class="intro"><span class="latin">${label}</span><h1>${title}</h1>${blurb?`<p>${blurb}</p>`:''}</header>`;
const titleLine=(text,small='')=>`<div class="heading"><h2>${text}</h2><b></b>${small?`<span>${small}</span>`:''}</div>`;
const citation=ids=>!ids?.length?'':`<details class="refs"><summary>${ico('book',15)}资料索引 · ${unique(ids).length}</summary>${sourceLinks(ids)}</details>`;
function sourceLinks(ids){return unique(ids).map(i=>refs[i]?`<a href="${esc(refs[i].url)}" target="_blank" rel="noopener noreferrer" title="联网查看原资料"><span>[${i}]</span> ${esc(refs[i].label)} ↗</a>`:'').join('');}
function sheet(inner,css=''){main.innerHTML=`<section class="sheet ${css}">${inner}</section>`;}
function toast(text,carry=false){const bar=$('#toast');bar.textContent=text;toast.carry=carry;bar.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>bar.classList.remove('show'),3500);}
function showModal(key,title,content,css=''){
  if(modal==='radio' && key!=='radio')endQuiz();
  modal=key;dialog.className=css;
  panel.innerHTML=`<div class="modal-title"><h2 id="dialog-title">${title}</h2>${iconBtn('close','close','关闭')}</div><div class="modal-content">${content}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;document.documentElement.classList.add('overlay');
}
function dismissed(){if(modal==='radio')endQuiz();modal='';document.documentElement.classList.remove('overlay');panel.replaceChildren();}
function closeModal(){if(dialog.open){dialog.close();dismissed();}}
actions.close=closeModal;
dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal();});
dialog.addEventListener('click',e=>{if(e.target===dialog)closeModal();});
function download(blob,name){
  const a=document.createElement('a'),url=URL.createObjectURL(blob);
  a.download=name;a.href=url;a.hidden=true;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
let mem=cleanMemory({v:1},book),storage=true;
if(unpacked?.mem){try{mem=cleanMemory(unpacked.mem,book);}catch(e){firstMessage=e.message;}}
const storageKey='azeroth60.v1.v1.'+(mem.copy||'original');
// A bookmark autosave in an older tab must not replace a newer letter or photograph.
let baseline,stale=false;
const conflictWarning='另一页已更改本机存档。请先导出本页足迹，再刷新读取新存档。';
const storageStatus=()=>stale?'存档已更改，请先导出再刷新':storage?'已记在本机':'请在离开前导出备份';
function persist(){
  if(stale||baseline===undefined)return false;
  const next=JSON.stringify(mem);
  if(localStorage.getItem(storageKey)!==baseline){stale=true;notified=false;return false;}
  localStorage.setItem(storageKey,next);
  baseline=next;
  return true;
}
try {
  const stored=localStorage.getItem(storageKey);
  if(stored!==null){
    const loaded=cleanMemory(JSON.parse(stored),book);
    if(loaded.copy!==mem.copy)throw Error('不是这份全景志的存档');
    mem=loaded;
  }
  baseline=stored;
  storage=stored!==null||persist();
}catch{storage=false;}
if(!storage)firstMessage=stale?conflictWarning:'没有读到可用的本机存档。请用「我的足迹」导出备份。';
function save(message='',carry=false){
  try{storage=persist();}catch{storage=false;}
  const stamp=$('#storage');if(stamp)stamp.textContent=storageStatus();
  if(storage){notified=false;if(message)toast(message,carry);}
  else if(message||!notified){
    toast(stale?conflictWarning:'暂时只保留在本页，请导出足迹或另存一份全景志。',carry);notified=true;
  }
}
const tabs=[['map','时空地图','compass'],['act','五幕远征','swords'],['quest','任务手札','book'],['gear','装备典藏','helm'],['tale','炉边旧事','fire'],['journal','我的足迹','quill']];
function mast(){
  $('#mast').innerHTML=`${go('map',`${rose(true)}<span><b>魔兽世界<i>·</i>六十级全景志</b><small>WORLD OF WARCRAFT <em>◆</em> MEMOIRS</small></span>`,'wordmark','aria-label="回到时空地图"')}
  <nav aria-label="主要章节">${tabs.map(([target,name,icon])=>go(target,ico(icon,18)+name,'navitem')).join('')}</nav>
  <div class="utilities">${iconBtn('search','search','全书搜索（/）','','searchbtn',21)}${button('about','<small>LV</small>60','title="编者记、资料和版本范围" aria-label="六十级 · 编者记与来源"','level')}</div>`;
}
function navigate(dest){
  closeModal();
  if(location.hash.slice(1)===dest)renderPage();else location.hash=dest;
}
function renderPage(){
  const next=location.hash.slice(1);
  if(next==='main' && view){main.focus();return;}
  if(!toast.carry)$('#toast').classList.remove('show');
  toast.carry=false;
  closeModal();const last=view;previous=position;
  const [target,arg='',sub='']=next.split('/');
  view=Object.hasOwn(renderers,target)?target:'map';
  id=/^[a-z0-9]{1,24}$/.test(arg)?arg:'';
  part=/^[a-z0-9]{1,24}$/.test(sub)?sub:'';
  position=[view,id,part].filter(Boolean).join('/');
  const section=({instance:'act',set:'gear',item:'gear'})[view]||view;
  document.body.dataset.view=view;
  $$('nav a').forEach(a=>{const on=a.dataset.go===section;if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  const active=$('nav [aria-current]');if(active && active.offsetParent){const n=active.parentElement;n.scrollLeft=active.offsetLeft-n.offsetLeft-(n.clientWidth-active.offsetWidth)/2;}
  if(last==='map' && view!=='map')leaveAtlas();
  renderers[view]();
  player.booted=true;
  if(!(last==='map' && view==='map')){window.scrollTo(0,0);main.scrollTop=0;}
  document.title=($('h1',main)?.textContent.trim() || active?.textContent || '艾泽拉斯')+' · 艾泽拉斯六十级全景志';
  updateDeck();
  if(next==='download')packPanel(true);
}
