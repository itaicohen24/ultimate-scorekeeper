// Google Sheets link. Google itself is replaced by a small stand-in, because the
// tests cannot log in to a real account.
const fs=require('fs'),path=require('path');
require('./lib.cjs')(async({phone,ok,FS,shots,owner})=>{
const calls=[];let file=null,fail=null,popup='ok';
const adm=await phone('Admin',{serviceWorkers:'block',viewport:{width:390,height:760}},async p=>{
  const real=fs.readFileSync(path.join(__dirname,'../docs/sdk-13.5.1/firebase-auth.js'),'utf8');
  await p.route('**/firebase-auth-real.js',r=>r.fulfill({contentType:'text/javascript',body:real}));
  await p.route('**/firebase-auth.js',r=>r.fulfill({contentType:'text/javascript',body:`export * from './firebase-auth-real.js';export async function reauthenticateWithPopup(u,p){const r=await window.__popup(p.getScopes());if(r!=='ok')throw{code:r};return{user:u,providerId:'google.com',_tokenResponse:{providerId:'google.com',oauthAccessToken:'test-token'}}}`}));
  await p.exposeFunction('__popup',s=>{calls.push('popup '+s);return popup});
  await p.route('https://sheets.googleapis.com/**',r=>{const q=r.request(),u=new URL(q.url());calls.push(q.method()+' '+decodeURIComponent(u.pathname+u.search)+' '+q.headers().authorization);
    if(q.method()==='OPTIONS')return r.fulfill({status:204});const cors={'access-control-allow-origin':'*'};
    if(fail)return r.fulfill({status:fail[0],headers:cors,json:fail[1]});
    if(q.method()==='POST'){file=q.postDataJSON();return r.fulfill({headers:cors,json:{spreadsheetId:'file-1'}})}
    if(u.pathname.endsWith(':batchGet'))return r.fulfill({headers:cors,json:{valueRanges:u.searchParams.getAll('ranges').map(x=>{const n=x.match(/^'(.*)'!A1:B200$/)[1].replace(/''/g,"'");return{values:rows[n]}})}});
    return r.fulfill({headers:cors,json:{sheets:Object.keys(rows).map(title=>({properties:{title,sheetType:'GRID'}}))}})});
});
let rows={};
await owner(adm);await adm.c('admin');await adm.c('new-team');await adm.fill('#t-name',"TEL AVIV CHILLI'S");await adm.fill('#t-list','7 מאיה בר\n12 נועם');await adm.c('save-team');await adm.has("CHILLI'S");
popup='auth/popup-closed-by-user';await adm.c('new-file');ok('closing the Google window changes nothing',await adm.waitForSelector('[data-a=new-file]').then(()=>file===null));popup='ok';
fail=[403,{error:{details:[{reason:'SERVICE_DISABLED'}]}}];await adm.c('new-file');ok('says when the Sheets API is off',await adm.has('Google Sheets API is not turned on'));fail=null;
if(shots)await adm.screenshot({path:shots+'/dr-1.png',fullPage:true});
await adm.c('new-file');ok('file created and remembered',await adm.has('Open the roster file'));
ok('asks only for files the app makes',calls.filter(c=>c.startsWith('popup')).every(c=>c==='popup profile,https://www.googleapis.com/auth/drive.file'));
const tab=file.sheets[0],cells=tab.data[0].rowData.map(r=>r.values.map(v=>Object.values(v.userEnteredValue||{})[0]));ok('tab, headers and players',tab.properties.title==="TEL AVIV CHILLI'S"&&JSON.stringify(cells)===JSON.stringify([['מספר','שם מלא'],[7,'מאיה בר'],[12,'נועם']]),JSON.stringify(cells));
await adm.c('import');rows={};ok('empty file explained',await adm.has('no players in the roster file'));
rows={"TEL AVIV CHILLI'S":[['מספר','שם מלא'],['7','מאיה בר'],['12','נועם']],'PHANTOMS':[['מספר','שם מלא'],['4','דנה לוי'],['','גל'],[],['4','עומרי, כהן']],'Empty':[['מספר','שם מלא']]};
await adm.c('import');ok('preview',await adm.has('New team')&&await adm.has('No change')&&await adm.has('Same number used twice: 4')&&!(await adm.innerText('.sheet')).includes('Empty'));if(shots)await adm.screenshot({path:shots+'/dr-2.png'});
await adm.c('import-yes');ok('imported',await adm.has('1 team imported')&&await adm.has('3 players'));
const pops=calls.filter(c=>c.startsWith('popup')).length;rows["TEL AVIV CHILLI'S"].push(['9','טל']);await adm.c('import');ok('second change found',await adm.has('Updated'));ok('no new login within the hour',calls.filter(c=>c.startsWith('popup')).length===pops);await adm.c('import-yes');
await adm.waitForTimeout(300);const j=await(await fetch(`${FS}/teams`,{headers:{Authorization:'Bearer owner'}})).json();ok('no duplicate teams',j.documents.length===2);
ok('token is never stored',await adm.evaluate(()=>!JSON.stringify({...localStorage}).includes('test-token')));
fail=[404,{}];await adm.c('import');ok('missing file explained',await adm.has('was not found'));fail=null;
const v=await phone('Visitor');ok('visitor cannot read settings',await v.evaluate(async()=>{const F=await import('./sdk-13.5.1/firebase-firestore.js'),A=await import('./sdk-13.5.1/firebase-app.js');try{await F.getDoc(F.doc(F.getFirestore(A.getApp()),'settings','drive'));return false}catch(e){return e.code==='permission-denied'}}));
ok('visitor cannot change settings',await v.raw('settings','drive',{rosters:'x'})==='permission-denied');
});
