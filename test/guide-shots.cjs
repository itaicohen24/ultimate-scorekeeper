// Takes the screenshots for docs/guide.html and docs/guide-admin.html. Run like the tests, with OUT set to the image folder.
const out=process.env.OUT;
require('./lib.cjs')(async({phone,ok,FS,owner})=>{
const V={viewport:{width:390,height:720},deviceScaleFactor:2},adm=await phone('Admin',V);await owner(adm);
const quiet=p=>p.evaluate(()=>{document.querySelector('#toast').textContent='';document.activeElement?.blur()});
const shot=async(p,name,marks=[],clip)=>{await quiet(p);await p.evaluate(marks=>marks.forEach(([sel,n])=>{const r=document.querySelector(sel).getBoundingClientRect(),b=document.createElement('div');b.className='mark';b.textContent=n;b.style.cssText=`position:fixed;z-index:9;left:${Math.max(2,r.left-(r.height>90?-8:9))}px;top:${Math.max(2,r.top-(r.height>90?-8:11))}px;width:30px;height:30px;border-radius:50%;background:#fff;color:#10132b;border:3px solid #10132b;font:700 17px/24px Barlow;text-align:center`;document.body.append(b)}),marks);
  await p.screenshot({path:`${out}/${name}.jpg`,type:'jpeg',quality:82,...(clip?{clip}:{})});await p.evaluate(()=>document.querySelectorAll('.mark').forEach(x=>x.remove()))};
const T={'Red Kites':'4 Maya\n7 Noam\n9 Tal\n12 Shira\n15 Omri\n21 Dana\n23 Gil\n30 Yael','Blue Herons':'2 Adam\n5 Ruth\n8 Ido\n11 Lior\n14 Neta\n19 Amit\n22 Roni\n27 Ziv','Green Foxes':'1 Alma\n3 Eyal\n6 Hila\n10 Nir\n13 Or\n18 Rona\n24 Uri\n33 Vered','Gold Owls':'5 Ella\n8 Boaz\n9 Chen\n16 Dor\n17 Gaya\n20 Itay\n25 Keren\n31 Matan'};
await adm.c('admin');for(const[n,l]of Object.entries(T)){await adm.c('new-team');await adm.fill('#t-name',n);await adm.fill('#t-list',l);if(n==='Red Kites')await shot(adm,'team');await adm.c('save-team');await adm.waitForSelector(`.row >> text="${n}"`)}
await adm.c('new-day');await adm.fill('#e-note','Spring league, day 1');for(const n of Object.keys(T))await adm.click(`.chips >> text="${n}"`);for(let i=0;i<3&&await adm.$('#s-0-2-a');i++)await adm.c('fields:-1');await adm.c('auto');
for(const[k,a,b]of[['0-0','Red Kites','Blue Herons'],['0-1','Green Foxes','Gold Owls']])if(await adm.$(`#s-${k}-a`)){await adm.selectOption(`#s-${k}-a`,{label:a});await adm.selectOption(`#s-${k}-b`,{label:b})}
await adm.evaluate(()=>[...document.querySelectorAll('h2')].find(x=>x.textContent==='Schedule').scrollIntoView());await adm.evaluate(()=>scrollBy(0,-14));await shot(adm,'schedule');
await adm.c('auto');await adm.evaluate(()=>{});await adm.c('save-day');await adm.waitForSelector('[data-a^="edit-day"]');
const a=await phone('Scorer',V);await a.c('days');await a.click('[data-a^="day:"]');await a.waitForFunction(()=>!document.body.innerText.includes('Loading'));await a.click('[data-a$="_0-0"]');await a.c('recv:0');await shot(a,'start');await a.c('start');
const g=async(s,as)=>{await a.c('goal');await a.c('p:'+s);await a.c('p:'+as)};
await a.evaluate(()=>__skip(4));await g(1,3);await a.evaluate(()=>__skip(5));await g(2,0);await a.c('turn');await a.c('turn').catch(()=>{});await a.evaluate(()=>__skip(6));await g(0,4);await a.evaluate(()=>__skip(4));await a.c('turn');await a.evaluate(()=>__skip(3));await g(6,3);await a.evaluate(()=>__skip(1.7));await a.c('turn');await a.waitForTimeout(300);
await shot(a,'game',[['.goal',1],['.turn',2],['[data-a=block]',3],['[data-a=undo]',4],['[data-a=to]',5],['[data-a=menu]',6]]);
await a.c('goal');await a.c('p:3');await a.c('p:5');await a.c('menu');await a.c('sure:end');await a.c('end');await a.waitForTimeout(1500);await a.waitForFunction(()=>!document.body.innerText.includes('waiting for signal'));await shot(a,'final');
ok('screenshots taken',true)});
