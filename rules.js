/* The rules of 21 Sips: dealing, special cards and working out who drinks. */
const $=q=>document.querySelector(q), KEY='sips21';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CARDS={
auto:['Auto 21','Your hand becomes 21, whatever you are holding.'],
boi:['Guess what boiiii','Save a mate! Pick someone else, and they get no punishment this round.'],
rock:['Rock off','Rock, paper, scissors against someone you pick. Winner gets 3 safe rounds, loser gets double on their next punishment.'],
safe:['3 rounds safe','No punishments for 3 rounds.'],
coin:['Flip a coin','The next player flips. Shield: safe for 3 rounds. x2: doubled for 3 rounds.'],
wild:['1-5 wild card','Add or subtract any number from 1 to 5.'],
mates:['Mates Rates 2.0','Pick a mate. For 5 rounds, any special card or 21 either of you gets counts for both.'],
cheers:['Cheers moite','Pick someone. For 5 rounds, any punishment you get, they get too.'],
death:['Death Run','Pick someone. For 3 rounds, every joker or healer anyone draws is a shot for them. Half a drink if they can\'t do shots.'],
curse:['The full drink curse','Finish half a drink in 30 seconds, twice, for 6 safe rounds. Fail and you are doubled for 3, with one more chance.']};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// Each deck brings one healer (54) and its own matching pair of jokers: red (52), black (53), then blue (55).
// Jokers and healers are worth 0.
const PAIRS=[52,53,55];
const deck=()=>shuf(Array.from({length:S.decks||2},(_,i)=>[...Array(52).keys(),PAIRS[i],PAIRS[i],54]).flat());
const isJoker=c=>PAIRS.includes(c), HALF=15; // a joker is half a drink
const cardsLeft=()=>S.deck?S.deck.length:S.left||0;
const FULL=30; // sips in a full drink
const EXTRA=3; // sips each 21 adds for everyone else
const fresh=(n,look,decks,five)=>({v:2,ph:'setup',decks:decks||2,five:five?1:0,names:n||['Player 1','Player 2'],look:look||[[0,0],[1,0]],q:[]});
let S=fresh(), tick, isNew=0, screen='home';
let NET=null; // multi phone: {role,code,me,token,name,...}, null when sharing one phone
const P=()=>S.names.map((_,i)=>i), Z=()=>S.names.map(()=>0), two=()=>S.names.length===2;
const mated=p=>S.mates.filter(m=>m.a===p||m.b===p).map(m=>m.a===p?m.b:m.a);
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const R=p=>S.names[p], N=p=>esc(R(p)); // R: raw name, N: safe to put in the page
const val=c=>Math.min(c%13+1,10);
function total(p){
  if(S.auto[p])return 21;
  if(S.real)return S.tot[p]||0; // real cards: whatever was typed in after the flip. 0 means under 21
  let t=S.adj[p],a=0;
  for(const c of S.hand[p])if(c<52){t+=val(c);if(c%13===0)a++}
  while(a-->0&&t+10<=21)t+=10;
  return t;
}
// each player's animal, as [which animal, which coat]
const lookOf=p=>{const [a,c]=S.look&&S.look[p]||[p%6,0];return[ANIMALS[a]?+a:0,COATS[c]!==undefined?+c:0]};
const coatFor=(p,a)=>{const used=P().filter(o=>o!==p&&lookOf(o)[0]===a).map(o=>lookOf(o)[1]);let c=0;while(used.includes(c))c++;return c};
function setAnimal(p,a){if(!ANIMALS[a])return;const l=P().map(lookOf);if(l[p][0]!==a)l[p]=[a,coatFor(p,a)];S.look=l}
const spareAnimal=()=>{const t=P().map(o=>lookOf(o)[0]),i=ANIMALS.findIndex((_,x)=>!t.includes(x));return i<0?0:i};
const held=p=>S.jok&&S.jok[p]||[];
const kept=p=>S.heal&&S.heal[p]||0;                                  // healers on the table from earlier rounds
const healers=p=>kept(p)+S.hand[p].filter(c=>c===54).length;         // plus any drawn this round
const healed=p=>!!(S.cure&&S.cure[p]);                               // used one this round
function useHealer(p){
  if(!healers(p)||healed(p))return;
  const k=kept(p);
  if(!k&&S.real)S.odd[p].used=1;
  if(k)S.heal[p]--;else S.hand[p].splice(S.hand[p].indexOf(54),1);
  (S.cure=S.cure||Z())[p]=1;
  if(secret())hush({k:'heal',p,T:[p],kept:k?1:0});else (S.log=S.log||[]).push(R(p)+' used a healer.');return 1;
}
// Cards that would give your hand away stay secret until the flip: only you (and a mate they also count for) can tell.
const QUIET=['auto','wild','safe'],secret=()=>S.ph==='play'||S.ph==='last';
const hush=h=>(S.hush=S.hush||[]).push(h);
// the table as player x should see it, with secretly played cards put back as if nothing had happened
function veil(s,x){
  const hs=(s.hush||[]).filter(h=>!h.T.includes(x));
  if(!hs.length||(s.ph!=='play'&&s.ph!=='last'))return s;
  const o={...s};for(const k of ['auto','safe','cure','heal'])o[k]=[...s[k]];o.sp=s.sp.map(a=>[...a]);o.hand=s.hand.map(a=>[...a]);
  for(const h of [...hs].reverse()){ // newest first, so the oldest value is the one that ends up showing
    if(h.k==='heal'){o.cure[h.p]=0;if(h.kept)o.heal[h.p]++;else o.hand[h.p].push(54);continue}
    o.sp[h.p].push(h.k);
    if(h.k==='auto')h.T.forEach(t=>o.auto[t]=0);
    if(h.k==='safe')h.T.forEach(t=>o.safe[t]=h.was[t]);
  }
  return o;
}
// house rule, off unless switched on: 5 cards that count towards 21 without busting works like a healer. Jokers and healers don't count
const FIVE=5,nums=p=>S.real?(S.odd[p].five?FIVE:0):S.hand[p].filter(c=>c<52).length;
const five=p=>!!S.five&&nums(p)>=FIVE&&total(p)<=21;
const blocked=p=>S.safe[p]||S.saved[p]||healed(p)||five(p);
// half a drink for each joker, or a full one if it matches a joker you already have
function jokers(p){const h=[...held(p)];let sips=0,match=0,n=0;for(const c of S.hand[p])if(isJoker(c)){n++;if(h.includes(c)){sips+=HALF*2;match++}else sips+=HALF;h.push(c)}return{sips,match,n}}
const draw=p=>{if(S.deck.length){const c=S.deck.pop();S.hand[p].push(c);if(c>51)S.rare=(S.rare||0)+1}}; // rare: jokers and healers drawn this round, for the Death Run
// no reshuffling: the game ends with the deck
const lastRound=()=>S.real?!!S.out:cardsLeft()<S.names.length*2;              // not enough left to deal everyone in again
function dealSpecials(){
  // one set of 10 covers up to 5 players; 6 players use two sets, never two the same in one hand
  const n=S.names.length,k=Object.keys(CARDS);
  const d=n<6?shuf(k):shuf([...k,...k]);
  const h=P().map(p=>d.slice(p*2,p*2+2));
  return h.some(x=>x[0]===x[1])?dealSpecials():h;
}
function start(){
  S.out=0;S.first=Math.floor(Math.random()*S.names.length);S.hand=null;S.st=null;S.jok=P().map(()=>[]);S.heal=Z();
  Object.assign(S,{ph:'play',round:0,deck:[],sp:dealSpecials(),safe:Z(),dbl:Z(),next:Z(),cheers:Z(),mates:[],death:0,sum:Z(),q:[]});
  deal();
}
function deal(){
  S.jok=S.jok||P().map(()=>[]);S.heal=S.heal||Z();
  S.hand=P().map(()=>[]);S.rare=0;
  if(!S.round)S.deck=S.real?[]:deck();
  if(S.real)Object.assign(S,{tot:Z(),wc:Z(),at:0,odd:P().map(()=>({52:0,53:0,54:0,five:0}))});
  Object.assign(S,{round:S.round+1,cure:Z(),adj:Z(),auto:Z(),saved:Z(),hush:[],ended:0,ph:'play',eye:-1,log:[]});
  S.turn=((S.first||0)+S.round-1)%S.names.length; // a random player starts the game, then the start moves along one each round
  for(let i=0;i<2;i++)P().forEach(draw);
  S.msg=R(S.turn)+' goes first this round.';
}
function calc(){
  const t=P().map(total),why=[],raw=Z(),out=Z(),sent=Z(); // sent: sips each player caused for others
  for(const p of P()){
    const n=t[p],m=mated(p).find(o=>t[o]===21);
    if(n===21||m!==undefined){const by=S.auto[p]?' with Auto 21':S.real&&S.wc[p]?' with a wild card':S.adj[p]?` with a wild card (${S.adj[p]>0?'+':'-'}${Math.abs(S.adj[p])})`:'';why[p]=n===21?'Hit 21'+by+(healed(p)?'. Used a healer':''):'Shares the 21 with '+R(m);continue}
    raw[p]=n>21?(n-21)*2:1;why[p]=n>21?(n-21)+' over 21'+(S.real&&S.wc[p]?' with a wild card':''):'Under 21'+(S.real?'':' on '+n);if(S.real&&S.wc[p]&&n<21)why[p]+=' with a wild card';if(S.adj[p])why[p]+=` (wild card ${S.adj[p]>0?'+':'-'}${Math.abs(S.adj[p])})`;
    if(healed(p)){raw[p]=0;why[p]+=', but healed'}
    else if(S.safe[p]){raw[p]=0;why[p]+=', but safe'}
    else if(S.saved[p]){raw[p]=0;why[p]+=', but saved by a mate'}
    else if(five(p)){raw[p]=0;why[p]+=', but saved by '+nums(p)+' cards'}
    else if(S.dbl[p]||S.next[p]){raw[p]*=2;why[p]+=', doubled'}
  }
  for(const p of P()){
    const j=jokers(p),own=raw[p]+(blocked(p)?0:j.sips);
    if(j.n)why[p]+=blocked(p)?'. Dodged '+(j.n>1?j.n+' jokers':'a joker'):`. +${j.sips} for ${j.match?'a matching joker':j.n>1?j.n+' jokers':'a joker'}`;
    out[p]+=own;
    if(S.cheers[p]&&own){
      const o=S.cheers[p].to;
      if(blocked(o))why[o]+='. Dodged '+R(p)+"'s Cheers moite";
      else{out[o]+=own;sent[p]+=own;why[o]+='. +'+own+' from '+R(p)}
    }
  }
  // every separate 21 adds sips for everyone who does not have a 21 themselves; one Auto 21 shared by mates is a single 21
  const hits={};
  for(const p of P())if(t[p]===21)(hits[S.auto[p]?'card'+S.auto[p]:'hand'+p]||=[]).push(p);
  for(const who of Object.values(hits)){
    const by=S.auto[who[0]]?S.auto[who[0]]-1:who[0];
    for(const p of P())if(t[p]!==21&&!mated(p).some(o=>t[o]===21)&&!blocked(p)){out[p]+=EXTRA;sent[by]+=EXTRA;why[p]+='. +'+EXTRA+' from '+R(by)+"'s 21"}
  }
  // a Death Run turns every joker or healer drawn by anyone this round into a shot, counted when the cards are flipped
  const shots=Z();if(S.death&&S.rare&&!blocked(S.death.to))shots[S.death.to]=S.rare;
  return{out,why,raw,sent,shots};
}
const up=(k,p,n)=>{S[k][p]=Math.max(S[k][p],n);if(k==='safe')for(const h of S.hush||[])if(h.was)h.was[p]=Math.max(h.was[p],n)}; // anything won in the open shows, even over a secret one
const canPlay=p=>S.sp[p].length||healers(p)&&!healed(p);
const anySp=()=>P().some(canPlay);
function settle(){S.r=calc();S.ph='result'}
function endTurn(){
  S.ended++;S.eye=-1;
  if(S.ended<S.names.length){S.turn=(S.turn+1)%S.names.length;S.msg='Pass the phone to '+R(S.turn)+'.'}
  else if(anySp()){S.ph='last';S.msg='Last call for special cards.'}
  else settle();
}
// running totals for the awards
const stat=(p,k,n=1)=>{S.st=S.st||P().map(()=>({}));S.st[p][k]=(S.st[p][k]||0)+n};
function nextRound(){
  for(const p of P()){
    const t=total(p);
    if(t===21)stat(p,'hits');
    if(t>21){const o=t-21;if(o>((S.st&&S.st[p].bust)||0))stat(p,'bust',o-((S.st&&S.st[p].bust)||0))}
    const j=S.hand[p].filter(isJoker).length;if(j)stat(p,'jokers',j);
    if(S.r.shots&&S.r.shots[p])stat(p,'shots',S.r.shots[p]);
    if(S.r.sent&&S.r.sent[p])stat(p,'sent',S.r.sent[p]);
  }
  for(const p of P()){
    S.sum[p]+=S.r.out[p];
    if(S.jok)S.jok[p].push(...S.hand[p].filter(isJoker));
    if(S.heal)S.heal[p]=healers(p);
    if(S.r.raw[p]>0)S.next[p]=0;
    for(const k of ['safe','dbl'])if(S[k][p])S[k][p]--;
    if(S.cheers[p]&&!--S.cheers[p].n)S.cheers[p]=0;
  }
  S.mates.forEach(m=>m.n--);S.mates=S.mates.filter(m=>m.n>0);if(S.death&&!--S.death.n)S.death=0;
  if(lastRound()){S.ph='over';S.q=[];S.eye=-1}else deal();
}
function play(p,k){
  S.q.shift();S.sp[p]=S.sp[p].filter(x=>x!==k);
  const T=[p,...mated(p)],name=CARDS[k][0];
  const shh=secret()&&QUIET.includes(k),was=[...S.safe];
  S.msg=R(p)+' played '+name+'.';if(!shh)(S.log=S.log||[]).push(S.msg);
  if(k==='auto')T.forEach(t=>S.auto[t]=p+1); // whose card it was
  if(k==='safe')T.forEach(t=>up('safe',t,3));
  if(shh)hush({k,p,T,...(k==='safe'?{was}:{})});
  if(k==='boi'||k==='cheers')T.forEach(t=>aim(k,t));
  if(k==='mates'||k==='death'||(k==='rock'&&two()))aim(k,p);
  else if(k==='rock')T.forEach(t=>aim(k,t));
  if(k==='coin')S.q.push({k:'coin',p,T});
  if(k==='wild'&&S.real){ // the player adds it up themselves, so the phone only has to remember it was played
    T.forEach(t=>S.wc[t]=1);
    if(secret())S.q.push({k:'played',p,c:k,T,shh});else T.forEach(t=>S.auto[t]||S.q.push({k:'recount',p:t}));
  }else if(k==='wild')T.forEach(t=>S.q.push({k:'wild',p:t}));
  if(k==='curse')T.forEach(t=>S.q.push({k:'curse',p:t,n:0,again:0,by:p}));
  if(['auto','safe'].includes(k))S.q.push({k:'played',p,c:k,T,shh});
}
// cards that need a target: with two players it can only be the other one
function aim(c,p){two()?S.q.push(hitWith(c,p,1-p)):S.q.push({k:'pick',c,p})}
function hitWith(c,p,o){
  if(c==='rock')return{k:'rock',p,o};
  if(c==='death')S.death={to:o,n:3};
  if(c==='boi'){S.saved[o]=1;stat(p,'saves')}
  if(c==='cheers')S.cheers[p]={to:o,n:5};
  if(c==='mates'){S.mates=S.mates.filter(m=>!((m.a===p&&m.b===o)||(m.a===o&&m.b===p)));S.mates.push({a:p,b:o,n:5})}
  return{k:'aimed',c,p,o};
}
// real cards: how many of a joker or healer could still turn up for this player to have drawn
const packs=()=>S.packs||1;
const oddMax=(p,c)=>c===54?packs():c===53&&packs()<2?0:2-P().reduce((n,o)=>n+held(o).filter(x=>x===c).length+(o===p?0:S.odd[o][c]),0);
const atWho=()=>(S.turn+S.at)%S.names.length;
function tallyUp(){
  S.hand=P().map(p=>[52,53,54].flatMap(c=>Array(Math.max(0,S.odd[p][c]-(c===54&&S.odd[p].used?1:0))).fill(c)));
  S.rare=P().reduce((n,p)=>n+S.odd[p][52]+S.odd[p][53]+S.odd[p][54],0);settle();
}
const A={
  realc(){S.real=1;screen='setup'}, packs(n){S.packs=+n},
  count(){S.ph='count';S.at=0;S.eye=-1;S.q=[]}, fix(){S.ph='count';S.at=0;S.q=[]},
  odd(k){const p=atWho(),o=S.odd[p],max=k==='five'?1:oddMax(p,+k);o[k]=o[k]>=max?0:o[k]+1},
  tot(v){const p=atWho();S.tot[p]=S.auto[p]?21:+v;S.odd[p].in=1;if(++S.at>=S.names.length)tallyUp()},
  back(){if(S.at)S.at--;else S.ph='play'},
  retot(v){S.tot[S.q.shift().p]=+v}, askout(){S.q=[{k:'ended'}]}, out(){S.q=[];S.r=calc();S.out=1;nextRound()},
  one(){S.real=0;screen='setup'}, multi(){screen='multi'}, home(){screen='home'},
  start(){S.names=P().map(i=>$('#n'+i).value.trim().slice(0,14)||'Player '+(i+1));start();S.q=[{k:'first',p:S.turn}]},
  add(){if(S.names.length>=6)return;const a=spareAnimal(),l=P().map(lookOf);S.names.push('Player '+(S.names.length+1));S.look=[...l,[a,0]]}, rm(i){S.look=P().map(lookOf);S.look.splice(i,1);S.names.splice(i,1);S.names=S.names.map((x,j)=>/^Player \d$/.test(x)?'Player '+(j+1):x)},
  pick(o){const m=S.q[0];S.q[0]=hitWith(m.c,m.p,+o)},
  hit(){isNew=1;draw(S.turn);const t=total(S.turn);S.msg=t>21?'You are over by '+(t-21)+'.':t===21?'You hit 21!':'You are on '+t+'.'},
  // after the flip: hands are open but special cards are still secret, so check who is holding the phone
  late(p){S.q=[{k:'gate',p:+p}]},
  ask(){S.q=[{k:'stand',p:S.turn}]}, stand(){S.q=[];endTurn()}, settle, next:nextRound,
  peek(){S.eye=S.turn;S.msg='You are on '+total(S.turn)+'.'},
  look(p){S.eye=+p;S.q=[{k:'mine',p:+p}]}, show(){S.q[0].k='mine';S.eye=S.q[0].p}, wgo(){S.eye=S.q[0].p}, close(){S.q.shift()},
  play(k){play(S.q[0].p,k)},
  rock(w){w=+w;const m=S.q[0];up('safe',w,3);S.next[w===m.p?m.o:m.p]=1;S.msg=R(w)+' won the rock off and is safe.';S.log.push(S.msg);S.q.shift()},
  flip(){const m=S.q[0];S.eye=-1;m.res=Math.random()<.5?'Heads':'Tails';m.T.forEach(t=>up(m.res==='Heads'?'safe':'dbl',t,3))},
  wild(n){const m=S.q.shift();S.adj[m.p]+=+n;if(m.p===S.turn)S.msg='You are now on '+total(m.p)+'.'},
  time(){S.q[0].end=Date.now()+30000},
  done(){const m=S.q[0];delete m.end;delete m.up;
    S.sum[m.p]+=HALF;stat(m.p,'curse',HALF); // each half they finish counts as half a drink
    if(m.again){S.safe[m.p]=Math.max(S.safe[m.p],3);S.dbl[m.p]=0;m.over='Made it. 3 safe rounds.'}
    else if(++m.n===2){up('safe',m.p,6);m.over='Curse beaten. 6 safe rounds.'}},
  fail(){const m=S.q[0];delete m.end;delete m.up;
    if(m.again){up('dbl',m.p,6);m.over='Doubled for 6 rounds.'}
    else{up('dbl',m.p,3);m.fail=1}},
  // backing out before the clock has started is not a failure. The card goes back in your hand,
  // or if it was the last chance, you just keep the punishment you already had
  uncurse(){
    const m=S.q.shift();if(m.again||m.by!==m.p)return;
    S.q=S.q.filter(x=>!(x.k==='curse'&&x.by===m.p));S.sp[m.p].push('curse');
    const l=S.log||[];if((l[l.length-1]||'').includes(CARDS.curse[0]))l.pop();
  },
  again(){Object.assign(S.q[0],{again:1,fail:0})},
  card(c){S.q=[{k:'card',p:S.turn,c}]}, who(p){S.q=[{k:'who',p:+p}]},
  cure(){S.q=[{k:'cure',p:S.turn}]}, heal(){const p=S.q.shift().p;if(useHealer(p))S.q.push({k:'healed',p,T:[p],shh:secret()})},
  face(p){S.q=[{k:'animal',p:+p}]}, animal(a){const p=S.q.shift().p;setAnimal(p,+a)},
  menu(){S.q=[{k:'menu'}]}, tally(){S.q=[{k:'tally'}]},
  replay(){start();S.q=[{k:'first',p:S.turn}]}, decks(n){S.decks=+n}, five(){S.five=S.five?0:1},
  reset(){const r=S.real,k=S.packs;S=fresh(S.names,P().map(lookOf),S.decks,S.five);S.real=r;S.packs=k;screen='setup'}
};
