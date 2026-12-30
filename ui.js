/* Everything you see: screens, pop-ups and animations. */
const btn=(a,t,c,v)=>`<button data-a="${a}"${v!==undefined?` data-v="${v}"`:''} class="${c||''}">${t}</button>`;
const pl=(n,w)=>n+' '+w+(n===1?'':'s');
const px=(s,c='')=>`<i class="px s-${s} ${c}"></i>`;
/* ---- the animals ---- */
// how drunk they look: 1 rosy cheeks, 2 heavy eyes and a sway, 3 wobbling with hiccups, 4 seeing stars
const drunk=p=>{if(!S.sum)return 0;const n=S.sum[p]+(S.ph==='result'?S.r.out[p]:0);return n>=90?4:n>=60?3:n>=30?2:n>=10?1:0};
let announcing=0; // pop-ups everyone sees must not give away the hand of whoever is holding the phone
function outfit(p){
  if(!S.hand||!S.sum||S.ph==='setup'||S.ph==='lobby')return{};
  const all=S.ph==='result',know=all||(!announcing&&viewer()===p),t=know?total(p):S.auto[p]?21:0;
  const j=new Set([...held(p),...(know?S.hand[p].filter(isJoker):[])]);
  const sips=P().map(i=>S.sum[i]+(all?S.r.out[i]:0)),low=Math.min(...sips);
  return{
    hat:j.size>1?'hat2':j.has(52)?'hatr':j.has(53)?'hatb':Math.max(...sips)>=HALF&&sips[p]===low&&sips.filter(x=>x===low).length===1?'crown':'',
    halo:kept(p)||healed(p)||(know&&healers(p)),
    eyes:t===21?'shades':t>21?'xx':'',
    bubble:S.safe[p]||S.saved[p]||healed(p), cloud:S.dbl[p]||S.next[p], skull:S.death&&S.death.to===p};
}
function critter([a,n],c='',lv=0,d=0,o={}){
  const id=ANIMALS[a],at=id+(n?'-'+n:'');
  return `<span class="face ${c} ${['','','merry','woozy','woozy'][lv]} ${o.hat||o.halo?'tall':''}" style="--d:${d*-.7}s">${px(at)}${lv?px(id+'-blush',lv<2?'faint':''):''}`+
    (o.eyes==='xx'?px(at+'-lid')+px(id+'-xx'):o.eyes?px(id+'-shades'):(lv>3?px(at+'-wonky'):lv>1?px(at+'-droop'):'')+px(at+'-lid','lid'))+
    (o.hat?px(o.hat,'acc hat'):'')+(o.halo?px('halo','acc halo'+(o.hat?' up':'')):'')+(o.bubble?px('bubble','acc bub'):'')+(o.cloud?px('cloud','acc cloud'):'')+(o.skull?px('death','acc skull'):'')+
    (lv>3?px('stars','acc stars'):'')+(lv>2?'<u></u><u></u>':'')+'</span>';
}
const face=(p,c)=>critter(lookOf(p),c,drunk(p),p,outfit(p));
const pickFace=p=>`<button class="fb" data-a="face" data-v="${p}" aria-label="Change ${N(p)}'s animal">${face(p)}</button>`;
const SUIT=['spade','heart','diamond','club'],RANK=['A',2,3,4,5,6,7,8,9,10,'J','Q','K'];
const JN={52:'red joker',53:'black joker',54:'healer'},JI={52:'jokerr',53:'jokerb',54:'healer'};
const card=(c,i=0)=>{if(c>51)return `<span class="card odd" style="--i:${i}" role="img" aria-label="${JN[c]}">${px(JI[c])}</span>`;const s=Math.floor(c/13);return `<span class="card ${s===1||s===2?'red':''}" style="--i:${i}"><b>${RANK[c%13]}</b>${px(SUIT[s])}</span>`};
const BACK='<span class="card back"></span>';
const amt=n=>{const d=Math.floor(n/FULL),l=n%FULL;return d?pl(d,'full drink')+(l?' + '+pl(l,'sip'):''):''};
const pint=n=>`<span class="pint"><span class="beer" style="--full:${Math.max(0,1-n/FULL)}"></span>${px('glass')}</span>`;
const SMALL='<p class="small">18+ only. Water or soft drink works for any sip, anyone can pass, and nobody drives after.</p>';
// whose cards this screen may show: -1 means nobody has said they are holding the phone
const viewer=()=>NET?NET.me:S.ph==='play'&&S.eye===S.turn?S.turn:-1;

