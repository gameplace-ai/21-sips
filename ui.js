/* Everything you see: screens, pop-ups and animations. */
// a slider instead of a button wherever secret cards are about to show, so a stray thumb can't open them
const slide=(a,p,v)=>`<div class="slide" data-s="${a}"${v!==undefined?` data-v="${v}"`:''}><i class="fill"></i><span class="lbl">Slide if you're ${N(p)}</span><button class="knob" aria-label="I'm ${N(p)}, show my cards">${critter(lookOf(p),'',0,p)}</button></div>`;
const btn=(a,t,c,v)=>`<button data-a="${a}"${v!==undefined?` data-v="${v}"`:''} class="${c||''}">${t}</button>`;
const pl=(n,w)=>n+' '+w+(n===1?'':'s');
const px=(s,c='')=>`<i class="px s-${s} ${c}"></i>`;
/* ---- the animals ---- */
// how drunk they look: 1 rosy cheeks, 2 heavy eyes and a sway, 3 wobbling with hiccups, 4 seeing stars
const drunk=p=>{if(!S.sum)return 0;const n=S.sum[p]+(S.ph==='result'?S.r.out[p]:0);return n>=90?4:n>=60?3:n>=30?2:n>=10?1:0};
let announcing=0; // pop-ups everyone sees must not give away the hand of whoever is holding the phone
// a matching pair makes a whole hat; a single joker only fills in half of it
const hatFor=j=>{
  const k={52:'r',53:'b',55:'c'},pair=j.find((c,i)=>j.indexOf(c)!==i);
  if(pair)return 'hat'+k[pair];
  const one=PAIRS.filter(c=>j.includes(c)).map(c=>k[c]);
  return 'hat'+one[0]+(one[1]||'w');
};
function outfit(p){
  if(!S.hand||!S.sum||S.ph==='setup'||S.ph==='lobby')return{};
  if(S.ph==='over'){const all=P().map(booze),low=Math.min(...all);return{hat:all[p]===low&&all.filter(x=>x===low).length===1?'crown':''}}
  const pair=S.mates.findIndex(m=>m.a===p||m.b===p);
  const all=S.ph==='result',know=all||(!announcing&&viewer()===p),t=know?total(p):S.auto[p]?21:0;
  const j=[...held(p),...(know?S.hand[p].filter(isJoker):[])];
  const sips=P().map(i=>S.sum[i]+(all?S.r.out[i]:0)),low=Math.min(...sips);
  return{
    hat:j.length?hatFor(j):Math.max(...sips)>=HALF&&sips[p]===low&&sips.filter(x=>x===low).length===1?'crown':'',
    halo:kept(p)||healed(p)||(know&&healers(p)),
    eyes:t===21?'shades':t>21?'xx':'',
    bubble:S.safe[p]||S.saved[p]||healed(p)||S.ph==='result'&&five(p), cloud:S.dbl[p]||S.next[p], skull:S.death&&S.death.to===p,
    band:pair<0?'':'band'+pair%6, mug:S.cheers[p]||P().some(i=>S.cheers[i]&&S.cheers[i].to===p)};
}
function critter([a,n],c='',lv=0,d=0,o={}){
  const id=ANIMALS[a],at=id+(n?'-'+n:'');
  return `<span class="face ${c} ${['','','merry','woozy','woozy'][lv]} ${o.hat||o.halo?'tall':''}" style="--d:${d*-.7}s">${px(at)}${lv?px(id+'-blush',lv<2?'faint':''):''}`+
    (o.eyes==='xx'?px(at+'-lid')+px(id+'-xx'):o.eyes?px(id+'-shades'):(lv>3?px(at+'-wonky'):lv>1?px(at+'-droop'):'')+px(at+'-lid','lid'))+
    (o.hat?px(o.hat,'acc hat'):'')+(o.halo?px('halo','acc halo'+(o.hat?' up':'')):'')+(o.bubble?px('bubble','acc bub'):'')+(o.cloud?px('cloud','acc cloud'):'')+(o.skull?px('death','acc skull'):'')+(o.band?px(o.band,'acc band'):'')+(o.mug?px('mug','acc mug'):'')+(o.angry?px(id+'-brows')+px('anger','acc anger'):'')+(o.love?px('heart','acc love'):'')+
    (lv>3?px('stars','acc stars'):'')+(lv>2?'<u></u><u></u>':'')+'</span>';
}
const face=(p,c,feel)=>critter(lookOf(p),c,drunk(p),p,{...outfit(p),...feel});
const pickFace=p=>`<button class="fb" data-a="face" data-v="${p}" aria-label="Change ${N(p)}'s animal">${face(p)}</button>`;
const RANK=['A',2,3,4,5,6,7,8,9,10,'J','Q','K'];
// with real packs the second pair is the one marked with a pen
const jn=c=>S.real&&c<54?(c===53?'marked joker':'joker'):JN[c];
const JN={52:'red joker',53:'black joker',55:'blue joker',54:'healer'},JI={52:'jokerr',53:'jokerb',55:'jokerc',54:'healer'};
// smooth suit shapes, on a 24 by 24 grid
const PIP=['M12 1.5C9.5 6 3 9.300 3 14.200a4.700 4.700 0 0 0 7.900 3.400c-.2 2-.9 3.500-2.400 4.900h7c-1.500-1.400-2.200-2.900-2.400-4.900A4.700 4.700 0 0 0 21 14.200C21 9.300 14.500 6 12 1.500z','M12 21.800C6.500 17.200 2 13.400 2 8.600A5.300 5.300 0 0 1 12 5.900 5.300 5.300 0 0 1 22 8.600c0 4.800-4.500 8.600-10 13.200z','M12 1.500 20.500 12 12 22.500 3.500 12z','M12 1.800a4.800 4.800 0 0 0-4.300 6.900A4.800 4.800 0 1 0 10.900 16.200c-.1 2.400-.8 4.500-2.400 6.300h7c-1.600-1.800-2.300-3.900-2.400-6.300a4.800 4.800 0 1 0 3.200-7.500A4.800 4.800 0 0 0 12 1.800z'];
const pip=s=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PIP[s]}" fill="currentColor"/></svg>`;
const card=(c,i=0,worth='')=>{if(c>51)return `<span class="card odd" style="--i:${i}" role="img" aria-label="${jn(c)}">${px(JI[c])}</span>`;const s=Math.floor(c/13);return `<span class="card ${s===1||s===2?'red':''}" style="--i:${i}"><b>${RANK[c%13]}</b>${worth?`<em>${worth}</em>`:''}${pip(s)}</span>`};
// a hand, with what the letter cards are worth: aces show the 1 or 11 they are counting as right now
const cardsOf=p=>{
  let t=S.adj[p]+S.hand[p].reduce((n,c)=>n+(c<52?val(c):0),0);
  return S.hand[p].map((c,i)=>{
    if(c>51||(c%13&&c%13<10))return card(c,i);
    if(c%13)return card(c,i,10);
    const high=t+10<=21;if(high)t+=10;
    return card(c,i,high?11:1);
  }).join('');
};
const BACK='<span class="card back"></span>';
const amt=n=>{const d=Math.floor(n/FULL),l=n%FULL;return d?pl(d,'full drink')+(l?' + '+pl(l,'sip'):''):''};
// 35 sips as things you can count: a beer for every 30, then what is left over
const beers=n=>{const d=Math.floor(n/FULL),l=n%FULL;return d?`<span class="beers">${d>1?`<b>${d}</b>`:''}${px('mug')}</span>${l?`<b>+${l}</b>`:''}`:`<b>${n}</b>`};
const sums=n=>{const d=Math.floor(n/FULL),l=n%FULL;return d?`${n} sips = ${pl(d,'drink')}${l?` (${d*FULL}) + ${l}`:''}`:''};
const pint=n=>`<svg class="pint" viewBox="0 0 48 56" role="img" aria-label="${amt(n)||pl(n,'sip')}"><defs><linearGradient id="beer" x1="0" x2="1"><stop offset="0" stop-color="#ffc62e"/><stop offset=".55" stop-color="#ffab12"/><stop offset="1" stop-color="#d97a06"/></linearGradient><clipPath id="glass"><path d="M6 5h36l-4 44a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z"/></clipPath></defs><path d="M4 3h40l-4.300 47a4 4 0 0 1-4 3.700H12.300a4 4 0 0 1-4-3.700z" fill="#8fb4bf55"/><g clip-path="url(#glass)"><g class="fill" style="--y:${Math.min(1,n/FULL)*46}px"><path d="M-48 11q12-4 24 0t24 0 24 0 24 0v60h-96z" fill="url(#beer)"/><path class="foam" d="M-48 9q12-4 24 0t24 0 24 0 24 0v5q-12 4-24 0t-24 0-24 0-24 0z" fill="#fffaf0"/></g></g><path d="M12 9l2.500 36" stroke="#fff" stroke-opacity=".65" stroke-width="3" stroke-linecap="round"/><path d="M4 3h40l-4.300 47a4 4 0 0 1-4 3.700H12.300a4 4 0 0 1-4-3.700z" fill="none" stroke="#5d7f8a" stroke-width="2.500" stroke-linejoin="round"/></svg>`;
const SMALL='<p class="small mid">18+ or 21+ only</p>';
// whose cards this screen may show: -1 means nobody has said they are holding the phone
const viewer=()=>S.real?-1:NET?NET.me:S.ph==='play'&&S.eye===S.turn?S.turn:-1;

