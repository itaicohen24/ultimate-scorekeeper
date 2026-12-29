// Google Sheets link. Google itself is replaced by a small stand-in, because the
// tests cannot log in to a real account.
const fs=require('fs'),path=require('path');
require('./lib.cjs')(async({phone,ok,FS,shots,owner})=>{
const season={},flat=r=>(r.values||[]).map(v=>Object.values(v.userEnteredValue||{})[0]??'');let trashed=false;
const calls=[];let file=null,fail=null,popup='ok';
const adm=await phone('Admin',{serviceWorkers:'block',viewport:{width:390,height:760}},async p=>{
  const real=fs.readFileSync(path.join(__dirname,'../docs/sdk-13.5.1/firebase-auth.js'),'utf8');
  await p.route('**/firebase-auth-real.js',r=>r.fulfill({contentType:'text/javascript',body:real}));
  await p.route('**/firebase-auth.js',r=>r.fulfill({contentType:'text/javascript',body:`export * from './firebase-auth-real.js';export async function reauthenticateWithPopup(u,p){const r=await window.__popup(p.getScopes());if(r!=='ok')throw{code:r};return{user:u,providerId:'google.com',_tokenResponse:{providerId:'google.com',oauthAccessToken:'test-token'}}}`}));
  await p.exposeFunction('__popup',s=>{calls.push('popup '+s);return popup});
  await p.route('https://sheets.googleapis.com/**',r=>{const q=r.request(),u=new URL(q.url());calls.push(q.method()+' '+decodeURIComponent(u.pathname+u.search)+' '+q.headers().authorization);
    if(q.method()==='OPTIONS')return r.fulfill({status:204});const cors={'access-control-allow-origin':'*'};
    if(fail)return r.fulfill({status:fail[0],headers:cors,json:fail[1]});
    if(u.pathname==='/v4/spreadsheets/file-1:batchUpdate')return r.fulfill({headers:cors,json:{}});
    if(u.pathname.includes('season-')){const S=season[u.pathname.match(/season-\d+/)[0]];
      if(u.pathname.endsWith(':batchUpdate')){for(const x of q.postDataJSON().requests){if(x.appendCells)S.find(t=>t.id===x.appendCells.sheetId).rows.push(...x.appendCells.rows.map(flat));if(x.deleteDimension){const g=x.deleteDimension.range;S.find(t=>t.id===g.sheetId).rows.splice(g.startIndex,g.endIndex-g.startIndex)}}return r.fulfill({headers:cors,json:{}})}
      if(u.pathname.endsWith(':batchGet'))return r.fulfill({headers:cors,json:{valueRanges:u.searchParams.getAll('ranges').map(x=>{const[,n,a]=x.match(/^'(.*)'!(.*)$/),R=S.find(t=>t.title===n).rows;return{values:a==='1:1'?[R[0]]:R.map(v=>[v[a.charCodeAt(0)-65]??''])}})}});
      return r.fulfill({headers:cors,json:{sheets:S.map(t=>({properties:{sheetId:t.id,title:t.title}}))}})}
    if(q.method()==='POST'&&q.postDataJSON().properties.title.includes('season')){const k='season-'+(Object.keys(season).length+1),f=q.postDataJSON();season[k]=f.sheets.map(x=>({id:x.properties.sheetId,title:x.properties.title,rows:x.data[0].rowData.map(flat)}));return r.fulfill({headers:cors,json:{spreadsheetId:k}})}
    if(q.method()==='POST'){file=q.postDataJSON();return r.fulfill({headers:cors,json:{spreadsheetId:'file-1'}})}
    if(u.pathname.endsWith(':batchGet'))return r.fulfill({headers:cors,json:{valueRanges:u.searchParams.getAll('ranges').map(x=>{const n=x.match(/^'(.*)'!A1:B200$/)[1].replace(/''/g,"'");return{values:rows[n]}})}});
    return r.fulfill({headers:cors,json:{sheets:Object.keys(rows).map(title=>({properties:{title,sheetType:'GRID'}}))}})});
  await p.route('https://www.googleapis.com/drive/**',r=>{const q=r.request(),u=new URL(q.url()),m=q.method(),id=u.pathname.split('/files/')[1],cors={'access-control-allow-origin':'*','access-control-allow-methods':'*','access-control-allow-headers':'*'};
    if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});if(noDrive)return r.fulfill({status:403,headers:cors,json:{error:{errors:[{reason:'accessNotConfigured'}]}}});
    if(m==='POST'){const k='folder-'+(++made);folders[k]=q.postDataJSON();return r.fulfill({headers:cors,json:{id:k}})}
    if(m==='PATCH'){moves.push([id,u.searchParams.get('addParents'),u.searchParams.get('removeParents')]);where=u.searchParams.get('addParents');return r.fulfill({headers:cors,json:{id}})}
    if(id.startsWith('folder'))return folders[id]?r.fulfill({headers:cors,json:{trashed:false}}):r.fulfill({status:404,headers:cors,json:{}});
    return r.fulfill({headers:cors,json:u.searchParams.get('fields')==='trashed'?{trashed}:{parents:[where]}})});
});
let rows={},noDrive=true,made=0,where='root',folders={},moves=[];
await owner(adm);await adm.c('admin');await adm.c('new-team');await adm.fill('#t-name',"TEL AVIV CHILLI'S");await adm.fill('#t-list','7 מאיה בר\n12 נועם');await adm.c('save-team');await adm.has("CHILLI'S");
popup='auth/popup-closed-by-user';await adm.c('new-file');ok('closing the Google window changes nothing',await adm.waitForSelector('[data-a=new-file]').then(()=>file===null));popup='ok';
fail=[403,{error:{details:[{reason:'SERVICE_DISABLED'}]}}];await adm.c('new-file');ok('says when the Sheets API is off',await adm.has('Google Sheets API is not turned on'));fail=null;
if(shots)await adm.screenshot({path:shots+'/dr-1.png',fullPage:true});
await adm.c('new-file');ok('file kept when the Drive API is off',await adm.has('Google Drive API is not turned on')&&await adm.has('Open the roster file'));noDrive=false;
await adm.c('to-folder');ok('existing file moves into the folder',await adm.has('Moved to the')&&JSON.stringify(moves)==='[["file-1","folder-1","root"]]'&&folders['folder-1'].name==='Ultimate scorekeeper',JSON.stringify(moves));
ok('move button goes away',await adm.waitForFunction(()=>!document.querySelector('[data-a=to-folder]')).then(()=>true,()=>false));
await adm.c('new-file-ask');await adm.c('new-file');ok('new file reuses the folder',await adm.has('Roster file created in')&&made===1);
delete folders['folder-1'];await adm.c('new-file-ask');await adm.c('new-file');ok('deleted folder is made again',await adm.waitForFunction(()=>!document.body.innerText.includes('Creating the roster')).then(()=>made===2));
ok('asks only for files the app makes',calls.filter(c=>c.startsWith('popup')).every(c=>c==='popup profile,https://www.googleapis.com/auth/drive.file'));
const tab=file.sheets[0],cells=tab.data[0].rowData.map(r=>r.values.map(v=>Object.values(v.userEnteredValue||{})[0]));ok('tab, headers and players',tab.properties.title==="TEL AVIV CHILLI'S"&&JSON.stringify(cells)===JSON.stringify([['מספר','שם מלא'],[7,'מאיה בר'],[12,'נועם']]),JSON.stringify(cells));
await adm.c('import');rows={};ok('empty file explained',await adm.has('no players in the roster file'));
rows={"TEL AVIV CHILLI'S":[['מספר','שם מלא'],['7','מאיה בר'],['12','נועם']],'PHANTOMS':[['מספר','שם מלא'],['4','דנה לוי'],['','גל'],[],['4','עומרי, כהן']],'Empty':[['מספר','שם מלא']]};
await adm.c('import');ok('preview',await adm.has('New team')&&await adm.has('No change')&&await adm.has('Same number used twice: 4')&&!(await adm.innerText('.sheet')).includes('Empty'));if(shots)await adm.screenshot({path:shots+'/dr-2.png'});
await adm.c('import-yes');ok('imported',await adm.has('1 team imported')&&await adm.has('3 players'));
const pops=calls.filter(c=>c.startsWith('popup')).length;rows["TEL AVIV CHILLI'S"].push(['9','טל']);await adm.c('import');ok('second change found',await adm.has('Updated'));ok('no new login within the hour',calls.filter(c=>c.startsWith('popup')).length===pops);await adm.c('import-yes');
await adm.waitForTimeout(300);const j=await(await fetch(`${FS}/teams`,{headers:{Authorization:'Bearer owner'}})).json();ok('no duplicate teams',j.documents.length===2);
ok('token is never stored',await adm.evaluate(()=>!JSON.stringify({...localStorage}).includes('test-token')));
// season sheet
await adm.c('new-day');await adm.fill('#e-note','מפגש 2');await adm.click('.chips >> text="PHANTOMS"').catch(()=>{});await adm.click('.chips >> text="TEL AVIV CHILLI\'S"');
for(const k of['0-0','1-0']){await adm.selectOption(`#s-${k}-a`,{label:"TEL AVIV CHILLI'S"});await adm.selectOption(`#s-${k}-b`,{label:'PHANTOMS'})}
await adm.c('save-day');const dayId=await adm.evaluate(()=>JSON.parse(localStorage.getItem('ultimate-scorekeeper-2')).day),back=()=>adm.click('.page [data-a^="day:"], .bar [data-a^="day:"]');
const play=async(k,n)=>{await adm.click(`[data-a$="_${k}"]`);await adm.c('recv:0');await adm.c('start');await adm.c('goal');await adm.c('p:1');await adm.c('p:0');await adm.c('turn');await adm.c('block');await adm.c('p:2');for(let i=1;i<n;i++){await adm.c('goal');await adm.c('close')}await adm.c('menu');await adm.c('sure:end');await adm.c('end')};
await play('0-0',2);await back();await adm.c('export:'+dayId);ok('nothing to export before confirming',await adm.has('No confirmed final scores')&&!Object.keys(season).length);
await adm.click('[data-a$="_0-0"]');await adm.c('sure:confirm');await adm.c('confirm');await back();await adm.c('export:'+dayId);ok('export reports what was left out',await adm.has('Exported 1 game. 1 without'),await adm.innerText('#toast'));
const T=()=>Object.fromEntries(Object.values(season).at(-1).map(t=>[t.title,t.rows])),S1=T();
ok('games row',JSON.stringify(S1.Games[1])===JSON.stringify([S1.Games[1][0],'League','מפגש 2',1,1,"TEL AVIV CHILLI'S",2,0,'PHANTOMS',0,1,0,dayId+'_0-0']),JSON.stringify(S1.Games));
const iso=await adm.evaluate(()=>{const d=new Date();return Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(1899,11,30))/864e5)});ok('date is a real date',S1.Games[1][0]===iso,S1.Games[1][0]+' '+iso);
ok('player rows',S1['Player stats'].length===4&&S1['Player stats'].slice(1).map(x=>x.slice(3,9).join('|')).join(' / ')==="TEL AVIV CHILLI'S|7|מאיה בר|0|1|0 / TEL AVIV CHILLI'S|12|נועם|1|0|0 / TEL AVIV CHILLI'S|9|טל|0|0|1",JSON.stringify(S1['Player stats']));
ok('log rows in order',S1['Game log'].slice(1).map(x=>x[4]).join()==='Goal,Turnover,Goal,Game ended',JSON.stringify(S1['Game log']));ok('totals formula',S1['Season totals'][0][0].startsWith('=QUERY('));
await play('1-0',1);await adm.c('sure:confirm');await adm.c('confirm');await back();if(shots)await adm.screenshot({path:shots+'/dr-3.png',fullPage:true});
Object.values(season)[0].find(t=>t.id===1).title='משחקים';await adm.c('export:'+dayId);ok('second export',await adm.has('Exported 2 games.'));const S2=T();
ok('no duplicate rows, renamed tab still found',S2['משחקים'].length===3&&S2['Player stats'].length===7&&S2['Game log'].length===8&&new Set(S2['משחקים'].map(x=>x[12])).size===3,JSON.stringify([S2['משחקים'].length,S2['Player stats'].length,S2['Game log'].length]));
trashed=true;await adm.c('export:'+dayId);ok('deleted season sheet is noticed',await adm.has('Create a new season sheet?'));trashed=false;await adm.evaluate(()=>document.querySelector('#toast').textContent='');await adm.click('[data-a^="export-new"]');ok('new season sheet made',await adm.waitForFunction(()=>document.body.innerText.includes('Exported 2 games.')&&!document.querySelector('.sheet')).then(()=>true,()=>false)&&Object.keys(season).length===2);const seasonRows=JSON.stringify(season);
// custom game from saved teams, exported to its own file
await adm.c('days');await adm.c('home');await adm.c('custom');for(const[x,n]of[['a',"TEL AVIV CHILLI'S"],['b','PHANTOMS']]){await adm.c('load-team:'+x);if(shots&&x==='a')await adm.screenshot({path:shots+'/dr-5.png'});await adm.click(`.sheet >> text="${n}"`)}
ok('Load team fills the form',await adm.$eval('#f-a',x=>x.value)==="TEL AVIV CHILLI'S"&&(await adm.$eval('#f-ra',x=>x.value)).includes('מאיה בר')&&await adm.$eval('#f-b',x=>x.value)==='PHANTOMS');
await adm.fill('#f-target','9');await adm.fill('#f-half','5');await adm.fill('#f-cap','40');await adm.c('preset-new');await adm.fill('#p-name','אימון קצר');await adm.c('preset-save');await adm.fill('#f-target','3');await adm.fill('#f-half','0');
if(shots)await adm.screenshot({path:shots+'/dr-4.png',fullPage:true});await adm.c('presets');if(shots)await adm.screenshot({path:shots+'/dr-6.png'});await adm.click('.sheet >> text="אימון קצר"');ok('preset loads',await adm.$eval('#f-target',x=>x.value)==='9'&&await adm.$eval('#f-half',x=>x.value)==='5'&&await adm.$eval('#f-cap',x=>x.value)==='40');
file=null;where='root';const before=moves.length;await adm.c('make');ok('preset rules used',await adm.has('5, for 7 min'));await adm.c('recv:1');await adm.c('start');await adm.c('goal');await adm.c('p:0');await adm.c('close');await adm.c('menu');await adm.c('sure:end');await adm.c('end');await adm.c('export-game');ok('custom game exported',await adm.has('Open the exported file'));
const flatTabs=()=>file.sheets.map(x=>[x.properties.title,x.data[0].rowData.map(flat)]);
ok('own file, named by date and teams',/^custom game \d\d\.\d\d\.\d\d TEL AVIV CHILLI'S vs PHANTOMS$/.test(file.properties.title),file.properties.title);ok('only log and stats',JSON.stringify(flatTabs().map(x=>x[0]))==='["Game log","Player stats"]');
ok('stats row',JSON.stringify(flatTabs()[1][1][1])==='["PHANTOMS",4,"דנה לוי",1,0,0]',JSON.stringify(flatTabs()[1][1]));ok('log rows',flatTabs()[0][1].slice(1).map(x=>x[1]).join()==='Goal,Game ended');
ok('season sheet untouched',JSON.stringify(season)===seasonRows);ok('file goes into the folder',moves.length===before+1);
file=null;await adm.evaluate(()=>document.querySelector('#toast').textContent='');await adm.c('export-game');await adm.has('Game exported');ok('exporting again updates the same file',file===null&&calls.some(c=>c.includes('/file-1:batchUpdate')));
// Callahan goals: every order of taps, checked against score, possession and turnovers, then undone
{const c=await phone('Callahan',{viewport:{width:390,height:760}}),st=()=>c.evaluate(()=>{const S=JSON.parse(localStorage.getItem('ultimate-scorekeeper-2')),g=S.games[S.g];return g.ev.map(e=>e.t+(e.k??'')+(e.p!=null?'p'+e.p:'')).join(' ')}),
 now=async()=>await c.score()+' '+(await c.innerText('.team.on span')),cal=async(k,p)=>{await c.c('menu');await c.c('callahan');await c.c('cal-team:'+k);if(p!=null)await c.c(p<0?'close':'p:'+p)},is=async(n,score,ev)=>{const a=await now(),b=await st();ok('Callahan: '+n,a===score&&b===ev,a+' / '+b)};
await c.c('custom');for(const[x,n,r]of[['a','Red','1 Ann\n2 Bob'],['b','White','3 Yan\n4 Zoe']]){await c.fill('#f-'+x,n);await c.fill('#f-r'+x,r)}await c.fill('#f-target','4');await c.fill('#f-half','3');await c.c('make');await c.c('recv:0');await c.c('start');
await c.c('menu');if(shots)await c.screenshot({path:shots+'/ca-1.png'});await c.c('callahan');if(shots)await c.screenshot({path:shots+'/ca-2.png'});await c.c('close');await is('cancel changes nothing','0-0 Red','');
await cal(1,1);await is('without Turnover','0-1 Red','turn0p1 goal1p1');await c.c('undo');await is('undo removes both','0-0 Red','');
await c.c('turn');await cal(1,0);await is('after Turnover, not counted twice','0-1 Red','turn0p0 goal1p0');await c.c('undo');await is('undo keeps the Turnover that was tapped','0-0 White','turn0p0');await c.c('undo');
await c.c('turn');await c.c('block');await c.c('p:1');await cal(1);await is('after Turnover and Block, player already known','0-1 Red','turn0p1 goal1p1');await c.c('undo');await c.c('undo');
await c.c('turn');await cal(0,-1);await is('thrown right back by the team that just got the disc, name skipped','1-0 White','turn0 turn1 goal0');await c.c('undo');await is('undo leaves the first turnover','0-0 White','turn0');await c.c('undo');
await cal(0,0);await is('app had the wrong team on offense','1-0 White','poss turn1p0 goal0p0');await c.c('undo');await is('undo restores that too','0-0 Red','');
await cal(1,-1);await c.c('menu');await c.click('.sheet [data-a="edit:1"]');await c.c('p:1');await is('name added later from the log','0-1 Red','turn0p1 goal1p1');await c.c('goal');await c.c('close');await is('normal goals continue as usual','1-1 White','turn0p1 goal1p1 goal0');
await cal(0,1);await cal(1,0);await cal(0,0);ok('Callahan can bring half time',await c.has('Half time'));await c.c('menu');ok('not offered at half time',await c.$eval('[data-a=callahan]',x=>x.disabled));await c.c('close');await c.c('resume');
await cal(0,0);ok('Callahan can win the game',await c.has('Red win'));const T=await c.$$eval('table',x=>x.map(t=>[...t.querySelectorAll('tbody tr')].map(r=>[...r.children].map(d=>d.textContent).join(' ')).join('|')));ok('stats: a goal and a block each, no assists',T[0]==='1 Ann 2 0 2|2 Bob 1 0 1|Not on roster 0 0 0'||T[0]==='1 Ann 2 0 2|2 Bob 1 0 1',JSON.stringify(T));}
const w=await phone('Player');await w.c('custom');await w.c('load-team:a');await w.click('.sheet >> text="PHANTOMS"');ok('teams available without login',(await w.$eval('#f-ra',x=>x.value)).includes('דנה לוי'));
await w.c('presets');ok('shared preset visible, not deletable',await w.has('אימון קצר')&&!await w.$('[data-a^="preset-del"]'));await w.c('close');await w.fill('#f-target','7');await w.fill('#f-half','4');await w.c('preset-new');await w.fill('#p-name','Mine');await w.c('preset-save');await w.reload();await w.c('presets');ok('own preset kept on the phone',await w.has('Mine'));await w.click('[data-a^="preset-del"]');ok('own preset deleted',!(await w.innerText('.sheet')).includes('Mine'));await w.c('close');
ok('visitor cannot share presets',await w.raw('presets','x',{name:'x',rules:{}})==='permission-denied');
await w.fill('#f-a','');await w.c('save-team-here:a');ok('team needs a name to be saved',await w.has('Give the team a name first'));
await w.fill('#f-a','קבוצת אימון');await w.fill('#f-ra','3 Noa\n8 גיל');await w.c('save-team-here:a');ok('team saved',await w.has('saved on this phone'));if(shots)await w.screenshot({path:shots+'/dr-8.png',fullPage:true});
await w.fill('#f-ra','3 Noa\n8 גיל\nTom');await w.c('save-team-here:a');ok('same name updates the team',await w.has('updated on this phone'));await w.reload();await w.c('load-team:b');ok('kept on the phone, once, beside league teams',(await w.$$('[data-a^="team-del"]')).length===1&&await w.has('League teams'));if(shots)await w.screenshot({path:shots+'/dr-9.png'});
await w.click('.sheet >> text="קבוצת אימון"');ok('own team loads',await w.$eval('#f-b',x=>x.value)==='קבוצת אימון'&&(await w.$eval('#f-rb',x=>x.value)).replace(/\t/g,' ')==='3 Noa\n8 גיל\nTom',await w.$eval('#f-rb',x=>x.value));
await adm.c('home');await adm.c('custom');await adm.c('load-team:a');ok('not visible on another phone',!(await adm.innerText('.sheet')).includes('קבוצת אימון'));await adm.c('close');
await w.c('load-team:b');await w.click('[data-a^="team-del"]');ok('own team deleted, league teams stay',!(await w.innerText('.sheet')).includes('קבוצת אימון')&&await w.has('PHANTOMS'));await w.c('close');
await w.fill('#f-a','Temp');await w.c('save-team-here:a');await w.fill('#f-target','7');await w.fill('#f-half','4');await w.selectOption('#f-per','half');if(shots){await w.setViewportSize({width:390,height:760});await w.evaluate(()=>scrollTo(0,0));await w.waitForTimeout(3500);await w.screenshot({path:shots+'/dr-10.png'})}
const form=()=>w.$$eval('.page input,.page textarea,.page select',x=>x.map(e=>e.value).join('|'));await w.c('clear-ask');await w.c('close');ok('Clear asks first',(await form()).startsWith('Temp|'));
await w.c('clear-ask');if(shots)await w.screenshot({path:shots+'/dr-11.png'});await w.c('clear-setup');ok('Clear empties teams and resets rules',await form()==='||||15|8|100|55|7|2|game',await form());await w.reload();ok('still clear after reopening',await form()==='||||15|8|100|55|7|2|game');
await w.c('clear-ask');ok('nothing to clear',await w.has('Nothing to clear'));await w.c('load-team:a');ok('saved teams survive Clear',(await w.innerText('.sheet')).includes('Temp'));await w.click('[data-a^="team-del"]');await w.c('close');await w.setViewportSize({width:844,height:390});
await w.fill('#f-a','PHANTOMS');await w.c('make');await w.c('recv:0');await w.c('start');await w.c('goal');await w.c('close');await w.c('menu');await w.c('sure:end');await w.c('end');ok('no export button without login',!await w.$('[data-a=export-game]')&&!!await w.$('[data-a=file]'));
const[dl]=await Promise.all([w.waitForEvent('download'),w.c('file')]),got=fs.readFileSync(await dl.path());if(shots)fs.writeFileSync(shots+'/game.xlsx',got);ok('stats file downloads without login',/^custom game \d\d\.\d\d\.\d\d PHANTOMS vs Team 2\.xlsx$/.test(dl.suggestedFilename())&&got.toString('utf8').includes('PHANTOMS'),dl.suggestedFilename());
const ph=await phone('iPhone',{hasTouch:true,isMobile:true,viewport:{width:390,height:760}},p=>p.addInitScript(()=>{navigator.canShare=d=>!!d.files;navigator.share=async d=>{window.__shared=d.files[0].name+' '+d.files[0].size}}));
await ph.c('custom');await ph.fill('#f-a','אדום/כחול <&>');await ph.fill('#f-ra','7 מאיה "M" & Co\n=1+1');await ph.fill('#f-b','לבן');await ph.c('make');await ph.c('recv:0');await ph.c('start');await ph.c('goal');await ph.c('p:0');await ph.c('p:1');await ph.c('turn');await ph.c('menu');await ph.c('sure:end');await ph.c('end');if(shots)await ph.screenshot({path:shots+'/dr-7.png'});await ph.c('file');
ok('phone gets the share menu',(await ph.waitForFunction(()=>window.__shared).then(x=>x.jsonValue())).startsWith('custom game'),await ph.evaluate(()=>window.__shared));
await ph.evaluate(()=>{navigator.canShare=()=>false});const[d2]=await Promise.all([ph.waitForEvent('download'),ph.c('file')]);if(shots)fs.writeFileSync(shots+'/hebrew.xlsx',fs.readFileSync(await d2.path()));ok('phones that cannot share download instead',d2.suggestedFilename().includes('לבן')&&!/[\/<>]/.test(d2.suggestedFilename()),d2.suggestedFilename());
await ph.c('home');await ph.c('custom');await ph.fill('#f-a','Red');await ph.fill('#f-ra','Ann\nBob\nCat\nDan\nEve');await ph.fill('#f-b','White');await ph.fill('#f-rb','Yan\nZoe');await ph.c('make');await ph.c('recv:0');await ph.c('start');
for(const[p,a]of[[3,1],[1],[3,4],[1],[1,0],[1],[2]]){await ph.c('goal');await ph.c('p:'+p);await ph.c(a==null?'close':'p:'+a)}await ph.c('turn');await ph.c('block');await ph.c('p:4');await ph.c('menu');await ph.c('sure:end');await ph.c('end');
const[d3]=await Promise.all([ph.waitForEvent('download'),ph.c('file')]),x3=fs.readFileSync(await d3.path(),'utf8').split('xl/worksheets/sheet2.xml')[2],order=[...x3.matchAll(/<row r="(\d+)">(.*?)<\/row>/g)].slice(1).map(r=>[...r[2].matchAll(/<(?:t [^>]*|v)>([^<]*)</g)].map(c=>c[1]).join(' '));
ok('stats sorted by goals, assists, blocks within each team',JSON.stringify(order)==='["Red Dan 2 0 0","Red Bob 1 1 0","Red Cat 1 0 0","Red Eve 0 1 1","Red Ann 0 1 0","White Zoe 3 0 0"]',JSON.stringify(order));
await adm.c('home');await adm.c('admin');await adm.c('new-day');await adm.c('presets');await adm.click('.sheet >> text="אימון קצר"');ok('preset works for league days',await adm.$eval('#r-target',x=>x.value)==='9');await adm.c('leave');await adm.c('leave-yes');
fail=[404,{}];await adm.c('import');ok('missing file explained',await adm.has('was not found'));fail=null;
// team names damaged by the earlier version
await fetch(`${FS}/teams?documentId=bad`,{method:'POST',headers:{Authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify({fields:{name:{stringValue:'<bdi>Flying camels</bdi>'},roster:{arrayValue:{values:[]}}}})});
await adm.waitForSelector('[data-a="edit-team:bad"]');ok('damaged name shown clean',!(await adm.innerText('body')).includes('bdi>'));await adm.c('edit-team:bad');ok('name box has only the name',await adm.$eval('#t-name',x=>x.value)==='Flying camels');
await adm.c('save-team');await adm.waitForTimeout(300);ok('saving repairs it',(await(await fetch(`${FS}/teams/bad`,{headers:{Authorization:'Bearer owner'}})).json()).fields.name.stringValue==='Flying camels');
const v=await phone('Visitor');ok('visitor cannot read settings',await v.evaluate(async()=>{const F=await import('./sdk-13.5.1/firebase-firestore.js'),A=await import('./sdk-13.5.1/firebase-app.js');try{await F.getDoc(F.doc(F.getFirestore(A.getApp()),'settings','drive'));return false}catch(e){return e.code==='permission-denied'}}));
ok('visitor cannot change settings',await v.raw('settings','drive',{rosters:'x'})==='permission-denied');
});
