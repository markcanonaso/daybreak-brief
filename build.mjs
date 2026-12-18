// One portable HTML file, with no runtime requests. Rebuild whenever a source changes.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
function parseCSV(text) {
  const rows = []; let field = '', row = [], quoted = false;
  for (let i=0; i<text.length; i++) {
    const ch=text[i];
    if (ch === '"') {
      if(quoted && text[i+1] === '"'){field+='"';i++}
      else quoted = !quoted;
    } else if(!quoted && (ch===',' || ch==='\n')){
      row.push(field); field='';
      if(ch==='\n'){rows.push(row); row=[]}
    } else if(ch!=='\r') field+=ch;
  }
  assert(!quoted, 'Unterminated CSV field');
  if(row.length || field) rows.push([...row,field]);
  const fields=rows.shift();
  assert.deepEqual(fields,['id','published_at','source','language','headline','body']);
  return rows.filter(r=>r.length>1).map(r=>{
    assert(r.length===6 && r.every(Boolean) && /^\d+$/.test(r[0]) && Number.isFinite(Date.parse(r[1])));
    return Object.fromEntries(fields.map((k,i)=>[k,i?r[i]:Number(r[i])]));
  });
}
const data=parseCSV(read('articles.csv'));
assert.equal(data.length,60);assert.equal(new Set(data.map(a=>a.id)).size,60);
const content = {
  style:read('src/figtree.css')+'\n'+read('src/style.css'), artwork:read('src/skyline.svg'),
  articles:JSON.stringify(data).replaceAll('<','\\u003c'),
  model:read('src/analysis.js'), ui:read('src/interface.js')
};
const html = read('src/shell.html').replace(/@@(\w+)@@/g, (_,name)=>{assert(name in content);return content[name]});
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',html);
console.log('Built standalone edition from '+data.length+' articles.');
