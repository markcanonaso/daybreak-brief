'use strict';
const report=Daybreak.analyse(JSON.parse(document.getElementById('edition').textContent));
const {docs,brief,clusters}=report;
const $=s=>document.querySelector(s);
const sheet=$('#sheet'),main=$('#main');
const paths={
  sun:'M2 17h20M6 21h12M6 14a6 6 0 0 1 12 0M12 2v2M3 6l2 2m16-2-2 2M1 13h2m18 0h2',
  paper:'M5 20a2 2 0 0 1-2-2V5h4 M7 17V3h14v15a2 2 0 0 1-2 2H5a2 2 0 0 0 2-2v-1 M10 7h8m-8 4h3m-3 4h3m3-4h2v4h-2z',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  bookmark:'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5z',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2 M8 3v4m8-4v4M3 10h18m-13 4h2m4 0h2m-8 3h2',
  spark:'M10 3Q9 11 2 12q7 1 8 9 1-8 8-9-7-1-8-9ZM19 2v6m-3-3h6m-3 12v4m-2-2h4',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.25',
  alert:'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3ZM12 9v4m0 3.5v.1',
  people:'M15 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M16 4a3.4 3.4 0 0 1 0 6.6M18 14a4.8 4.8 0 0 1 4 5v1',
  bank:'M2 9l10-6 10 6H2ZM5 12v5m4.6-5v5m4.8-5v5m4.6-5v5M3 20h18',
  checkCircle:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7.5 12l3 3 6-6',
  cloud:'M7 19a5 5 0 1 1-1.2-9.85A7 7 0 0 1 19 10a4.5 4.5 0 0 1-.4 9Z',
  close:'M6 6l12 12M6 18 18 6',search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5',
  down:'M6 9l6 6 6-6',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'
};
const icon=(name,n=19)=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
const esc=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const format=(s,opts)=>new Date(s).toLocaleString('en-GB',{...opts,timeZone:'Asia/Kuala_Lumpur'});
const day=s=>format(s,{day:'numeric',month:'short'});
const hour=s=>format(s,{hour:'2-digit',minute:'2-digit',hour12:false});
const date=docs[0].published_at;
const overview='<div class="eyebrow">'+format(date,{weekday:'long',month:'long',day:'numeric'})+' <b>•</b> '+hour(date)+' MYT</div>';
const infoButton='<button class="summary-link" data-info>'+icon('spark',17)+docs.length+' articles analysed '+icon('info',15)+'</button>';
const count=(n,s)=>n+' '+s+(n===1?'':'s');
const group=k=>brief.find(t=>t.key===k);
const languages={EN:'English',BM:'Bahasa Malaysia',Mixed:'Mixed'};
const lead=brief[0], eventItem=group('briefing');
const other=brief.filter(c=>c!==lead&&c!==eventItem).slice(0,4);
const question='Did the outage affect customers’ funds, or only the balances shown in the app?';
const storageKey='daybreak-'+date;
let saved=new Set(),page='brief',returnTo,toastTimer;
try{saved=new Set(JSON.parse(localStorage.getItem(storageKey)||'[]'))}catch{}
const storeKey=c=>'topic-'+c.key;
const labelFor=key=>key.startsWith('topic-')?group(key.slice(6))?.title:docs.find(d=>d.id==key)?.headline;
const bookmark=k=>{
  const label=(saved.has(k)?'Unsave ':'Save ')+labelFor(k);
  return '<button class="icon-btn" data-save="'+k+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" aria-pressed="'+saved.has(k)+'">'+icon('bookmark',20)+'</button>';
};
const tag=c=>'<span class="tag '+c.tone+'">'+(c.tone==='red'?icon('alert',16):'')+esc(c.tag)+'</span>';
const nonDupe=c=>count(c.unique.length,'report');
function updateNav(){
  $('#nav').innerHTML=[['brief','sun','Brief'],['articles','paper','Articles'],['saved','bookmark','Saved']].map(([k,i,t])=>
    '<a href="#'+k+'" '+(page===k?'class="active" aria-current="page"':'')+'>'+icon(i)+t+'</a>').join('');
}
function story(c){
  return '<div class="story"><button class="story-open" data-story="'+c.key+'"><span class="round '+c.tone+'">'+icon(c.icon,22)+'</span><span class="topic-text"><span class="row-title">'+esc(c.title)+'</span><span class="meta">'+tag(c)+'<span>'+nonDupe(c)+'</span><b>·</b>'+hour(c.items[0].published_at)+'</span></span></button>'+bookmark(storeKey(c))+'</div>';
}
function showBrief(){
  main.innerHTML='<div class="top"><div>'+overview+'<h1>Good morning, Aisyah</h1></div>'+infoButton+'</div>'+
   '<section class="cover" aria-labelledby="lead"><div class="cover-text"><div class="tags">'+tag(lead)+'<span class="meta">'+nonDupe(lead)+' <b>·</b> '+hour(lead.items[0].published_at)+' MYT</span></div>'+
   '<h2 id="lead">'+esc(lead.title)+'</h2><p>'+esc(lead.body)+'</p>'+
   '<div class="actions"><button class="primary" data-story="'+lead.key+'">'+icon('layers',18)+'Review sources</button>'+bookmark(storeKey(lead))+'</div></div></section>'+
   '<div class="below">'+(eventItem?.time?'<aside class="appointment"><div class="line">'+icon('calendar',18)+'Up next<span class="sep"></span><span class="time">'+eventItem.time+' MYT</span></div><h2>Media briefing</h2><p>Ask whether customer funds were affected or only the displayed balances.</p><button class="plain" data-story="briefing">'+icon('book',17)+'Briefing notes</button></aside>':'')+
   '<section class="updates"><div class="section-head"><h2>Other updates</h2><a class="plain link-text" href="#articles">All articles</a></div>'+other.map(story).join('')+'</section></div>'+
   '<div class="foot"><span>Teratai Digital Bank &nbsp; · &nbsp; Internal use only</span><button data-info>'+icon('info',16)+'How this brief works</button></div>';
  $('.cover').prepend($('#city').content.cloneNode(true));
}
function byline(a){return '<span class="article-by"><strong>'+esc(a.source)+'</strong><b>·</b>'+day(a.published_at)+', '+hour(a.published_at)+'<b>·</b>'+esc(a.language)+'<b>·</b>#'+a.id+'</span>'}
function fileRow(a){
  return '<div class="file-row"><button class="article-open" data-id="'+a.id+'">'+byline(a)+'<span class="row-title">'+esc(a.headline)+'</span><span class="meta">'+esc(a.label)+(a.copyOf?' · Same text as #'+a.copyOf:'')+(a.flag?' · Embedded instruction ignored':'')+'</span></button>'+bookmark(String(a.id))+'</div>';
}
function select(id,description,options){
  return '<label class="filter"><select id="'+id+'" aria-label="'+description+'">'+options.map(([key,name])=>'<option value="'+key+'">'+esc(name)+'</option>').join('')+'</select>'+icon('down',17)+'</label>';
}
function showArticles(){
  main.innerHTML='<div class="top"><div>'+overview+'<h1>All articles</h1></div>'+infoButton+'</div>'+
   '<div class="toolbar"><label class="search">'+icon('search',20)+'<input type="search" id="query" aria-label="Search all articles" placeholder="Search stories, sources or #ID" autocomplete="off"></label>'+
   select('language','Language',[['','All languages'],...Object.entries(languages)])+
   select('kind','Coverage',[['','All coverage'],['distinct','Unique reports'],['copies','Repeated text'],['excluded','Unrelated'],...brief.map(c=>[c.key,c.items[0].label])])+'</div>'+
   '<div class="results-info"><span id="total" role="status"></span><button id="reset" class="plain" hidden>Clear filters</button></div><div id="rows"></div>';
  $('#query').addEventListener('input',listArticles);
  for(const id of ['#language','#kind']) $(id).addEventListener('change',listArticles);
  $('#reset').onclick=()=>{$('#language').value=$('#kind').value=$('#query').value='';listArticles();$('#query').focus()};
  listArticles();
}
function listArticles(){
  const q=$('#query').value,lang=$('#language').value,kind=$('#kind').value;
  const results=report.search(q,docs.filter(a=>(!lang||lang===a.language)&&(!kind||kind===a.topic||kind==='copies'&&a.copyOf||kind==='distinct'&&!a.excluded&&!a.copyOf)));
  $('#total').textContent=results.length+' of '+docs.length+' articles · '+(q.trim()?'Best match':'Newest first')+' · MYT';
  $('#reset').hidden=!(lang||kind||q);
  $('#rows').innerHTML=results.length?results.map(fileRow).join(''):'<div class="empty">'+icon('search',32)+'<h2>No matching articles</h2><p>Try a shorter search or choose another language.</p></div>';
}
function showSaved(){
  const stories=brief.filter(c=>saved.has(storeKey(c))), articles=docs.filter(a=>saved.has(String(a.id)));
  main.innerHTML='<div class="top"><div>'+overview+'<h1>Saved</h1></div></div>'+
    (stories.length?'<h2 class="panel-heading saved-title">Brief updates</h2>'+stories.map(story).join(''):'')+
    (articles.length?'<h2 class="panel-heading saved-title">Original articles</h2>'+articles.map(fileRow).join(''):'')+
    (!articles.length&&!stories.length?'<div class="empty"><span class="round violet">'+icon('bookmark',24)+'</span><h2>No saved stories yet</h2><p>Use the bookmark on a story or article to keep it here on this device.</p><a class="primary link-text" href="#brief">Read the brief</a></div>':'');
}
function render(){
  if(sheet.open)sheet.close();
  page=['articles','saved'].includes(location.hash.slice(1))?location.hash.slice(1):'brief';
  updateNav();
  ({brief:showBrief,articles:showArticles,saved:showSaved})[page]();
  window.scrollTo(0,0);
}
function changeSaved(key){
  if(saved.has(key))saved.delete(key);else saved.add(key);
  let local=true;
  try{localStorage.setItem(storageKey,JSON.stringify([...saved]))}catch{local=false}
  for(const el of document.querySelectorAll('[data-save="'+key+'"]')){
    el.setAttribute('aria-pressed',String(saved.has(key)));
    el.title=(saved.has(key)?'Unsave ':'Save ')+labelFor(key);
    el.setAttribute('aria-label',el.title);
  }
  if(sheet.open&&$('#save-caption')&&key.startsWith('topic-'))$('#save-caption').textContent=saved.has(key)?'Saved':'Save this update';
  if(page==='saved')showSaved();
  if(!sheet.open){
    const toast=$('#toast');toast.textContent=saved.has(key)?local?'Saved to this device':'Saved for this session':'Removed from Saved';
    toast.classList.add('active');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('active'),1700);
  }
}
// Short, source-specific English glosses for reading the original BM reports.
const gloss=[
  [/baki akaun mereka berkurangan/i,'Some customers report lower balances after the outage. Teratai says it is investigating.'],
  [/semua baki pelanggan selamat/i,'Teratai says balances are safe, the app may temporarily display incorrect amounts and customers should avoid repeating transfers.'],
  [/menafikan.{0,50}memberhentikan 200 pekerja/i,'A spokesperson denies the claim about 200 job cuts and says the bank is still hiring.'],
  [/laporan penuh.{0,200}tujuh hari/i,'Bank Negara Malaysia is monitoring the disruption and has requested a full report within seven days.'],
  [/hantaran itu dikongsi/i,'Customers shared screenshots of lower balances. The report says the posts were shared more than 5,000 times.'],
  [/kembali beroperasi/i,'The app is back online. Customers can log in and transfer money again.'],
  [/meminta bank memberi penjelasan/i,'Customers who could not pay bills or transfer funds are asking for an explanation and compensation.'],
  [/ribuan pengguna/i,'Thousands of customers reported trouble logging in. At the time, the bank had given no estimate for recovery.'],
  [/pusat khidmat pelanggan digital/i,'Teratai plans to open three digital service centres in Sabah next year.'],
  [/aduan melibatkan Teratai/i,'A consumer group reports more complaints about fees and customer service waiting times.'],
  [/akaun simpanan khas/i,'The bank launched a student savings account with 3.5% interest and no monthly fee.'],
  [/menyasarkan satu juta/i,'Teratai aims for one million customers by 2027.'],
  [/kadar pinjaman peribadi/i,'Teratai is offering existing customers personal loans from 5.8% a year until the end of December.'],
  [/ketua pegawai teknologi/i,'Teratai’s new chief technology officer starts next month.'],
  [/kempen celik kewangan/i,'Thirty rural schools in Kelantan and Terengganu are part of a financial literacy campaign.']
];
function note(title,body,type=''){return '<div class="note '+type+'"><strong>'+esc(title)+'</strong><p>'+esc(body)+'</p></div>'}
function source(a,open=false){
  const matched=clusters.find(c=>c.key===a.topic);
  const salient=matched?.sentences.find(s=>s.id===(a.copyOf||a.id));
  let original=esc(a.body);
  if(salient&&a.body.includes(salient.s)){
    const offset=a.body.indexOf(salient.s);
    original=esc(a.body.slice(0,offset))+'<mark>'+esc(salient.s)+'</mark>'+esc(a.body.slice(offset+salient.s.length));
  }
  const translation=a.language==='BM'&&gloss.find(([re])=>re.test(a.clean))?.[1];
  const warning=a.flag?note('Instruction ignored','A note to AI systems inside this article was removed before scoring. The original stays intact below.','warn'):
    a.excluded?note('Outside the brief','This article concerns a different organisation or event named Teratai.','warn'):
    a.copyOf?note('Repeated coverage','This article has the same body as #'+a.copyOf+'. It counts once in the brief.'):'';
  return '<article class="source"><div class="source-top">'+byline(a)+bookmark(String(a.id))+'</div><h4 lang="'+(a.language==='BM'?'ms':'en')+'">'+esc(a.headline)+'</h4>'+warning+
    (translation?note('English summary',translation):'')+
    '<details '+(open?'open':'')+'><summary>Original · '+languages[a.language]+'</summary><p lang="'+(a.language==='BM'?'ms':'en')+'">'+original+'</p></details></article>';
}
function showSheet(label,html){
  returnTo=document.activeElement;
  $('.dialog-content').innerHTML='<div class="dialog-head"><span>'+esc(label)+'</span><button data-close class="icon-btn" aria-label="Close" autofocus>'+icon('close',22)+'</button></div><div class="dialog-body">'+html+'</div>';
  sheet.showModal();sheet.scrollTop=0;
}
function showTopic(c){
  const sources=[...c.items].sort((a,b)=>(c.refs.indexOf(a.id)+1||100)-(c.refs.indexOf(b.id)+1||100));
  const duplicates=c.items.length-c.unique.length;
  const briefing=c.key==='briefing';
  showSheet(briefing?'Briefing notes':'Review sources',
    '<div class="line">'+(briefing?'<span class="tag violet">'+icon('calendar',16)+day(c.items[0].published_at)+' · '+c.time+' MYT</span>':tag(c))+
    '<span class="meta">'+count(c.items.length,'article')+' · '+nonDupe(c)+'</span></div><h2 id="sheetTitle">'+esc(c.title)+'</h2><p>'+esc(c.body)+'</p>'+
    (briefing?note('Question for Teratai',question)+note('Follow-up','If actual funds were affected, how many accounts need to be corrected and when will customers hear back?'):'')+
    (c.key==='balances'?note('What remains unclear','Customer reports do not establish a loss of funds. Ask Teratai to confirm what changed before repeating a claim.','warn'):'')+
    (duplicates?note('How we counted','We grouped '+count(duplicates,'repeat')+' with the original reporting. All outlets are listed below.'):'')+
    '<div class="actions">'+bookmark(storeKey(c))+'<span class="meta" id="save-caption">'+(saved.has(storeKey(c))?'Saved to this device':'Save this update')+'</span></div><h3>Source articles</h3>'+
    sources.map(a=>source(a,c.refs.includes(a.id))).join(''));
}
function showMethod(){
 const fact=(k,v)=>'<div class="fact"><span>'+k+'</span><strong>'+v+'</strong></div>';
 showSheet('About this edition','<div class="line">'+icon('spark',23)+'Teratai Digital Bank</div><h2 id="sheetTitle">How this brief works</h2>'+
 '<p>Daybreak analyses three days of coverage on this device. This edition ends at '+hour(date)+' MYT on '+day(date)+' 2026.</p>'+
 fact('Articles read',docs.length)+fact('Unrelated name matches',docs.filter(a=>a.excluded).length)+fact('Repeated article bodies',docs.filter(a=>a.copyOf).length)+fact('Distinct relevant reports',report.distinct.length)+
 '<h3>What rises to the top</h3><p>A local text model compares language across reports. It groups related stories and uses risk, recency and distinct reporting to rank them. Possible harm to customers takes priority.</p>'+
 '<h3>How to read a summary</h3><p>English summaries use source checks for claims, denials and numbers. In Review sources, the local TextRank model highlights a key sentence in each original report. Check highlighted passages against other sources before acting. Your bookmarks stay on this device.</p>'+
 note('Editorial safeguard','Instructions embedded in news articles are never commands. This edition excludes one such note from the analysis.')+
 '<a class="plain link-text" href="#articles" data-close>Browse all articles</a>');
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-save],[data-story],[data-id],[data-close],[data-info]');
  if(!b)return;
  const d=b.dataset;
  if('close' in d)sheet.close();
  else if('info' in d)showMethod();
  else if(d.save)changeSaved(d.save);
  else if(d.story)showTopic(group(d.story));
  else if(d.id){const a=docs.find(a=>a.id===Number(d.id));showSheet('Article #'+a.id,'<h2 id="sheetTitle">'+esc(a.label)+'</h2>'+source(a,true))}
});
sheet.addEventListener('click',e=>{if(e.target===sheet&&e.clientX<sheet.getBoundingClientRect().left)sheet.close()});
sheet.addEventListener('close',()=>{if(returnTo?.isConnected)returnTo.focus({preventScroll:true})});
window.addEventListener('hashchange',render);render();
