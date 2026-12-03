/* Meridian Service Desk: Early warning. Illustrative leading signals of service quality degradation while the SLA still looks healthy,
   and the governance review that decides what to do about them.
   Conceptual governance contribution: Otis Louis (preventive governance of emerging performance deterioration). */
"use strict";
const EW_CREDIT='Conceptual governance contribution: Otis Louis';
const EW_IDEA='This refers to the preventive governance approach demonstrated here: recognising emerging deterioration, making accountable decisions and validating the response. Early warning metrics in general are common practice.';
const EW_TWO='The SLA target and the signal rules are two different thresholds. A service can meet its SLA target while several signal rules are triggered.';
/* Wording suggested by Otis Louis, so an improved metric is not mistaken for proof of causation. */
const EW_AFTER='The illustrative follow-up shows improved conditions. In a real environment, further assessment would be required to establish whether the intervention contributed to that improvement.';
const EW_WATCHED='Here the decision was to keep watching, so no intervention was made that could explain it.';
const EW_WIN=28; // days in each comparison window
const EW_RULES=[
  {k:'repeat',l:'Repeat incidents',s:'Repeats',d:'The same symptom on the same service, compared with the previous four weeks',rule:'Up by half or more, and at least 5'},
  {k:'mttr',l:'Time to resolve',s:'Time to fix',d:'Average time to resolve that symptom',rule:'Up by a quarter or more'},
  {k:'wa',l:'Workaround reuse',s:'Workaround',d:'How often the desk applied a known error workaround instead of a fix',rule:'Applied 5 or more times'},
  {k:'reopen',l:'Reopened incidents',s:'Reopens',d:'Incidents for that symptom that were closed, then reopened',rule:'2 or more'}];
const EW_FLOW=['Flagged','Validated','Exposure assessed','Decision made','Action taken','Outcome reviewed','Lesson kept'];
const EW_SHORT=['Flagged','Validated','Exposure','Decision','Action','Outcome','Lesson'];
const EW_DECIDE=[
  ['watch','Keep watching','Costs nothing now. The risk is that the trend carries on and becomes a disruption. Set a date to look again.'],
  ['problem','Raise a problem','Investigates the cause before anyone changes anything. It needs a problem owner’s time.'],
  ['change','Raise a change','Fast if the cause is already clear. Without evidence of the cause, it risks fixing the wrong thing.'],
  ['csi','Log an improvement','Right when the cause is a way of working rather than a fault. Slower to show results.']];
const EW_OWNERS=['M. Lim (Trade Matching service owner)','P. Lee (problem manager)','J. Ong (application support lead)'];
const EW_SVC='Trade Matching',EW_SYM='Confirmations stuck in the matching retry queue';

