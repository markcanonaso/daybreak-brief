// Template and state tests for the portable edition. No browser or network needed.
// They don't measure layout or test native browser focus, history or touch behaviour.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const html = fs.readFileSync('dist/index.html','utf8');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
function load(reduced=false) {
  const nodes = {};
  const get = key => nodes[key] ??= {
    innerHTML:'',textContent:'',events:{},value:'',dataset:{},classList:{add(){},remove(){},toggle(){}},
    setAttribute(k,v){this[k]=v},
    addEventListener(event,cb){this.events[event]=cb},
    showModal(){assert(!this.open);this.open=true},close(){this.open=false},prepend(){},focus(){},
    content:{cloneNode(){return 'skyline'}}
  };
  get('#edition').textContent=scripts[0];
  const document={body:get('body'),querySelector:get,getElementById:id=>get('#'+id),querySelectorAll:()=>[],addEventListener:()=>{}};
  const box=vm.createContext({document,window:{matchMedia(){return {matches:reduced}},addEventListener(){},scrollTo(){}},location:{hash:''},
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
test('Six headlines cycle in both directions without moving the lead story',()=>{
  const {get,run}=load(),home=get('#main').innerHTML;
  assert.equal(run('new Set(headlines.map(c=>c.key)).size'),6);
  assert.equal(run('headlines.includes(lead)'),false);
  assert.equal((home.match(/class="spot"/g)||[]).length,4);
  get('#previous').onclick();
  assert.equal(get('#headline').dataset.story,'incident');
  assert.equal(get('#wireNum').textContent,'6 / 6');
  get('#next').onclick();
  assert.equal(get('#headline').dataset.story,'jobs');
  get('.wire').onkeydown({key:'ArrowRight',preventDefault(){}});
  assert.equal(get('#headline').dataset.story,'regulator');
  assert.equal(get('#main').innerHTML,home);
});
test('A horizontal swipe changes the headline but a vertical gesture leaves it alone',()=>{
  const {get}=load(),h=get('#headline');
  function swipe(clientX,clientY){
    let cancelled=false;
    h.ontouchstart({touches:[{clientX:100,clientY:50}]});
    h.events.touchend({changedTouches:[{clientX,clientY}],cancelable:true,preventDefault(){cancelled=true}});
    return cancelled;
  }
  assert(swipe(24,46));assert.equal(h.dataset.story,'regulator');
  assert(!swipe(46,144));assert.equal(h.dataset.story,'regulator');
  assert(swipe(161,51));assert.equal(h.dataset.story,'jobs');
});
test('Reduced motion pauses by default and still allows manual browsing',()=>{
  const {get,run}=load(true);
  assert(run('paused'));assert.match(get('#pause').title,/Play/);
  get('#next').onclick();assert.equal(get('#headline').dataset.story,'regulator');
  get('#pause').onclick();assert(!run('paused'));
  get('#pause').onclick();assert(run('paused'));
});
test('Publication timeline links nine full reports in order across two dates',()=>{
  const {get,run}=load();
  run('openTimeline()');
  const content=get('.dialog-content').innerHTML;
  assert.equal((content.match(/class="step"/g)||[]).length,9);
  assert.equal((content.match(/class="day-rule"/g)||[]).length,2);
  assert.equal((content.match(/class="source"/g)||[]).length,9);
  assert.equal(run('milestones.map(m=>m.article.id).join(",")'),'34,30,28,57,56,21,55,18,7');
  assert(run('milestones.every((m,i)=>!i||Date.parse(m.article.published_at)>Date.parse(milestones[i-1].article.published_at))'));
  for(const text of ['17:55','06:48','Watchdog MY','Bahasa Malaysia','English summary','23 Nov','24 Nov'])assert(content.includes(text),text);
});
test('Reader can go to the next story without reopening the source panel',()=>{
  const {get,run}=load();
  run('showTopic(lead)');
  assert.match(get('.dialog-content').innerHTML,/1 of 5/);
  assert.match(get('.dialog-content').innerHTML,/data-story="jobs" aria-label="Next story"/);
  run('showTopic(group("jobs"))');
  assert.match(get('.dialog-content').innerHTML,/2 of 5/);
  assert.match(get('.dialog-content').innerHTML,/menafikan/);
  run('changeSaved("topic-jobs")');
  assert.equal(get('#save-caption').textContent,'Saved');
});
