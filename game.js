{
const $=q=>document.querySelector(q), KEY='sips21';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CARDS={
auto:['Auto 21','Your hand becomes 21, whatever you are holding.'],
boi:['Guess what boiiii','Save a mate! Pick someone else, and they get no punishment this round.'],
rock:['Rock off','Rock, paper, scissors against someone you pick. Winner gets 3 safe rounds, loser gets double on their next punishment.'],
safe:['3 rounds safe','No punishments for 3 rounds.'],
coin:['Flip a coin','The next player flips. Heads: safe for 3 rounds. Tails: doubled for 3 rounds.'],
wild:['1-5 wild card','Add or subtract any number from 1 to 5.'],
mates:['Mates Rates 2.0','Pick a mate. For 5 rounds, any special card or 21 either of you gets counts for both.'],
cheers:['Cheers moite','Pick someone. For 5 rounds, any punishment you get, they get too.'],
death:['Death Run','Pick someone. For 3 rounds, any special card anyone plays turns into a shot for them. Half a drink if they can\'t do shots.'],
curse:['The full drink curse','Finish half a drink in 30 seconds, twice, for 6 safe rounds. Fail and you are doubled for 3, with one more chance.']};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const deck=()=>shuf([...Array(104).keys()].map(i=>i%52));
const FULL=30; // sips in a full drink
const EXTRA=3; // sips each 21 adds for everyone else
const fresh=n=>({v:2,ph:'setup',names:n||['Player 1','Player 2'],q:[]});
let S=fresh(), tick, isNew, screen='home';
let NET=null; // multi phone: {role,code,me,token,name,...}, null when sharing one phone
const P=()=>S.names.map((_,i)=>i), Z=()=>S.names.map(()=>0), two=()=>S.names.length===2;
const mated=p=>S.mates.filter(m=>m.a===p||m.b===p).map(m=>m.a===p?m.b:m.a);
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const R=p=>S.names[p], N=p=>esc(R(p)); // R: raw name, N: safe to put in the page
const val=c=>Math.min(c%13+1,10);
function total(p){
  if(S.auto[p])return 21;
  let t=S.adj[p],a=0;
  for(const c of S.hand[p]){t+=val(c);if(c%13===0)a++}
  while(a-->0&&t+10<=21)t+=10;
  return t;
}
const draw=p=>{if(!S.deck.length)S.deck=deck();S.hand[p].push(S.deck.pop())};
function dealSpecials(){
  // one set of 10 covers up to 5 players; 6 players use two sets, never two the same in one hand
  const n=S.names.length,k=Object.keys(CARDS);
  const d=n<6?shuf(k):shuf([...k,...k]);
  const h=P().map(p=>d.slice(p*2,p*2+2));
  return h.some(x=>x[0]===x[1])?dealSpecials():h;
}
function start(){
  Object.assign(S,{ph:'play',round:0,deck:deck(),sp:dealSpecials(),safe:Z(),dbl:Z(),next:Z(),cheers:Z(),mates:[],death:0,sum:Z(),q:[]});
  deal();
}
function deal(){
  if(S.deck.length<S.names.length*6)S.deck=deck();
  Object.assign(S,{round:S.round+1,hand:P().map(()=>[]),adj:Z(),auto:Z(),saved:Z(),ended:0,ph:'play',eye:-1,log:[]});
  S.turn=(S.round-1)%S.names.length;
  for(let i=0;i<2;i++)P().forEach(draw);
  S.msg=R(S.turn)+' goes first this round.';
}
function calc(){
  const t=P().map(total),why=[],raw=Z(),out=Z();
  for(const p of P()){
    const n=t[p],m=mated(p).find(o=>t[o]===21);
    if(n===21||m!==undefined){why[p]=n===21?'Hit 21':'Shares the 21 with '+R(m);continue}
    raw[p]=n>21?(n-21)*2:1;why[p]=n>21?(n-21)+' over 21':'Under 21 on '+n;
    if(S.safe[p]){raw[p]=0;why[p]+=', but safe'}
    else if(S.saved[p]){raw[p]=0;why[p]+=', but saved by a mate'}
    else if(S.dbl[p]||S.next[p]){raw[p]*=2;why[p]+=', doubled'}
  }
  for(const p of P()){
    out[p]+=raw[p];
    if(S.cheers[p]&&raw[p]){
      const o=S.cheers[p].to;
      if(S.safe[o]||S.saved[o])why[o]+='. Dodged '+R(p)+"'s Cheers moite";
      else{out[o]+=raw[p];why[o]+='. Plus '+raw[p]+' from '+R(p)}
    }
  }
  // every separate 21 adds sips for everyone who is not in on it; one Auto 21 shared by mates is a single 21
  const hits={};
  for(const p of P())if(t[p]===21)(hits[S.auto[p]?'card'+S.auto[p]:'hand'+p]||=[]).push(p);
  for(const who of Object.values(hits)){
    const by=S.auto[who[0]]?S.auto[who[0]]-1:who[0],inOn=new Set(who.flatMap(p=>[p,...mated(p)]));
    for(const p of P())if(!inOn.has(p)&&!S.safe[p]&&!S.saved[p]){out[p]+=EXTRA;why[p]+='. Plus '+EXTRA+' from '+R(by)+"'s 21"}
  }
  return{out,why,raw};
}
const up=(k,p,n)=>S[k][p]=Math.max(S[k][p],n);
const anySp=()=>S.sp.some(x=>x.length);
function settle(){S.r=calc();S.ph='result'}
function endTurn(){
  S.ended++;S.eye=-1;
  if(S.ended<S.names.length){S.turn=(S.turn+1)%S.names.length;S.msg='Pass the phone to '+R(S.turn)+'.'}
  else if(anySp()){S.ph='last';S.msg='Last call for special cards.'}
  else settle();
}
function nextRound(){
  for(const p of P()){
    S.sum[p]+=S.r.out[p];
    if(S.r.raw[p]>0)S.next[p]=0;
    for(const k of ['safe','dbl'])if(S[k][p])S[k][p]--;
    if(S.cheers[p]&&!--S.cheers[p].n)S.cheers[p]=0;
  }
  S.mates.forEach(m=>m.n--);S.mates=S.mates.filter(m=>m.n>0);if(S.death&&!--S.death.n)S.death=0;
  deal();
}
function play(p,k){
  S.q.shift();S.sp[p]=S.sp[p].filter(x=>x!==k);
  const T=[p,...mated(p)],name=CARDS[k][0];
  S.msg=R(p)+' played '+name+'.';(S.log=S.log||[]).push(S.msg);
  if(S.death){S.q.push({k:'shot',c:k,o:S.death.to,safe:!!S.safe[S.death.to]});return}
  if(k==='auto')T.forEach(t=>S.auto[t]=p+1); // whose card it was
  if(k==='safe')T.forEach(t=>up('safe',t,3));
  if(k==='boi'||k==='cheers')T.forEach(t=>aim(k,t));
  if(k==='mates'||k==='death'||(k==='rock'&&two()))aim(k,p);
  else if(k==='rock')T.forEach(t=>aim(k,t));
  if(k==='coin')S.q.push({k:'coin',p,T});
  if(k==='wild')T.forEach(t=>S.q.push({k:'wild',p:t}));
  if(k==='curse')T.forEach(t=>S.q.push({k:'curse',p:t,n:0,again:0}));
  if(['auto','safe'].includes(k))S.q.push({k:'played',p,c:k,T});
}
// cards that need a target: with two players it can only be the other one
function aim(c,p){two()?S.q.push(hitWith(c,p,1-p)):S.q.push({k:'pick',c,p})}
function hitWith(c,p,o){
  if(c==='rock')return{k:'rock',p,o};
  if(c==='death')S.death={to:o,n:3};
  if(c==='boi')S.saved[o]=1;
  if(c==='cheers')S.cheers[p]={to:o,n:5};
  if(c==='mates'){S.mates=S.mates.filter(m=>!((m.a===p&&m.b===o)||(m.a===o&&m.b===p)));S.mates.push({a:p,b:o,n:5})}
  return{k:'aimed',c,p,o};
}
const A={
  one(){screen='setup'}, multi(){screen='multi'}, home(){screen='home'},
  start(){S.names=P().map(i=>$('#n'+i).value.trim().slice(0,14)||'Player '+(i+1));start()},
  add(){if(S.names.length<6)S.names.push('Player '+(S.names.length+1))}, rm(i){S.names.splice(i,1);S.names=S.names.map((x,j)=>/^Player \d$/.test(x)?'Player '+(j+1):x)},
  pick(o){const m=S.q[0];S.q[0]=hitWith(m.c,m.p,+o)},
  hit(){isNew=1;draw(S.turn);const t=total(S.turn);S.msg=t>21?'You are over by '+(t-21)+'.':t===21?'You hit 21!':'You are on '+t+'.'},
  stand:endTurn, settle, next:nextRound,
  peek(){S.eye=S.turn;S.msg='You are on '+total(S.turn)+'.'},
  look(p){p=+p;const own=S.ph==='play'&&S.eye===p;if(!own)S.eye=-1;S.q=[{k:own?'mine':'gate',p}]}, show(){S.q[0].k='mine';S.eye=S.q[0].p}, wgo(){S.eye=S.q[0].p}, close(){S.q.shift()},
  play(k){play(S.q[0].p,k)},
  rock(w){w=+w;const m=S.q[0];up('safe',w,3);S.next[w===m.p?m.o:m.p]=1;S.msg=R(w)+' won the rock off and is safe.';S.log.push(S.msg);S.q.shift()},
  flip(){const m=S.q[0];S.eye=-1;m.res=Math.random()<.5?'Heads':'Tails';m.T.forEach(t=>up(m.res==='Heads'?'safe':'dbl',t,3))},
  wild(n){const m=S.q.shift();S.adj[m.p]+=+n;if(m.p===S.turn)S.msg='You are now on '+total(m.p)+'.'},
  time(){S.q[0].end=Date.now()+30000},
  done(){const m=S.q[0];delete m.end;delete m.up;
    if(m.again){S.safe[m.p]=Math.max(S.safe[m.p],3);S.dbl[m.p]=0;m.over='Made it. 3 safe rounds.'}
    else if(++m.n===2){up('safe',m.p,6);m.over='Curse beaten. 6 safe rounds.'}},
  fail(){const m=S.q[0];delete m.end;delete m.up;
    if(m.again){up('dbl',m.p,6);m.over='Doubled for 6 rounds.'}
    else{up('dbl',m.p,3);m.fail=1}},
  again(){Object.assign(S.q[0],{again:1,fail:0})},
  menu(){S.q=[{k:'menu'}]}, tally(){S.q=[{k:'tally'}]},
  reset(){S=fresh(S.names);screen='setup'}
};
const btn=(a,t,c,v)=>`<button data-a="${a}"${v!==undefined?` data-v="${v}"`:''} class="${c||''}">${t}</button>`;
const card=c=>`<span class="c"><b class="${[1,2].includes(Math.floor(c/13))?'r':''}">${['A',2,3,4,5,6,7,8,9,10,'J','Q','K'][c%13]}<i>${['♠','♥','♦','♣'][Math.floor(c/13)]}&#xFE0E;</i></b></span>`;
const pl=(n,w)=>n+' '+w+(n===1?'':'s');
const BACK='<span class="c"><b class="back"></b></span>';
// a hand is only face up on its owner's turn, once they say they have the phone
const open=p=>NET?p===NET.me&&(S.ph==='play'||S.ph==='last'):S.ph==='play'&&S.turn===p&&S.eye===p;
function chips(p){
  const x=[];
  if(S.safe[p])x.push('Safe: '+pl(S.safe[p],'round'));
  if(S.dbl[p])x.push('Doubled: '+pl(S.dbl[p],'round'));
  if(S.next[p])x.push('Next one doubled');
  if(S.saved[p])x.push('Saved this round');
  if(S.cheers[p])x.push('Cheers moite on '+N(S.cheers[p].to)+': '+pl(S.cheers[p].n,'round'));
  for(const m of S.mates)if(m.a===p||m.b===p)x.push('Mates with '+N(m.a===p?m.b:m.a)+': '+pl(m.n,'round'));
  if(S.adj[p]&&open(p))x.push('Wild '+(S.adj[p]>0?'+':'−')+Math.abs(S.adj[p]));
  if(S.auto[p])x.push('Auto 21');
  const off=NET&&S.off&&S.off[p];
  return x.length||off?`<div class="chips">${off?'<span class="off">Lost connection</span>':''}${x.map(t=>`<span>${t}</span>`).join('')}</div>`:'';
}
function seat(p){
  const t=open(p)?total(p):0,n=S.sp[p].length,up1=open(p),on=S.ph==='play'&&S.turn===p,fresh=isNew&&(NET?p===NET.me:on)?'new':'';
  const lab=`<span>${n}</span>special${two()||(NET?p===NET.me:on)?(n>1?' cards':' card'):''}`;
  const sp=!n?'':NET&&p!==NET.me?`<div class="sp">${lab}</div>`:`<button class="sp" data-a="look" data-v="${p}" aria-label="${N(p)}: ${n} special">${lab}</button>`;
  const num=!up1?'':`<span class="num ${t>21?'bust':''}" aria-label="total ${t}">${t}</span>`,hand=`<div class="hand ${fresh}">${S.hand[p].map(up1?card:()=>BACK).join('')}</div>`;
  if(!two()&&!(NET?p===NET.me:on))return `<section class="mini ${on?'on':''}"><div class="row"><h2>${N(p)}</h2>${hand}${num}${sp}</div>${chips(p)}</section>`;
  return `<section class="seat ${on?'on':''}"><div class="who"><div><h2>${N(p)}</h2></div>${num}</div>
  <div class="row">${hand}${sp}</div>${chips(p)}</section>`;
}
function pint(f){
  const y=22+(1-f)*106,w=(y-10)/128*10;
  return `<svg viewBox="0 0 120 150" aria-hidden="true"><path d="M14 10h92l-10 130H24z" fill="#ffffff2e"/>${f>0.02?`<path d="M${14+w} ${y}H${106-w}L97 134H23z" fill="#f5a800"/><path d="M${78} ${y}H${106-w}L97 134H80z" fill="#d98500"/><rect x="${12+w}" y="${y-10}" width="${96-2*w}" height="16" rx="8" fill="#fff8e1"/>`:''}<path d="M14 10h92l-10 130H24z" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M30 28l6 92" stroke="#ffffff99" stroke-width="5" stroke-linecap="round"/></svg>`;
}
const amt=n=>{const d=Math.floor(n/FULL),l=n%FULL;return d?pl(d,'full drink')+(l?' + '+pl(l,'sip'):''):''};
const FAN=`<svg class="fan" viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="200" cy="250" r="190" fill="#7c0a1d"/><g font-family="Alfa Slab One,Rockwell,serif" font-size="34"><g transform="rotate(-17 200 420)"><rect x="118" y="36" width="122" height="176" rx="12" fill="#3d0410" opacity=".4"/><rect x="124" y="30" width="122" height="176" rx="12" fill="#fff"/><text x="136" y="66" fill="#2a0710">A</text><path d="M185 84c-9 17-34 26-34 46 0 17 20 21 30 9-1 11-5 17-10 22h28c-5-5-9-11-10-22 10 12 30 8 30-9 0-20-25-29-34-46z" fill="#2a0710"/></g><g transform="rotate(8 200 420)"><rect x="144" y="38" width="122" height="176" rx="12" fill="#3d0410" opacity=".4"/><rect x="150" y="32" width="122" height="176" rx="12" fill="#fff"/><text x="162" y="68" fill="#c4162f">K</text><path d="M211 165c-14-18-38-31-38-52 0-21 28-26 38-6 10-20 38-15 38 6 0 21-24 34-38 52z" fill="#c4162f"/></g></g></svg>`;
const SMALL='<p class="small">18+ only. Water or soft drink works for any sip, anyone can pass, and nobody drives after.</p>';
function view(){
  if(NET)return netView();
  if(S.ph==='setup'&&screen==='home')return `${FAN}<div class="set"><h1>21 Sips</h1><p>Two to six players, two decks. You each get 2 secret special cards for the whole game.</p><div class="modes"><button class="go" data-a="multi"><b>Multi phone</b><span>Everyone plays on their own phone.</span></button><button data-a="one"><b>One phone</b><span>Pass it around the table.</span></button></div>${SMALL}</div>`;
  if(S.ph==='setup'&&screen==='multi')return multiView();
  if(S.ph==='setup')return `${FAN}
  <div class="set"><h1>21 Sips</h1><p>One phone, passed around the table. Put in everyone's names.</p>
  <div class="f">Players${P().map(i=>`<div class="nm"><input id="n${i}" aria-label="Player ${i+1} name" maxlength="14" autocomplete="off" value="${N(i)}">${two()?'':btn('rm','Remove','',i)}</div>`).join('')}${S.names.length<6?btn('add','Add a player'):''}</div>
  ${btn('start','Deal the cards','go')}${btn('home','Back','link')}${SMALL}</div>`;
  return table();
}
function table(){
  const top=`<header class="top"><h1>Round ${S.round}</h1>${btn('tally','Tally')}${btn('menu','Rules')}</header>`;
  if(S.ph==='result'&&!two())return top+`<div class="list">${P().map(p=>{const n=S.r.out[p];return `<div>${pint(Math.max(0,1-n/FULL))}<div><h2>${N(p)}</h2><p>${esc(S.r.why[p])}.${amt(n)?` <b>${amt(n)}.</b>`:''}</p><div class="rv"><div class="hand">${S.hand[p].map(card).join('')}</div></div></div><span class="num" aria-label="${pl(n,'sip')}">${n}</span></div>`}).join('')}</div><div class="act">${NET?netAct():btn('next','Next round','go')}</div>`;
  if(S.ph==='result')return top+`<div class="res">${[0,1].map(p=>{const n=S.r.out[p];return `<div><h2>${N(p)}</h2><div class="rv"><div class="hand">${S.hand[p].map(card).join('')}</div></div>${pint(Math.max(0,1-n/FULL))}<span class="num">${n}</span><p><b>${n===1?'sip':n?'sips':'No sips'}</b></p>${amt(n)?`<p><b>${amt(n)}</b></p>`:''}<p>${esc(S.r.why[p])}.</p></div>`}).join('')}</div><div class="act">${NET?netAct():btn('next','Next round','go')}</div>`;
  const g=S.death?'Death Run on '+N(S.death.to)+': '+pl(S.death.n,'round'):'';
  if(NET)return netTable(top,g);
  const t=total(S.turn),me=open(S.turn),mid=`<div class="mid" aria-live="polite">${me?esc(S.msg):S.ph==='last'?'Everyone is locked in. Last call for special cards.':(S.ended?'':'Round '+S.round+'. ')+'Pass the phone to '+N(S.turn)+'.'}${!me&&S.log&&S.log.length?'<br>'+esc(S.log.join(' ')):''}${g?`<br>${g} left`:''}</div>`;
  return top+(two()?seat(0)+mid+seat(1):mid+P().map((_,i)=>seat(S.ph==='play'?(S.turn+i)%S.names.length:i)).join(''))+`<div class="act">${S.ph==='last'?btn('settle','Flip the cards','go'):!me?btn('peek',`I'm ${N(S.turn)}, show my cards`,'go'):`<button data-a="hit" class="go"${t>=21?' disabled':''}>Hit</button>`+btn('stand',t>=21?'Done, hide my cards':'Stand',t>=21?'go':'')}</div>`;
}
function sheet(m){
  const K=m.c&&CARDS[m.c],p=m.p;
  switch(m.k){
  case'gate':return `<h2>${N(p)}'s special cards</h2><p>No peeking, everyone else. Hand the phone over first.</p>${btn('show',`I'm ${N(p)}, show me`,'go')}${btn('close','Back')}`;
  case'mine':return `<h2>${N(p)}, tap one to play it</h2><div class="top2 rv"><div class="hand">${S.hand[p].map(card).join('')}</div><span class="num">${total(p)}</span></div>${S.death?`<p><b>Death Run is on: any card you play becomes a shot for ${S.death.to===p?'you':N(S.death.to)}.</b></p>`:''}${NET&&S.q.length?'<p><b>Hang on, someone is still choosing.</b></p>':''}${S.sp[p].map(k=>`<button class="play"${NET&&S.q.length?' disabled':''} data-a="play" data-v="${k}"><b>${CARDS[k][0]}</b><span>${CARDS[k][1]}</span></button>`).join('')}${btn('close','Keep them for later','go')}`;
  case'played':return `<h2>${K[0]}</h2><p>${N(p)} played it. ${K[1]}</p>${m.T.length>1?`<p><b>Mates Rates is on, so it counts for ${list(m.T.map(N))}.</b></p>`:''}${btn('close','Got it','go')}`;
  case'pick':{const q={boi:'who are you saving?',rock:'who are you taking on?',cheers:'who is drinking with you?',mates:'who is your mate?',death:'who is on the Death Run?'}[m.c];return `<h2>${N(p)}, ${q}</h2><p><b>${K[0]}.</b> ${K[1]}</p><div class="two">${P().filter(o=>o!==p).map(o=>btn('pick',N(o),'go',o)).join('')}</div>`}
  case'aimed':{const o=m.o;return `<h2>${K[0]}</h2><p>${{death:`${N(o)} is on a Death Run for 3 rounds. Any special card anyone plays is a shot for ${N(o)}.`,boi:`${N(p)} saved ${N(o)}. No punishment for ${N(o)} this round.`,cheers:`For 5 rounds, whenever ${N(p)} cops a punishment, ${N(o)} cops it too.`,mates:`${N(p)} and ${N(o)} are mates for 5 rounds. Any special card or 21 one of you gets counts for both.`}[m.c]}</p>${btn('close','Got it','go')}`}
  case'shot':{const o=m.o,safe=m.safe;return `<h2>Death Run!</h2><p>${K[0]} is now a shot card. ${safe?`${N(o)} is safe, so nobody has to.`:`<b>${N(o)}</b>: take a shot, or half a drink if you can't do shots.`}</p>${btn('close','Done','go')}`}
  case'rock':return `<h2>${N(p)} v ${N(m.o)}</h2><p>Rock, paper, scissors, face to face. Winner gets 3 safe rounds. Loser's next punishment is doubled.</p><p><b>Who won?</b></p><div class="two">${[p,m.o].map(i=>btn('rock',N(i),'go',i)).join('')}</div>`;
  case'coin':return m.res?`<div class="coin spin">${m.res}</div><h2>${list(m.T.map(N))}: ${m.res==='Heads'?'safe':'doubled'} for 3 rounds</h2>${btn('close','Carry on','go')}`:`<h2>${N((p+1)%S.names.length)}, flip the coin</h2><div class="coin">21</div><p>Heads: ${list(m.T.map(N))} safe for 3 rounds. Tails: doubled for 3 rounds.</p>${btn('flip','Flip it','go')}`;
  case'wild':{if(!NET&&S.eye!==p)return `<h2>${N(p)}, your turn to pick</h2><p>The 1-5 wild card counts for you too. Take the phone first, it shows your total.</p>${btn('wgo',`I'm ${N(p)}`,'go')}`;const now=total(p),b=n=>{S.adj[p]+=n;const t=total(p);S.adj[p]-=n;return `<button data-a="wild" data-v="${n}" class="${t===21?'go':''}">${n>0?'+':'−'}${Math.abs(n)}<small>makes ${t}</small></button>`};return `<h2>${N(p)}, pick your number</h2><p>You are on ${now}.</p><div class="pick">${[1,2,3,4,5].map(b).join('')}${[-1,-2,-3,-4,-5].map(b).join('')}</div>`}
  case'curse':{
    if(m.over)return `<h2>${N(p)}</h2><p>${m.over}</p>${btn('close','Carry on','go')}`;
    if(m.fail)return `<h2>Doubled for 3 rounds</h2><p>${N(p)}, you can try one more half drink in 30 seconds. Make it for 3 safe rounds, or fail and be doubled for 6.</p>${btn('again','One more chance','go')}${btn('close','Keep the 3 doubled')}`;
    const l=m.again?'Last chance':m.n?'Second half':'First half';
    if(m.end){const s=Math.max(0,Math.ceil((m.end-Date.now())/1000));return `<h2>${N(p)}: ${l.toLowerCase()}</h2><div class="num" id="tick">${s}</div>${btn('done','Finished it','go')}${btn('fail',"Didn't make it")}`}
    return `<h2>${m.again?l:'The full drink curse'}</h2><p>${N(p)}: ${m.again?'half a drink in 30 seconds for 3 safe rounds.':m.n?'one down. Take a breather and start the second half when you are ready.':'finish half a drink in 30 seconds, twice, for 6 safe rounds.'} Water or soft drink counts.</p>${btn('time','Start 30 seconds','go')}${m.n||m.again?btn('fail','Give up'):btn('close','Skip it, no penalty')}`}
  case'tally':return `<h2>Sips so far</h2><div class="two">${P().map(i=>`<div><p style="text-align:center"><b>${N(i)}</b></p><div class="num">${S.sum[i]}</div><p style="text-align:center">${amt(S.sum[i])||pl(FULL-S.sum[i],'sip')+' to a full drink'}</p></div>`).join('')}</div><p class="small">Counts finished rounds only. Shots and curse drinks are not included.</p>${btn('close','Keep playing','go')}${!NET||NET.role==='host'?btn('reset',NET?'End game, back to the lobby':'End game and start over'):''}`;
  case'menu':return `<h2>Rules</h2><dl><dt>Over 21</dt><dd>Double the amount you are over, in sips. 23 is 4 sips.</dd><dt>Under 21</dt><dd>1 sip.</dd><dt>Exactly 21</dt><dd>No sips for you, and 3 extra for everyone else. Each 21 counts, so two of them is 6 extra. Safe players skip these, and they are never doubled.</dd><dt>Hidden hands</dt><dd>You only see your own cards, ${NET?'on your phone':'on your turn'}. Everyone else sees how many you have taken, not your total. All hands flip at the end of the round.</dd><dt>Cards</dt><dd>Aces are 1 or 11. Jack, queen and king are 10.</dd><dt>Counting rounds</dt><dd>The round you play a special card in counts as the first one. Safe beats doubled.</dd><dt>Full drink</dt><dd>30 sips is a full drink. There is no limit on sips.</dd></dl><h2>Special cards</h2><dl>${Object.values(CARDS).map(c=>`<dt>${c[0]}</dt><dd>${c[1]}</dd>`).join('')}</dl>${btn('close','Back to the game','go')}${NET?btn('leave',NET.role==='host'?'Close this game for everyone':'Leave this game'):''}`;
  }
}
/* ---------- multi phone ----------
   One phone (the host) runs the real game. Every other phone sends taps to it and
   gets back a copy of the table with everyone else's cards taken out. */
const SAVE='sips21net', PRE='sips21-', ABC='ABCDEFGHJKMNPQRSTUVWXYZ';
const store=(k,v)=>{try{v===undefined?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const rand=(n,a)=>Array.from(crypto.getRandomValues(new Uint32Array(n)),x=>a[x%a.length]).join('');
const cleanCode=c=>String(c||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);
const form={name:(load('sips21name')||''),code:''};
let L=null, seen=0, err='', busy=0, lastLen=0;

// who has to act on the card being resolved
const actors=m=>m.k==='rock'?[m.p,m.o]:m.k==='coin'?[(m.p+1)%S.names.length]:[m.p];
const online=()=>P().filter(p=>!S.off[p]);
const waitingOn=()=>P().filter(p=>!S.rdy[p]&&!S.off[p]);

function multiView(){
  return `<div class="set"><h1>Multi phone</h1><p>One person starts the game and gets a code. Everyone else types it in on their own phone.</p>${err?`<p class="err" role="alert">${esc(err)}</p>`:''}
  <label>Your name<input id="mname" maxlength="14" autocomplete="off" value="${esc(form.name)}"></label>
  ${btn('host','Start a new game',form.code?'':'go')}
  <label>Game code<input id="mcode" class="big" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(form.code)}"></label>
  ${btn('join','Join with this code',form.code?'go':'')}${btn('home','Back','link')}${SMALL}</div>`;
}
function banner(){return NET.up?'':`<div class="net" role="status">${NET.role==='host'?'Reconnecting so other phones can reach you…':'Connecting to the game…'}</div>`}
function netView(){
  if(S.ph==='setup'||S.ph==='lobby'){
    const host=NET.role==='host',ready=S.ph==='lobby';
    return `${banner()}<div class="set"><h1>Game code</h1><div class="code">${esc(NET.code)}</div>${btn('invite',NET.copied?'Link copied':'Send the invite link')}
    ${ready?`<div class="f">Players${P().map(p=>`<div class="nm"><b>${N(p)}${p===NET.me?' (you)':''}${S.off[p]?' - lost connection':''}</b>${host&&p?btn('kick','Remove','',p):''}</div>`).join('')}</div>`:''}
    ${host?`<button data-a="deal" class="go"${S.names.length<2?' disabled':''}>${S.names.length<2?'Waiting for someone to join':'Deal the cards'}</button><p class="small">Up to 6 players. Keep this page open: the game runs on your phone.</p>`:`<p><b>${ready?'You are in. Waiting for '+N(0)+' to deal.':'Joining…'}</b></p>`}
    ${btn('leave',host?'Close this game':'Leave','link')}</div>`;
  }
  return banner()+table();
}

function netTable(top,g){
  const me=NET.me,m=S.q[0],mine=S.turn===me;
  let t;
  if(m)t=actors(m).includes(me)?'Your pick.':`Waiting for ${list(actors(m).map(N))} (${CARDS[m.c]?CARDS[m.c][0]:{rock:CARDS.rock[0],coin:CARDS.coin[0],wild:CARDS.wild[0],curse:CARDS.curse[0]}[m.k]}).`;
  else if(S.ph==='last')t='Everyone has finished. Last call for special cards.';
  else t=mine?`Your turn. You are on ${total(me)}.`:`${N(S.turn)}'s turn.`;
  const mid=`<div class="mid" aria-live="polite">${t}${S.log.length?'<br>'+esc(S.log.join(' ')):''}${g?`<br>${g} left`:''}</div>`;
  const rest=P().slice(1).map(i=>(me+i)%S.names.length);
  return top+(two()?seat(1-me)+mid+seat(me):mid+seat(me)+rest.map(seat).join(''))+`<div class="act">${netAct()}</div>`;
}
function netAct(){
  const me=NET.me,host=NET.role==='host',m=S.q[0],wait=t=>`<span class="wait">${t}</span>`;
  if(m){
    const gone=actors(m).every(p=>S.off[p]);
    return host&&gone?btn('skip',`Skip ${N(actors(m)[0])}`,'go'):wait('Hang on a sec');
  }
  if(S.ph==='play'){
    if(S.turn===me){const t=total(me);return `<button data-a="hit" class="go"${t>=21?' disabled':''}>Hit</button>`+btn('stand',t>=21?'Done':'Stand',t>=21?'go':'')}
    return host&&S.off[S.turn]?btn('skip',`${N(S.turn)} dropped out: stand for them`,'go'):wait(`Waiting for ${N(S.turn)}`);
  }
  const last=S.ph==='last';
  if(!S.rdy[me])return btn('ready',last?'No more cards from me':'Ready for next round','go');
  return wait(`Waiting for ${list(waitingOn().map(N))}`)+(host?btn('skip',last?'Flip now':'Deal now'):'');
}

/* ---- host: the referee ---- */
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const resetReady=()=>S.rdy=P().map(p=>S.ph==='last'&&!S.sp[p].length?1:0);
const INFO=m=>m.k==='played'||m.k==='aimed'||m.k==='shot'||(m.k==='coin'&&m.res)||(m.k==='curse'&&m.over);
const RULES={
  hit:p=>S.ph==='play'&&S.turn===p&&!S.q.length&&total(p)<21&&(A.hit(),1),
  stand:p=>S.ph==='play'&&S.turn===p&&!S.q.length&&(endTurn(),1),
  play:(p,k)=>(S.ph==='play'||S.ph==='last')&&!S.q.length&&S.sp[p].includes(k)&&(play(p,k),S.ph==='last'&&resetReady(),1),
  ready:p=>(S.ph==='last'||S.ph==='result')&&(S.rdy[p]=1),
  pick:(p,o)=>S.q[0]?.k==='pick'&&S.q[0].p===p&&P().includes(+o)&&+o!==p&&(A.pick(+o),1),
  rock:(p,w)=>S.q[0]?.k==='rock'&&actors(S.q[0]).includes(p)&&actors(S.q[0]).includes(+w)&&(A.rock(+w),1),
  flip:p=>S.q[0]?.k==='coin'&&!S.q[0].res&&actors(S.q[0]).includes(p)&&(A.flip(),1),
  wild:(p,n)=>S.q[0]?.k==='wild'&&S.q[0].p===p&&Number.isInteger(+n)&&Math.abs(+n)>0&&Math.abs(+n)<6&&(A.wild(+n),1),
  time:p=>curse(p,m=>!m.end&&!m.fail)&&(A.time(),1),
  done:p=>curse(p,m=>m.end)&&(A.done(),1),
  fail:p=>curse(p,m=>!m.fail)&&(A.fail(),1),
  again:p=>curse(p,m=>m.fail)&&(A.again(),1),
  close:p=>curse(p,m=>m.fail||(!m.n&&!m.end&&!m.again))&&(S.q.shift(),1),
  // host only
  skip(p){
    if(p)return;
    if(S.q.length)return actors(S.q[0]).every(x=>S.off[x])&&S.q.shift();
    if(S.ph==='play')return S.off[S.turn]&&(endTurn(),1);
    S.rdy=S.rdy.map(()=>1);return 1;
  },
  deal(p){if(p||S.ph!=='lobby'||S.names.length<2)return;const o=S.off,n=S.nid;start();S.off=o;S.nid=n;S.notes=[];return 1},
  reset(p){if(p)return;const o=S.off;S=lobby(S.names,S.nid);S.off=o;return 1},
  kick(p,x){x=+x;if(p||S.ph!=='lobby'||!(x>0)||!own(S.names,x))return;const c=NET.conns.get(NET.tokens[x]);if(c)c.send({t:'end',why:'You were removed from the game.'});dropSeat(x);return 1}
};
const curse=(p,f)=>{const m=S.q[0];return m&&m.k==='curse'&&!m.over&&m.p===p&&f(m)};
const lobby=(names,nid)=>({v:3,ph:'lobby',names,q:[],off:names.map(()=>0),rdy:names.map(()=>0),notes:[],nid:nid||0});
function dropSeat(x){S.names.splice(x,1);S.off.splice(x,1);S.rdy.splice(x,1);const [t]=NET.tokens.splice(x,1);NET.conns.delete(t)}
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
  if(S.ph!=='lobby')settleUp();
  share();
}
function viewFor(p){ // what player p is allowed to know
  const o={...S};
  delete o.deck;delete o.msg;delete o.eye;
  if(S.ph!=='lobby'){
    o.sp=S.sp.map((h,i)=>i===p?h:h.map(()=>0));
    if(S.ph!=='result'){o.hand=S.hand.map((h,i)=>i===p?h:h.map(()=>0));o.adj=S.adj.map((x,i)=>i===p?x:0)}
  }
  o.q=S.q.map(m=>m.end?{...m,left:m.end-Date.now()}:m);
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
      x=S.names.push(n)-1;S.off.push(0);S.rdy.push(0);NET.tokens.push(d.token);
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
  setUp(0);
  const pr=n.peer=new Peer(opts());n.beat=Date.now();
  const again=()=>{if(NET===n&&n.peer===pr){setUp(0);clearTimeout(n.retry);n.retry=setTimeout(()=>NET===n&&guestOpen(),2000)}};
  pr.on('open',()=>{
    if(NET!==n||n.peer!==pr)return;
    const c=n.conn=pr.connect(PRE+n.code,{reliable:true});
    c.on('open',()=>c.send({t:'join',name:n.name,token:n.token}));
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
  look(){L={k:'mine',p:NET.me}}, menu(){L={k:'menu'}}, tally(){L={k:'tally'}},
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
  if(a==='reset'||a==='play')L=null;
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
    S=lobby([form.name.trim().slice(0,14)]);seen=0;hostOpen();
  },
  join(){
    form.code=cleanCode(form.code);
    if(!form.name.trim()){err='Put your name in first.';return}
    if(form.code.length<5){err='The code is 5 letters.';return}
    err='';store('sips21name',form.name);
    NET={role:'guest',code:form.code,me:-1,token:rand(20,ABC),name:form.name.trim(),up:0};guestOpen();
  }
});
const nextNote=()=>NET&&S.notes&&S.notes.find(n=>n.id>seen);
function currentSheet(){
  if(!NET)return S.q[0];
  if(S.ph==='setup'||S.ph==='lobby')return L=null;
  const n=nextNote();if(n)return n.m;
  if(S.q[0]&&actors(S.q[0]).includes(NET.me))return S.q[0];
  if(L&&L.k==='mine'&&(!(S.ph==='play'||S.ph==='last')||!S.sp[NET.me].length))L=null;
  return L;
}
const drawn={};
const put=(id,html)=>{if(drawn[id]!==html){drawn[id]=html;$(id).innerHTML=html;return 1}};
function render(){
  clearInterval(tick);
  if(NET&&S.hand&&NET.me>=0){const n=S.hand[NET.me].length;isNew=n>lastLen&&lastLen>0;lastLen=n}
  put('#app',view());isNew=0;
  const m=currentSheet();
  const fresh=put('#over',m?`<div class="veil"><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${sheet(m)}</div></div>`:'');
  $('#app').inert=!!m;
  if(m&&fresh)$('.sheet').focus({preventScroll:true});
  if(m&&m.end)tick=setInterval(()=>{const s=Math.max(0,Math.ceil((m.end-Date.now())/1000)),e=$('#tick');if(e)e.textContent=s||'Time!';if(!s)clearInterval(tick)},200);
  if(NET)remember();else{store(SAVE);store(KEY,S)}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const a=b.dataset.a,v=b.dataset.v;
  if(NET)netTap(a,v);else{A[a](v);render()}
  awake();
});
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

}