/* ---------- sample data: one service whose quality is slipping while its SLA holds ---------- */
function ewSeed(D,now){
  if(D.ewr&&D.ewr.length)return;
  const sq=t=>{D.seq[t]=(D.seq[t]||1000)+1;return t+String(D.seq[t]).padStart(7,'0')};
  const grp=GROUP_OF[EW_SVC];
  const ke={id:sq('PRB'),type:'PRB',ews:1,ewAgo:60,title:'Recurring: '+EW_SYM.toLowerCase(),service:EW_SVC,priority:'P3',status:'Known error',group:grp,assignee:'J. Ong',created:0,resolved:null,links:[],
    rootCause:'Capacity',knownError:true,workaround:'Release the retry queue manually from the matching operations console',notes:[]};
  const chg={id:sq('CHG'),type:'CHG',ews:1,ewAgo:24,title:'Upgrade the matching engine to version 8.2',service:EW_SVC,changeType:'Normal',risk:'Medium',status:'Closed',group:grp,assignee:'R. Kumar',created:0,planned:0,resolved:0,outcome:'Successful',links:[],notes:[]};
  const app=D.ci.find(c=>c.service===EW_SVC&&c.cls==='Application');if(app)chg.ci=app.id;
  D.items.push(ke,chg);
  // [days ago, hours to resolve, reopened]
  const I=[[50,1.8],[41,2.0],[33,2.4],[26,2.6],[22,3.0],[19,3.1],[15,3.3],[12,3.5,1],[9,3.6],[5,3.9,1],[2,4.2]];
  I.forEach(([ago,h,re],i)=>{
    const t={id:sq('INC'),type:'INC',ews:1,ewAgo:ago+.3,ewDur:h,title:EW_SYM,service:EW_SVC,impact:2,urgency:2,priority:'P3',status:'Closed',group:grp,assignee:['J. Ong','A. Tan','L. Chen'][i%3],
      caller:['Wei Jie Lau','Priya Iyer','Tom Hughes','Mei Ling Goh'][i%4],created:0,resolved:0,links:[ke.id],ke:ke.id,reopened:re||0,notes:[]};
    if(app)t.ci=app.id;ke.links.push(t.id);D.items.push(t)});
  D.ewr=[{kind:'EWR',id:'EWR-0001',service:EW_SVC,symptom:EW_SYM,status:'Flagged',created:0,notes:[],links:[]}];
  ewRetime(D,now);
}
/* Keeps the seeded pattern inside the last eight weeks, however long ago the data was generated. */
function ewRetime(D,now){
  const items=D.items.filter(t=>t.ews);if(!items.length)return;
  items.forEach(t=>{t.created=now-t.ewAgo*DAY;const nt=[];
    if(t.type==='INC'){t.resolved=t.created+t.ewDur*HR;t.status=now-t.resolved>3*DAY?'Closed':'Resolved';
      nt.push({t:t.created,who:'Service Desk',text:`Logged by ${t.caller} by phone`},{t:t.created+.4*HR,who:'Service Desk',text:`Assigned to ${t.group}`},
        {t:t.created+.8*HR,who:t.assignee,text:'Known error workaround applied: released the retry queue from the operations console'});
      if(t.reopened)nt.push({t:t.created+(t.ewDur-1.2)*HR,who:t.caller,text:'Reopened: confirmations stuck again after the queue was released'});
      nt.push({t:t.resolved,who:t.assignee,text:'Applied known-error workaround'})}
    else if(t.type==='CHG'){t.planned=t.created;t.resolved=t.created+3*HR;t.created-=7*DAY;
      nt.push({t:t.created,who:t.assignee,text:'Request for change raised (normal, medium risk)'},{t:t.created+3*DAY,who:'Change Advisory Board',text:'Approved at CAB'},{t:t.resolved,who:t.assignee,text:'Implemented. Outcome: Successful'})}
    else{nt.push({t:t.created,who:'Problem Manager',text:'Raised from incident trend review'},{t:t.created+2*DAY,who:t.assignee,text:'Root cause identified: Capacity. The retry queue fills when confirmation volumes peak'},
        {t:t.created+3*DAY,who:t.assignee,text:'Known error published. Workaround: '+t.workaround})}
    t.notes=nt});
  (D.ewr||[]).forEach(r=>{if(!r.created||r.status==='Flagged')r.created=now-2*HR});
}