/* ---- what is affecting a player ---- */
function effects(p){
  const x=[],add=(i,n,t,bad)=>x.push({i,n,t,bad});
  if(S.auto[p])add('auto','','Auto 21 this round');
  if(viewer()===p){
    const j=jokers(p);if(j.n)add(JI[S.hand[p].find(isJoker)],'',`${j.match?'Matching joker':j.n>1?j.n+' jokers':'Joker'}: ${j.sips} sips when the cards flip${blocked(p)?', but you are covered':''}`,1);
  }
  if(healed(p))add('safe','','Used a healer: no punishments this round');
  if(kept(p))add('healer',kept(p)>1?kept(p):'',kept(p)>1?'Has 2 healers ready to use':'Has a healer ready to use');
  for(const c of new Set(held(p)))add(JI[c],'',`Stuck with a ${jn(c)}. A matching one is a full drink`,1);
  if(S.safe[p])add('safe',S.safe[p],`Safe for ${pl(S.safe[p],'round')}`);
  if(S.saved[p])add('boi','','Saved by a mate this round');
  if(S.dbl[p])add('x2',S.dbl[p],`Doubled for ${pl(S.dbl[p],'round')}`,1);
  if(S.next[p])add('x2','','Next punishment is doubled',1);
  if(S.death&&S.death.to===p)add('death',S.death.n,`Death Run for ${pl(S.death.n,'round')}: every joker or healer drawn is a shot`,1);
  if(S.cheers[p])add('cheers',S.cheers[p].n,`Cheers moite for ${pl(S.cheers[p].n,'round')}: ${N(S.cheers[p].to)} drinks too`);
  P().forEach(o=>S.cheers[o]&&S.cheers[o].to===p&&add('cheers',S.cheers[o].n,`Drinking with ${N(o)} for ${pl(S.cheers[o].n,'round')}`,1));
  for(const m of S.mates)if(m.a===p||m.b===p)add('mates',m.n,`Mates with ${N(m.a===p?m.b:m.a)} for ${pl(m.n,'round')}`);
  if(S.adj[p]&&viewer()===p)add('wild','',`Wild card: ${S.adj[p]>0?'+':'−'}${Math.abs(S.adj[p])}`);
  return x;
}
const badge=e=>`<span class="badge ${e.bad?'bad':''}">${e.i==='x2'?'<b class="dbl">x2</b>':px(e.i)}${e.n?`<b>${e.n}</b>`:''}</span>`;
const effectList=p=>effects(p).map(e=>`<li class="${e.bad?'bad':''}">${e.i==='x2'?'<b class="x2">x2</b>':px(e.i)}<span>${e.t}</span></li>`).join('');

