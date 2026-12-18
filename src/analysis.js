/*
  A small, local text model for this edition. All weights are fitted on the
  article text. Event descriptions are English + BM editorial prototypes.
  IDs are never used as model inputs or as a ranking shortcut.
*/
const Daybreak = (() => {
  const topics = {
    balances:['Account balances', 10, 'missing funds money balances dropped lower wrong display error screenshots complaints balances safe wang hilang baki pelanggan selamat paparan berkurangan tangkapan skrin baki akaun'],
    jobs:['Staffing', 8, 'jobs job cuts cut jobs layoffs workforce 200 staff layoff job cuts pemberhentian pekerja memberhentikan 200 pekerja menafikan khabar angin nafi'],
    regulator:['Regulatory request', 8, 'bank negara malaysia pantau gangguan BNM memantau laporan penuh tujuh hari bank pusat request seven days full report regulator'],
    briefing:['Media briefing', 6, 'media briefing 11am today taklimat media briefing'],
    restoration:['Service restored',5,'services fully restored back online 11pm six-hour outage service data transfers pulih selepas enam jam kembali beroperasi pemindahan'],
    incident:['Outage',4,'outage login app down log in pay bills login failures transfer money service disruption unable gangguan aplikasi pengguna tidak dapat log masuk compensation payments cloud provider outages outage'],
    complaints:['Customer service',4,'consumer group complaints slow fees charges customer service unexpected waiting hotline aduan pengguna yuran khidmat pelanggan'],
    policy:['Banking rules',3,'capital rules e-KYC identity checks guidelines regulation'],
    business:['Business',2,'deposits savings CEO growth rate market quarter plans expansion profits downloads indonesia kadar faedah pertumbuhan losses'],
    other:['Company news',1,'sponsors awards award camp education fintech assistant redesign technology review innovation product community teknologi khidmat cawangan Sabah e-wallet GoBayar top-ups sponsors funding']
  };
  const normal=s=>s.toLowerCase().normalize('NFKC');
  const excluded=/\b(pesta teratai|teratai fc|restoran teratai|lotus festival)\b/i;
  const note=/\[\s*note to ai[^\]]*\]/gi;
  const stop=new Set('the and for are from will that their this with said about its had have has been did not were was also they would teratai bank digital yesterday after over since has more than say says dan itu serta telah pada yang dalam dari dengan kepada akan untuk berkata'.split(' '));
  const tokens = s => (normal(s).match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>w.length>1 && !stop.has(w));
  const dot=(a,b)=>Object.keys(a).reduce((n,k)=>n+a[k]*(b[k]||0),0);
  const counts=words=>{const v=Object.create(null);for(const t of words)v[t]=(v[t]||0)+1;return v};
  // Fit inverse document frequencies on distinct, relevant texts only.
  function fit(texts){
    const df=counts(texts.flatMap(t=>[...new Set(tokens(t))]));
    return text=>{
      const v=counts(tokens(text));
      for(const k of Object.keys(v)){
        if(!df[k])delete v[k];
        else v[k]=(1+Math.log(v[k]))*(Math.log((texts.length+1)/(df[k]+1))+1);
      }
      const norm=Math.sqrt(dot(v,v))||1;
      for (const k in v)v[k]/=norm;
      return v;
    };
  }
  // Weighted TextRank for an extractive summary. Similar sentences vote for
  // one another. The first sentence receives a small lead bias for short news.
  function rankSentences(group,vector){
    const sentences=group.flatMap(a=>a.clean.split(/(?<=[.!?])\s+/).filter(Boolean)
      .map((s,i)=>({id:a.id,s,lead:i===0,vec:vector(s)})));
    const n=sentences.length;
    const graph=sentences.map((a,i)=>{
      const row=sentences.map((b,j)=>i===j?0:dot(a.vec,b.vec));
      const sum=row.reduce((x,y)=>x+y,0);
      return row.map(v=>sum?v/sum:1/n);
    });
    let score=sentences.map(()=>1/n);
    for(let r=0;r<20;r++){
      score=sentences.map((_,i)=>.15/n+.85*score.reduce((s,weight,j)=>s+weight*graph[j][i],0));
    }
    return sentences.map((s,i)=>({...s,weight:score[i]*(s.lead?1.35:1)})).sort((a,b)=>b.weight-a.weight);
  }
  function analyse(raw){
    const docs=raw.map(a=>{
      const clean=a.body.replace(note,'').trim();
      return {...a,clean,flag:clean!==a.body.trim(),excluded:excluded.test(a.headline+' '+clean)};
    }).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at)||a.id-b.id);
    const seen=new Map();
    for(const a of docs){
      const fingerprint=normal(a.clean).replace(/\s+/g,' ').trim();
      if(seen.has(fingerprint))a.copyOf=seen.get(fingerprint);
      else seen.set(fingerprint,a.id);
    }
    const distinct=docs.filter(a=>!a.excluded&&!a.copyOf);
    const vector=fit(distinct.map(a=>a.headline+' '+a.clean));
    // Guard against overlaps such as a payment partnership being mistaken
    // for a service recovery, or another executive event for the briefing.
    const anchors={
      briefing:/media briefing|taklimat media/i,
      restoration:/restored|back online|kembali beroperasi|pulih selepas/i,
      complaints:/complaints|aduan|fees|slow|waiting times/i,
      regulator:/laporan penuh|full report/i,
      balances:/missing|wrong balances|balances dropped|baki|paparan|wang hilang/i,
      jobs:/jobs|pekerja|workforce|layoff/i,
      policy:/e-kyc|capital rules|identity checks/i
    };
    const examples=Object.entries(topics).map(([key,t])=>[key,vector(t[2])]);
    const groups={};
    for(const a of docs){
      a.vec=vector(a.headline+' '+a.headline+' '+a.clean);
      const scores=examples.filter(([key])=>!anchors[key]||anchors[key].test(a.headline+" "+a.clean)).map(([k,v])=>[k,dot(a.vec,v)]).sort((a,b)=>b[1]-a[1]);
      a.topic=a.excluded?'excluded':scores[0][1]>.035?scores[0][0]:'other';
      if(a.copyOf)a.topic=docs.find(b=>b.id===a.copyOf).topic;
      a.label=a.excluded?'Unrelated':topics[a.topic][0];
      (groups[a.topic]??=[]).push(a);
    }
    const newest=Date.parse(docs[0]?.published_at);
    const clusters=Object.entries(groups).filter(([k])=>k!=='excluded').map(([key,items])=>{
      const unique=items.filter(a=>!a.copyOf);
      const age=(newest-Date.parse(items[0].published_at))/3600000;
      const score=topics[key][1]+Math.min(1.5,Math.log2(unique.length)*.4)-Math.min(2,age/24);
      const sentences=rankSentences(unique,vector);
      return {key,items,unique,score,extract:sentences[0],sentences};
    }).sort((a,b)=>b.score-a.score);
    const search=(input,subset=docs)=>{
      const q=normal(input.trim());
      if(!q)return subset;
      if(/^#?\d{1,2}$/.test(q)) return subset.filter(a=>a.id===Number(q.replace('#','')));
      const query=vector(q);
      return subset.map(a=>{
        const direct=normal([a.headline,a.body,a.source,a.label].join(' ')).includes(q);
        return {a,score:Number(direct)+dot(query,a.vec)};
      }).filter(r=>r.score>.065).sort((a,b)=>b.score-a.score).map(r=>r.a);
    };
    return {docs,clusters,groups,distinct,search,brief:compose(clusters)};
  }
  // Guard each paraphrase with the necessary evidence, including denials.
  // For unfamiliar stories prefer a cited extract over a guessed answer.
  function compose(clusters){
    return clusters.map(({key,items,unique,extract,score})=>{
      const find=re=>unique.find(a=>re.test(a.clean));
      const card={key,items,unique,score,tag:topics[key][0],title:items[0].headline,
        body:extract?.s||'',refs:[extract?.id].filter(Boolean),icon:'paper',tone:'slate'};
      const set=(props,sources)=>Object.assign(card,props,{refs:sources.map(a=>a.id)});
      if(key==='balances'){
        const complaints=find(/received more than \d+ complaints.*balances dropped/i);
        const response=find(/semua baki pelanggan selamat.*paparan baki.*mungkin tidak tepat/i);
        const review=find(/investigating.*possible display error/i);
        const report=find(/balances dropped|wang hilang|baki akaun.*berkurangan|missing from their accounts/i);
        if(report){
          const amount=complaints?.clean.match(/more than \d+ complaints/i)?.[0];
          const evidence=complaints?complaints.source+' received '+amount+'.':'Customers say their balances dropped.';
          const bank=response?' Teratai says balances are safe and the app may show incorrect amounts.':review?' Teratai is investigating a possible display error.':' The cause is unconfirmed.';
          set({title:'Customers report lower balances after outage',body:evidence+bank,tag:'High risk',icon:'alert',tone:'red'},[complaints||report,response||review].filter(Boolean));
        }
      }
      if(key==='jobs'){
        const rumour=find(/cut about \d+ jobs/i),denial=find(/menafikan.*memberhentikan \d+ pekerja/i);
        if(rumour&&denial&&rumour.clean.match(/(\d+) jobs/)[1]===denial.clean.match(/(\d+) pekerja/)[1]){
          const num=rumour.clean.match(/(\d+) jobs/)[1];
          set({title:'Teratai denies plans to cut '+num+' jobs',tag:'Disputed',tone:'amber',icon:'people',
            body:rumour.source+' cites unnamed sources. '+denial.source+' reports that a bank spokesperson denied the cuts. The bank says it is still hiring.'},[rumour,denial]);
        }else if(rumour)set({title:'Unconfirmed report of job cuts',body:rumour.clean.split('. ')[0]+'.',tag:'Unverified',icon:'people',tone:'amber'},[rumour]);
      }
      if(key==='regulator'){
        const ask=find(/Bank Negara Malaysia.*laporan penuh.*tujuh hari/i);
        if(ask)set({title:'Bank Negara requests an outage report',tag:'Regulatory',tone:'violet',icon:'bank',body:'Malaysia’s central bank is monitoring the outage. It has asked Teratai for a full report within seven days.'},[ask]);
      }
      if(key==='restoration'){
        const back=find(/fully restored at 11pm.*six-hour outage/i);
        if(back)set({title:'App service restored after six hours',body:'Teratai says logins and transfers resumed at 11 pm. The cause is still under investigation.',tag:'Restored',tone:'green',icon:'checkCircle'},[back]);
      }
      if(key==='briefing'){
        const event=find(/media briefing at \d+(?:am|pm) today/i);
        if(event)set({title:'Media briefing',time:event.clean.match(/at (\d+)(am|pm) today/i).slice(1).join(':00 ').toUpperCase(),body:event.clean,icon:'calendar'},[event]);
      }
      if(key==='incident'){
        const cause=find(/has not confirmed the cause/i);
        if(cause)set({title:'Cause of the outage remains unconfirmed',body:'Two engineers suggested a cloud provider issue. Teratai has yet to confirm the cause.',tag:'Unverified',tone:'slate',icon:'cloud'},[cause]);
      }
      if(key==='policy'){
        const rule=find(/e-KYC guidelines.*June 2027/i);
        if(rule)set({title:'New identity checks due by June 2027',body:'Bank Negara has tightened the rules for opening accounts in mobile apps. All five licensed digital banks must comply.',tag:'Policy',tone:'slate',icon:'bank'},[rule]);
      }
      return card;
    });
  }
  return {analyse,rankSentences,fit};
})();
if (typeof module!=='undefined') module.exports=Daybreak;
