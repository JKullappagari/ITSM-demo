/* Meridian Service Desk: walkthrough for early warning of service quality degradation.
   Conceptual governance contribution: Otis Louis. */
"use strict";
const ewAt=(id,s)=>{const r=get(id);return !!r&&(r.status==='Closed'?(r.lesson?EW_FLOW.length-1:-1):EW_FLOW.indexOf(r.status))>=EW_FLOW.indexOf(s)};
const ewRow=c=>ewScan().find(x=>x.svc===EW_SVC);

TOURS.push(
{id:'earlywarn',short:'Early warning',title:'SLA green, service degrading: act on early warning signals',role:'Service owner, problem manager, service review board',mins:7,
 modules:['Early warning','Incident','Known error','Change','Problem','Knowledge'],
 story:'Trade Matching meets its SLA, yet the same fault keeps coming back, takes longer to fix and is patched with the same workaround. Read the signals, validate them, decide a proportionate response with an owner, then review the outcome and keep the lesson.',
 credit:EW_CREDIT,
 setup(c){
   if(!DB.ewr)ewSeed(DB,Date.now());ewRetime(DB,Date.now());
   const r=DB.ewr.find(x=>x.id==='EWR-0001')||ewGet(EW_SVC);
   Object.assign(r,{status:'Flagged',decision:null,owner:null,action:null,after:null,lesson:null,exposure:null,decidedAt:null,notes:[],links:[]});
   DB.ewr.filter(x=>x!==r&&x.service===EW_SVC&&x.status!=='Closed').forEach(x=>{x.status='Closed'});reindex();c.ewr=r.id},
 steps:[
  {t:'The SLA says all is well',info:true,enter:()=>goView('dashboard-early'),
   b:c=>{const r=ewRow(c);return `On the SLA report, Trade Matching is fine: <b>${r.sla}%</b> of its incidents met their SLA in the last four weeks, against a 90% target. A monthly service review would move straight on. The <b>Early warning</b> report looks at the conditions behind that number.`},
   why:'An SLA measures results. It says nothing about whether the service is getting harder to keep running.',target:'#ewTable'},
  {t:'Simple rules, in plain sight',info:true,b:`Four leading signals, each with a rule anyone can read and challenge. ${EW_TWO} One signal alone may not justify intervention. Several together may indicate a developing stability risk that deserves investigation, and that is what gets flagged. This is an illustration on demo data, <b>not a predictive model</b>.`,target:'#ewRules'},
  {t:'Open the flagged service',b:'Trade Matching is flagged <b>SLA met, stability at risk</b>. Click its row to open the early warning review.',
   target:'#ewTable tr[data-ewsvc="Trade Matching"]',done:c=>inDrawer(c.ewr),show:c=>openDetail(c.ewr)},
  {t:'Read the signals together',info:true,rec:'ewr',b:'Over four weeks the same fault came back <b>8 times instead of 3</b>, the average fix went from about 2 hours to over 3, the workaround was used every time and two incidents were reopened. All four signal rules are triggered, yet each incident still met its 24-hour SLA target. That points to a service already deteriorating, not to a certain future failure.',target:'#ewSignals'},
  {t:'Check the evidence',info:true,rec:'ewr',b:'The signals point to related records: the incidents, the <b>known error</b> whose workaround keeps being used, a <b>matching engine upgrade</b> three weeks ago, and a past major incident that started with a queue backlog. Open any of them if you like: the next step brings you back to the review.',
   why:'Correlation is not cause. The upgrade may be the trigger, or a coincidence. That is why a person validates the signal before anyone acts.',target:'#ewEvidence'},
  {t:'Validate the signal',rec:'ewr',b:'The incidents share one symptom and one workaround, and the increase coincides with the upgrade. Click <b>Confirm: a real pattern</b>. If the records didn’t hang together, <b>Dismiss as noise</b> would close the review with no action.',
   target:'#drawer [data-ew="valid"]',done:c=>ewAt(c.ewr,'Validated'),show:c=>{openRec(c.ewr);clickSel('#drawer [data-ew="valid"]')}},
  {t:'Assess the business exposure',rec:'ewr',b:'Trade Matching is Tier 1 and an outage costs about S$60k an hour. Leave the exposure at <b>High</b> and click <b>Record exposure assessment</b>.',
   why:'Exposure decides how much effort a response deserves. The same signals on a Tier 3 service might only justify a watch.',
   target:'#ewExpBox',done:c=>ewAt(c.ewr,'Exposure assessed'),show:c=>{openRec(c.ewr);clickSel('#drawer [data-ew="exposure"]')}},
  {t:'Decide, proportionately, with an owner',rec:'ewr',b:'Four options, each with a trade-off. The cause isn’t proven, so changing the engine now would be a guess. Choose <b>Raise a problem</b>, keep <b>M. Lim</b> as the accountable owner, and click <b>Record decision</b>.',
   why:'Governance means someone owns the decision, and the response matches the evidence and the risk, neither ignoring the signal nor overreacting to it.',
   target:'#ewDecBox',done:c=>ewAt(c.ewr,'Decision made'),show:c=>{openRec(c.ewr);const x=$('input[name="ewdec"][value="problem"]');if(x)x.checked=true;clickSel('#drawer [data-ew="decide"]')}},
  {t:'Act on it',rec:'ewr',b:'Click <b>Raise a problem</b>. The eight recent incidents are already linked. Click <b>Create problem</b>.',wait:'create the problem',
   target:()=>$('#createForm[data-type="PRB"] button[type=submit]')||'#drawer [data-ew="act"]',
   done:c=>{const p=fresh('PRB',t=>t.service===EW_SVC);if(p)c.prb=p.id;return !!p},
   show:c=>{if(!$('#createForm[data-type="PRB"]')){openDetail(c.ewr);clickSel('#drawer [data-ew="act"]')}submitIf('#createForm')}},
  {t:'Back to the review',enter:c=>openDetail(c.ewr),rec:'ewr',info:true,b:c=>`The review now links to <span class="mono">${c.prb||'the problem'}</span>, so the decision, its owner and its action sit in one place. The problem follows the usual path: investigation, root cause, fix through change.`,target:'#ewDecided'},
  {t:'Review the outcome',rec:'ewr',enter:c=>openRec(c.ewr),b:'This is the step most often skipped. In real life you would wait four to six weeks. Click <b>Record the outcome six weeks later</b> to see illustrative readings of the same four signals. The demo shows the same readings whatever you decided.',
   why:'An improved metric is not proof of causation. The response may have helped, or conditions may have improved for another reason.',
   target:'#drawer [data-ew="verify"]',done:c=>ewAt(c.ewr,'Outcome reviewed'),show:c=>{openRec(c.ewr);clickSel('#drawer [data-ew="verify"]')}},
  {t:'Keep the lesson',rec:'ewr',b:`${EW_AFTER} Click <b>Save the lesson as knowledge</b>: what the signals were, what was decided, and what was observed, so the learning can inform future decisions.`,
   target:'#drawer [data-ew="lesson"]',done:c=>ewAt(c.ewr,'Lesson kept'),show:c=>{openRec(c.ewr);clickSel('#drawer [data-ew="lesson"]')}},
  {t:'From results to conditions',info:true,enter:()=>goView('dashboard-early'),b:`You governed the conditions behind the SLA, not only the SLA itself: signal, validation, exposure, decision, owner, action, outcome and lesson.<div class="t-meta" style="margin-top:8px">${EW_CREDIT}. ${EW_IDEA}</div>`,target:'#ewCredit'}
 ]}
);
TOUR_GROUPS[3][2].push('earlywarn');
