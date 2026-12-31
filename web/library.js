// Only the listener's own local files are accepted. No URL source or network fallback.
const RecordShelf = (() => {
  const scenes = [
    ['opening','登录画面','legends of azeroth|main title|wowmaintheme|wow_main_theme|登录|登陆音乐|艾泽拉斯传奇'],
    ['stormwind','暴风城','stormwind|暴风城|暴風城'],
    ['ironforge','铁炉堡','ironforge|铁炉堡|鐵爐堡'],
    ['darnassus','达纳苏斯','darnassus|达纳苏斯|達納蘇斯'],
    ['orgrimmar','奥格瑞玛','orgrimmar|奥格瑞玛|奧格瑪'],
    ['thunder','雷霆崖','thunder bluff|雷霆崖|thunderbluff'],
    ['undercity','幽暗城','undercity|幽暗城'],
    ['elwynn','艾尔文森林','elwynn|艾尔文|艾爾文|forest'],
    ['westfall','西部荒野','westfall|西部荒野|plains'],
    ['dusk','暮色森林','duskwood|暮色森林|evilforest'],
    ['redridge','赤脊山','redridge|赤脊山'],
    ['dun','丹莫罗','dun morogh|丹莫罗|丹莫洛|spooky|mountain'],
    ['loch','洛克莫丹','loch modan|洛克莫丹'],
    ['wet','米奈希尔港 · 湿地','menethil|wetlands|米奈希尔港|湿地'],
    ['searing','灼热峡谷','searing gorge|灼热峡谷'],
    ['burning','燃烧平原','burning steppes|燃烧平原'],
    ['badlands','荒芜之地','badlands|荒芜之地'],
    ['swamp','悲伤沼泽','swamp of sorrows|悲伤沼泽|swamp'],
    ['blasted','诅咒之地','blasted lands|诅咒之地'],
    ['teldrassil','泰达希尔','teldrassil|泰达希尔|泰達希爾|enchantedforest'],
    ['aub','奥伯丁 · 黑海岸','auberdine|darkshore|奥伯丁|黑海岸'],
    ['mulgore','莫高雷','mulgore|莫高雷'],
    ['durotar','杜隆塔尔','durotar|杜隆塔'],
    ['tirisfal','提瑞斯法林地','tirisfal|提瑞斯法|haunted'],
    ['scarlet','血色修道院','scarlet monastery|血色修道院'],
    ['silver','银松森林','silverpine|银松森林'],
    ['hills','希尔斯布莱德丘陵','hillsbrad|希尔斯布莱德'],
    ['highlands','阿拉希高地','arathi highlands|阿拉希高地'],
    ['hinter','辛特兰','hinterlands|辛特兰'],
    ['barrens','十字路口 · 贫瘠之地','barrens|贫瘠之地|貧瘠之地|十字路口|crossroads|barrendry'],
    ['ratchet','棘齿城','ratchet|棘齿城'],
    ['wc','哀嚎洞穴','wailing caverns|哀嚎洞穴'],
    ['stone','石爪山脉','stonetalon|石爪山脉|gloomy'],
    ['deso','凄凉之地','desolace|凄凉之地'],
    ['dire','厄运之槌','dire maul|厄运之槌'],
    ['feralas','菲拉斯','feralas|菲拉斯'],
    ['thera','塞拉摩岛 · 尘泥沼泽','theramore|dustwallow|塞拉摩|尘泥沼泽|soggyplace'],
    ['needles','千针石林','thousand needles|千针石林'],
    ['ungoro','安戈洛环形山','ungoro|安戈洛'],
    ['ashen','灰谷','ashenvale|灰谷'],
    ['azshara','艾萨拉','azshara|艾萨拉|magic'],
    ['jungle','荆棘谷','stranglethorn|荆棘谷|荊棘谷|jungle'],
    ['bay','藏宝海湾','booty bay|藏宝海湾'],
    ['zg','祖尔格拉布','zulgurub|祖尔格拉布'],
    ['moonglade','月光林地','moonglade|月光林地|mystery'],
    ['felwood','费伍德森林','felwood|费伍德'],
    ['winterspring','冬泉谷','winterspring|冬泉谷'],
    ['tanaris','加基森 · 塔纳利斯','tanaris|塔纳利斯|gadgetzan|加基森|angelic'],
    ['silithus','希利苏斯','silithus|希利苏斯|desert'],
    ['aq','安其拉','ahnqiraj|安其拉|qiraji'],
    ['plague','瘟疫之地','plaguelands|瘟疫之地|cursedland'],
    ['wpl','西瘟疫之地','western plaguelands|西瘟疫之地|ghost|幽灵|ghostmusic'],
    ['epl','东瘟疫之地','eastern plaguelands|东瘟疫之地'],
    ['darrow','达隆郡','darrowshire|达隆郡|sacred'],
    ['scholo','通灵学院','scholomance|通灵学院'],
    ['strat','斯坦索姆','stratholme|斯坦索姆'],
    ['blackrock','黑石山','blackrock|黑石山|黑石塔|volcanic'],
    ['mc','熔火之心','molten core|熔火之心|溶火之心'],
    ['bwl','黑翼之巢','blackwing|黑翼之巢'],
    ['ony','奥妮克希亚的巢穴','onyxia|奥妮克希亚'],
    ['naxx','纳克萨玛斯','naxx|纳克萨玛斯|納克薩瑪斯|naxxramas'],
    ['warsong','战歌峡谷','warsong|战歌峡谷|pvp|battlegrounds|战歌|battle'],
    ['alterac','奥特兰克山谷','alterac|奥特兰克'],
    ['arathi','阿拉希盆地','arathi basin|阿拉希盆地'],
    ['inn','旅店','tavern|innmusic|狮王之傲|旅店|酒馆|炉边|tavernalliance|tavernhorde'],
    ['gnomeregon','诺姆瑞根','gnomeregon|gnomeragon|诺姆瑞根'],
    ['other','未归档','']
  ];
  const kinds = {mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',flac:'audio/flac',wav:'audio/wav',ogg:'audio/ogg',opus:'audio/ogg',webm:'audio/webm',oga:'audio/ogg'};
  const norm = s=>String(s).normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
  // Prefer a specific zone over a shared suffix, and a file name over its parent folders.
  const keywords=scenes.flatMap(([id,,hints])=>hints?hints.split('|').map(v=>[id,norm(v)]):[])
    .sort((a,b)=>b[1].length-a[1].length);
  const match = s=>{
    for (const segment of s.split(/[\\/]/).reverse()) {
      const word=norm(segment);
      for (const [id,hint] of keywords)if(word.includes(hint))return id;
    }
    return 'other';
  };
  const kind = name=>{
    const ext=String(name).match(/\.([a-zA-Z0-9]+)$/)?.[1].toLowerCase();
    return Object.hasOwn(kinds,ext)?kinds[ext]:'';
  };
  const pack = async file=>{
    const bytes=new Uint8Array(await file.arrayBuffer()), parts=[];
    for(let start=0;start<bytes.length;start+=24576) parts.push(btoa(String.fromCharCode(...bytes.subarray(start,start+24576))));
    return parts.join('');
  };
  function unpack(song) {
    if(!song || !song.type || typeof song.name!=='string' || kind(song.name)!==song.type || !song.data || typeof song.data!=='string')throw Error('原声音轨格式无效');
    const parts=[];
    for(let k=0;k<song.data.length;k+=32768){const b=atob(song.data.slice(k,k+32768)),buf=new Uint8Array(b.length);for(let i=0;i<b.length;i++)buf[i]=b.charCodeAt(i);parts.push(buf)}
    return {blob:new Blob(parts,{type:song.type}), name:song.name,scene:scenes.some(([id])=>id===song.scene)?song.scene:'other'};
  }
  async function portable(rows,mem,update=()=>{}){
    const songs=[];
    for(const {name,scene,blob} of rows){
      const type=kind(name);if(!type)throw Error('不支持的音频格式');
      songs.push({name,scene,type,data:await pack(blob)});update(songs.length,rows.length);
    }
    return JSON.stringify({mem,songs}).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
  }
  return {scenes,match,kind,unpack,portable};
})();