/* ---- what is affecting a player ---- */
function effects(p){
  const x=[],add=(i,n,t,bad)=>x.push({i,n,t,bad});
  if(S.auto[p])add('auto','','Auto 21 this round');
  if(viewer()===p){
    const j=jokers(p);if(j.n)add(JI[S.hand[p].find(isJoker)],'',`${j.match?'Matching joker':j.n>1?j.n+' jokers':'Joker'}: ${j.sips} sips when the cards flip${blocked(p)?', but you are covered':''}`,1);
  }
  if(healed(p))add('safe','','Used a healer: no punishments this round');
  if(kept(p))add('healer',kept(p)>1?kept(p):'',kept(p)>1?'Has 2 healers ready to use':'Has a healer ready to use');
  for(const c of new Set(held(p)))add(JI[c],'',`Stuck with a ${JN[c]}. A matching one is a full drink`,1);
  if(S.safe[p])add('safe',S.safe[p],`Safe for ${pl(S.safe[p],'round')}`);
  if(S.saved[p])add('boi','','Saved by a mate this round');
  if(S.dbl[p])add('x2',S.dbl[p],`Doubled for ${pl(S.dbl[p],'round')}`,1);
  if(S.next[p])add('x2','','Next punishment is doubled',1);
  if(S.death&&S.death.to===p)add('death',S.death.n,`Death Run for ${pl(S.death.n,'round')}: every special card is a shot`,1);
  if(S.cheers[p])add('cheers',S.cheers[p].n,`Cheers moite for ${pl(S.cheers[p].n,'round')}: ${N(S.cheers[p].to)} drinks too`);
  P().forEach(o=>S.cheers[o]&&S.cheers[o].to===p&&add('cheers',S.cheers[o].n,`Drinking with ${N(o)} for ${pl(S.cheers[o].n,'round')}`,1));
  for(const m of S.mates)if(m.a===p||m.b===p)add('mates',m.n,`Mates with ${N(m.a===p?m.b:m.a)} for ${pl(m.n,'round')}`);
  if(S.adj[p]&&viewer()===p)add('wild','',`Wild card: ${S.adj[p]>0?'+':'−'}${Math.abs(S.adj[p])}`);
  return x;
}
const badge=e=>`<span class="badge ${e.bad?'bad':''}">${e.i==='x2'?'<b class="dbl">x2</b>':px(e.i)}${e.n?`<b>${e.n}</b>`:''}</span>`;
const effectList=p=>effects(p).map(e=>`<li class="${e.bad?'bad':''}">${e.i==='x2'?'<b class="x2">x2</b>':px(e.i)}<span>${e.t}</span></li>`).join('');

