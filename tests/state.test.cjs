const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('web/book.js','utf8').split('// DOM services')[0];
const validate=vm.runInNewContext(code+';cleanMemory');
test('validate hostile backups without accepting prototypes, unknown IDs, URLs or invalid colors',()=>{
 const obj=validate(JSON.parse('{"v":1,"hero":"张三","marks":{"s:189":4,"s:1999":99,"d:naxx":0,"__proto__":2},"notes":{"sw":"</script>"},"photo":"https://example.com/track","pins":["sw","sw",{}],"chapters":{"darrow":3,"bad":-5}}'));
 assert.equal(obj.marks['s:189'],4);assert.equal(Object.keys(obj.marks).length,1);
 assert.deepEqual(Array.from(obj.pins),['sw']);assert.equal(obj.photo,'');assert.equal(obj.chapters.darrow,3);assert.equal(obj.hero,'张三');
 assert.equal(obj.notes.sw,'</script>');assert.throws(()=>validate({v:900}));
});
test('trim oversized identity and discard malformed values',()=>{
 const o=validate({v:1,hero:'x'.repeat(500),pins:null,marks:10,roll:['not a string'],volume:45});
 assert.ok(o.hero.length<80);assert.equal(o.roll,'');assert.ok(o.volume>=0&&o.volume<=1);
});
