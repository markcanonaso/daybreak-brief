'use strict';
const report=Daybreak.analyse(JSON.parse(document.getElementById('edition').textContent));
const {docs,brief,clusters}=report;
const $=s=>document.querySelector(s);
const sheet=$('#sheet'),main=$('#main');
const paths={
  prev:'M14.5 5.5 8 12l6.5 6.5',next:'M9.5 5.5 16 12l-6.5 6.5',
  pause:'M8.5 5.5v13m7-13v13',play:'M7 4.5v15L19 12Z',
  timeline:'M4 7h16M4 17h16M9 4v6m6 4v6',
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
  $('#nav').innerHTML=[['brief','sun','Morning brief'],['articles','paper','Articles'],['saved','bookmark','Saved']].map(([k,i,t])=>
    '<a href="#'+k+'" '+(page===k?'class="active" aria-current="page"':'')+'>'+icon(i)+t+'</a>').join('');
}
// Original editorial spot illustrations, all inline so the edition works offline.
function imageFor(c){
 const prints={
 jobs:'<path fill="#f4a56c" d="M0 0h140v96H0z"/><circle cx="98" cy="44" r="38" fill="#ffdb96"/><path fill="#cb6344" d="M0 27L48 7v89H0zM110 25l30-9v80h-30z"/><g fill="#914455"><circle cx="103" cy="44" r="12"/><path d="M80 92v-9q0-23 23-23t24 23v9Z"/><circle cx="31" cy="49" r="10"/><path d="M9 94v-5q0-27 22-27t22 27v5Z"/></g><g fill="#302641"><circle cx="69" cy="35" r="17"/><path d="M35 99v-9q0-34 34-34t34 34v9Z"/></g><path d="M57 56l12 22 11-22-10 3Z" fill="#ffe0ad"/>',
 regulator:'<path fill="#acbfdc" d="M0 0h140v96H0z"/><circle fill="#f3e8d6" cx="97" cy="27" r="21"/><path fill="#667aab" d="M0 74 140 36v60H0z"/><path d="M12 42 75 9l70 33v6H12z" fill="#253855"/><path d="M22 39 75 14l53 25z" fill="#f4ecd8"/><circle cx="75" cy="29" r="6" fill="#63749d"/><path fill="#364a71" d="M21 48h113v48H21z"/><path d="M29 49v39m23-39v39m23-39v39m23-39v39m23-39v39M16 93h120" stroke="#f8efde" stroke-width="12"/><path d="M34 49v39m23-39v39m23-39v39m23-39v39m23-39v39" stroke="#97a6c1" stroke-width="4"/>',
 restoration:'<path fill="#98c8ba" d="M0 0h140v96H0z"/><path fill="#4d9786" d="M0 33Q56 88 140 23v73H0z"/><g transform="rotate(14 70 50)"><rect x="42" y="6" width="59" height="107" rx="10" fill="#173343"/><rect x="46" y="11" width="51" height="96" rx="6" fill="#faf7e4"/><rect x="62" y="14" width="20" height="4" rx="2" fill="#153141"/><circle cx="71" cy="53" r="17" fill="#298271"/><path d="m62 53 6 6 12-13" fill="none" stroke="#fff" stroke-width="4"/><path d="M55 81h32m-28 7h24" stroke="#68a598" stroke-width="3"/></g>',
 incident:'<path fill="#bec3dd" d="M0 0h140v96H0z"/><circle fill="#f2d3bc" cx="102" cy="35" r="23"/><path fill="#60658e" d="M0 70q-1-25 25-27 19-39 52-14 28-5 33 24 20 1 19 20H0Z"/><path fill="#323962" d="M19 96Q10 65 47 65q16-23 41-5 26-8 35 15 15-6 17 1v20Z"/><path d="m65 41-12 28h14l-5 22 22-32H70l9-18z" fill="#ffcd77"/>'
 };
 if(!prints[c.key])return '<span class="round '+c.tone+'">'+icon(c.icon,22)+'</span>';
 return '<svg class="spot" aria-hidden="true" viewBox="0 0 140 96" preserveAspectRatio="xMidYMid slice">'+prints[c.key]+'</svg>';
}