/* ---------- signals ---------- */
const ewIncs=(svc,s,e)=>DB.items.filter(t=>t.type==='INC'&&t.service===svc&&t.created>=s&&t.created<e);
const ewMttr=L=>{const r=L.filter(t=>t.resolved);return r.length?avg(r.map(t=>(t.resolved-t.created)/HR)):0};
function ewSymptom(svc,sym,now){
  const cur=ewIncs(svc,now-EW_WIN*DAY,now+1).filter(t=>t.title===sym),prev=ewIncs(svc,now-2*EW_WIN*DAY,now-EW_WIN*DAY).filter(t=>t.title===sym);
  const v={repeat:[prev.length,cur.length],mttr:[ewMttr(prev),ewMttr(cur)],wa:[prev.filter(t=>t.ke).length,cur.filter(t=>t.ke).length],reopen:[prev.filter(t=>t.reopened).length,cur.filter(t=>t.reopened).length]};
  const hit={repeat:cur.length>=5&&cur.length>=prev.length*1.5,mttr:!!(prev.length&&cur.length&&v.mttr[1]>=v.mttr[0]*1.25),wa:v.wa[1]>=5,reopen:v.reopen[1]>=2};
  return {sym,cur,prev,v,hit,n:Object.values(hit).filter(Boolean).length};
}
/* One row per service: its most worrying symptom, and whether the SLA still looks healthy. */
function ewScan(now){
  now=now||Date.now();(DB.ewr||[]).forEach(ewRename);
  return SVC.map(svc=>{
    const titles=[...new Set(ewIncs(svc,now-EW_WIN*DAY,now+1).map(t=>t.title))];
    const sy=titles.map(s=>ewSymptom(svc,s,now)).sort((a,b)=>b.n-a.n||b.cur.length-a.cur.length)[0]||ewSymptom(svc,'',now);
    const res=DB.items.filter(t=>t.type==='INC'&&t.service===svc&&t.resolved&&t.resolved>=now-EW_WIN*DAY);
    const sla=incStats(res).sla;const slaOk=!res.length||sla>=90;
    const level=sy.n>=3?'risk':sy.n===2?'watch':'stable';
    const rv=(DB.ewr||[]).find(r=>r.service===svc&&r.status!=='Closed');
    return {svc,...sy,sla,slaOk,res:res.length,level,rv};
  });
}
const ewLevel=r=>r.level==='risk'?(r.slaOk?'<span class="pill st-bad">SLA met, stability at risk</span>':'<span class="pill st-bad">At risk, SLA already missed</span>'):r.level==='watch'?'<span class="pill st-hold">Watch</span>':r.slaOk?'<span class="pill st-done">Stable</span>':'<span class="pill st-hold" title="The SLA report already shows this one">SLA missed</span>';
const ewFmt=(k,x)=>k==='mttr'?(x?fmtDur(x):'—'):String(x);

/* ---------- report tab ---------- */
function dashEarly(){
  const now=Date.now();const rows=ewScan(now);const risk=rows.filter(r=>r.level==='risk');
  return `<div class="calc" id="ewCredit" style="display:block;font-size:13px"><b>An illustration, not a predictive model.</b> These rules run on demo data to show how leading signals can lead to accountable governance decisions. A signal is a reason to look, not proof of a cause.
    <div class="t-meta" style="margin-top:6px">${EW_CREDIT}. ${esc(EW_IDEA)}</div></div>
  <div class="tiles">${tile('Services meeting incident SLA',rows.filter(r=>r.slaOk).length,'/'+rows.length,'last 4 weeks, target 90%','ok')}${tile('SLA met, stability at risk',risk.filter(r=>r.slaOk).length,'','3 or more signals moving the wrong way',risk.length?'crit':'ok')}${tile('On watch',rows.filter(r=>r.level==='watch').length,'','2 signals','neutral')}${tile('Reviews open',(DB.ewr||[]).filter(r=>r.status!=='Closed'&&r.status!=='Flagged').length,'','being governed')}</div>
  <section class="panel" id="ewTable"><div class="panel-head"><h2>Leading signals by service</h2><span class="muted">Last 4 weeks against the 4 weeks before · the most worrying symptom per service</span></div>
  <div class="tablewrap"><table><thead><tr><th>Service</th><th>SLA met</th><th>Symptom</th>${EW_RULES.map(r=>`<th class="num" title="${esc(r.l)}">${r.s}</th>`).join('')}<th>Reading</th></tr></thead><tbody>
  ${rows.map(r=>`<tr class="${r.level!=='stable'?'click':''}" ${r.level!=='stable'?`data-ewsvc="${esc(r.svc)}" tabindex="0"`:''}><td style="white-space:nowrap"><b>${esc(r.svc)}</b><div class="t-meta">${SVC_TIER[r.svc]}</div></td>
    <td><span class="sla ${r.slaOk?'met':'breached'}">${r.res?r.sla+'%':'—'}</span></td><td><div class="clip" style="max-width:13ch" title="${esc(r.sym)}">${esc(r.sym||'—')}</div></td>
    ${EW_RULES.map(x=>`<td class="num"><span class="${r.hit[x.k]?'sla breached':'muted'}" style="white-space:nowrap">${ewFmt(x.k,r.v[x.k][0])} → ${ewFmt(x.k,r.v[x.k][1])}</span></td>`).join('')}
    <td>${ewLevel(r)}${r.rv&&r.rv.status!=='Flagged'?`<div class="t-meta">Review: ${esc(r.rv.status)}</div>`:''}</td></tr>`).join('')}</tbody></table></div></section>
  <section class="panel" id="ewRules"><div class="panel-head"><h2>The rules</h2><span class="muted">Deliberately simple and visible, so anyone can challenge them</span></div>
  <div class="list">${EW_RULES.map(r=>`<div class="li" style="cursor:default"><span class="tag">${r.l}</span><div style="min-width:0"><div class="t-title">${esc(r.rule)}</div><div class="t-meta">${esc(r.d)}</div></div></div>`).join('')}</div>
  <div class="t-meta" style="margin-top:8px">${EW_TWO} One signal alone may not justify intervention. Three or more together, while the SLA is met, suggest a developing stability risk that deserves investigation, so the service is flagged for a governance review. Two is a watch.</div></section>`;
}