/* ---- start screens ---- */
const RARE=n=>['','Contains: 1 pair of red jokers and 1 healer. A shorter game.','Contains: 1 pair of red jokers, 1 pair of black jokers and 2 healers.','Contains: 1 pair each of red, black and blue jokers, and 3 healers.'][n];
const deckPick=()=>`<div class="panel decks"><h2>How many decks?</h2><div>${[1,2,3].map(n=>`<button data-a="decks" data-v="${n}" class="${(S.decks||2)===n?'go':'plain'}" aria-pressed="${(S.decks||2)===n}">${n}</button>`).join('')}</div><p>${RARE(S.decks||2)} The game ends when the cards run out.</p></div>`;
const housePick=()=>`<button class="panel house" data-a="five" role="switch" aria-checked="${!!S.five}"><span><small>House rule</small><b>5 cards saves you</b>Get 5 cards without busting and you skip every punishment that round. Jokers and healers don't count as cards.</span><i class="sw"></i></button>`;
const packPick=()=>`<div class="panel decks"><h2>How many packs?</h2><div>${[1,2].map(n=>`<button data-a="packs" data-v="${n}" class="${packs()===n?'go':'plain'}" aria-pressed="${packs()===n}">${n}</button>`).join('')}</div><p><b>Shuffle in:</b></p><ul class="fx dark"><li>${px('jokerr')}<span>${packs()<2?'Both jokers. They count as a matching pair.':'All 4 jokers. Mark 2 of them with a pen, so you have a plain pair and a marked pair.'}</span></li><li>${px('healer')}<span>${packs()<2?'1 healer. Any spare card will do.':'2 healers. Any spare cards will do.'}</span></li></ul></div>`;
const bit=(k,c='')=>`<i class="s-l-${k} ${c}" style="--w:${LOGO[k][0]};--h:${LOGO[k][1]}"></i>`;
const logo=()=>`<h1 class="logo" aria-label="21 Sips"><span class="n2">${bit('two')}${bit('face2')}${bit('lids2','lids')}<u></u></span><span class="n1">${bit('one')}${bit('face1')}${bit('lids1','lids')}<i class="s-hatr cap" style="--w:16;--h:7"></i></span>${[0,1,2,3].map(n=>`<span class="s" style="--i:${n};--up:${[1,4,2,6][n]}">${bit('sip'+n)}</span>`).join('')}</h1>`;
const hero=()=>`<div class="hero"><i class="lamp"></i><i class="lamp"></i><i class="lamp"></i>${logo()}<div class="crew">${[4,0,1,3,2,5].map((a,i)=>`<span class="regular" style="--i:${i}">${critter([a,0],'',0,i,{3:{eyes:'shades'},1:{mug:1},5:{hat:'hatr'}}[i])}</span>`).join('')}</div><div class="bar"></div></div>`;
function startScreen(){
  if(screen==='setup')return `<div class="set"><h1>${S.real?'Real cards':'One phone'}</h1>${S.real?'<p>You deal and play with a real deck. The phone hands out the special cards and works out who drinks.</p>':''}<p>Put in everyone's names. Tap an animal to change it.</p>
    ${P().map(i=>`<div class="nm">${pickFace(i)}<input id="n${i}" aria-label="Player ${i+1} name" maxlength="14" autocomplete="off" value="${N(i)}">${two()?'':`<button data-a="rm" data-v="${i}" class="x" aria-label="Remove ${N(i)}">✕</button>`}</div>`).join('')}
    ${S.names.length<6?btn('add','+ Add a player','plain'):''}${S.real?packPick():deckPick()}${housePick()}${btn('start',S.real?'Start the game':'Deal the cards','go big')}${btn('home','Back','link')}</div>`;
  if(screen==='multi')return `<div class="set"><h1>Multi phone</h1>${err?`<p class="err" role="alert">${esc(err)}</p>`:''}
    <label>Your name<input id="mname" maxlength="14" autocomplete="off" value="${esc(form.name)}"></label>
    <div class="panel"><h2>Got a code?</h2><input id="mcode" class="codein" aria-label="Game code" placeholder="BCDFG" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(form.code)}">${btn('join','Join the game',form.code?'go':'plain')}</div>
    <div class="panel"><h2>Starting it?</h2><p>You'll get a code to share with everyone else.</p>${btn('host','Start a new game',form.code?'plain':'go')}</div>${btn('home','Back','link')}</div>`;
  return `${hero()}<div class="set home"><p class="mid">Get to 21. Miss, and you drink.</p>
    <button class="go mode" data-a="multi"><i class="mi">${px('phone')}${px('phone')}</i><span><b>Multi phone</b>Everyone uses their own</span></button>
    <button class="plain mode" data-a="one"><i class="mi">${px('phone')}</i><span><b>One phone</b>Pass it around</span></button>
    <button class="plain mode" data-a="realc"><i class="mi"><i class="rcards"><u></u><u></u></i></i><span><b>Real cards</b>Play with your own deck</span></button>${btn('menu','How to play','link')}${SMALL}</div>`;
}
function lobbyScreen(){
  const host=NET.role==='host',ready=S.ph==='lobby';
  return `<div class="set"><p class="mid">Game code</p><div class="code">${esc(NET.code)}</div>${btn('invite',NET.copied?'Link copied':'Send the invite link',S.names.length<2&&host?'go':'plain')}
  ${NET.up?'':`<p class="err wait2" role="status">${linkStatus()}</p>`}
  ${ready?P().map(p=>`<div class="nm">${p===NET.me?pickFace(p):face(p,'inlist')}<b class="nmb">${N(p)}${p===NET.me?' (you)':''}${p===NET.me?'<br><small>Tap your animal to change it</small>':''}${S.off[p]?'<br><small>Lost connection</small>':''}</b>${host&&p?`<button data-a="kick" data-v="${p}" class="x" aria-label="Remove ${N(p)}">✕</button>`:''}</div>`).join(''):''}
  ${!ready?'':host?deckPick()+housePick():`<p class="mid">Playing with ${pl(S.decks||2,'deck')}${S.five?'<br>House rule: 5 cards without busting saves you':''}</p>`}
  ${host?`<button data-a="deal" class="go big"${S.names.length<2?' disabled':''}>${S.names.length<2?'Waiting for a mate to join':'Deal the cards'}</button><p class="small">Up to 6 players. Keep this page open, because the game runs on your phone.</p>`:`${ready?`<p class="mid"><b>You are in! Waiting for ${N(0)} to deal.</b></p>`:''}`}${btn('leave',host?'Close this game':'Leave','link')}</div>`;
}

