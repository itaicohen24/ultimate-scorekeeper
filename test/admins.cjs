// Asking for access, approving, roles and removal, on several devices at once.
require('./lib.cjs')(async({phone,ok,FS,shots,owner})=>{
const V={viewport:{width:390,height:800}},boss=await phone('Owner',V);await owner(boss);const dana=await phone('Dana',V),uid=await dana.login('dana');
// Asking again within milliseconds of a cancel can be missed by a listener in the local emulator. People are slower.
const pause=()=>dana.waitForTimeout(1000);
ok('stranger can ask',await dana.has('This account is not a league admin'));
ok('cannot make self admin',await dana.raw('admins',uid,{role:'owner'})==='permission-denied');
ok('cannot ask under another email',await dana.raw('requests',uid,{name:'Dana',email:'boss@example.com'})==='permission-denied');
ok('cannot ask for someone else',await dana.raw('requests','someone',{name:'x',email:'dana@example.com'})==='permission-denied');
await dana.c('ask-admin');ok('request sent',await dana.has('Your request was sent'));await dana.c('unask');ok('request can be cancelled',await dana.has('This account is not'));await pause();await dana.c('ask-admin');
ok('owner sees it on the home screen',await boss.has('Manage league (1 new)'));await boss.c('admin');ok('and in Manage league',await boss.has('1 new request'));await boss.c('admins');ok('email shown',await boss.has('dana@example.com'));ok('own row has no remove button',!await boss.$('[data-a^="unadmin"]')&&await boss.has('Owner, you'));if(shots)await boss.screenshot({path:shots+'/ad-1.png'});
await boss.c('decline:'+uid);ok('declined: can ask again',await dana.waitForSelector('[data-a=ask-admin]').then(()=>true,()=>false));await pause();await dana.c('ask-admin');
await boss.c('approve:'+uid);ok('approval applies without reloading',await dana.waitForSelector('[data-a=admin]').then(()=>true,()=>false));ok('request is gone',await boss.has('No new requests'));
await dana.c('admin');ok('admin can manage days and teams',await dana.has('New league day')&&await dana.has('No teams saved yet'));ok('admin has no Drive or Admins section',!/Google Drive|Admins/.test(await dana.innerText('main')));
ok('admin can write teams',await dana.raw('teams','t1',{name:'T',roster:[]})==='allowed');ok('admin cannot change the Drive files',await dana.raw('settings','drive',{rosters:'x'})==='permission-denied');ok('admin cannot add admins',await dana.raw('admins','friend',{role:'admin'})==='permission-denied');ok('admin cannot promote self',await dana.raw('admins',uid,{role:'owner'})==='permission-denied');
await dana.c('sample');await dana.waitForSelector('[data-a^="edit-day"]');await dana.c('home');await dana.c('days');await dana.click('[data-a^="day:"]');await dana.waitForSelector('[data-a^="edit-day"]');ok('no export button for admins',!await dana.$('[data-a^="export"]'));
if(shots)await boss.screenshot({path:shots+'/ad-2.png'});await boss.c('role-owner:'+uid);ok('asks before making an owner',await boss.has('They can also remove you'));await boss.click('[data-a^="role-yes"]');ok('new owner gets Drive at once',await dana.waitForSelector('[data-a^="export"]').then(()=>true,()=>false));
ok('name is kept after role change',await boss.has('dana@example.com'));ok('no odd roles',await boss.raw('admins','z',{role:'king'})==='permission-denied');
await boss.c('role-admin:'+uid);await boss.click('[data-a^="role-yes"]');ok('back to admin',await dana.waitForFunction(()=>!document.querySelector('[data-a^="export"]')).then(()=>true,()=>false));
await boss.c('unadmin:'+uid);await boss.c('unadmin-yes:'+uid);ok('removal applies at once',await dana.waitForFunction(()=>!document.querySelector('[data-a^="edit-day"]')).then(()=>true,()=>false));ok('removed person cannot write',await dana.raw('teams','t2',{name:'T',roster:[]})==='permission-denied');
await dana.context().setOffline(true);await dana.c('days');await dana.c('home');ok('app still works offline',await dana.has('New custom game'));
const g=await phone('Reader');await g.evaluate(()=>navigator.serviceWorker.ready);await g.reload();await g.click('a[href="guide.html"]');ok('guide opens from the home screen',await g.has('Finish the game'));
await g.context().setOffline(true);await g.reload();ok('guide opens offline',await g.has('Finish the game')&&await g.$$eval('img',x=>x.every(i=>i.naturalWidth>0)));await g.click('nav a');ok('and leads back to the app',await g.has('New custom game'));
const v=await phone('Visitor');ok('visitor cannot read admins',await v.evaluate(async()=>{const F=await import('./sdk-13.5.1/firebase-firestore.js'),A=await import('./sdk-13.5.1/firebase-app.js');const d=F.getFirestore(A.getApp());return(await Promise.all(['admins','requests'].map(c=>F.getDocs(F.collection(d,c)).then(()=>'read',e=>e.code)))).join()})==='permission-denied,permission-denied');
});
