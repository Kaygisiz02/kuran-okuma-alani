const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const state={};vm.createContext(state);vm.runInContext(fs.readFileSync('dist/data.js','utf8'),state);
const {pages,descriptions}=state.READER_DATA;
const chapters=new Map();
for(const s of pages.flatMap(p=>p.sections)){const c=chapters.get(s.chapter)||new Set();for(const v of s.verses)c.add(v.n);chapters.set(s.chapter,c)}
const outline={},notes={};
for(const row of fs.readFileSync('guide-ranges.txt','utf8').trim().split('\n')){
 const [id,...entries]=row.split('|');const n=Number(id),valid=chapters.get(n);assert(valid&&!outline[n]&&entries.length>=2&&descriptions[n]);
 outline[n]=entries.map(line=>{const m=line.match(/^(\d+)(?:–(\d+))?: (.+)$/u);assert(m,line);const from=+m[1],to=+(m[2]||m[1]);assert(from<=to&&valid.has(from)&&valid.has(to),line);return {from,to,label:m[3]};});
}
assert.equal(Object.keys(outline).length,114);
for(const row of fs.readFileSync('guide-notes.txt','utf8').trim().split('\n')){
 const [key,title,meaning,context,refs,...extra]=row.split('|');assert(key&&title&&meaning&&context&&refs&&!extra.length&&!notes[key],row);
 for(const id of [key,...refs.split(',')]){const [c,v]=id.split(':').map(Number);assert(chapters.get(c)?.has(v),id);}
 notes[key]={title,meaning,context,refs:refs.split(',')};
}
assert.equal(Object.keys(notes).length,35);
fs.writeFileSync('dist/guide.js','globalThis.READING_GUIDE='+JSON.stringify({outline,notes})+';\n');