/* ---- the table ---- */
const CARDOF=m=>m.c?CARDS[m.c][0]:CARDS[m.k]?CARDS[m.k][0]:'';
function say(v){ // the one line that tells you what to do right now: [who, title, detail]
  const m=S.q[0],has=v>=0&&canPlay(v);
  if(S.ph==='result'){
    const top=Math.max(...S.r.out);
    const sh=P().find(p=>S.r.shots&&S.r.shots[p]),also=sh===undefined?'':` ${N(sh)} has ${pl(S.r.shots[sh],'shot')} from the Death Run.`;
    if(!top&&also)return[sh,'Shot time!',also.trim()];
    if(!top)return[-1,'Nobody drinks!','Enjoy it while it lasts.'];
    const w=P().filter(p=>S.r.out[p]===top);
    return[w[0],'Drink up!',w.length===S.names.length?`Everyone has ${amt(top)||pl(top,'sip')}.`:`${list(w.map(N))} ${w.length>1?'have':'has'} the most: ${amt(top)||pl(top,'sip')}${w.length>1?' each':''}.`+also];
  }
  if(NET&&m&&!actors(m).includes(v))return[actors(m)[0],`Waiting for ${list(actors(m).map(N))}`,CARDOF(m)?`They are sorting out ${CARDOF(m)}.`:'They have a choice to make.'];
  if(S.ph==='last')return NET?[v,'Last call!',S.rdy[v]?`Waiting for ${list(waitingOn().map(N))}.`:has?'Play a special card now, or lock it in.':'Nearly time to flip the cards.']:[-1,'Last call!','Want to play a special card? Tap your animal first.'];
  if(v===S.turn){
    const t=total(v),top=S.hand[v][S.hand[v].length-1];
    if(five(v)&&t<21)return[v,`${nums(v)} cards! You're saved`,'No punishments this round. Tap Stand, or hit and risk it.'];
    if(top>51&&t<21)return[v,top===54?'Healer!':'Joker!',top===54?'Keep it, and use it whenever you like. Hit or stand.':`${jokers(v).match?'It matches! That is a full drink':'That is half a drink'}. Hit or stand.`];
    if(t===21)return[v,'You hit 21!',five(v)?`And ${nums(v)} cards, so you're saved from everything. Tap Done.`:'Anyone without a 21 cops 3 extra. Tap Done.'];
    if(t>21)return[v,'Busted!',`You are ${t-21} over.${has?(healers(v)&&!healed(v)?' Your healer can save you.':' A special card might save you.'):' Tap Done.'}`];
    if(!cardsLeft())return[v,'Deck is empty!','No more cards to take. Tap Stand.'];
    return[v,NET?'Your turn!':`Your turn, ${N(v)}!`,S.five&&nums(v)===FIVE-1?`${FIVE-1} of ${FIVE} cards. One more without busting saves you.`:'Hit, or stand to stop.'];
  }
  if(!NET)return[S.turn,`Pass to ${N(S.turn)}`,'Everyone else, look away.'];
  return[S.turn,`${N(S.turn)}'s turn`,has?'You can still play a special card any time.':'Hang tight.'];
}
const PILE=()=>{const n=cardsLeft();return `<span class="pile" aria-hidden="true">${BACK.repeat(n>40?3:n>12?2:n?1:0)}</span>`};
const HEAD=()=>`${btn('tally','Tally','tiny')}${btn('menu','Rules','tiny')}<button data-a="sound" class="tiny snd" aria-label="${muted?'Turn sound on':'Turn sound off'}">${px(muted?'sndoff':'sndon')}</button>`;
function topHtml(v){
  if(S.ph==='over')return `${NET&&!NET.up?`<div class="net" role="status">${linkStatus()}</div>`:''}<header><div class="rd"><b class="round">Game over</b></div>${HEAD()}</header>`;
  const [w,t,d]=say(v),at=S.ph==='play'?0:S.ph==='last'?1:2;
  return `${NET&&!NET.up?`<div class="net" role="status">${NET.slow?linkStatus():NET.role==='host'?'Reconnecting…':'Connecting to the game…'}</div>`:''}
  <header>${S.real?'':PILE()}<div class="rd"><b class="round">Round ${S.round}</b><span class="left ${S.real?'gone':''} ${cardsLeft()<=S.names.length*4?'low':''}">${cardsLeft()}<span class="wd"> card${cardsLeft()===1?'':'s'}</span> left</span></div>${HEAD()}</header>
  ${S.ph!=='result'?'':`<ol class="steps">${(S.real?['Play','Totals','Drink']:['Play','Last call','Drink']).map((x,i)=>`<li class="${i===at?'now':i<at?'done':''}">${x}</li>`).join('')}</ol>
  <div class="say" aria-live="polite">${w>=0?face(w,'talk'):px('cheers','big')}<div><h2>${t}</h2><p>${d}</p></div></div>`}
  ${lastRound()?`<div class="bellbar">${px('bell')}Last orders! Final round.${px('bell')}</div>`:''}`;
}
// everyone else, in one row along the top
const seat=p=>{
  const n=S.hand[p].length,s=S.sp[p].length,off=NET&&S.off[p],fx=effects(p);
  return `<button class="seat ${S.ph==='play'&&S.turn===p?'on':''}" data-a="who" data-v="${p}" aria-label="${N(p)}: ${S.real?'':pl(n,'card')+', '}${pl(s,'special card')}">${face(p)}<b>${N(p)}</b>
  ${off?'<span class="offl">Offline</span>':`<span class="cnt">${S.real?'':`<span class="mb"></span>${n}`}${s?`<span class="ms"></span>${s}`:''}</span>`}<span class="bs">${fx.slice(0,2).map(badge).join('')}${fx.length>2?`<span class="more">+${fx.length-2}</span>`:''}</span></button>`;
};
function othersHtml(v){
  const from=v>=0?v:S.ph==='play'&&!S.real?S.turn:0,o=P().map(i=>(from+i)%S.names.length).filter(p=>p!==v),last=!lastRound()&&(S.log||[]).slice(-1)[0]; // the last orders bar takes its place
  return `<div class="seats n${o.length}">${o.map(seat).join('')}</div>${last?`<p class="log">${esc(last)}</p>`:''}`;
}
// your total, with a ring that fills up towards 21
const dial=t=>`<span class="dial ${t>21?'bust':t===21?'hit':''}" style="--f:${Math.min(t,21)/21}" aria-label="Total ${t}"><b class="tot">${t}</b></span>`;
function meHtml(v,enter){
  const [w,title,detail]=say(v),line=(x='')=>`<div class="line"><div aria-live="polite"><h2>${title}</h2><p>${detail}</p></div>${x}</div>`;
  if(S.real)return realTable();
  if(v<0)return `<div class="pass"><div class="ask">${px('bell','bigbell')}${line()}</div>${S.ph==='last'?`<button class="flipper" data-a="settle"><span class="fan">${BACK.repeat(3)}</span><b>Flip the cards!</b></button>`:''}</div>`;
  const t=total(v),h=S.hand[v],fx=effects(v),k=S.sp[v],heal=healers(v)&&!healed(v),fun=isNew&&(t===21||five(v)&&nums(v)===FIVE)?`<div class="confetti">${Array.from({length:18},(_,i)=>`<i style="--x:${(i*37)%100}%;--w:${(i%5)*.08}s"></i>`).join('')}</div>`:'';
  return `<div class="mine ${isNew&&t>21?'shake':''}">${fun}
    <div class="ask">${dial(t)}${line(fx.length?`<button class="mefx" data-a="who" data-v="${v}" aria-label="What is affecting you">${fx.slice(0,4).map(badge).join('')}${fx.length>4?`<span class="more">+${fx.length-4}</span>`:''}</button>`:'')}<button class="meface" data-a="who" data-v="${v}" aria-label="About you">${face(v,v===S.turn&&S.ph==='play'?'talk':'')}</button></div>
    <div class="hand${enter?' enter':''}${isNew?' new':''}" style="--n:${h.length};--g:${Math.max(1,h.length-1)}">${cardsOf(v)}</div>
    ${canPlay(v)?`<div class="sps n${k.length+(heal?1:0)}">${k.map(k=>`<button class="spc k-${k}" data-a="card" data-v="${k}">${px(k)}<b>${CARDS[k][0]}</b></button>`).join('')}${heal?`<button class="spc heal" data-a="cure">${px('healer')}<b>Healer${healers(v)>1?' x'+healers(v):''}</b></button>`:''}</div>`:''}</div>`;
}
/* ---- real cards ---- */
function realTable(){
  return `<div class="pass real"><div class="rt1"><h2>${S.round===1?`${N(S.turn)} goes first`:`${N(S.turn)} starts this round`}</h2><p>Deal everyone 2 cards. Go around the table, and hit or stand until everyone is done.</p><p class="tip">${anySp()?'Want to play a special card? Tap your animal any time.':'Nobody has any special cards left.'}</p></div>
  <button class="flipper" data-a="count"><span class="fan">${BACK.repeat(3)}</span><b>Flip your cards!</b><small>Everyone finished? Turn them over, then tap here.</small></button></div>`;
}
const totPad=(a,now)=>`<div class="pads"><button data-a="${a}" data-v="0" class="${now===0?'go':'plain'}">Under 21</button><button data-a="${a}" data-v="21" class="${now===21?'go':'plain'}">21!</button></div><p class="mid pl">Busted? How far over 21?</p><div class="nums over">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button data-a="${a}" data-v="${21+n}" class="${now===21+n?'go':'plain'}">+${n}<small>${21+n}</small></button>`).join('')}</div>`;
function countHtml(){
  const p=atWho(),o=S.odd[p],tg=(k,i,t)=>{const max=k==='five'?1:oddMax(p,k);return max||o[k]?`<button class="tog" data-a="odd" data-v="${k}" aria-pressed="${!!o[k]}">${i}<span>${t}</span>${o[k]>1?`<b>x${o[k]}</b>`:`<i class="tick"></i>`}</button>`:''};
  const tg2=tg(52,px('jokerr'),packs()<2?'Joker':'Plain')+(packs()>1?tg(53,px('jokerb'),'Marked'):'')+tg(54,px('healer'),'Healer')+(S.five?tg('five','<b class="onn5">5</b>','cards'):'');
  return `<div class="count"><div class="cw">${face(p,'mid')}<div><p>${S.at+1} of ${S.names.length}</p><h2>What did ${N(p)} get?</h2></div></div>
  ${S.wc[p]?`<p class="warn">${N(p)} has a wild card: add or subtract 1 to 5 before you put the total in.</p>`:''}
  ${tg2?`<div class="panel"><p><b>Drew any of these?</b> Tap them first.</p><div class="togs">${tg2}</div></div>`:''}
  ${S.auto[p]?`<p class="warn">Auto 21! ${N(p)}'s hand counts as 21.</p>${btn('tot','Next','go big',21)}`:`<div class="panel"><p><b>Then tap the total</b></p>${totPad('tot',o.in?S.tot[p]:-1)}</div>`}</div>`;
}
function resultHtml(enter){
  return `<div class="rows${S.names.length>2?' tight':''}${enter?' enter':''}">${P().map((p,i)=>{const n=S.r.out[p],t=total(p),w=esc(S.r.why[p]).split('. ');
    return `<div class="rowr ${NET&&p===NET.me?'you':''}" style="--i:${i}">${face(p,t===21?'win':n>=10?'ouch':'')}<div class="rt"><div class="rn"><b>${N(p)}</b><span class="t ${t>21?'over':t===21?'hit':''}">${S.real&&t<21?'Under':t}</span></div><div class="hand sm">${S.hand[p].map(card).join('')}</div>${canPlay(p)&&(!NET||p===NET.me)?`<button class="late" data-a="late" data-v="${p}" aria-label="${N(p)}, play a card"><span class="ms"></span><b>Play</b></button>`:''}
    <div class="why"><p>${w.join(S.names.length>2?', ':'<br>')}</p>${NET&&S.off[p]?'<p class="offl">Lost connection</p>':''}${amt(n)?`<p class="fd">${sums(n)}</p>`:''}${S.r.shots&&S.r.shots[p]?`<p class="fd sh">${px('death')}Death Run: ${pl(S.r.shots[p],'shot')}</p>`:''}</div></div><div class="rs">${n<FULL?pint(n):''}${beers(n)}<span>${n%FULL===0&&n?(n>FULL?'full drinks':'full drink'):n%FULL===1?'sip':'sips'}</span></div></div>`}).join('')}</div>`;
}
/* ---- the end of the night ---- */
// for picking the soberest, a shot is worth the half drink it can be swapped for
const booze=p=>S.sum[p]+(S.st&&S.st[p].shots||0)*HALF;
const AWARDS=[
  ['mug','Biggest Night','most sips',p=>S.sum[p],n=>amt(n)||pl(n,'sip')],
  ['crown','Soberest in the Pub','fewest sips',p=>1e6-booze(p),(n,p)=>pl(S.sum[p],'sip')+(S.st&&S.st[p].shots?' and '+pl(S.st[p].shots,'shot'):'')],
  ['auto','Card Shark','most 21s','hits',n=>`Hit 21 ${n>1?n+' times':'once'}`],
  ['cloud','Biggest Bust','furthest over','bust',n=>`${n} over, on ${21+n}`],
  ['boi','Best Mate','most saves','saves',n=>`Saved a mate ${n>1?n+' times':'once'}`],
  ['anger','Troublemaker','sips caused','sent',n=>`Made others drink ${pl(n,'sip')}`],
  ['jokerr','Joker Magnet','most jokers','jokers',n=>`Drew ${pl(n,'joker')}`],
  ['death','Shot Machine','most shots','shots',n=>`Took ${pl(n,'shot')} on Death Runs`]];
function overHtml(enter){
  const won=AWARDS.map(([i,t,,k,say])=>{const v=P().map(p=>typeof k==='string'?(S.st&&S.st[p][k])||0:k(p)),top=Math.max(...v),w=P().filter(p=>v[p]===top);return top>0&&(w.length<S.names.length||S.names.length<3)?{i,t,w,d:say(top,w[0])}:0}).filter(Boolean);
  return `<div class="night${enter?' enter':''}"><div class="ot">${px('trophy','huge')}<h1>What a night!</h1></div>
  ${won.map((a,i)=>`<div class="rowr award" style="--i:${i}">${px(a.i,'ai')}<div class="rt"><h3>${a.t}</h3><b>${list(a.w.map(N))}</b><p>${a.d}</p></div><div class="aw">${a.w.slice(0,2).map(p=>face(p,'win')).join('')}</div></div>`).join('')}
  <h2>Final tally</h2>${tallyList()}</div>`;
}
function actHtml(v){
  const wait=t=>`<span class="wait">${t}</span>`,m=S.q[0];
  if(NET&&S.ph==='over')return NET.role==='host'?btn('deal','Play again','go big')+btn('reset','Back to the lobby','plain'):wait(`Waiting for ${N(0)} to start another…`);
  if(!NET){
    if(S.ph==='over')return btn('replay','Play again','go big')+btn('reset','Change players','plain');
    if(S.ph==='count')return btn('back',S.at?'Back a player':'Back to the table','link');
    if(S.real)return S.ph==='result'?`<div class="col">${btn('next','Next round','go big')}<div class="two">${btn('fix','Fix a total','plain')}${btn('askout','Out of cards','plain')}</div></div>`:'';
    if(S.ph==='result')return btn('next',lastRound()?'See the awards':'Next round','go big');
    if(S.ph==='last')return ''; // the big button in the middle does it
    if(v<0)return ''; // the full screen hand-over covers this
  }
  if(NET&&m)return NET.role==='host'&&actors(m).every(p=>S.off[p])?btn('skip',`Skip ${N(actors(m)[0])}`,'go big'):wait('Hang on a sec…');
  if(S.ph==='play'){
    if(v===S.turn){const t=total(v);return t>=21?btn('stand','Done','go big'):btn('ask','Stand','stop big')+`<button data-a="hit" class="go big"${cardsLeft()?'':' disabled'}>Hit</button>`}
    return NET.role==='host'&&S.off[S.turn]?btn('skip',`${N(S.turn)} dropped out: stand for them`,'go'):wait(`Waiting for ${N(S.turn)}…`);
  }
  const last=S.ph==='last';
  if(!S.rdy[v])return btn('ready',last?'Lock it in':lastRound()?'See the awards':'Next round','go big');
  return wait(`Waiting for ${list(waitingOn().map(N))}…`)+(NET.role==='host'?btn('skip',last?'Flip now':lastRound()?'Go now':'Deal now','plain'):'');
}

// shots are counted on their own; the curse is already in the sips
const extras=p=>{const t=S.st&&S.st[p]||{};return (t.shots?`<small class="ex">${px('death')} ${pl(t.shots,'shot')}</small>`:'')+(t.curse?`<small class="ex">${px('curse')} ${t.curse} from the curse</small>`:'')};
const tallyList=()=>`<div class="tal">${P().map(i=>({i,s:S.sum[i]})).sort((a,b)=>b.s-a.s).map(({i,s})=>`<div>${face(i)}<div class="tn"><b>${N(i)}</b><span class="prog"><i style="width:${s%FULL/FULL*100}%"></i></span><small>${s%FULL}/${FULL} to ${s>=FULL?'the next':'a full'} drink</small></div><span><span class="num">${beers(s)}</span><small>${s<FULL?(s===1?'sip':'sips'):pl(s,'sip')}</small>${extras(i)}</span></div>`).join('')}</div>`;

/* ---- pop-ups ---- */
const head=(i,t)=>`<div class="hd"><span class="glow">${i}</span><h2>${t}</h2></div>`;
// pop-ups only the player holding the phone sees
// a real two-sided coin: the shield means safe, x2 means doubled. The rings between the faces give it an edge
const coin=c=>`<div class="stage3 ${c}" role="img" aria-label="${c==='idle'?'A coin with a shield on one side and x2 on the other':c==='toss h'?'It landed on the shield':'It landed on x2'}"><i class="shade"></i><div class="lift"><div class="coin3">${[-3,-2,-1,0,1,2,3].map(z=>`<i class="rim" style="--z:${z}px"></i>`).join('')}<span class="side good">${px('safe')}</span><span class="side bad2"><b>x2</b></span></div></div></div>`;
const SHH='<p>Nobody else finds out until the cards flip.</p>';
const PRIVATE=['mine','card','cure','stand','wild','healed','played'];
function sheet(m){const real=S;announcing=m.k!=='mine';S=veil(S,PRIVATE.includes(m.k)?m.p:viewer());try{return sheetFor(m)}finally{announcing=0;S=real}}
function sheetFor(m){
  const K=m.c&&CARDS[m.c],p=m.p,ic=m.c&&px(m.c,'pop');
  switch(m.k){
  case'gate':return head(face(p,'mid'),`Hand the phone to ${N(p)}`)+`<p>Everyone else, look away.</p>${slide('show',p)}${btn('close','Back','link')}`;
  case'mine':return head(face(p,'mid'),canPlay(p)?`${N(p)}, pick a card to play`:`${N(p)}'s cards`)+`${S.real?'':`<div class="peek"><div class="hand sm">${S.hand[p].map(card).join('')}</div><span class="tot">${total(p)}</span></div>`}${S.sp[p].map(k=>`<button class="play plain" data-a="play" data-v="${k}">${px(k)}<span><b>${CARDS[k][0]}</b>${CARDS[k][1]}</span></button>`).join('')}${healers(p)&&!healed(p)?`<button class="play plain" data-a="heal">${px('healer')}<span><b>Healer</b>No punishments for you this round. Then it's gone.</span></button>`:''}${btn('close',canPlay(p)?'Not now':S.real?'Close':'Hide them again','link')}`;
  case'card':return head(ic,K[0])+`<p>${K[1]}</p>${NET&&S.q.length?'<p class="warn">Hang on, someone is still choosing.</p>':''}<button data-a="play" data-v="${m.c}" class="go big"${NET&&S.q.length?' disabled':''}>Play it</button>${btn('close','Keep it for later','link')}`;
  case'who':{const f=effectList(p),s=S.sp[p].length,live=(S.ph==='play'||S.ph==='last')&&viewer()!==p;return head(face(p,'mid'),N(p))+`<p>${S.real?'':pl(S.hand[p].length,'card')+' in hand, '}${s?pl(s,'special card'):'no special cards'} left. ${amt(S.sum[p])||pl(S.sum[p],'sip')} so far.</p>${!NET&&live?`<p>Only ${N(p)} should be looking after this.</p>`:''}${f?`<ul class="fx">${f}</ul>`:''}${!NET&&live?slide('look',p,p):''}${btn('close','Close','link')}`}
  case'animal':{const cur=lookOf(p);return head(face(p,'mid'),`${N(p)}, pick your animal`)+`<p>If someone already has it, you get it in a different colour.</p><div class="who three">${ANIMALS.map((_,a)=>`<button class="${a===cur[0]?'go':'plain'}" data-a="animal" data-v="${a}">${critter(a===cur[0]?cur:[a,coatFor(p,a)],'',0,a)}<b>${ANIMAL_NAMES[a]}</b></button>`).join('')}</div>${btn('close','Back','link')}`}
  case'stand':return head(`<b class="onn">${total(p)}</b>`,`Stand on ${total(p)}?`)+`<p class="mid">You won't be able to take any more cards this round.</p>${btn('stand','Yes, stand','stop big')}${btn('close','Keep playing','link')}`;
  case'ended':return head(px('trophy','pop'),'Out of cards?')+`<p class="mid">This ends the game, adds up this round and goes to the awards.</p>${btn('out','Yes, show the awards','go big')}${btn('close','Keep playing','link')}`;
  case'recount':return head(px('wild','pop'),`${N(p)}, what's your total now?`)+`<p>Add or subtract 1 to 5, then tap where that leaves you.</p>${totPad('retot',-1)}`;
  case'played':return head(ic,K[0])+`<p><b>${N(p)}</b> played it.</p><p>${m.c==='wild'?`When the cards flip, ${list(m.T.map(N))} can add or subtract any number from 1 to 5.`:m.c==='auto'?`${list(m.T.map(N))} ${m.T.length>1?'have':'has'} 21.`:`No punishments for ${list(m.T.map(N))} for 3 rounds.`}</p>${m.T.length>1?'<p class="warn">Mates Rates: it counts for both of them.</p>':''}${m.shh?SHH:''}${btn('close','Got it','go big')}`;
  case'cure':return head(px('healer','pop'),'Use your healer?')+`<p>You get out of every punishment this round, including jokers and shots. Then it's gone.</p>${NET&&S.q.length?'<p class="warn">Hang on, someone is still choosing.</p>':''}<button data-a="heal" class="go big"${NET&&S.q.length?' disabled':''}>Use it</button>${btn('close','Keep it for later','link')}`;
  case'healed':return head(px('healer','pop'),'Healed!')+`<div class="duo">${face(p,'mid win')}</div><p><b>${N(p)}</b> used a healer. No punishments for them this round.</p>${m.shh?SHH:''}${btn('close','Got it','go big')}`;
  case'pick':{const q={boi:'who are you saving?',rock:'who are you taking on?',cheers:'who is drinking with you?',mates:'who is your mate?',death:'who is on the Death Run?'}[m.c];return head(ic,`${N(p)}, ${q}`)+`<p>${K[1]}</p><div class="who">${P().filter(o=>o!==p).map(o=>`<button class="plain" data-a="pick" data-v="${o}">${face(o)}<b>${N(o)}</b></button>`).join('')}</div>`}
  case'aimed':{const o=m.o;return head(ic,K[0])+`<div class="duo do-${m.c}">${face(p,'mid',{boi:{love:1},mates:{love:1}}[m.c])}${px(m.c==='cheers'?'cheers':m.c==='mates'?'mates':m.c,'pop')}${face(o,'mid',{death:{angry:1},boi:{love:1},mates:{love:1}}[m.c])}</div><p>${{death:`<b>${N(o)}</b> is on a Death Run. For 3 rounds, every joker or healer anyone draws is a shot for them. You find out when the cards flip.`,boi:`<b>${N(p)}</b> saved <b>${N(o)}</b>. No punishment for ${N(o)} this round.`,cheers:`For 5 rounds, whenever <b>${N(p)}</b> cops a punishment, <b>${N(o)}</b> cops it too.`,mates:`<b>${N(p)}</b> and <b>${N(o)}</b> are mates for 5 rounds. Any special card or 21 one of them gets counts for both.`}[m.c]}</p>${btn('close','Got it','go big')}`}
  case'rock':return head(px('rock','pop'),'Rock off!')+`<p>Rock, paper, scissors, face to face. The winner gets 3 safe rounds. The loser's next punishment is doubled.</p><p><b>Who won?</b></p><div class="who">${[p,m.o].map(i=>`<button class="plain" data-a="rock" data-v="${i}">${face(i,'',{angry:1})}<b>${N(i)}</b></button>`).join('')}</div>`;
  case'first':{const n=S.names.length,o=P().map(i=>(p+i)%n),loops=Math.ceil(18/n),strip=Array.from({length:loops*n+1},(_,i)=>(p+i)%n);
    return `<div class="hd"><h2>Who goes first?</h2></div><div class="reel" aria-hidden="true"><div style="--n:${strip.length-1}">${strip.map(i=>`<span>${critter(lookOf(i),'',0,i)}</span>`).join('')}</div></div><div class="landed late1"><h2>${N(p)}!</h2><p>Then ${list(o.slice(1).map(N))}. The start moves along one each round.</p>${btn('close',"Let's go",'go big')}</div>`}
  case'coin':{const T=list(m.T.map(N)),win=m.res==='Heads';return m.res?`${coin(win?'toss h':'toss t')}<div class="landed"><h2>${win?'Safe!':'Doubled!'}</h2><p><b>${T}</b>: ${win?'no punishments':'every punishment is doubled'} for 3 rounds.</p>${btn('close','Carry on','go big')}</div>`:`${coin('idle')}<div class="hd"><h2>${N((p+1)%S.names.length)}, flip the coin</h2></div><ul class="fx"><li>${px('safe')}<span>Shield: ${T} safe for 3 rounds</span></li><li class="bad"><b class="x2">x2</b><span>x2: ${T} doubled for 3 rounds</span></li></ul>${btn('flip','Flip it!','go big')}`}
  case'wild':{
    if(!NET&&S.ph!=='result'&&S.eye!==p)return head(px('wild','pop'),`${N(p)}, your turn to pick`)+`<p>The wild card counts for you too. Take the phone first, because it shows your total.</p>${slide('wgo',p)}`;
    const now=total(p),b=n=>{S.adj[p]+=n;const t=total(p);S.adj[p]-=n;return `<button data-a="wild" data-v="${n}" class="${t===21?'go':'plain'}">${n>0?'+':'-'}${Math.abs(n)}<small>= ${t}</small></button>`};
    return head(px('wild','pop'),'Pick your number')+`<p>You are on <b>${now}</b>. Each button shows what you'd end up on.</p><div class="nums">${[1,2,3,4,5].map(b).join('')}${[-1,-2,-3,-4,-5].map(b).join('')}</div>${m.pre?btn('close','Keep it for later','link'):''}`}
  case'curse':{
    const I=px('curse','pop');
    if(m.over)return head(I,N(p))+`<p>${m.over}</p>${btn('close','Carry on','go big')}`;
    if(m.fail)return head(I,'Doubled for 3 rounds')+`<p>${N(p)}, want one more go? Half a drink in 30 seconds gets you 3 safe rounds. Miss it and you are doubled for 6.</p>${btn('again','One more go','go big')}${btn('close','Stay doubled for 3','plain')}`;
    const l=m.again?'Last chance':m.n?'Second half':'First half';
    if(m.end){const s=Math.max(0,Math.ceil((m.end-Date.now())/1000));return head(I,`${N(p)}: ${l.toLowerCase()}`)+`<div class="clock" id="tick">${s||'Time!'}</div>${btn('done','Finished it!','go big')}${btn('fail',"Didn't make it",'plain')}`}
    return head(I,m.again?l:'The full drink curse')+`<p>${N(p)}: ${m.again?'half a drink in 30 seconds for 3 safe rounds.':m.n?'one down. Take a breather, and start the second half when you are ready.':'finish half a drink in 30 seconds, twice, for 6 safe rounds.'}</p>${m.n&&!m.again?`<p class="small">Stopping now counts as a fail: doubled for 3 rounds.</p>`:''}${btn('time','Start the clock','go big')}${m.n&&!m.again?btn('fail','Give up','link'):btn('uncurse','Not now','link')}`}
  case'tally':return head(px('cheers','pop'),'Sips so far')+`${tallyList()}${btn('close','Keep playing','go big')}${!NET||NET.role==='host'?btn('reset',NET?'End game, back to the lobby':'End game and start over','link'):''}`;
  case'menu':return head(px('auto','pop'),'How to play')+`<ol class="how"><li>A random player starts, then it goes around the table. Everyone gets 2 cards, and only you see yours.</li><li><b>Hit</b> to take a card, <b>Stand</b> to stop. Get as close to 21 as you can.</li><li>Play your 2 special cards whenever you like. They last the whole game.</li><li>Flip the cards and see who drinks. You can still play a card or healer here to change it.</li><li>Keep going until the cards run out, then see who won what.</li></ol>
    <h3>Who drinks</h3><table><tr><td>Under 21</td><td>1 sip</td></tr><tr><td>Over 21</td><td>2 sips for each point over</td></tr><tr><td>Exactly 21</td><td>None, and everyone without a 21 gets 3 extra</td></tr>${S.real?'<tr><td colspan="2"><b>Real cards:</b> aces are 1 or 11, and jokers and healers are worth 0. Keep them in front of you when you draw them. To use a healer, hand it in and play it on the phone</td></tr>':''}${S.five?`<tr><td>5 cards without busting</td><td>House rule: no punishments that round. Jokers and healers don't count as cards</td></tr>`:''}<tr><td>30 sips</td><td>${px('mug')} A full drink</td></tr></table>
    <h3>Rare cards</h3><p>Hidden in the deck, worth 0 towards 21, and they stick to whoever draws them.</p><ul class="fx rules"><li>${px('jokerr')}<span><b>Joker (a matching pair per deck)</b>Half a drink when you draw it. It stays with you all game, and if you draw its match, that's a full drink.</span></li><li>${px('healer')}<span><b>Healer (1 per deck)</b>Keep it until you need it. Use it to get out of every punishment for one round, then it's gone.</span></li></ul>
    <h3>Special cards</h3><ul class="fx rules">${Object.entries(CARDS).map(([k,c])=>`<li>${px(k)}<span><b>${c[0]}</b>${c[1]}</span></li>`).join('')}</ul>
    <h3>What the animals show</h3><ul class="fx looks">${[[{hat:'hatrw'},'Half a hat: has one joker'],[{hat:'hatr'},'Full hat: has the matching pair'],[{halo:1},'Has a healer'],[{eyes:'shades'},'Got 21'],[{eyes:'xx'},'Busted'],[{bubble:1},'Safe from punishment'],[{cloud:1},'Doubled'],[{skull:1},'On a Death Run'],[{hat:'crown'},'Fewest sips so far'],[{band:'band0'},'Mates wear matching bands'],[{mug:1},'In a Cheers moite']].map(([o,t],i)=>`<li>${critter([i%6,0],'',0,i,o)}<span>${t}</span></li>`).join('')}</ul><div class="stages">${[0,1,2,3,4].map(l=>`<span>${critter([0,0],'',l)}<small>${['0','10+','30+','60+','90+'][l]}</small></span>`).join('')}</div><p>The more sips you rack up, the worse your animal looks.</p>
    <h3>Good to know</h3><p>Aces are 1 or 11. Jack, queen and king are 10. Auto 21, the wild card, 3 rounds safe and healers stay secret until the cards flip. The round you play a card in counts as the first one. Safe beats doubled. Each 21 adds its own 3 sips, so two of them is 6. Safe players skip those and jokers, and doubling doesn't touch either.</p>${btn('close',S.ph==='setup'?'Close':'Back to the game','go big')}${NET?btn('leave',NET.role==='host'?'Close this game for everyone':'Leave this game','link'):''}`;
  }
}