/* The lead stays put. Only the secondary headline changes automatically. */
const headlines = [...other.slice(0,3),eventItem,group('policy'),other[3]].filter(Boolean);
let bulletinIndex=0, rotateTimer, hover=false, focusInTicker=false;
const mediaMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let paused=!!mediaMotion?.matches;
try{ paused=paused||localStorage.getItem('daybreak:pause')==='yes'; }catch{}
function wireText(item){
  const time=hour(item.items[0].published_at);
  const title=item.time?item.title+' at '+item.time+' MYT':item.title;
  return '<span class="headline-in"><time>'+time+'</time><span>'+esc(title)+'</span></span>';
}
function scheduleWire(){
  if(rotateTimer)clearTimeout(rotateTimer);
  if(paused||page!=='brief'||document.hidden||sheet.open||hover||focusInTicker)return;
  rotateTimer=setTimeout(()=>rotateWire(1),7600);
}
function rotateWire(step){
  const el=$('#headline');
  if(!el||page!=='brief')return;
  bulletinIndex=(bulletinIndex+step+headlines.length)%headlines.length;
  const c=headlines[bulletinIndex];
  el.dataset.story=c.key;el.innerHTML=wireText(c);
  $('#wireNum').textContent=(bulletinIndex+1)+' / '+headlines.length;
  scheduleWire();
}
function setMotion(stop,persist=false){
  paused=stop;
  if(persist)try{localStorage.setItem('daybreak:pause',paused?'yes':'no')}catch{}
  document.body.classList.toggle('motion-off',paused);
  const button=$('#pause');
  if(button){
    button.innerHTML=icon(paused?'play':'pause',17);
    button.title=paused?'Play headlines and motion':'Pause headlines and motion';
    button.setAttribute('aria-label',button.title);
  }
  scheduleWire();
}
function wire(){
  const item=headlines[bulletinIndex];
  return '<section class="wire" aria-label="Headlines from this edition"><div class="wrap wire-inner">'+
   '<span class="wire-flag"><span class="waves" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>Headlines</span>'+
   '<button id="headline" class="wire-news" aria-live="off" data-story="'+item.key+'">'+wireText(item)+'</button>'+
   '<div class="wire-controls"><span id="wireNum">'+(bulletinIndex+1)+' / '+headlines.length+'</span>'+
   '<button id="previous" aria-label="Previous headline">'+icon('prev')+'</button>'+
   '<button id="pause" aria-label="Pause headlines and motion">'+icon('pause',17)+'</button>'+
   '<button id="next" aria-label="Next headline">'+icon('next')+'</button></div></div></section>';
}
function bindWire(){
  const tape=$('.wire'), news=$('#headline');
  hover=false;focusInTicker=false;
  $('#previous').onclick=()=>rotateWire(-1);
  $('#next').onclick=()=>rotateWire(1);
  $('#pause').onclick=()=>setMotion(!paused,true);
  news.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;scheduleWire()}};
  news.onpointerleave=()=>{hover=false;scheduleWire()};
  news.onfocus=()=>{focusInTicker=true;scheduleWire()};
  news.onblur=()=>{focusInTicker=false;scheduleWire()};
  tape.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();rotateWire(e.key==='ArrowLeft'?-1:1);
    }
  };
  let start=null;
  news.ontouchstart=e=>{start=e.touches[0];hover=true;scheduleWire()};
  news.ontouchcancel=()=>{start=null;hover=false;scheduleWire()};
  news.addEventListener('touchend',e=>{
    hover=false;
    if(start){
      const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
      if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.7){
        if(e.cancelable)e.preventDefault();
        rotateWire(dx>0?-1:1);
      }
    }
    start=null;scheduleWire();
  },{passive:false});
  setMotion(paused);
}
mediaMotion?.addEventListener?.('change',e=>{if(e.matches)setMotion(true)});
document.addEventListener('visibilitychange',scheduleWire);