/* ---- start screens ---- */
const pub=n=>`<div class="pub px s-pub"><div class="bar">${[0,1,2,3,4,5].slice(0,n).map(i=>`<span class="regular">${critter([i,0],'',0,i)}${px('cheers')}</span>`).join('')}</div></div>`;
function startScreen(){
  if(screen==='setup')return `<div class="set"><h1>One phone</h1><p>Put in everyone's names. Tap an animal to change it.</p>
    ${P().map(i=>`<div class="nm">${pickFace(i)}<input id="n${i}" aria-label="Player ${i+1} name" maxlength="14" autocomplete="off" value="${N(i)}">${two()?'':`<button data-a="rm" data-v="${i}" class="x" aria-label="Remove ${N(i)}">✕</button>`}</div>`).join('')}
    ${S.names.length<6?btn('add','+ Add a player','plain'):''}${btn('start','Deal the cards','go big')}${btn('home','Back','link')}</div>`;
  if(screen==='multi')return `<div class="set"><h1>Multi phone</h1>${err?`<p class="err" role="alert">${esc(err)}</p>`:''}
    <label>Your name<input id="mname" maxlength="14" autocomplete="off" value="${esc(form.name)}"></label>
    <div class="panel"><h2>Got a code?</h2><input id="mcode" class="codein" aria-label="Game code" placeholder="BCDFG" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(form.code)}">${btn('join','Join the game',form.code?'go':'plain')}</div>
    <div class="panel"><h2>Starting it?</h2><p>You'll get a code to share with everyone else.</p>${btn('host','Start a new game',form.code?'plain':'go')}</div>${btn('home','Back','link')}</div>`;
  return `${pub(6)}<div class="set home"><h1 class="logo"><span>21</span> Sips</h1><p>Get to 21. Miss, and you drink.</p>
    <button class="go mode" data-a="multi">${px('phone')}${px('phone')}<span><b>Multi phone</b>Everyone uses their own</span></button>
    <button class="plain mode" data-a="one">${px('phone')}<span><b>One phone</b>Pass it around</span></button>${btn('menu','How to play','link')}${SMALL}</div>`;
}
function lobbyScreen(){
  const host=NET.role==='host',ready=S.ph==='lobby';
  return `<div class="set"><p class="mid">Game code</p><div class="code">${esc(NET.code)}</div>${btn('invite',NET.copied?'Link copied':'Send the invite link',S.names.length<2&&host?'go':'plain')}
  ${NET.up?'':`<p class="err wait2" role="status">${linkStatus()}</p>`}
  ${ready?P().map(p=>`<div class="nm">${p===NET.me?pickFace(p):face(p,'inlist')}<b class="nmb">${N(p)}${p===NET.me?' (you)':''}${p===NET.me?'<br><small>Tap your animal to change it</small>':''}${S.off[p]?'<br><small>Lost connection</small>':''}</b>${host&&p?`<button data-a="kick" data-v="${p}" class="x" aria-label="Remove ${N(p)}">✕</button>`:''}</div>`).join(''):''}
  ${host?`<button data-a="deal" class="go big"${S.names.length<2?' disabled':''}>${S.names.length<2?'Waiting for a mate to join':'Deal the cards'}</button><p class="small">Up to 6 players. Keep this page open, because the game runs on your phone.</p>`:`${ready?`<p class="mid"><b>You are in! Waiting for ${N(0)} to deal.</b></p>`:''}`}${btn('leave',host?'Close this game':'Leave','link')}</div>`;
}

