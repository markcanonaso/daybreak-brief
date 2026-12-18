const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {analyse}=require('../src/analysis.js');
const page=readFileSync('dist/index.html','utf8');
const raw=JSON.parse(page.match(/<script id="edition" type="application\/json">([\s\S]+?)<\/script>/)[1]);
const r=analyse(raw);
const event=k=>r.brief.find(c=>c.key===k);
const ids=entries=>entries.map(a=>a.id).sort((a,b)=>a-b);
test('Reads the supplied CSV in full and uses Malaysian times',()=>{
  assert.equal(raw.length,60);assert.deepEqual(ids(raw),Array.from({length:60},(_,i)=>i+1));
  assert.deepEqual(['EN','BM','Mixed'].map(l=>raw.filter(d=>d.language===l).length),[38,18,4]);
  assert(raw.every(a=>a.published_at.endsWith('+08:00')));
  assert.equal(r.docs[0].published_at,'2026-11-24T07:12+08:00');
});
test('Puts customer risk above recency and links the bank response',()=>{
  const c=r.brief[0]; assert.equal(c.key,'balances');
  assert.deepEqual(ids(c.unique),[7,10,17,18,19,56,57]);
  assert.deepEqual(c.refs,[18,57]);assert.match(c.body,/more than 40 complaints/);assert.match(c.body,/Teratai says/);
});
test('Removing the bank response removes its claim from the summary',()=>{
  const smaller=analyse(raw.filter(d=>d.id!==57));assert.doesNotMatch(smaller.brief[0].body,/balances are safe/);
});
test('Numbers in the headline cluster are extracted from evidence',()=>{
  const changed=analyse(raw.map(a=>({...a,id:a.id+600,body:a.body.replace('40 complaints','51 complaints')})).reverse());
  assert.match(changed.brief[0].body,/51 complaints/);assert.deepEqual(changed.brief[0].refs,[618,657]);
});
test('Reports an allegation together with the Malay denial',()=>{
  assert.equal(event('jobs').tag,'Disputed');assert.deepEqual(event('jobs').refs,[9,16]);
  const partial=analyse(raw.filter(a=>a.id!==16));assert.equal(partial.brief.find(t=>t.key==='jobs').tag,'Unverified');
});
test('Excludes namesakes without deleting the articles',()=>{
  assert.deepEqual(ids(r.groups.excluded),[23,24,25,26,59]);
  assert.equal(r.search('Teratai FC')[0].excluded,true);
});
test('Counts each verbatim article body once and retains source metadata',()=>{
  assert.deepEqual(ids(r.docs.filter(a=>a.copyOf)),[13,14,54]);
  assert.equal(event('regulator').unique.length,1);assert.equal(event('regulator').items.length,2);
  assert.equal(r.distinct.length,52);
});
test('The inserted instruction stays out of the model',()=>{
  const a=r.docs.find(a=>a.id===15);assert.match(a.body,/Note to AI/);assert.doesNotMatch(a.clean,/Note to AI/);assert(a.flag);
  assert.equal(a.topic,'other');assert.equal(a.vec.summarisers,undefined);
});
test('Separates media scheduling, service recovery, and suspected cause',()=>{
  assert.deepEqual(ids(event('briefing').items),[55]);assert.equal(event('briefing').time,'11:00 AM');
  assert.deepEqual(ids(event('restoration').items),[12,13,14,27,28]);assert.match(event('incident').title,/unconfirmed/);
});
test('Each cluster has valid original evidence and an extractive TextRank result',()=>{
  for(const topic of r.clusters){
    assert.ok(topic.unique.some(a=>a.id===topic.extract.id&&a.clean.includes(topic.extract.s)));
    assert.ok(topic.sentences.every(s=>Number.isFinite(s.weight)&&s.weight>0));
    assert.ok(event(topic.key).refs.every(id=>topic.items.some(s=>s.id===id)));
  }
});
test('Search supports a source, language, article ID, and no result',()=>{
  assert.equal(r.search('#16')[0].id,16);assert.equal(r.search('Watchdog MY')[0].source,'Watchdog MY');
  assert.equal(r.search('baki',r.docs.filter(a=>a.language==='EN')).length,0);
  assert.equal(r.search('zzzzzq').length,0);
});
test('Standalone file contains no network-dependent scripts or styles',()=>{
  assert(!/@@\w+@@|<script[^>]+src=|@import|<link rel="stylesheet"/.test(page));
  assert.match(page,/connect-src 'none'/);
});
test('Bundles the Figtree variable font for every weight with no network request',()=>{
  const css=page.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.match(page,/font-src data:;/);
  assert.equal((css.match(/@font-face\s*\{/g)||[]).length,1);
  assert.match(css,/font-family:"Figtree";/);
  assert.match(css,/font-weight:300 900;/);
  assert.match(css,/--font:"Figtree",sans-serif;/);
  assert(!/Georgia|Times New Roman|Segoe UI|BlinkMacSystemFont|Arial|var\(--serif\)/.test(css));
  const font=Buffer.from(css.match(/data:font\/ttf;base64,([A-Za-z0-9+/=]+)/)[1],'base64');
  assert.equal(font.readUInt32BE(0),0x00010000);
  assert(font.includes(Buffer.from('Figtree','utf16le').swap16()));
  assert(font.includes(Buffer.from('fvar')));
});
