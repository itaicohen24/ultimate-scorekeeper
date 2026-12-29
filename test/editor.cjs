// Teams, league days, schedule, and both screen orientations
require('./lib.cjs')(async({phone,ok,FS,shots,owner})=>{
const[adm,a]=await Promise.all([phone('Admin'),phone('A')]);
ok('visitor cannot read saved teams',await a.evaluate(async()=>{const F=await import('./sdk-13.5.1/firebase-firestore.js'),A=await import('./sdk-13.5.1/firebase-app.js');try{await F.getDocs(F.collection(F.getFirestore(A.getApp()),'teams'));return false}catch(e){return e.code==='permission-denied'}}));
ok('visitor cannot save a team',await a.raw('teams','x',{name:'x',roster:[]})==='permission-denied');
await adm.setViewportSize({width:390,height:760});await owner(adm);await adm.c('admin');ok('no teams yet',await adm.has('No teams saved yet'));
const lists=['7 Maya Bar\n12 Noam\nTal 9','Number\tFirst name\tLast name\n4\tDana\tLevi\n5\tOmri\tGal','Name,Jersey\nRuth Paz,22\nIdo,3','Adam\nGal','#8 Shira\n8 Yoni','<img src=x>\t1'],names=['Alpha','Bravo','Cobra','Delta','Echo','<b>Fox'];
for(let i=0;i<6;i++){await adm.c('new-team');await adm.fill('#t-name',names[i]);await adm.fill('#t-list',lists[i]);if(i===1&&shots)await adm.screenshot({path:shots+'/e-team.png'});
  if(i===4)ok('duplicate number flagged',await adm.has('Same number used twice: 8'));await adm.c('save-team')}
const teams=async()=>{for(let i=0;i<20;i++){const j=await(await fetch(`${FS}/teams`,{headers:{Authorization:'Bearer owner'}})).json(),r={};for(const d of j.documents||[])r[d.fields.name.stringValue]=(d.fields.roster.arrayValue.values||[]).map(v=>v.mapValue.fields.n.stringValue+'/'+v.mapValue.fields.name.stringValue).join('|');if(Object.keys(r).length===6)return r;await adm.waitForTimeout(100)}return{}};
const T=await teams();ok('typed list',T.Alpha==='7/Maya Bar|12/Noam|9/Tal',T.Alpha);ok('spreadsheet columns, header skipped',T.Bravo==='4/Dana Levi|5/Omri Gal',T.Bravo);ok('csv, name first',T.Cobra==='22/Ruth Paz|3/Ido',T.Cobra);ok('names only',T.Delta==='/Adam|/Gal',T.Delta);
await adm.c('new-team');await adm.fill('#t-name','alpha');await adm.c('save-team');ok('duplicate name refused',await adm.has('already a team'));await adm.c('leave');ok('asks before leaving',await adm.has('Leave without saving?'));await adm.c('leave-yes');
await adm.c('new-day');for(const n of names)await adm.click(`.chips >> text="${n}"`);
await adm.c('save-day');ok('empty schedule refused',await adm.has('Add at least one game'));
await adm.c('auto');ok('6 teams, 3 games each',await adm.waitForFunction(()=>(document.body.innerText.match(/Alpha 3|Bravo 3|Cobra 3|Delta 3|Echo 3|Fox 3/g)||[]).length===6).then(()=>true,()=>false));
if(shots)await adm.screenshot({path:shots+'/e-day.png',fullPage:true});
await adm.reload();ok('draft survives reload',await adm.has('Alpha 3'));
const v=await adm.$eval('#s-0-0-a',x=>x.value);await adm.selectOption('#s-0-0-b',v);await adm.c('save-day');ok('same team twice refused',await adm.has('has the same team twice'));await adm.c('auto');
ok('cap longer than a round is flagged',await adm.has('Rounds start 80 minutes apart'));await adm.fill('#r-cap','70');ok('warning clears',!(await adm.innerText('body')).includes('minutes apart'));await adm.fill('#e-note','סבב 1 - מפגש 2');await adm.fill('#e-date','2030-03-04');await adm.fill('#r-target','11');await adm.fill('#r-half','6');await adm.c('save-day');ok('day saved and shown',await adm.has('League day - 04.03.30'));
await a.c('days');ok('visitor sees day',await a.has('League day - 04.03.30'));await a.click('[data-a^="day:"]');await a.waitForFunction(()=>!document.body.innerText.includes('Loading'));ok('visitor has no edit button',!await a.$('[data-a^="edit-day"]'));
const day=await a.evaluate(()=>JSON.parse(localStorage.getItem('ultimate-scorekeeper-2')).day);
await a.click('[data-a$="_0-0"]');ok('custom rules used',await a.has('Game to\n11')||await a.has('6, for 7 min'));
// the phone goes offline on the setup screen, then the admin changes every roster
await a.context().setOffline(true);await adm.c('days');await adm.c('home');await adm.c('admin');
for(const n of names){await adm.click(`.row >> text="${n}"`);await adm.fill('#t-list','1 New One\n2 New Two');await adm.c('save-team')}
await a.c('recv:0');await a.c('start');await a.c('goal');await a.c('p:0');await a.c('close');await a.context().setOffline(false);
await adm.c('edit-day:'+day);ok('score from an old roster is not lost',await adm.has('1 - 0'));ok('started game locked, no auto',!await adm.$('#s-0-0-a')&&!await adm.$('[data-a=auto]'));
await adm.c('fields:1');await adm.c('rounds:1');ok('round added',await adm.has('Round 5'));await adm.c('save-day');
ok('other games got the new roster',await(async()=>{await adm.click('[data-a$="_1-0"]');return adm.has('New One')})());await adm.click('[data-a^="day:"]');
await adm.click('[data-a$="_0-0"]');await adm.c('menu');await adm.c('delscore');await adm.c('delscore-yes');ok('score deleted for the phone too',await a.has('This game was removed'));
await adm.c('days');await adm.c('home');await adm.c('admin');await adm.c('new-day');ok('new day copies teams and rules',await adm.$$eval('.chips .pick[aria-pressed=true]',x=>x.length)===6&&await adm.$eval('#r-target',x=>x.value)==='11');await adm.c('leave');
// Hebrew names, pasted with the headers from the league's own sheet
await adm.c('new-team');await adm.fill('#t-name','הדיסקים');await adm.fill('#t-list','מספר\tשם מלא בעברית\n7\tמאיה בר-לב\n12\t\u200fנועם כהן\n23\tג׳וני אלכסנדרוביץ׳ לוי\n4\tDana Levi');
ok('Hebrew header skipped',await adm.has('4 players'));if(shots)await adm.screenshot({path:shots+'/he-team.png'});await adm.c('save-team');
await adm.c('new-day');await adm.click('.chips >> text="הדיסקים"');await adm.selectOption('#s-0-0-a',{label:'הדיסקים'});await adm.selectOption('#s-0-0-b',{label:'Alpha'});await adm.c('save-day');
await adm.click('[data-a$="_0-0"]');await adm.c('recv:0');await adm.c('start');await adm.c('goal');if(shots)await adm.screenshot({path:shots+'/he-goal.png'});await adm.c('p:2');await adm.c('p:0');
await adm.c('turn');if(shots)await adm.screenshot({path:shots+'/he-game.png'});await adm.c('block');await adm.c('p:1');if(shots){await adm.setViewportSize({width:844,height:390});await adm.screenshot({path:shots+'/he-wide.png'});await adm.setViewportSize({width:390,height:760})}
await adm.c('menu');if(shots)await adm.screenshot({path:shots+'/he-log.png'});ok('Hebrew names in the log',await adm.has('נועם כהן'));await adm.c('close');
ok('Hebrew font loaded',await adm.evaluate(()=>[...document.fonts].some(f=>f.family.includes('Heebo')&&f.status==='loaded')));
await adm.click('.bar [data-a^="day:"]');await adm.c('days');await adm.c('home');await adm.c('admin');const before=await adm.$$eval('[data-a^="delday:"]',x=>x.length);if(shots)await adm.screenshot({path:shots+'/he-admin.png'});
await adm.click('[data-a^="delday:"]');await adm.click('[data-a^="deldayYes"]');ok('day deleted from Manage league',await adm.waitForFunction(n=>document.querySelectorAll('[data-a^="delday:"]').length===n-1&&document.body.innerText.includes('Manage league'),before).then(()=>true,()=>false));
// both orientations, 22 players a side
const big=Array.from({length:22},(_,i)=>`${i+10} Player${i}`).join('\n'),p=await phone('Fit');await p.c('custom');await p.fill('#f-ra',big);await p.fill('#f-rb',big);await p.c('make');await p.c('recv:0');await p.c('start');
for(const[w,h]of[[320,500],[375,553],[390,664],[430,760],[568,270],[667,310],[844,340],[932,390],[820,1100]]){await p.setViewportSize({width:w,height:h});
  const m=()=>p.evaluate(()=>{const f=[];for(const e of document.querySelectorAll('.game button,.team,.break,#status')){const r=e.getBoundingClientRect();if(r.right>innerWidth+1||r.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+1||(e.tagName==='BUTTON'&&e.scrollHeight>e.clientHeight+1))f.push(e.dataset.a||e.className||e.id)}if(document.documentElement.scrollWidth>innerWidth)f.push('page');return f.join()});
  const x=await m();if(shots&&w===390){await p.c('turn');await p.c('block');await p.screenshot({path:shots+'/fit-block.png'});await p.c('close');await p.c('undo')}await p.c('goal');const y=await p.evaluate(()=>{const s=document.querySelector('.sheet'),b=s.querySelector('[data-a=close]').getBoundingClientRect();return s.scrollWidth>s.clientWidth?'wide':b.bottom>innerHeight?'hidden':''});if(shots&&[320,667].includes(w))await p.screenshot({path:`${shots}/fit-${w}-goal.png`});if(shots&&w===320){await p.c('p:0');await p.screenshot({path:shots+'/fit-assist.png'});await p.c('close');await p.c('undo')}else await p.click('.sheet [data-a=undo]');if(shots&&[320,667].includes(w))await p.screenshot({path:`${shots}/fit-${w}.png`});
  ok(`fits ${w}x${h}`,!x&&!y,x+' '+y)}
});
