// Template and state tests for the portable edition. No browser or network needed.
// They don't measure layout or test native browser focus, history or touch behaviour.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const html = fs.readFileSync('dist/index.html','utf8');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
function load() {
  const nodes = {};
  const get = key => nodes[key] ??= {
    innerHTML:'',textContent:'',events:{},value:'',classList:{add(){},remove(){}},
    addEventListener(event,cb){this.events[event]=cb},
    showModal(){this.open=true},close(){this.open=false},prepend(){},focus(){},
    content:{cloneNode(){return 'skyline'}}
  };
  get('#edition').textContent=scripts[0];
  const document={querySelector:get,getElementById:id=>get('#'+id),querySelectorAll:()=>[],addEventListener:()=>{}};
  const box=vm.createContext({document,window:{addEventListener(){},scrollTo(){}},location:{hash:''},
    localStorage:{getItem:()=>null,setItem(){}},setTimeout(){},clearTimeout(){}});
  const run=code=>vm.runInContext(code,box);
  run(scripts.slice(1).join('\n'));
  return {get,run};
}
test('Loads a brief with matched evidence, the appointment, and all planned updates',()=>{
  const {get}=load(),s=get('#main').innerHTML;
  for(const text of ['Good morning, Aisyah','60 articles analysed','Customers report lower balances','more than 40 complaints','Review sources','11:00 AM','Disputed','Regulatory','Restored'])assert(s.includes(text),text);
  assert(!s.includes('undefined'));assert(get('#nav').innerHTML.includes('aria-current="page"'));
});
test('Expands original evidence and retains multilingual attribution',()=>{
  const {get,run}=load();
  run('showTopic(lead)');
  const s=get('.dialog-content').innerHTML;
  assert.equal((s.match(/<article /g)||[]).length,7);
  for(const item of ['#18','#57','<mark>','Bahasa Malaysia','Watchdog MY','Teratai Digital Bank berkata','English summary'])assert(s.includes(item),item);
  run('sheet.close();showTopic(group("jobs"))');
  assert(get('.dialog-content').innerHTML.includes('menafikan'));
});
test('Articles display all originals and combine filters',()=>{
  const {get,run}=load();
  run('location.hash="#articles";render()');
  assert.match(get('#total').textContent,/60 of 60/);
  get('#language').value='BM';get('#kind').value='jobs';
  run('listArticles()');
  assert.match(get('#total').textContent,/1 of 60/);assert.match(get('#rows').innerHTML,/#16/);
  get('#reset').onclick();assert.match(get('#total').textContent,/60 of 60/);
});
test('Can save and remove an article and a cluster separately',()=>{
  const {get,run}=load();
  run('changeSaved("topic-jobs");changeSaved("18");location.hash="#saved";render()');
  assert.match(get('#main').innerHTML,/Teratai denies/);assert.match(get('#main').innerHTML,/Watchdog MY/);
  run('changeSaved("topic-jobs");changeSaved("18")');
  assert.match(get('#main').innerHTML,/No saved stories/);
});
test('News text remains literal in the viewer',()=>{
  const {run}=load();
  const s=run('source({...docs[0],body:"<button>example</button>"})');
  assert(!s.includes('<button>example'));assert(s.includes('&lt;button&gt;'));
});