// All times in this view are publication times, never estimates of incident onset.
const milestones=[
  [34,'Login errors surface'],[30,'Customers report missed payments'],
  [28,'Access returns after six hours'],[57,'Bank flags a possible display issue'],
  [56,'Customers question their balances'],[21,'Central bank requests a report'],
  [55,'Teratai announces an 11 am briefing'],[18,'Watchdog MY reports over 40 complaints'],
  [7,'Teratai says it is investigating']
].map(([id,title])=>({article:docs.find(a=>a.id===id),title}))
 .filter(m=>m.article).sort((a,b)=>Date.parse(a.article.published_at)-Date.parse(b.article.published_at));
function openTimeline(){
  let last='';
  const steps=milestones.map(({article:a,title},i)=>{
    const d=day(a.published_at),newDay=d!==last;last=d;
    return (newDay?'<h3 class="day-rule">'+d+'</h3>':'')+
      '<details class="step" style="--i:'+i+'"><summary><time>'+hour(a.published_at)+'</time><span>'+esc(title)+'<small>'+esc(a.source)+' · #'+a.id+'</small></span>'+icon('down',17)+'</summary>'+
      '<div class="step-source">'+source(a,true)+'</div></details>';
  }).join('');
  showSheet('Outage timeline','<div class="kicker">Teratai Digital Bank</div><h2 id="sheetTitle" tabindex="-1">How the story unfolded</h2><p>Publication times in Malaysia. Open an update to read the original report.</p>'+steps);
}
function story(c){
  return '<div class="story"><button class="story-open" data-story="'+c.key+'">'+imageFor(c)+
    '<span class="topic-text"><span class="meta">'+tag(c)+'<span>'+nonDupe(c)+'</span><b>·</b>'+hour(c.items[0].published_at)+'</span>'+
    '<span class="row-title">'+esc(c.title)+'</span></span></button>'+bookmark(storeKey(c))+'</div>';
}
function showBrief(){
  main.innerHTML=wire()+'<div class="edition"><div><span class="greet">Good morning, Aisyah</span>'+overview+'</div>'+infoButton+'</div>'+
   '<section class="feature" aria-labelledby="lead"><div class="cover-text">'+
   '<div class="tags">'+tag(lead)+'<span class="bydesk">Top story</span></div>'+
   '<h1 id="lead"><button data-story="'+lead.key+'">'+esc(lead.title)+'</button></h1><p>'+esc(lead.body)+'</p>'+
   '<div class="actions"><button class="primary" data-story="'+lead.key+'">'+icon('layers',18)+'Review sources</button>'+bookmark(storeKey(lead))+'<span class="story-count">'+nonDupe(lead)+' · '+hour(lead.items[0].published_at)+' MYT</span></div></div>'+
   '<div class="feature-art"><button class="chronicle" data-timeline>'+icon('timeline',19)+'Outage timeline</button></div></section>'+
   '<div class="below">'+(eventItem?.time?'<aside class="appointment"><div class="kicker">'+icon('calendar',16)+'Up next</div><div class="time">'+eventItem.time+' <span>MYT</span></div>'+
   '<h2>Media briefing</h2><p>Ask whether customer funds were affected or only the displayed balances.</p>'+
   '<button class="plain" data-story="briefing">'+icon('book',17)+'Briefing notes</button></aside>':'')+
   '<section class="updates"><div class="section-head"><h2>More headlines</h2><a class="plain link-text" href="#articles">All articles</a></div>'+other.map(story).join('')+'</section></div>'+
   '<div class="foot"><span>Teratai Digital Bank &nbsp; · &nbsp; Internal use only</span><button data-info>'+icon('info',16)+'How this brief works</button></div>';
  $('.feature-art').prepend($('#city').content.cloneNode(true));
  bindWire();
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
  if(rotateTimer)clearTimeout(rotateTimer);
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
  if(!sheet.open)returnTo=document.activeElement;
  if(rotateTimer)clearTimeout(rotateTimer);
  $('.dialog-content').innerHTML='<div class="dialog-head"><span>'+esc(label)+'</span><button data-close class="icon-btn" aria-label="Close" autofocus>'+icon('close',22)+'</button></div><div class="dialog-body">'+html+'</div>';
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
  $('#sheetTitle')?.focus?.({preventScroll:true});
}
function showTopic(c){
  const sources=[...c.items].sort((a,b)=>(c.refs.indexOf(a.id)+1||100)-(c.refs.indexOf(b.id)+1||100));
  const duplicates=c.items.length-c.unique.length;
  const briefing=c.key==='briefing';
  const browse=[lead,...other];
  const position=browse.indexOf(c);
  const pager=position<0?'':'<div class="pager" aria-label="Browse brief"><button data-story="'+browse[(position+browse.length-1)%browse.length].key+'" aria-label="Previous story">'+icon('prev',18)+'Previous</button><span>'+(position+1)+' of '+browse.length+'</span><button data-story="'+browse[(position+1)%browse.length].key+'" aria-label="Next story">Next story'+icon('next',18)+'</button></div>';
  showSheet(briefing?'Briefing notes':'Review sources',
    pager+'<div class="line">'+(briefing?'<span class="tag violet">'+icon('calendar',16)+day(c.items[0].published_at)+' · '+c.time+' MYT</span>':tag(c))+
    '<span class="meta">'+count(c.items.length,'article')+' · '+nonDupe(c)+'</span></div><h2 id="sheetTitle" tabindex="-1">'+esc(c.title)+'</h2><p>'+esc(c.body)+'</p>'+
    (briefing?note('Question for Teratai',question)+note('Follow-up','If actual funds were affected, how many accounts need to be corrected and when will customers hear back?'):'')+
    (c.key==='balances'?note('What remains unclear','Customer reports do not establish a loss of funds. Ask Teratai to confirm what changed before repeating a claim.','warn'):'')+
    (duplicates?note('How we counted','We grouped '+count(duplicates,'repeat')+' with the original reporting. All outlets are listed below.'):'')+
    '<div class="actions">'+bookmark(storeKey(c))+'<button class="plain" id="save-caption" data-caption="'+storeKey(c)+'">'+(saved.has(storeKey(c))?'Saved':'Save this update')+'</button></div><h3>Source articles</h3>'+
    sources.map(a=>source(a,c.refs.includes(a.id))).join(''));
}
function showMethod(){
 const fact=(k,v)=>'<div class="fact"><span>'+k+'</span><strong>'+v+'</strong></div>';
 showSheet('About this edition','<div class="line">'+icon('spark',23)+'Teratai Digital Bank</div><h2 id="sheetTitle" tabindex="-1">How this brief works</h2>'+
 '<p>Daybreak analyses three days of coverage on this device. This edition ends at '+hour(date)+' MYT on '+day(date)+' 2026.</p>'+
 fact('Articles read',docs.length)+fact('Unrelated name matches',docs.filter(a=>a.excluded).length)+fact('Repeated article bodies',docs.filter(a=>a.copyOf).length)+fact('Distinct relevant reports',report.distinct.length)+
 '<h3>What rises to the top</h3><p>A local text model compares language across reports. It groups related stories and uses risk, recency and distinct reporting to rank them. Possible harm to customers takes priority.</p>'+
 '<h3>How to read a summary</h3><p>English summaries use source checks for claims, denials and numbers. In Review sources, the local TextRank model highlights a key sentence in each original report. Check highlighted passages against other sources before acting. Your bookmarks stay on this device.</p>'+
 note('Editorial safeguard','Instructions embedded in news articles are never commands. This edition excludes one such note from the analysis.')+
 '<a class="plain link-text" href="#articles" data-close>Browse all articles</a>');
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-save],[data-story],[data-id],[data-close],[data-info],[data-timeline],[data-caption]');
  if(!b)return;
  const d=b.dataset;
  if('close' in d)sheet.close();
  else if('timeline' in d)openTimeline();
  else if('info' in d)showMethod();
  else if(d.caption)changeSaved(d.caption);
  else if(d.save)changeSaved(d.save);
  else if(d.story)showTopic(group(d.story));
  else if(d.id){const a=docs.find(a=>a.id===Number(d.id));showSheet('Article #'+a.id,'<h2 id="sheetTitle" tabindex="-1">'+esc(a.label)+'</h2>'+source(a,true))}
});
sheet.addEventListener('click',e=>{if(e.target===sheet&&e.clientX<sheet.getBoundingClientRect().left)sheet.close()});
sheet.addEventListener('close',()=>{scheduleWire();if(returnTo?.isConnected)returnTo.focus({preventScroll:true})});
window.addEventListener('hashchange',render);render();