/* ---- passing one phone around: covers the whole screen until the next player says it is them ---- */
function handover(){
  const p=S.turn;
  return `<div class="handover" role="dialog" aria-modal="true" tabindex="-1"><p class="hr">Round ${S.round}${lastRound()?', the final round':''}</p>
    <div class="hm"><p>Pass the phone to</p><div class="spot">${face(p,'giant')}</div><h2>${N(p)}</h2><p class="hs">Everyone else, look away.</p></div>
    ${slide('peek',p)}</div>`;
}

/* ---- drawing ---- */
const drawn={};
const put=(id,html)=>{const k=html.replaceAll(' enter','').replaceAll(' new','').replaceAll(' shake','').replace(/<div class="confetti">.*?<\/div>/s,'');if(drawn[id]===k)return;drawn[id]=k;$(id).innerHTML=html;return 1};
let scene='';
// make the whole table fit without scrolling: tighten one step at a time, only as far as this phone needs
function fit(){
  const a=$('#app');a.className='';
  if(S.ph!=='play'&&S.ph!=='last'&&S.ph!=='result'&&S.ph!=='count')return;
  for(let i=1;i<=4&&a.offsetHeight>document.documentElement.clientHeight+1;i++)a.classList.add('fit'+i);
}
addEventListener('resize',fit);document.fonts?.ready.then(()=>fit());
function render(){
  clearInterval(tick);
  const pre=S.ph==='setup'||S.ph==='lobby';
  if(NET&&S.hand&&NET.me>=0&&!pre){const n=S.hand[NET.me].length;isNew=n>lastLen&&lastLen>1;lastLen=n}
  if(pre){put('#top','');put('#others','');put('#act','');put('#me',NET?lobbyScreen():startScreen());scene=''}
  else{
    const v=viewer(),now=S.round+S.ph+(S.ph==='result'||S.ph==='over'?'':v),enter=now!==scene;scene=now;
    const real=S;S=veil(S,v);try{
    put('#top',topHtml(v));
    put('#others',S.ph==='result'||S.ph==='over'||S.ph==='count'?'':othersHtml(v));
    put('#me',S.ph==='over'?overHtml(enter):S.ph==='result'?resultHtml(enter):S.ph==='count'?countHtml():meHtml(v,enter));
    put('#act',actHtml(v));
    }finally{S=real}
    if(enter)window.scrollTo(0,0);
  }
  document.body.className='ph-'+(pre?'start':S.ph);
  isNew=0;fit();
  const m=currentSheet();
  const pass=!NET&&!S.real&&!m&&S.ph==='play'&&viewer()<0;
  const fresh=put('#over',pass?handover():m?`<div class="veil"><div class="pub" aria-hidden="true"><i class="lamp"></i><i class="lamp"></i><i class="lamp"></i></div><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${sheet(m)}</div></div>`:'');
  $('#app').inert=!!m||pass;
  if(pass&&fresh)$('.handover').focus({preventScroll:true});
  if(m&&fresh)$('.sheet').focus({preventScroll:true});
  noises(pre,m,fresh);
  if(m&&m.end)tick=setInterval(()=>{const s=Math.max(0,Math.ceil((m.end-Date.now())/1000)),e=$('#tick');if(e){e.textContent=s||'Time!';e.classList.toggle('low',s<=10)}if(!s)clearInterval(tick)},200);
  if(NET)remember();else{store(SAVE);store(KEY,S)}
}

