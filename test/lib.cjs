// Shared test setup: serves docs/ and opens phones that talk to the local emulators.
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.join(__dirname,'../docs'),shots=process.env.SHOTS;let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
const srv=http.createServer((q,s)=>{const f=path.join(root,q.url==='/'?'index.html':q.url);if(!fs.existsSync(f))return s.writeHead(404).end();s.setHeader('content-type',{js:'text/javascript',html:'text/html',webmanifest:'application/manifest+json',png:'image/png',woff2:'font/woff2'}[f.split('.').pop()]||'text/plain');s.end(fs.readFileSync(f))}).listen(5055);
const P='ultimate-scorekeeper-27751',FS=`http://localhost:8080/v1/projects/${P}/databases/(default)/documents`;
module.exports=async run=>{try{const b=await chromium.launch({env:{...process.env,LC_ALL:'C.UTF-8'}});
const phone=async(n,opt={},before)=>{const c=await b.newContext({viewport:{width:844,height:390},...opt}),p=await c.newPage();await before?.(p);p.setDefaultTimeout(8000);p.on('pageerror',e=>ok(n+' page error',false,e.message));
  await p.addInitScript(()=>{const n=Date.now;let o=0;window.__skip=m=>o+=m*6e4;Date.now=()=>n()+o});
  await p.goto('http://localhost:5055/');p.c=a=>p.click(`[data-a="${a}"]`);p.has=t=>p.waitForFunction(t=>document.body.innerText.includes(t),t).then(()=>true,()=>false);
  p.score=()=>p.$$eval('.team strong',x=>x.map(y=>y.textContent).join('-'));p.sees=s=>p.waitForFunction(s=>[...document.querySelectorAll('.team strong')].map(y=>y.textContent).join('-')===s,s).then(()=>true,()=>false);
  p.login=sub=>p.evaluate(async sub=>{const A=await import('./sdk-13.5.1/firebase-auth.js');const r=await A.signInWithCredential(A.getAuth(),A.GoogleAuthProvider.credential(JSON.stringify({sub,email:sub+'@example.com',email_verified:true})));return r.user.uid},sub);
  // Direct writes, bypassing the interface
  p.raw=(col,id,patch,base)=>p.evaluate(async([col,id,patch,base])=>{const F=await import('./sdk-13.5.1/firebase-firestore.js'),A=await import('./sdk-13.5.1/firebase-app.js'),d=F.getFirestore(A.getApp()),r=F.doc(d,col,id);let o={};if(base)o=(await F.getDoc(F.doc(d,col,base))).data();
    try{await F.setDoc(r,{...o,...(col==='games'?{updated:F.serverTimestamp()}:{}),...patch});return'allowed'}catch(e){return e.code}},[col,id,patch,base]);return p};
const owner=async p=>{const uid=await p.login('owner');await fetch(`${FS}/admins?documentId=${uid}`,{method:'POST',headers:{Authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify({fields:{role:{stringValue:'owner'}}})});await p.reload();await p.waitForSelector('[data-a=admin]')};
await run({phone,ok,FS,shots,owner});await b.close();srv.close();console.log(bad?bad+' FAILED':'ALL PASSED');process.exit(bad?1:0)}catch(e){console.log('CRASH',e.message.slice(0,600),e.stack.split('\n').filter(l=>/test\/(e2e|editor)/.test(l))[0]);process.exit(1)}};