/* ---- the table ---- */
const CARDOF=m=>m.c?CARDS[m.c][0]:CARDS[m.k]?CARDS[m.k][0]:'';
function say(v){ // the one line that tells you what to do right now: [who, title, detail]
  const m=S.q[0],has=v>=0&&canPlay(v);
  if(S.ph==='result'){
    const top=Math.max(...S.r.out);
    if(!top)return[-1,'Nobody drinks!','Enjoy it while it lasts.'];
    const w=P().filter(p=>S.r.out[p]===top);
    return[w[0],'Drink up!',w.length===S.names.length?`Everyone has ${pl(top,'sip')}.`:`${list(w.map(N))} ${w.length>1?'have':'has'} the most: ${pl(top,'sip')}${w.length>1?' each':''}.`];
  }
  if(NET&&m&&!actors(m).includes(v))return[actors(m)[0],`Waiting for ${list(actors(m).map(N))}`,`They are sorting out ${CARDOF(m)}.`];
  if(S.ph==='last')return NET?[v,'Last call!',S.rdy[v]?`Waiting for ${list(waitingOn().map(N))}.`:has?'Play a special card now, or lock it in.':'Nearly time to flip the cards.']:[-1,'Last call!','Want to play a special card? Tap your animal. Otherwise, flip the cards.'];
  if(v===S.turn){
    const t=total(v),top=S.hand[v][S.hand[v].length-1];
    if(top>51&&t<21)return[v,top===54?'Healer!':'Joker!',top===54?'Keep it, and use it whenever you like. Hit or stand.':`${jokers(v).match?'It matches! That is a full drink':'That is half a drink'}. Hit or stand.`];
    if(t===21)return[v,'You hit 21!','Anyone without a 21 cops 3 extra. Tap Done.'];
    if(t>21)return[v,'Busted!',`You are ${t-21} over.${has?(healers(v)&&!healed(v)?' Your healer can save you.':' A special card might save you.'):' Tap Done.'}`];
    return[v,NET?'Your turn!':`Your turn, ${N(v)}!`,'Hit, or stand to stop.'];
  }
  if(!NET)return[S.turn,`Pass to ${N(S.turn)}`,'Everyone else, look away.'];
  return[S.turn,`${N(S.turn)}'s turn`,has?'You can still play a special card any time.':'Hang tight.'];
}
function topHtml(v){
  const [w,t,d]=say(v),at=S.ph==='play'?0:S.ph==='last'?1:2;
  return `${NET&&!NET.up?`<div class="net" role="status">${NET.slow?linkStatus():NET.role==='host'?'Reconnecting…':'Connecting to the game…'}</div>`:''}
  <header><div class="rd"><b class="round">Round ${S.round}</b><span class="left ${cardsLeft()<=S.names.length*4?'low':''}"><span class="mb"></span>${pl(cardsLeft(),'card')} left</span></div>${btn('tally','Tally','tiny')}${btn('menu','Rules','tiny')}</header>
  <ol class="steps">${['Play','Last call','Drink'].map((x,i)=>`<li class="${i===at?'now':i<at?'done':''}">${x}</li>`).join('')}</ol>
  <div class="say" aria-live="polite">${w>=0?face(w,'talk'):px('cheers','big')}<div><h2>${t}</h2><p>${d}</p></div></div>`;
}
const tile=p=>{
  const n=S.hand[p].length,s=S.sp[p].length,off=NET&&S.off[p];
  return `<button class="tile ${S.ph==='play'&&S.turn===p?'on':''}" data-a="who" data-v="${p}" aria-label="${N(p)}: ${pl(n,'card')}, ${pl(s,'special card')}"><b>${N(p)}</b>${face(p)}
  ${off?'<span class="offl">Lost connection</span>':`<span class="cnt"><span class="mb"></span>${n}${s?`<span class="ms"></span>${s}`:''}</span>`}<span class="bs">${effects(p).map(badge).join('')}</span></button>`;
};
function othersHtml(v){
  const from=v>=0?v:S.ph==='play'?S.turn:0,o=P().map(i=>(from+i)%S.names.length).filter(p=>p!==v);
  const last=(S.log||[]).slice(-1)[0];
  return `<div class="tiles n${o.length}">${o.map(tile).join('')}</div>${last?`<p class="log">${esc(last)}</p>`:''}`;
}
const meter=t=>`<div class="meter ${t>21?'over':t===21?'hit':''}" aria-hidden="true">${Array.from({length:21},(_,i)=>`<i class="${i<t?'f':''}"></i>`).join('')}</div>`;
function meHtml(v,enter){
  if(v<0)return S.ph==='last'?`<div class="pass">${px('cheers','huge')}</div>`:`<div class="pass">${face(S.turn,'large')}<div class="hand">${S.hand[S.turn].map(()=>BACK).join('')}</div></div>`;
  const t=total(v),h=S.hand[v],fx=effectList(v),fun=isNew&&t===21?`<div class="confetti">${Array.from({length:18},(_,i)=>`<i style="--x:${(i*37)%100}%;--w:${(i%5)*.08}s"></i>`).join('')}</div>`:'';
  return `<div class="mine ${isNew&&t>21?'shake':''}">${fun}
    <div class="sum">${NET?face(v):''}${effects(v).map(badge).join('')}${meter(t)}<span class="tot ${t>21?'over':t===21?'hit':''}" aria-label="Total ${t}">${t}</span></div>
    <div class="hand${enter?' enter':''}${isNew?' new':''}" style="--n:${h.length}">${h.map(card).join('')}</div>
    ${canPlay(v)?`<div class="sps">${S.sp[v].map(k=>`<button class="spc" data-a="card" data-v="${k}">${px(k)}<b>${CARDS[k][0]}</b></button>`).join('')}${healers(v)&&!healed(v)?`<button class="spc heal" data-a="cure">${px('healer')}<b>Healer${healers(v)>1?' x'+healers(v):''}</b></button>`:''}</div>`:''}
    ${fx?`<ul class="fx">${fx}</ul>`:''}</div>`;
}
function resultHtml(enter){
  return `<div class="rows${enter?' enter':''}">${P().map((p,i)=>{const n=S.r.out[p],t=total(p),w=esc(S.r.why[p]).split('. ');
    return `<div class="rowr ${NET&&p===NET.me?'you':''}" style="--i:${i}">${face(p,t===21?'win':n>=10?'ouch':'')}<div class="rt"><div class="rn"><b>${N(p)}</b><span class="t ${t>21?'over':t===21?'hit':''}">${t}</span></div><div class="hand sm">${S.hand[p].map(card).join('')}</div>
    <p>${w.join('<br>')}</p>${NET&&S.off[p]?'<p class="offl">Lost connection</p>':''}${amt(n)?`<p class="fd">${amt(n)}!</p>`:''}</div><div class="rs">${pint(n)}<b>${n}</b><span>${n===1?'sip':'sips'}</span></div></div>`}).join('')}</div>`;
}
function actHtml(v){
  const wait=t=>`<span class="wait">${t}</span>`,m=S.q[0];
  if(!NET){
    if(S.ph==='result')return btn('next','Next round','go big');
    if(S.ph==='last')return btn('settle','Flip the cards!','go big');
    if(v<0)return btn('peek',`I'm ${N(S.turn)}`,'go big');
  }
  if(NET&&m)return NET.role==='host'&&actors(m).every(p=>S.off[p])?btn('skip',`Skip ${N(actors(m)[0])}`,'go big'):wait('Hang on a sec…');
  if(S.ph==='play'){
    if(v===S.turn){const t=total(v);return t>=21?btn('stand','Done','go big'):btn('hit','Hit','go big')+btn('stand','Stand','stop big')}
    return NET.role==='host'&&S.off[S.turn]?btn('skip',`${N(S.turn)} dropped out: stand for them`,'go'):wait(`Waiting for ${N(S.turn)}…`);
  }
  const last=S.ph==='last';
  if(!S.rdy[v])return btn('ready',last?'Lock it in':'Next round','go big');
  return wait(`Waiting for ${list(waitingOn().map(N))}…`)+(NET.role==='host'?btn('skip',last?'Flip now':'Deal now','plain'):'');
}