/* ---- sound: little square-wave tunes, no files ----
   Drawing a card always sounds the same, so nobody can hear that you busted. */
let muted=!!load0('sips21mute'), ctx=null, was={};
function load0(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return 0}}
function wakeSound(){try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch(e){}}
const TUNES={ // [note in Hz, start, length, end note]
  tick:[[520,0,.03]], card:[[300,0,.05,620]], special:[[440,0,.08],[554,.08,.08],[659,.16,.08],[880,.24,.16]],
  chime:[[784,0,.1],[988,.1,.1],[1319,.2,.3]], clink:[[1760,0,.06],[2217,.05,.06],[1760,.22,.06],[2217,.27,.12]],
  doom:[[220,0,.2],[208,.2,.2],[196,.4,.2],[147,.6,.5]], heads:[[988,0,.05],[1319,.05,.5,2200],[1760,1.18,.07],[1760,1.4,.05],[1047,1.6,.1],[1319,1.7,.1],[1568,1.8,.35]],
  reel:[...[0,.07,.14,.21,.28,.36,.44,.53,.63,.74,.87,1.02,1.2,1.42,1.7].map(t=>[700,t,.03]),[523,2.15,.1],[659,2.25,.1],[784,2.35,.1],[1047,2.45,.35]],
  tails:[[988,0,.05],[1319,.05,.5,2200],[1760,1.18,.07],[1760,1.4,.05],[262,1.6,.14,240],[208,1.76,.4,150]], thud:[[160,0,.12,60],[160,.2,.12,60],[160,.4,.2,50]],
  flip:[[260,0,.05,520],[300,.08,.05,600],[340,.16,.05,680]], win:[[523,.3,.1],[659,.4,.1],[784,.5,.1],[1047,.6,.35]], bust:[[330,.3,.18,300],[294,.5,.18,262],[247,.7,.5,120]],
  gulp:[[180,.3,.09,320],[180,.5,.09,320],[180,.7,.09,320]], bell:[[1568,0,.5],[1245,0,.5],[1568,.55,.5],[1245,.55,.5],[1568,1.1,.8],[1245,1.1,.8]],
  finale:[[523,0,.12],[523,.14,.12],[523,.28,.12],[698,.42,.3],[587,.76,.12],[698,.9,.12],[880,1.04,.6]]};
