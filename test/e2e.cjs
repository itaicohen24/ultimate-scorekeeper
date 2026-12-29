// Run with: npx firebase emulators:exec --only auth,firestore "node test/e2e.cjs"
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.join(__dirname,'../docs'),shots=process.env.SHOTS;let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
const srv=http.createServer((q,s)=>{const f=path.join(root,q.url==='/'?'index.html':q.url);if(!fs.existsSync(f))return s.writeHead(404).end();s.setHeader('content-type',{js:'text/javascript',html:'text/html',webmanifest:'application/manifest+json',png:'image/png',woff2:'font/woff2'}[f.split('.').pop()]||'text/plain');s.end(fs.readFileSync(f))}).listen(5055);
const P='ultimate-scorekeeper-27751',FS=`http://localhost:8080/v1/projects/${P}/databases/(default)/documents`;
(async()=>{const b=await chromium.launch();
const phone=async n=>{const c=await b.newContext({viewport:{width:844,height:390}}),p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>ok(n+' page error',false,e.message));
  await p.addInitScript(()=>{const n=Date.now;let o=0;window.__skip=m=>o+=m*6e4;Date.now=()=>n()+o});
  await p.goto('http://localhost:5055/');p.c=a=>p.click(`[data-a="${a}"]`);p.has=t=>p.waitForFunction(t=>document.body.innerText.includes(t),t).then(()=>true,()=>false);
  p.score=()=>p.$$eval('.team strong',x=>x.map(y=>y.textContent).join('-'));p.sees=s=>p.waitForFunction(s=>[...document.querySelectorAll('.team strong')].map(y=>y.textContent).join('-')===s,s).then(()=>true,()=>false);
  p.login=sub=>p.evaluate(async sub=>{const A=await import('./sdk-13.5.1/firebase-auth.js');const r=await A.signInWithCredential(A.getAuth(),A.GoogleAuthProvider.credential(JSON.stringify({sub,email:sub+'@example.com',email_verified:true})));return r.user.uid},sub);
  // Direct writes, bypassing the interface
  p.raw=(col,id,patch,base)=>p.evaluate(async([col,id,patch,base])=>{const F=await import('./sdk-13.5.1/firebase-firestore.js'),A=await import('./sdk-13.5.1/firebase-app.js'),d=F.getFirestore(A.getApp()),r=F.doc(d,col,id);let o={};if(base)o=(await F.getDoc(F.doc(d,col,base))).data();
    try{await F.setDoc(r,{...o,...(col==='games'?{updated:F.serverTimestamp()}:{}),...patch});return'allowed'}catch(e){return e.code}},[col,id,patch,base]);return p};
const[a,z,adm]=await Promise.all([phone('A'),phone('B'),phone('Admin')]);
await a.c('days');ok('empty state',await a.has('No league days yet'));
ok('visitor cannot add a day',await a.raw('leagueDays','x',{date:'2026-01-01'})==='permission-denied');
const uid=await adm.login('owner');ok('non-admin sees ID',await adm.has(uid));
ok('cannot make self admin',await adm.raw('admins',uid,{role:'owner'})==='permission-denied');
await adm.c('days');ok('non-admin has no add button',!await adm.$('[data-a=sample]'));
await fetch(`${FS}/admins?documentId=${uid}`,{method:'POST',headers:{Authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify({fields:{role:{stringValue:'owner'}}})});
await adm.reload();await adm.waitForSelector('[data-a=sample]');if(shots)await adm.screenshot({path:shots+'/admin.png'});await adm.c('sample');
ok('day appears live on phone A',await a.has('League day - 25.12.26'));
const open=async p=>{if(!await p.$('[data-a^="day:"]'))await p.c('days');await p.click('[data-a^="day:"]');await p.waitForFunction(()=>!document.body.innerText.includes('Loading'));await p.click('[data-a$="_0-0"]')};
await open(a);await a.c('recv:0');await a.c('start');await a.c('goal');await a.c('p:1');await a.c('p:2');ok('A scores',await a.score()==='1-0');
await z.c('days');await z.click('[data-a^="day:"]');ok('B sees day score',await z.has('1 – 0'));await z.click('[data-a$="_0-0"]');ok('B watches',await z.has('Another phone is keeping score'));if(shots)await z.screenshot({path:shots+'/watch.png'});
await a.c('turn');await a.c('block');await a.c('p:3');await a.c('goal');await a.c('close');ok('B sees live 2-0',await z.sees('2-0'),await z.score());
await a.reload();ok('A survives reload',await a.sees('2-0'));ok('A still scoring',!!await a.waitForSelector('[data-a=goal]'));
// offline
await a.context().setOffline(true);await a.c('goal');await a.c('close');ok('A scores offline',await a.score()==='2-1',await a.score());ok('B unchanged',await z.score()==='2-0');
await a.context().setOffline(false);ok('B catches up',await z.waitForFunction(()=>[...document.querySelectorAll('.team strong')].map(y=>y.textContent).join('-')==='2-1',null,{timeout:20000}).then(()=>true,()=>false),await z.score());
// take over
await z.c('sure:take');await z.c('take');await z.c('goal');await z.c('close');ok('B scores after take over',await z.score()==='3-1');ok('A now watches',await a.has('Another phone is keeping score')&&await a.sees('3-1'));
const gid=await z.evaluate(()=>JSON.parse(localStorage.getItem('ultimate-scorekeeper-2')).g),[day]=gid.split('_');
ok('old phone writes refused',await a.raw('games',gid,{by:'old',epoch:1},gid)==='permission-denied');
ok('fake team names refused',await a.raw('games',gid,{epoch:3,teams:[{name:'X',roster:[]},{name:'Y',roster:[]}]},gid)==='permission-denied');
ok('game not on schedule refused',await a.raw('games',day+'_9-9',{k:'9-9',epoch:1},gid)==='permission-denied');
ok('extra fields refused',await a.raw('games',gid,{junk:1},gid)==='permission-denied');
// caps and finish
await z.evaluate(()=>__skip(56));ok('half cap',await z.has('Half-time cap! Finish this point'));await z.c('goal');await z.c('close');await z.c('goal');await z.c('close');ok('half time',await z.has('Start second half'),await z.innerText('body'));
await z.c('resume');await z.c('menu');await z.c('sure:end');await z.c('end');await z.c('sure:confirm');await z.c('confirm');ok('confirmed',await z.has('Final score confirmed'));if(shots)await z.screenshot({path:shots+'/final.png'});
ok('no undo after final',!await z.$('[data-a=undo]'));ok('A sees final',await a.has('Final score confirmed'));
ok('final is locked',await a.raw('games',gid,{final:false,epoch:3},gid)==='permission-denied');
// hostile but well-formed write from a visitor must not break other screens
ok('odd events accepted by rules',await a.raw('games',day+'_0-1',{k:'0-1',epoch:1,by:'q',final:false,ev:[{t:'goal',k:7,ms:1},{t:'turn',k:0,p:'<img src=x>',ms:2},null,{t:'goal',k:0,p:99,ms:3}],teams:await a.evaluate(async([d])=>{const F=await import('./sdk-13.5.1/firebase-firestore.js'),A=await import('./sdk-13.5.1/firebase-app.js');const x=(await F.getDoc(F.doc(F.getFirestore(A.getApp()),'leagueDays',d))).data(),m=x.games['0-1'];return[x.teams[m.a],x.teams[m.b]]},[day])},gid)==='allowed');
await adm.click('[data-a^="day:"]');ok('bad events are ignored',await adm.has('In progress'));
await adm.click('[data-a$="_0-0"]');await adm.c('take');await adm.c('undo');ok('admin reopens and edits',await adm.has('Second half')||await adm.has('Start second half'));
await adm.c('day:'+day);await adm.c('delday');await adm.c('deldayYes');ok('admin deletes day',await adm.has('No league days yet'));
await a.c('day:'+day).catch(()=>{});await a.c('days').catch(()=>{});ok('gone for visitors',await a.has('No league days yet'));
// a fresh phone opens the app once, loses signal, closes it, reopens and keeps score
await adm.c('sample');const y=await phone('C');await y.c('days');await y.waitForSelector('[data-a^="day:"]');await y.evaluate(()=>navigator.serviceWorker.ready);
await y.context().setOffline(true);await y.c('home');await y.reload();ok('opens without signal',await y.has('New custom game'));
ok('fonts work offline',await y.evaluate(()=>document.fonts.load('800 20px "Big Shoulders Display"').then(f=>f.length===1)));
await y.c('days');await y.click('[data-a^="day:"]');ok('league day opens offline',await y.waitForFunction(()=>document.body.innerText.includes('Round 1')&&!document.body.innerText.includes('Loading'),null,{timeout:20000}).then(()=>true,()=>false));
await y.click('[data-a$="_1-1"]');await y.c('recv:0');await y.c('start');await y.c('goal');await y.c('p:0');await y.c('close');await y.click('.bar [data-a^="day:"]');ok('unsent warning',await y.has('saved only on this phone'));
await y.reload();ok('offline score survives restart',await y.has('1 – 0'));
await adm.click('[data-a^="day:"]');ok('not sent yet',!(await adm.innerText('body')).includes('1 – 0'));
await y.context().setOffline(false);ok('sent when signal returns',await adm.waitForFunction(()=>document.body.innerText.includes('1 – 0'),null,{timeout:30000}).then(()=>true,()=>false));
ok('warning goes away',await y.waitForFunction(()=>!document.body.innerText.includes('saved only'),null,{timeout:10000}).then(()=>true,()=>false));
// very fast tapping must not lose anything while earlier saves are being confirmed
await a.c('home');await a.c('days');await a.click('[data-a^="day:"]');await a.waitForFunction(()=>!document.body.innerText.includes('Loading'));await a.click('[data-a$="_2-0"]');await a.c('recv:0');await a.c('start');
const taps=await a.evaluate(async()=>{let n=0;const hit=x=>document.querySelector(`[data-a="${x}"]`)?.click();for(let i=0;i<80;i++){if(document.querySelector('[data-a=turn]')){hit('turn');n++}await new Promise(r=>setTimeout(r,i*7%45));hit('close');await new Promise(r=>setTimeout(r,i*11%30))}return n});
let saved=0;for(let i=0;i<40&&saved!==taps;i++){await a.waitForTimeout(150);const j=await(await fetch(`${FS}/games`,{headers:{Authorization:'Bearer owner'}})).json();saved=j.documents.find(d=>d.name.endsWith('_2-0'))?.fields.ev.arrayValue.values?.length||0}
ok('fast taps all saved',taps===80&&saved===taps,`${taps} taps, ${saved} saved`);
// custom game stays local
await a.click('.bar [data-a^="day:"]');await a.c('days');await a.c('home');await a.c('custom');await a.c('make');await a.c('recv:0');await a.c('start');await a.c('goal');await a.c('close');await a.reload();ok('custom game kept',await a.sees('1-0'));
await b.close();srv.close();console.log(bad?bad+' FAILED':'ALL PASSED');process.exit(bad?1:0)})().catch(e=>{console.log('CRASH',e.message);process.exit(1)});