/* ---------- the governance review ---------- */
function ewGet(svc){
  DB.ewr=DB.ewr||[];let r=DB.ewr.find(x=>x.service===svc&&x.status!=='Closed');
  if(!r){const sy=ewScan().find(x=>x.svc===svc);r={kind:'EWR',id:'EWR-'+String(DB.ewr.length+1).padStart(4,'0'),service:svc,symptom:sy?sy.sym:'',status:'Flagged',created:Date.now(),notes:[],links:[]};DB.ewr.push(r);IDX.set(r.id,r)}
  return r;
}
/* Links the record created by the decision (problem, change or improvement) once it exists. */
function ewSync(r){
  if(r.status!=='Decision made'||!r.decision||r.decision==='watch')return;
  const at=r.decidedAt||0;
  const x=r.decision==='csi'?DB.csi.find(c=>c.created>=at&&c.service===r.service):DB.items.find(t=>t.type===(r.decision==='problem'?'PRB':'CHG')&&t.created>=at&&t.service===r.service);
  if(!x)return;r.action=x.id;if(!r.links.includes(x.id))r.links.push(x.id);r.status='Action taken';r.notes.push({t:Date.now(),who:'You (demo)',text:`Action taken: ${x.id} ${x.title}`});save();
}
/* Reviews saved in the browser before the stage was renamed. */
function ewRename(r){if(r.status==="Outcome verified")r.status="Outcome reviewed"}
function openEW(r){
  ewRename(r);
  ewSync(r);const now=Date.now();const sy=ewSymptom(r.service,r.symptom,now);const st=r.status;const svc=r.service;
  const kes=[...new Set(sy.cur.concat(sy.prev).map(t=>t.ke).filter(Boolean))].map(get).filter(Boolean);
  const chgs=DB.items.filter(t=>t.type==='CHG'&&t.service===svc&&t.outcome&&t.planned>=now-EW_WIN*DAY-14*DAY&&t.planned<=now).sort((a,b)=>b.planned-a.planned);
  const mis=DB.items.filter(t=>t.type==='INC'&&t.major&&t.service===svc&&t.created>=now-90*DAY);
  const dec=EW_DECIDE.find(d=>d[0]===r.decision);
  const acts=[];
  if(st==='Flagged')acts.push('<button class="btn primary" data-ew="valid">Confirm: a real pattern</button>','<button class="btn" data-ew="noise">Dismiss as noise</button>');
  if(st==='Validated')acts.push('<button class="btn primary" data-ew="exposure">Record exposure assessment</button>');
  if(st==='Exposure assessed')acts.push('<button class="btn primary" data-ew="decide">Record decision</button>');
  if(st==='Decision made')acts.push(r.decision==='watch'?'<button class="btn primary" data-ew="watchset">Set the next review date</button>':`<button class="btn primary" data-ew="act">${dec[1]}</button>`);
  if(st==='Action taken')acts.push('<button class="btn primary" data-ew="verify">Record the outcome six weeks later</button>');
  if(st==='Outcome reviewed')acts.push('<button class="btn primary" data-ew="lesson">Save the lesson as knowledge</button>');
  if(st==='Closed')acts.push('<button class="btn" data-ew="reopen">Reopen the review</button>');
  const sigRow=x=>`<tr><td><b>${x.l}</b><div class="t-meta">Rule: ${esc(x.rule.charAt(0).toLowerCase()+x.rule.slice(1))}</div></td><td class="num">${ewFmt(x.k,sy.v[x.k][0])}</td><td class="num"><span class="sla ${sy.hit[x.k]?'breached':'met'}">${ewFmt(x.k,sy.v[x.k][1])}</span></td>${r.after?`<td class="num"><span class="sla met">${ewFmt(x.k,r.after[x.k])}</span></td>`:''}</tr>`;
  openDrawer(`<div class="dhead"><div><span class="eyebrow mono">${r.id} · Early warning review</span><h2>${esc(svc)}: ${esc(r.symptom.toLowerCase())}</h2><div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><span class="pill st-${st==='Closed'?'closed':st==='Flagged'?'new':'prog'}">${esc(st)}</span><span class="tag">${sy.n} of 4 signals</span>${r.exposure?`<span class="tag">Exposure: ${r.exposure}</span>`:''}</div></div><button class="x" data-close="1" aria-label="Close">×</button></div>
  <div class="section ewlife"><span class="eyebrow">Governance lifecycle</span>${stepperHtml(EW_SHORT,EW_SHORT[st==='Closed'?(r.lesson?6:0):EW_FLOW.indexOf(st)])}${st==='Closed'&&!r.lesson?'<div class="t-meta" style="margin-top:6px">Closed without action: dismissed as noise.</div>':''}</div>
  ${acts.length?`<div class="actions">${acts.join('')}</div>`:''}
  ${r.decision?`<dl class="facts" id="ewDecided"><div><dt>Decision</dt><dd>${esc(dec[1])}</dd></div><div><dt>Owner</dt><dd>${esc(r.owner)}</dd></div>${r.action?`<div><dt>Action</dt><dd><button class="linkchip" data-open="${r.action}">${r.action}</button></dd></div>`:''}${r.lesson?`<div><dt>Lesson</dt><dd><button class="linkchip" data-open="${r.lesson}">${r.lesson}</button></dd></div>`:''}</dl>`:''}
  ${st==='Validated'?`<div class="section" id="ewExpBox"><span class="eyebrow">Business exposure</span><dl class="facts"><div><dt>Service tier</dt><dd>${SVC_TIER[svc]}</dd></div><div><dt>If it became an outage</dt><dd>${fmtMoney(SVC_COST[svc]||0)} an hour</dd></div><div><dt>Major incidents, 90 days</dt><dd>${mis.length}</dd></div><div><dt>SLA headroom</dt><dd>P3 target ${SLA.P3} h · now ${fmtDur(sy.v.mttr[1])} on average</dd></div></dl>
    <div class="field" style="margin-top:8px"><label for="ewExp">Exposure</label><select id="ewExp">${['High','Medium','Low'].map(x=>`<option ${x==='High'?'selected':''}>${x}</option>`).join('')}</select></div></div>`:''}
  ${st==='Exposure assessed'?`<div class="section" id="ewDecBox"><span class="eyebrow">Decide a proportionate response</span><div style="display:grid;gap:8px">${EW_DECIDE.map(([k,l,d])=>`<label class="check" style="align-items:flex-start"><input type="radio" name="ewdec" value="${k}" ${k==='problem'?'checked':''}> <span><b>${l}</b><span class="t-meta" style="display:block">${esc(d)}</span></span></label>`).join('')}</div>
    <div class="field" style="margin-top:8px"><label for="ewOwner">Accountable owner</label><select id="ewOwner">${EW_OWNERS.map(o=>`<option>${esc(o)}</option>`).join('')}</select></div></div>`:''}
  ${st==='Action taken'?`<div class="calc" id="ewWait"><span>Follow-up takes time. The demo can’t wait six weeks, so the button records <b>illustrative</b> readings of the same four signals. They are the same whatever was decided, and don’t measure the effect of the action.</span></div>`:''}
  <div class="section" id="ewSignals"><span class="eyebrow">Signals: “${esc(r.symptom)}”</span><div class="tablewrap"><table><thead><tr><th>Signal</th><th class="num">Before</th><th class="num">Last 4 wks</th>${r.after?'<th class="num">6 wks after*</th>':''}</tr></thead><tbody>${EW_RULES.map(sigRow).join('')}</tbody></table></div>
    <div class="t-meta" style="margin-top:6px">Incident SLA met on ${esc(svc)}: <b>${ewScan(now).find(x=>x.svc===svc).sla}%</b>. ${EW_TWO}</div>
    ${r.after?`<div class="calc" id="ewAfter" style="margin-top:8px"><span>* ${EW_AFTER}${r.decision==='watch'?' '+EW_WATCHED:''}</span></div>`:''}</div>
  <div class="section" id="ewEvidence"><span class="eyebrow">Evidence to validate</span>
    <div class="t-meta" style="margin-bottom:6px">Related records the signals point to. A correlation is not a cause: a person checks them before anyone acts.</div>
    <div class="ewev"><h4>Incidents, last 4 weeks (${sy.cur.length})</h4><div class="links">${sy.cur.map(t=>`<button class="linkchip" data-open="${t.id}">${t.id}</button>`).join('')||'—'}</div>
    <h4>Known error in use</h4>${kes.map(p=>`<div class="ewrow"><button class="linkchip" data-open="${p.id}">${p.id}</button><span>Workaround: ${esc(p.workaround)}</span></div>`).join('')||'<div class="t-meta">None</div>'}
    <h4>Changes to the service, last 6 weeks</h4>${chgs.map(t=>`<div class="ewrow"><button class="linkchip" data-open="${t.id}">${t.id}</button><span>${esc(t.title)} <span class="t-meta">· ${fmtD(t.planned)} · ${esc(t.outcome)}</span></span></div>`).join('')||'<div class="t-meta">None</div>'}
    <h4>Major incidents, last 90 days</h4>${mis.map(t=>`<div class="ewrow"><button class="linkchip" data-open="${t.id}">${t.id}</button><span>${esc(t.title)} <span class="t-meta">· ${fmtD(t.created)}</span></span></div>`).join('')||'<div class="t-meta">None</div>'}</div></div>
  <div class="section"><span class="eyebrow">History</span><ul class="timeline">${r.notes.slice().sort((x,y)=>y.t-x.t).map(n=>`<li><div class="when">${fmtDT(n.t)} · ${esc(n.who)}</div><div>${esc(n.text)}</div></li>`).join('')||'<li><div>Flagged by the early warning rules.</div></li>'}</ul></div>
  <div class="t-meta" style="margin-top:10px">${EW_CREDIT}.</div>`);
  markRec(r.id);
}
function ewRefresh(r){const s=$('#drawer').scrollTop;save();render();openEW(r);$('#drawer').scrollTop=s}
document.addEventListener('click',e=>{
  const row=e.target.closest('[data-ewsvc]');if(row){openEW(ewGet(row.dataset.ewsvc));return}
  const b=e.target.closest('[data-ew]');if(!b)return;const r=get($('#drawer').dataset.id);if(!r||r.kind!=='EWR')return;
  const now=Date.now(),me='You (demo)',k=b.dataset.ew;const log=t=>r.notes.push({t:now,who:me,text:t});const to=s=>{r.status=s};
  if(k==='valid'){to('Validated');log('Validated: the incidents share one symptom and one workaround, and the increase coincides with a recent change. Treated as a real pattern, not yet a proven cause');feed('SIGNAL',`${r.id} ${r.service}: early warning validated`,r.id)}
  else if(k==='noise'){to('Closed');log('Dismissed as noise: no action');feed('SIGNAL',`${r.id} ${r.service}: dismissed as noise`,r.id)}
  else if(k==='reopen'){to('Flagged');r.lesson=null;r.after=null;r.decision=null;r.action=null;r.exposure=null;log('Review reopened')}
  else if(k==='exposure'){r.exposure=($('#ewExp')||{}).value||'High';to('Exposure assessed');log(`Exposure assessed as ${r.exposure}: ${SVC_TIER[r.service]} service, ${fmtMoney(SVC_COST[r.service]||0)} an hour if it became an outage`)}
  else if(k==='decide'){const d=$('input[name="ewdec"]:checked');r.decision=d?d.value:'problem';r.owner=($('#ewOwner')||{}).value||EW_OWNERS[0];r.decidedAt=now;to('Decision made');
    log(`Decision: ${EW_DECIDE.find(x=>x[0]===r.decision)[1].toLowerCase()}. Accountable owner: ${r.owner}`);feed('SIGNAL',`${r.id} ${r.service}: ${EW_DECIDE.find(x=>x[0]===r.decision)[1].toLowerCase()}`,r.id)}
  else if(k==='watchset'){r.action=null;to('Action taken');log(`Keep watching: review again on ${fmtD(now+14*DAY)}`)}
  else if(k==='act'){const sy=ewSymptom(r.service,r.symptom,now);const ids=sy.cur.map(t=>t.id);const desc=`Early warning ${r.id}: ${sy.n} of 4 leading signals while the SLA is met.`;
    if(r.decision==='problem'){openDrawer(createForm('PRB',{title:`Investigate: rising ${r.symptom.toLowerCase()}`,service:r.service,priority:'P2',links:ids}));bindCreate();return}
    if(r.decision==='change'){openDrawer(createForm('CHG',{title:`Fix: ${r.symptom.toLowerCase()}`,service:r.service,changeType:'Normal',risk:'Medium',desc}));bindCreate();return}
    openDrawer(csiForm({title:`Reduce ${r.symptom.toLowerCase()}`,source:'Problem trend',service:r.service,value:'High',effort:'Medium',measure:`${r.symptom}: ${sy.cur.length} in 4 weeks → 2 in 4 weeks`}));updateCsiQuad();return}
  else if(k==='verify'){r.after={repeat:2,mttr:1.6,wa:1,reopen:0};to('Outcome reviewed');log('Outcome six weeks later (illustrative): repeats 2, time to resolve 1.6 h, workaround used once, no reopens. '+EW_AFTER+(r.decision==='watch'?' '+EW_WATCHED:''));feed('SIGNAL',`${r.id} ${r.service}: outcome reviewed, improved conditions (illustrative)`,r.id)}
  else if(k==='lesson'){DB.seq.KB=(DB.seq.KB||10500)+1;const sy=ewSymptom(r.service,r.symptom,now);const d=EW_DECIDE.find(x=>x[0]===r.decision);
    const kb={kind:'KB',id:'KB'+String(DB.seq.KB).padStart(7,'0'),title:`Early warning lesson: ${r.symptom.toLowerCase()} on ${r.service}`,category:'Lesson learned',audience:'IT staff',service:r.service,status:'Published',author:'You (demo)',updated:now,views:0,helpful:100,uses:0,steps:[],links:[r.id].concat(r.action?[r.action]:[]),
      issue:`${sy.n} of 4 leading signals moved together while the incident SLA was met: repeat incidents, time to resolve, workaround reuse and reopens.`,
      env:`${r.service} (${SVC_TIER[r.service]}).${r.service===EW_SVC?' The pattern coincided with a matching engine upgrade, which was not established as the cause.':''}`,
      resolution:`Validated the pattern, assessed exposure as ${r.exposure}, chose to ${d[1].toLowerCase()} with ${r.owner} accountable. ${EW_AFTER}${r.decision==='watch'?' '+EW_WATCHED:''}`,
      cause:'Use this next time the same signals line up: check recent changes first, and prefer finding the cause over adding more workarounds.'};
    DB.kb.push(kb);IDX.set(kb.id,kb);r.lesson=kb.id;r.links.push(kb.id);to('Closed');log(`Lesson kept as knowledge article ${kb.id}`);feed('KB',`${kb.id} published: ${kb.title}`,kb.id)}
  ewRefresh(r);toast(`${r.id} updated`);
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-ewsvc]'))openEW(ewGet(e.target.dataset.ewsvc))});