/* ---- pop-ups ---- */
const head=(i,t)=>`<div class="hd">${i}<h2>${t}</h2></div>`;
function sheet(m){announcing=m.k!=='mine';try{return sheetFor(m)}finally{announcing=0}}
function sheetFor(m){
  const K=m.c&&CARDS[m.c],p=m.p,ic=m.c&&px(m.c,'pop');
  switch(m.k){
  case'gate':return head(face(p,'mid'),`Hand the phone to ${N(p)}`)+`<p>Everyone else, look away.</p>${btn('show',`I'm ${N(p)}`,'go big')}${btn('close','Back','link')}`;
  case'mine':return head(face(p,'mid'),canPlay(p)?`${N(p)}, pick a card to play`:`${N(p)}'s cards`)+`<div class="peek"><div class="hand sm">${S.hand[p].map(card).join('')}</div><span class="tot">${total(p)}</span></div>${S.death?`<p class="warn">Death Run is on. Any card you play is a shot for ${S.death.to===p?'you':N(S.death.to)}.</p>`:''}${S.sp[p].map(k=>`<button class="play plain" data-a="play" data-v="${k}">${px(k)}<span><b>${CARDS[k][0]}</b>${CARDS[k][1]}</span></button>`).join('')}${healers(p)&&!healed(p)?`<button class="play plain" data-a="heal">${px('healer')}<span><b>Healer</b>No punishments for you this round. Then it's gone.</span></button>`:''}${btn('close',canPlay(p)?'Not now':'Hide them again','link')}`;
  case'card':return head(ic,K[0])+`<p>${K[1]}</p>${S.death?`<p class="warn">Death Run is on, so this becomes a shot for ${S.death.to===p?'you':N(S.death.to)} instead.</p>`:''}${NET&&S.q.length?'<p class="warn">Hang on, someone is still choosing.</p>':''}<button data-a="play" data-v="${m.c}" class="go big"${NET&&S.q.length?' disabled':''}>Play it</button>${btn('close','Keep it for later','link')}`;
  case'who':{const f=effectList(p),s=S.sp[p].length,live=S.ph==='play'||S.ph==='last';return head(face(p,'mid'),N(p))+`<p>${pl(S.hand[p].length,'card')} in hand, ${pl(s,'special card')} left. ${amt(S.sum[p])||pl(S.sum[p],'sip')} so far.</p>${f?`<ul class="fx">${f}</ul>`:''}${!NET&&live?btn('look',`I'm ${N(p)}, show my cards`,'go',p):''}${btn('close','Close','link')}`}
  case'animal':{const cur=lookOf(p);return head(face(p,'mid'),`${N(p)}, pick your animal`)+`<p>If someone already has it, you get it in a different colour.</p><div class="who three">${ANIMALS.map((_,a)=>`<button class="${a===cur[0]?'go':'plain'}" data-a="animal" data-v="${a}">${critter(a===cur[0]?cur:[a,coatFor(p,a)],'',0,a)}<b>${ANIMAL_NAMES[a]}</b></button>`).join('')}</div>${btn('close','Back','link')}`}
  case'played':return head(ic,K[0])+`<p><b>${N(p)}</b> played it.</p><p>${m.c==='auto'?`${list(m.T.map(N))} ${m.T.length>1?'have':'has'} 21.`:`No punishments for ${list(m.T.map(N))} for 3 rounds.`}</p>${m.T.length>1?'<p class="warn">Mates Rates: it counts for both of them.</p>':''}${btn('close','Got it','go big')}`;
  case'cure':return head(px('healer','pop'),'Use your healer?')+`<p>You get out of every punishment this round, including jokers and shots. Then it's gone.</p>${NET&&S.q.length?'<p class="warn">Hang on, someone is still choosing.</p>':''}<button data-a="heal" class="go big"${NET&&S.q.length?' disabled':''}>Use it</button>${btn('close','Keep it for later','link')}`;
  case'healed':return head(px('healer','pop'),'Healed!')+`<div class="duo">${face(p,'mid win')}</div><p><b>${N(p)}</b> used a healer. No punishments for them this round.</p>${btn('close','Got it','go big')}`;
  case'pick':{const q={boi:'who are you saving?',rock:'who are you taking on?',cheers:'who is drinking with you?',mates:'who is your mate?',death:'who is on the Death Run?'}[m.c];return head(ic,`${N(p)}, ${q}`)+`<p>${K[1]}</p><div class="who">${P().filter(o=>o!==p).map(o=>`<button class="plain" data-a="pick" data-v="${o}">${face(o)}<b>${N(o)}</b></button>`).join('')}</div>`}
  case'aimed':{const o=m.o;return head(ic,K[0])+`<div class="duo">${face(p,'mid')}${px(m.c)}${face(o,'mid')}</div><p>${{death:`<b>${N(o)}</b> is on a Death Run. For 3 rounds, any special card anyone plays is a shot for them.`,boi:`<b>${N(p)}</b> saved <b>${N(o)}</b>. No punishment for ${N(o)} this round.`,cheers:`For 5 rounds, whenever <b>${N(p)}</b> cops a punishment, <b>${N(o)}</b> cops it too.`,mates:`<b>${N(p)}</b> and <b>${N(o)}</b> are mates for 5 rounds. Any special card or 21 one of them gets counts for both.`}[m.c]}</p>${btn('close','Got it','go big')}`}
  case'shot':return head(px('death','pop'),'Death Run!')+`<p>${K[0]} turned into a shot.</p>${m.safe?`<p><b>${N(m.o)}</b> is safe, so nobody has to.</p>`:`<div class="duo">${face(m.o,'mid ouch')}</div><p><b>${N(m.o)}</b>, take a shot. Half a drink if you can't do shots.</p>`}${btn('close','Done','go big')}`;
  case'rock':return head(px('rock','pop'),'Rock off!')+`<p>Rock, paper, scissors, face to face. The winner gets 3 safe rounds. The loser's next punishment is doubled.</p><p><b>Who won?</b></p><div class="who">${[p,m.o].map(i=>`<button class="plain" data-a="rock" data-v="${i}">${face(i)}<b>${N(i)}</b></button>`).join('')}</div>`;
  case'coin':{const T=list(m.T.map(N));return m.res?head(px('coin','spin'),`${m.res}!`)+`<p><b>${T}</b>: ${m.res==='Heads'?'safe':'doubled'} for 3 rounds.</p>${btn('close','Carry on','go big')}`:head(px('coin','pop'),`${N((p+1)%S.names.length)}, flip the coin`)+`<ul class="fx"><li>${px('safe')}<span>Heads: ${T} safe for 3 rounds</span></li><li class="bad"><b class="x2">x2</b><span>Tails: ${T} doubled for 3 rounds</span></li></ul>${btn('flip','Flip it!','go big')}`}
  case'wild':{
    if(!NET&&S.eye!==p)return head(px('wild','pop'),`${N(p)}, your turn to pick`)+`<p>The wild card counts for you too. Take the phone first, because it shows your total.</p>${btn('wgo',`I'm ${N(p)}`,'go big')}`;
    const now=total(p),b=n=>{S.adj[p]+=n;const t=total(p);S.adj[p]-=n;return `<button data-a="wild" data-v="${n}" class="${t===21?'go':'plain'}">${n>0?'+':'-'}${Math.abs(n)}<small>= ${t}</small></button>`};
    return head(px('wild','pop'),'Pick your number')+`<p>You are on <b>${now}</b>. Each button shows what you'd end up on.</p><div class="nums">${[1,2,3,4,5].map(b).join('')}${[-1,-2,-3,-4,-5].map(b).join('')}</div>`}
  case'curse':{
    const I=px('curse','pop');
    if(m.over)return head(I,N(p))+`<p>${m.over}</p>${btn('close','Carry on','go big')}`;
    if(m.fail)return head(I,'Doubled for 3 rounds')+`<p>${N(p)}, want one more go? Half a drink in 30 seconds gets you 3 safe rounds. Miss it and you are doubled for 6.</p>${btn('again','One more go','go big')}${btn('close','Stay doubled for 3','plain')}`;
    const l=m.again?'Last chance':m.n?'Second half':'First half';
    if(m.end){const s=Math.max(0,Math.ceil((m.end-Date.now())/1000));return head(I,`${N(p)}: ${l.toLowerCase()}`)+`<div class="clock" id="tick">${s||'Time!'}</div>${btn('done','Finished it!','go big')}${btn('fail',"Didn't make it",'plain')}`}
    return head(I,m.again?l:'The full drink curse')+`<p>${N(p)}: ${m.again?'half a drink in 30 seconds for 3 safe rounds.':m.n?'one down. Take a breather, and start the second half when you are ready.':'finish half a drink in 30 seconds, twice, for 6 safe rounds.'}</p>${btn('time','Start the clock','go big')}${m.n||m.again?btn('fail','Give up','link'):btn('close','Skip it, no penalty','link')}`}
  case'tally':return head(px('cheers','pop'),'Sips so far')+`<div class="tal">${P().map(i=>({i,s:S.sum[i]})).sort((a,b)=>b.s-a.s).map(({i,s})=>`<div>${face(i)}<b>${N(i)}</b><span><b class="num">${s}</b><small>${amt(s)||pl(FULL-s,'sip')+' to a full drink'}</small></span></div>`).join('')}</div><p class="small">Counts finished rounds. Shots and curse drinks are not included.</p>${btn('close','Keep playing','go big')}${!NET||NET.role==='host'?btn('reset',NET?'End game, back to the lobby':'End game and start over','link'):''}`;
  case'menu':return head(px('auto','pop'),'How to play')+`<ol class="how"><li>Everyone gets 2 cards. Only you see yours.</li><li><b>Hit</b> to take a card, <b>Stand</b> to stop. Get as close to 21 as you can.</li><li>Play your 2 special cards whenever you like. They last the whole game.</li><li>Flip the cards and see who drinks.</li></ol>
    <h3>Who drinks</h3><table><tr><td>Under 21</td><td>1 sip</td></tr><tr><td>Over 21</td><td>2 sips for each point over</td></tr><tr><td>Exactly 21</td><td>None, and everyone without a 21 gets 3 extra</td></tr><tr><td>30 sips</td><td>A full drink</td></tr></table>
    <h3>Rare cards</h3><p>Hidden in the deck, worth 0 towards 21, and they stick to whoever draws them.</p><ul class="fx rules"><li>${px('jokerr')}<span><b>Joker (2 red, 2 black)</b>Half a drink when you draw it. It stays with you all game, and if you draw its match, that's a full drink.</span></li><li>${px('healer')}<span><b>Healer (2)</b>Keep it until you need it. Use it to get out of every punishment for one round, then it's gone.</span></li></ul>
    <h3>Special cards</h3><ul class="fx rules">${Object.entries(CARDS).map(([k,c])=>`<li>${px(k)}<span><b>${c[0]}</b>${c[1]}</span></li>`).join('')}</ul>
    <h3>What the animals show</h3><ul class="fx looks">${[[{hat:'hatr'},'Stuck with a joker'],[{halo:1},'Has a healer'],[{eyes:'shades'},'Got 21'],[{eyes:'xx'},'Busted'],[{bubble:1},'Safe from punishment'],[{cloud:1},'Doubled'],[{skull:1},'On a Death Run'],[{hat:'crown'},'Fewest sips so far']].map(([o,t],i)=>`<li>${critter([i%6,0],'',0,i,o)}<span>${t}</span></li>`).join('')}</ul><div class="stages">${[0,1,2,3,4].map(l=>`<span>${critter([0,0],'',l)}<small>${['0','10+','30+','60+','90+'][l]}</small></span>`).join('')}</div><p>The more sips you rack up, the worse your animal looks.</p>
    <h3>Good to know</h3><p>Aces are 1 or 11. Jack, queen and king are 10. The round you play a card in counts as the first one. Safe beats doubled. Each 21 adds its own 3 sips, so two of them is 6. Safe players skip those and jokers, and doubling doesn't touch either.</p>${btn('close',S.ph==='setup'?'Close':'Back to the game','go big')}${NET?btn('leave',NET.role==='host'?'Close this game for everyone':'Leave this game','link'):''}`;
  }
}

/* ---- drawing ---- */
const drawn={};
const put=(id,html)=>{const k=html.replaceAll(' enter','').replaceAll(' new','').replaceAll(' shake','').replace(/<div class="confetti">.*?<\/div>/s,'');if(drawn[id]===k)return;drawn[id]=k;$(id).innerHTML=html;return 1};
let scene='';
function render(){
  clearInterval(tick);
  const pre=S.ph==='setup'||S.ph==='lobby';
  if(NET&&S.hand&&NET.me>=0&&!pre){const n=S.hand[NET.me].length;isNew=n>lastLen&&lastLen>1;lastLen=n}
  if(pre){put('#top','');put('#others','');put('#act','');put('#me',NET?lobbyScreen():startScreen());scene=''}
  else{
    const v=viewer(),now=S.round+S.ph+(S.ph==='result'?'':v),enter=now!==scene;scene=now;
    put('#top',topHtml(v));
    put('#others',S.ph==='result'?'':othersHtml(v));
    put('#me',S.ph==='result'?resultHtml(enter):meHtml(v,enter));
    put('#act',actHtml(v));
    if(enter)window.scrollTo(0,0);
  }
  document.body.className='ph-'+(pre?'start':S.ph);
  isNew=0;
  const m=currentSheet();
  const fresh=put('#over',m?`<div class="veil"><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${sheet(m)}</div></div>`:'');
  $('#app').inert=!!m;
  if(m&&fresh)$('.sheet').focus({preventScroll:true});
  if(m&&m.end)tick=setInterval(()=>{const s=Math.max(0,Math.ceil((m.end-Date.now())/1000)),e=$('#tick');if(e){e.textContent=s||'Time!';e.classList.toggle('low',s<=10)}if(!s)clearInterval(tick)},200);
  if(NET)remember();else{store(SAVE);store(KEY,S)}
}
