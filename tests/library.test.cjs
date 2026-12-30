const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src='web/library.js';
function api(){assert.ok(fs.existsSync(src),'local music library is not built');return vm.runInNewContext(fs.readFileSync(src,'utf8')+'\nRecordShelf',{TextEncoder,TextDecoder,btoa,atob,Uint8Array,Blob});}
test('matches city, field, bilingual and file paths without inventing audio',()=>{
 const a=api();for(const [name,id] of [['Sound/Music/CityMusic/Stormwind/intro.mp3','stormwind'],['01 - LEGENDS OF AZEROTH.MP3','opening'],['03 艾尔文森林.wav','elwynn'],['Night/Orgrimmar_High_01.ogg','orgrimmar'],['Tavern/StoneFire.mp3','inn'],['Naxxramas/01.flac','naxx'],['100% saved soundtrack.m4a','other'],['未命名.mp3','other']])assert.equal(a.match(name),id,name);
 assert.ok(a.scenes.length>=20);assert.equal(new Set(a.scenes.map(r=>r[0])).size,a.scenes.length);
});
test('each map pin has a distinct recording slot that matches its Chinese and English labels',()=>{
 const a=api(),places=JSON.parse(fs.readFileSync('data/places.json','utf8'));
 const mismatches=places.filter(p=>a.match(p.name+'.mp3')!==p.sound||a.match(p.en+'/01.ogg')!==p.sound);
 assert.deepEqual(mismatches.map(p=>p.id),[]);
 assert.equal(new Set(places.map(p=>p.sound)).size,places.length);
 assert.equal(a.match('Original Soundtrack/06 - Western Plaguelands.mp3'),'wpl');
 assert.equal(a.match('Classic/Arathi Basin.mp3'),'arathi');
});
test('portable copy keeps original bytes and does not execute file names or notes',async()=>{
 const a=api(), raw=new Uint8Array(70001).map((_,i)=>i%256);const f=new Blob([raw],{type:'audio/mpeg'});
 const name='</script><img src=x onerror=alert(1)>.mp3';const song={blob:f,name,scene:'inn',id:'r7'};
 const json=await a.portable([song],{name:'</script>'});assert.ok(!json.includes('<'));const s=JSON.parse(json);assert.equal(s.songs[0].name,name);assert.equal(s.mem.name,'</script>');
 const result=a.unpack(s.songs[0]);assert.equal(result.scene,'inn');assert.deepEqual(new Uint8Array(await result.blob.arrayBuffer()),raw);
 assert.throws(()=>a.unpack({...s.songs[0],type:'text/html'}));assert.equal(a.kind('other.txt'),'');assert.equal(a.kind('a.m4a'),'audio/mp4');
 assert.equal(a.kind('not-a-song.constructor'),'');assert.equal(a.kind('no-extension'),'');
});