function sound(name){
  if(name==='tick'&&!muted&&navigator.vibrate)try{navigator.vibrate(8)}catch(e){}
  if(muted||!ctx||ctx.state!=='running')return;
  for(const [f,at,len,to] of TUNES[name]){
    const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+at;
    o.type=name==='bell'||name==='chime'?'triangle':'square';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);
    g.gain.setValueAtTime(name==='tick'?.02:.05,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+len+.02);
  }
}
// a banner that sweeps across for the big moments, then gets out of the way
function splash(text,c=''){const d=$('#splash');d.innerHTML='';d.innerHTML=`<div class="${c}"><b>${text}</b></div>`}
function noises(pre,m,fresh){ // compare with the last thing drawn
  const now=pre?{ph:''}:{ph:S.ph,cards:cardsLeft(),end:S.ph!=='over'&&lastRound()};
  if(now.ph==='over'&&was.ph&&was.ph!=='over')sound('finale');
  else if(now.ph==='result'&&was.ph&&was.ph!=='result'){const t=P().map(total);sound('flip');sound(t.includes(21)?'win':t.some(x=>x>21)?'bust':'gulp')}
  else if(now.end&&was.ph&&!was.end)sound('bell');
  else if(was.ph&&now.cards<was.cards)sound('card');
  if(!pre){if(S.ph==='play'&&was.round!==S.round&&!(m&&m.k==='first'))splash(lastRound()?'Final round':'Round '+S.round);else if(S.ph==='last'&&was.ph==='play')splash('Last call!','blue');else if(S.ph==='result'&&was.ph&&was.ph!=='result')splash('Cards up!','red')}
  now.round=pre?0:S.round;was=now;
  if(m&&fresh&&!m.shh){const s={first:'reel',played:'special',healed:'chime',rock:'thud',aimed:{death:'doom',boi:'chime',mates:'chime',cheers:'clink'}[m.c],coin:m.res&&(m.res==='Heads'?'heads':'tails')}[m.k];if(s)sound(s)}
}
