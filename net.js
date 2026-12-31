/* ---------- multi phone ----------
   One phone (the host) runs the real game. Every other phone sends taps to it and
   gets back a copy of the table with everyone else's cards taken out. */
const SAVE='sips21net', PRE='sips21-', ABC='BCDFGHJKLMNPQRSTVWXZ';
const store=(k,v)=>{try{v===undefined?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const rand=(n,a)=>Array.from(crypto.getRandomValues(new Uint32Array(n)),x=>a[x%a.length]).join('');
const cleanCode=c=>String(c||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);
const liked=()=>{const a=load('sips21animal');return ANIMALS[a]?+a:-1};
const form={name:(load('sips21name')||''),code:''};
let L=null, seen=0, err='', busy=0, lastLen=0;

// who has to act on the card being resolved
const actors=m=>m.k==='rock'?[m.p,m.o]:m.k==='coin'?[(m.p+1)%S.names.length]:[m.p];
const online=()=>P().filter(p=>!S.off[p]);
const waitingOn=()=>P().filter(p=>!S.rdy[p]&&!S.off[p]);

/* ---- host: the referee ---- */
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const resetReady=()=>S.rdy=P().map(p=>S.ph==='last'&&!canPlay(p)?1:0);
const INFO=m=>m.k==='first'||m.k==='played'||m.k==='healed'||m.k==='aimed'||(m.k==='coin'&&m.res)||(m.k==='curse'&&m.over);
const LIVE=()=>S.ph==='play'||S.ph==='last'||S.ph==='result';
const wildOk=n=>Number.isInteger(+n)&&Math.abs(+n)>0&&Math.abs(+n)<6;
// a card played in the open gives everyone another chance to answer it. A secret one must not, or they would notice
const reopen=(p,shh)=>{if(S.ph==='play')return;if(shh)S.rdy[p]=canPlay(p)?0:1;else resetReady()};
const forMe=(m,p)=>!m.shh||m.T.includes(p);
const RULES={
  hit:p=>S.ph==='play'&&S.turn===p&&!S.q.length&&total(p)<21&&S.deck.length&&(A.hit(),1),
  stand:p=>S.ph==='play'&&S.turn===p&&!S.q.length&&(endTurn(),1),
  // cards can be played right up to the next round, even once everyone knows who is drinking
  // a wild card arrives with its number already picked ('wild:-3'), so nobody sees the table waiting on you
  play(p,v){
    const [k,n]=String(v).split(':');
    if(!LIVE()||S.q.length||!S.sp[p].includes(k)||(k==='wild'&&!wildOk(n)))return;
    const shh=secret()&&QUIET.includes(k);play(p,k);if(k==='wild')A.wild(+n);reopen(p,shh);return 1;
  },
  heal:p=>LIVE()&&!S.q.length&&useHealer(p)&&(S.q.push({k:'healed',p,T:[p],shh:secret()}),reopen(p,secret()),1),
  ready:p=>(S.ph==='last'||S.ph==='result')&&(S.rdy[p]=1),
  pick:(p,o)=>S.q[0]?.k==='pick'&&S.q[0].p===p&&P().includes(+o)&&+o!==p&&(A.pick(+o),1),
  rock:(p,w)=>S.q[0]?.k==='rock'&&actors(S.q[0]).includes(p)&&actors(S.q[0]).includes(+w)&&(A.rock(+w),1),
  flip:p=>S.q[0]?.k==='coin'&&!S.q[0].res&&actors(S.q[0]).includes(p)&&(A.flip(),1),
  wild:(p,n)=>S.q[0]?.k==='wild'&&S.q[0].p===p&&wildOk(n)&&(A.wild(+n),1),
  time:p=>curse(p,m=>!m.end&&!m.fail)&&(A.time(),1),
  done:p=>curse(p,m=>m.end)&&(A.done(),1),
  fail:p=>curse(p,m=>!m.fail&&(m.end||(m.n&&!m.again)))&&(A.fail(),1),
  uncurse:p=>curse(p,m=>!m.end&&!m.fail&&(!m.n||m.again))&&(A.uncurse(),reopen(p,1),1),
  again:p=>curse(p,m=>m.fail)&&(A.again(),1),
  close:p=>curse(p,m=>m.fail)&&(S.q.shift(),1),
  animal:(p,a)=>S.ph==='lobby'&&ANIMALS[+a]&&(setAnimal(p,+a),1),
  // host only
  skip(p){
    if(p)return;
    if(S.q.length)return actors(S.q[0]).every(x=>S.off[x])&&S.q.shift();
    if(S.ph==='play')return S.off[S.turn]&&(endTurn(),1);
    S.rdy=S.rdy.map(()=>1);return 1;
  },
  decks:(p,n)=>!p&&S.ph==='lobby'&&[1,2,3].includes(+n)&&(S.decks=+n,1),
  five:p=>!p&&S.ph==='lobby'&&(A.five(),1),
  deal(p){if(p||(S.ph!=='lobby'&&S.ph!=='over')||S.names.length<2)return;const o=S.off,n=S.nid;start();S.off=o;S.nid=n;S.notes=[];S.q=[{k:'first',p:S.turn}];return 1},
  reset(p){if(p)return;const o=S.off;const d=S.decks,f=S.five;S=lobby(S.names,S.nid,P().map(lookOf));S.decks=d;S.five=f;S.off=o;return 1},
  kick(p,x){x=+x;if(p||S.ph!=='lobby'||!(x>0)||!own(S.names,x))return;const c=NET.conns.get(NET.tokens[x]);if(c)c.send({t:'end',why:'You were removed from the game.'});dropSeat(x);return 1}
};
const curse=(p,f)=>{const m=S.q[0];return m&&m.k==='curse'&&!m.over&&m.p===p&&f(m)};
const lobby=(names,nid,look)=>({v:3,ph:'lobby',decks:2,names,look:look||[[0,0]],q:[],off:names.map(()=>0),rdy:names.map(()=>0),notes:[],nid:nid||0});
function dropSeat(x){S.look=P().map(lookOf);S.look.splice(x,1);S.names.splice(x,1);S.off.splice(x,1);S.rdy.splice(x,1);const [t]=NET.tokens.splice(x,1);NET.conns.delete(t)}
function settleUp(){ // move the game on once nothing is waiting
  while(S.q.length&&INFO(S.q[0])){S.notes.push({id:++S.nid,m:S.q.shift()});S.notes=S.notes.slice(-8)}
  if(!S.q.length&&(S.ph==='last'||S.ph==='result')&&!waitingOn().length&&online().length){
    if(S.ph==='last'){settle();resetReady()}else{nextRound();resetReady()}
  }
}
function referee(p,a,v){
  if(!own(RULES,a))return;
  const ph=S.ph;
  if(!RULES[a](p,v))return;
  if(S.ph!==ph||!S.rdy||S.rdy.length!==S.names.length)resetReady();
  if(S.ph==='result')S.r=calc(); // a late card can change who drinks
  if(S.ph!=='lobby')settleUp();
  share();
}
function viewFor(p){ // what player p is allowed to know
  const o={...veil(S,p)};if(secret())delete o.hush;
  o.left=S.deck?S.deck.length:0;delete o.deck;delete o.rare;delete o.msg;delete o.eye;
  if(S.ph!=='lobby'){
    o.sp=o.sp.map((h,i)=>i===p?h:h.map(()=>0));
    if(S.ph!=='result'){o.hand=o.hand.map((h,i)=>i===p?h:h.map(()=>0));o.adj=S.adj.map((x,i)=>i===p?x:0)}
  }
  if(S.notes)o.notes=S.notes.filter(n=>forMe(n.m,p));
  o.q=S.q.map(m=>!forMe(m,p)||(m.k==='wild'&&m.p!==p&&secret())?{k:'busy',p:m.p}:m.end?{...m,left:m.end-Date.now()}:m);
  return o;
}
function share(){
  for(const [t,c] of NET.conns){const me=NET.tokens.indexOf(t);if(me>0&&c.open)c.send({t:'state',me,s:viewFor(me)})}
  render();
}
function hostHear(c,d){
  if(!d||typeof d!=='object')return;
  if(d.t==='join'&&typeof d.token==='string'&&d.token.length<40){
    let x=NET.tokens.indexOf(d.token);
    if(x===0)return;
    if(x<0){
      if(S.ph!=='lobby')return c.send({t:'end',why:'That game has already started. Join when they are back in the lobby.'});
      if(S.names.length>=6)return c.send({t:'end',why:'That game is full. It takes 6 players.'});
      const base=String(d.name||'').replace(/[<>"]/g,'').trim().slice(0,14)||'Player '+(S.names.length+1);let n=base,i=2;
      while(S.names.includes(n))n=base.slice(0,12)+' '+i++;
      const a=ANIMALS[+d.animal]?+d.animal:spareAnimal();S.look=P().map(lookOf);x=S.names.push(n)-1;S.look.push([a,coatFor(x,a)]);S.off.push(0);S.rdy.push(0);NET.tokens.push(d.token);
    }
    const prev=NET.conns.get(d.token);if(prev&&prev!==c)prev.close();
    c.token=d.token;c.beat=Date.now();NET.conns.set(d.token,c);S.off[x]=0;share();return;
  }
  const p=NET.tokens.indexOf(c.token);
  if(p<1)return;
  c.beat=Date.now();
  if(S.off[p]){S.off[p]=0;share()}
  if(d.t==='ping')c.send({t:'pong'});
  if(d.t==='do')referee(p,String(d.a),d.v);
  if(d.t==='leave'){if(S.ph==='lobby')dropSeat(p);else lost(p);share()}
}
function lost(p){if(S.off[p])return;S.off[p]=1;if(S.ph!=='lobby')settleUp()}
function hostDrop(c){if(!NET||NET.conns.get(c.token)!==c)return;NET.conns.delete(c.token);const p=NET.tokens.indexOf(c.token);if(p>0){lost(p);share()}}

/* ---- connections (PeerJS) ---- */
let lib;
const getLib=()=>lib||=new Promise((ok,no)=>{const e=document.createElement('script');e.src='peerjs.min.js';e.onload=ok;e.onerror=()=>{lib=null;no()};document.head.append(e)});
const opts=()=>window.SIPS_PEER||{};
const later=(f,ms)=>{const n=NET;setTimeout(()=>{if(NET===n)f()},ms)};
function remember(){
  if(!NET)return store(SAVE);
  store(SAVE,{role:NET.role,code:NET.code,token:NET.token,name:NET.name,tokens:NET.tokens,at:Date.now(),s:NET.role==='host'?S:undefined});
}
function setUp(v){if(NET.up!==v){NET.up=v;render()}}
// step: 0 reaching the code service, 1 found it and linking the phones. slow: has taken a while
const step=(n,v)=>{if(NET===n){n.step=v;render()}};
setInterval(()=>{if(NET&&!NET.up){if(!NET.since)NET.since=Date.now();const s=Date.now()-NET.since>12000;if(s!==!!NET.slow){NET.slow=s;render()}}else if(NET){NET.since=0;NET.slow=false}},1000);
function linkStatus(){
  if(NET.role==='host')return NET.slow?"Can't set up the game code. Check this phone's internet. Still trying…":'Setting up your game…';
  if(!NET.slow)return NET.step?'Found the game. Joining…':'Looking for the game…';
  return NET.step?"Found the code service, but the phones can't link up. Try putting both on the same WiFi, or both on mobile data. Still trying…":"Can't reach the code service. Check this phone's internet. Still trying…";
}
async function hostOpen(){
  const n=NET;
  try{await getLib()}catch(e){return later(hostOpen,3000)}
  if(NET!==n)return;
  const pr=n.peer=new Peer(PRE+n.code,opts());
  pr.on('open',()=>NET===n&&n.peer===pr&&setUp(1));
  pr.on('connection',c=>{c.on('data',d=>NET===n&&hostHear(c,d));c.on('close',()=>hostDrop(c));c.on('error',()=>hostDrop(c))});
  pr.on('disconnected',()=>{if(NET!==n||n.peer!==pr||pr.destroyed)return;setUp(0);later(()=>{if(!pr.destroyed&&pr.disconnected)pr.reconnect()},1500)});
  pr.on('error',e=>{
    if(NET!==n||n.peer!==pr)return;
    if(e.type==='unavailable-id'&&!n.resumed&&!n.up&&S.names.length<2)n.code=rand(5,ABC);
    if(pr.destroyed||e.type==='unavailable-id'){pr.destroy();setUp(0);later(hostOpen,2500);render()}
  });
}
async function guestOpen(){
  const n=NET;clearTimeout(n.retry);
  try{await getLib()}catch(e){n.retry=setTimeout(()=>NET===n&&guestOpen(),3000);return}
  if(NET!==n)return;
  if(n.peer)n.peer.destroy();
  setUp(0);n.step=0;
  const pr=n.peer=new Peer(opts());n.beat=Date.now();
  const again=()=>{if(NET===n&&n.peer===pr){setUp(0);clearTimeout(n.retry);n.retry=setTimeout(()=>NET===n&&guestOpen(),2000)}};
  pr.on('open',()=>{
    if(NET!==n||n.peer!==pr)return;
    step(n,1);
    const c=n.conn=pr.connect(PRE+n.code,{reliable:true});
    c.on('open',()=>c.send({t:'join',name:n.name,token:n.token,animal:liked()}));
    c.on('data',d=>NET===n&&n.peer===pr&&guestHear(d));
    c.on('close',again);
  });
  pr.on('error',e=>{
    if(NET!==n||n.peer!==pr)return;
    if(e.type==='peer-unavailable'&&!n.in)return quit('No game found with that code. Check it with whoever started the game.');
    again();
  });
}
// other phones' text never gets to be page code
const tame=x=>typeof x==='string'?x.replace(/[<>"]/g,''):Array.isArray(x)?x.map(tame):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,tame(v)])):x;
function guestHear(d){
  if(!d)return;
  NET.beat=Date.now();
  if(d.t==='end')return quit(String(d.why||'The game has been closed.'));
  if(d.t!=='state')return;
  if(!NET.in){seen=d.s.nid;NET.in=1}
  S=tame(d.s);NET.me=+d.me;NET.up=1;busy=0;
  for(const m of S.q)if(m.left!==undefined)m.end=Date.now()+m.left;
  render();
}
function quit(why){
  const n=NET;NET=null;L=null;S=fresh();err=why||'';screen='multi';busy=0;
  if(n){clearTimeout(n.retry);setTimeout(()=>n.peer&&n.peer.destroy(),300)}
  if(why)form.code='';
  render();
}
setInterval(()=>{
  if(!NET)return;
  if(NET.role==='guest'){
    if(NET.conn&&NET.conn.open)NET.conn.send({t:'ping'});
    if(NET.beat&&Date.now()-NET.beat>14000)guestOpen();
  }else for(const c of [...NET.conns.values()])if(Date.now()-c.beat>14000){c.close();hostDrop(c)}
},4000);
let lock;
const awake=()=>{if(S.ph!=='setup'&&navigator.wakeLock&&(!lock||lock.released))navigator.wakeLock.request('screen').then(l=>lock=l).catch(()=>{})};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||!NET)return;
  awake();
  if(NET.role==='guest'){if(!NET.conn||!NET.conn.open||Date.now()-NET.beat>9000)guestOpen()}
  else if(NET.peer&&NET.peer.disconnected&&!NET.peer.destroyed)NET.peer.reconnect();
});

const inviteLink=()=>location.href.split('#')[0]+'#'+NET.code;
const LOCAL={ // taps that never leave this phone
  face(){if(S.ph==='lobby')L={k:'animal',p:NET.me}},
  late(){L={k:'mine',p:NET.me}}, ask(){L={k:'stand',p:NET.me}}, cure(){L={k:'cure',p:NET.me}},
  card(c){L={k:'card',p:NET.me,c}}, who(p){L={k:'who',p:+p}}, menu(){L={k:'menu'}}, tally(){L={k:'tally'}},
  invite(){
    const url=inviteLink(),n=NET;
    const copy=()=>navigator.clipboard?.writeText(url).then(()=>{n.copied=1;render()}).catch(()=>{});
    if(navigator.share)navigator.share({title:'21 Sips',text:'Join my game of 21 Sips. Code: '+NET.code,url}).catch(e=>e.name!=='AbortError'&&copy());else copy();
  },
  leave(){
    if(NET.role==='host')for(const c of NET.conns.values())c.send({t:'end',why:'The host closed the game.'});
    else if(NET.conn&&NET.conn.open)NET.conn.send({t:'leave'});
    quit();
  }
};
function netTap(a,v){
  if(own(LOCAL,a)){LOCAL[a](v);return render()}
  if(a==='close'){
    const note=nextNote();
    if(note){seen=note.id;return render()}
    if(L){L=null;return render()}
  }
  if(a==='play'&&v==='wild'){L={k:'wild',p:NET.me,pre:1};return render()}
  if(a==='wild'&&L&&L.pre){a='play';v='wild:'+v}
  if(a==='reset'||a==='play'||a==='animal'||a==='heal'||a==='stand')L=null;
  if(a==='animal')store('sips21animal',+v);
  if(NET.role==='host')return referee(0,a,v),render();
  if(busy&&Date.now()-busy<1500)return;
  if(NET.conn&&NET.conn.open){busy=Date.now();NET.conn.send({t:'do',a,v})}
  render();
}
Object.assign(A,{
  host(){
    if(!form.name.trim()){err='Put your name in first.';return}
    err='';store('sips21name',form.name);
    const token=rand(20,ABC);
    NET={role:'host',code:rand(5,ABC),me:0,token,name:form.name.trim(),tokens:[token],conns:new Map(),up:0};
    S=lobby([form.name.trim().slice(0,14)]);if(liked()>=0)setAnimal(0,liked());seen=0;hostOpen();
  },
  join(){
    form.code=cleanCode(form.code);
    if(!form.name.trim()){err='Put your name in first.';return}
    if(form.code.length<5){err='The code is 5 letters.';return}
    err='';store('sips21name',form.name);
    NET={role:'guest',code:form.code,me:-1,token:rand(20,ABC),name:form.name.trim(),up:0};guestOpen();
  }
});
const nextNote=()=>NET&&S.notes&&S.notes.find(n=>n.id>seen&&forMe(n.m,NET.me));
function currentSheet(){
  if(!NET)return S.q[0];
  if(S.ph==='setup'||S.ph==='lobby')return L=L&&L.k==='animal'&&S.ph==='lobby'?L:null;
  if(L&&L.k==='animal')L=null;
  if(L&&L.k==='mine'&&(!LIVE()||!canPlay(NET.me)))L=null;
  if(L&&L.k==='stand'&&(S.ph!=='play'||S.turn!==NET.me||S.q.length))L=null;
  if(L&&L.k==='cure'&&(!(S.ph==='play'||S.ph==='last')||!healers(NET.me)||healed(NET.me)))L=null;
  const n=nextNote();if(n)return n.m;
  if(S.q[0]&&actors(S.q[0]).includes(NET.me))return S.q[0];
  if(L&&L.pre&&(!LIVE()||!S.sp[NET.me].includes('wild')))L=null;
  if(L&&L.k==='card'&&(!(S.ph==='play'||S.ph==='last')||!S.sp[NET.me].includes(L.c)))L=null;
  return L;
}
// sliders: drag the animal most of the way across. Let go early and it slides back
let drag=null;
const slideTo=(d,x)=>{d.x=Math.max(0,Math.min(d.max,x));d.el.style.setProperty('--x',d.x+'px');d.el.style.setProperty('--p',d.max?d.x/d.max:0)};
function slideDone(el){drag=null;run(el.dataset.s,el.dataset.v)}
document.addEventListener('pointerdown',e=>{
  const el=e.target.closest('.slide');if(!el||drag||e.button)return;
  const k=el.querySelector('.knob');drag={el,id:e.pointerId,from:e.clientX,x:0,max:el.clientWidth-k.offsetWidth-2*k.offsetLeft};
  el.classList.remove('nudge');el.classList.add('held');try{el.setPointerCapture(e.pointerId)}catch(_){}
});
document.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!drag.el.isConnected){drag=null;return}
  slideTo(drag,e.clientX-drag.from);if(drag.x>=drag.max*.96)slideDone(drag.el);
});
const letGo=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const d=drag;drag=null;if(!d.el.isConnected)return;
  if(e.type==='pointerup'&&d.x>=d.max*.75)return slideDone(d.el);
  const tap=d.x<8;slideTo(d,0);d.el.classList.remove('held');if(tap){void d.el.offsetWidth;d.el.classList.add('nudge')} // a tap just shows which way to slide
};
document.addEventListener('pointerup',letGo);document.addEventListener('pointercancel',letGo);
document.addEventListener('click',e=>{const el=e.target.closest('.slide');if(el&&e.detail===0)slideDone(el)}); // keyboards and screen readers can still press it
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(b&&!b.disabled)run(b.dataset.a,b.dataset.v);
});
function run(a,v){
  wakeSound();
  if(a==='sound'){muted=!muted;store('sips21mute',muted?1:0);sound('tick');return render()}
  sound('tick');
  if(NET)netTap(a,v);else{A[a](v);if(S.ph==='result')S.r=calc();render()}
  awake();
}
document.addEventListener('input',e=>{
  const i=e.target.id;
  if(/^n\d$/.test(i))S.names[+i[1]]=e.target.value;
  if(i==='mname')form.name=e.target.value;
  if(i==='mcode')form.code=e.target.value;
  if(!NET)store(KEY,S);
});

/* ---- opening the page ---- */
{
  const code=cleanCode(location.hash.slice(1)),n=load(SAVE),one=load(KEY);
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
  const recent=n&&Date.now()-n.at<6*36e5&&(code.length!==5||code===n.code);
  if(recent){ // refreshed or reopened mid-game: go straight back in
    NET={role:n.role,code:n.code,token:n.token,name:n.name,up:0,resumed:1};
    if(n.role==='host'&&n.s){NET.me=0;NET.tokens=n.tokens;NET.conns=new Map();S=n.s;S.off=S.names.map((_,i)=>i?1:0);seen=S.nid;hostOpen()}
    else{NET.me=-1;NET.in=0;guestOpen()}
  }else if(code.length===5){form.code=code;screen='multi'}
  else if(one&&one.v===2&&one.ph!=='setup'){S=one;S.eye=-1;if(S.q[0]&&S.q[0].k==='mine')S.q[0].k='gate'}
  else if(one&&one.v===2)S=one;
  render();
}
window.addEventListener('hashchange',()=>{const c=cleanCode(location.hash.slice(1));if(!NET&&c.length===5){form.code=c;S=fresh();screen='multi';render()}});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
