'use strict';
/* ---------- story scenes run as plain step-by-step scripts. Skipping a scene just runs the same steps instantly ---------- */
const Cine={on:false,fast:false,song:undefined,waits:[],mv:[],
  async run(fn){if(this.on)return;this.on=true;this.fast=false;Inp.press.clear();UI.cine(true);G.p.inv=Math.max(G.p.inv,1);try{await fn()}catch(e){console.error(e);window.__err=(window.__err||[]).concat(String(e.stack||e))}
    this.on=false;this.fast=false;this.song=undefined;this.waits=[];this.mv=[];G.cam=null;G.pic=null;G.fade=0;G.fadeTo=0;G.p.scr=false;G.p.dir=G.p.dir|0;UI.cine(false);Story.place();Quest.build();UI.hudDirty=true;Save.auto()},
  wait(s){return this.fast?Promise.resolve():new Promise(r=>this.waits.push({t:s,r}))},
  tick(dt){for(const w of this.waits)w.t-=dt;const d=this.waits.filter(w=>w.t<=0);if(d.length){this.waits=this.waits.filter(w=>w.t>0);for(const w of d)w.r()}
    for(const m of this.mv){const a=Math.atan2(m.y-m.e.y,m.x-m.e.x),l=hyp(m.x-m.e.x,m.y-m.e.y),s=m.v*dt;m.e.walk=(m.e.walk||0)+dt*8;m.e.mov=true;m.e.scr=true;m.e.dir=Math.abs(Math.cos(a))>.7?(Math.cos(a)>0?2:3):Math.sin(a)>0?0:1;if(l<=s){m.e.x=m.x;m.e.y=m.y;m.e.mov=false;m.e.scr=false;m.done=true;m.r()}else{m.e.x+=Math.cos(a)*s;m.e.y+=Math.sin(a)*s}}this.mv=this.mv.filter(m=>!m.done);
    if(G.fadeTo!==undefined&&G.fade!==G.fadeTo){const s=Math.sign(G.fadeTo-(G.fade||0));G.fade=(G.fade||0)+s*dt*2;if((G.fadeTo-G.fade)*s<=0)G.fade=G.fadeTo}},
  move(e,x,y,v=62){if(this.fast){e.x=x;e.y=y;e.mov=false;return Promise.resolve()}return new Promise(r=>this.mv.push({e,x,y,v,r}))},
  skip(){if(!this.on||this.fast)return;this.fast=true;for(const w of this.waits)w.r();this.waits=[];for(const m of this.mv){m.e.x=m.x;m.e.y=m.y;m.e.mov=false;m.e.scr=false;m.r()}this.mv=[];if(G.fadeTo!==undefined)G.fade=G.fadeTo;UI.skipSay()},
  async fade(v,s=.55){G.fadeTo=v;if(this.fast){G.fade=v;return}await this.wait(s)}};
const say=(who,t)=>Cine.fast?Promise.resolve():UI.say(who,t.replaceAll('{me}',S.name).replaceAll('{pet}',S.pet?.name||'your pet').replaceAll('{el}',S.el?ELN[S.el].toLowerCase():'')),talk=async(who,l)=>{for(const t of l)await say(who,t)};
const wait=s=>Cine.wait(s);

/* ---------- side quests ---------- */
const Quest={
  st:id=>S.q[id],active(){return QIDS.filter(q=>S.q[q]&&S.q[q].d<2)},doneN:()=>SIDE.filter(q=>S.q[q]?.d===2).length,
  can(id){const q=QUESTS[id];if(S.q[id])return false;if(q.when===1)return S.stage===5;if(S.stage<8)return false;if(q.when===3&&S.stage<11)return false;return !q.after||S.q[q.after]?.d===2},
  offer(npc){return QIDS.find(id=>QUESTS[id].by===npc&&this.can(id))},ready(npc){return QIDS.find(id=>QUESTS[id].by===npc&&S.q[id]?.d===1)},
  step(id){return QUESTS[id].steps[0]},
  start(id){S.q[id]={n:0,g:[],d:0};S.track=id;Snd.play('page');UI.toast('New quest',QUESTS[id].n,'quest');this.build();UI.hudDirty=true;const s=this.step(id);if(s.k==='pages'){S.q[id].n=S.pg.length;if(S.pg.length>=10)this.finishStep(id)}Save.auto()},
  bump(id,i){const q=S.q[id],s=this.step(id);if(!q||q.d)return;if(i!==undefined){if(q.g.includes(i))return;q.g.push(i)}q.n++;UI.hudDirty=true;if(q.n>=s.n)this.finishStep(id);else UI.toast(QUESTS[id].n,q.n+' of '+s.n,'quest');this.build()},
  finishStep(id){const q=S.q[id];if(q.d)return;q.d=1;Snd.play('pick');UI.toast(QUESTS[id].n,'Go back to '+NPC[QUESTS[id].by].n.split(',')[0]+'!','quest');this.build();UI.hudDirty=true},
  async turnIn(id){const Q=QUESTS[id];await talk(Q.by,Q.end);const q=S.q[id];if(q.d===2)return;q.d=2;Snd.play('quest');const got=[];if(Q.c)got.push(coins(Q.c*.7)+' coins');if(Q.give){give(...Q.give);got.push(Q.give[1]+' '+ITEMS[Q.give[0]][0])}if(Q.hat!==undefined&&!S.hats.includes(Q.hat)){S.hats.push(Q.hat);got.push(HATN[HATS[Q.hat]]+' (wear it from the menu)')}
    UI.toast('Quest complete: '+Q.n,got.join(', '),'quest');gainXp(Q.xp*(1+.34*tier()));if(S.pet)S.pet.bond+=3;if(S.track===id)S.track='main';this.build();Story.place();UI.hudDirty=true;Save.auto()},
  /* everything a quest puts on the map */
  build(){G.qe=[];if(!S)return;for(const id in S.q){const q=S.q[id],s=QUESTS[id]&&this.step(id);if(!s)continue;const P=W.qs[id][0];
      P.forEach((c,i)=>{const o={id,i,x:c.x,y:c.y,spr:s.spr,v:q.g.includes(i)?1:0,kind:s.k,nm:s.nm};
        if(q.d){if(s.k==='use')G.qe.push({...o,v:1,kind:'deco'});if(s.k==='el')G.qe.push({...o,v:1,kind:'deco',sv:i+4});return}
        if(s.k==='get'){if(!o.v)G.qe.push({...o,sv:s.vary?i:0})}else if(s.k==='use')G.qe.push(o);else if(s.k==='find'){if(i===q.n)G.qe.push({...o,npc:s.npc})}
        else if(s.k==='order')G.qe.push({...o,spr:'stone'});else if(s.k==='wave')G.qe.push({...o,spr:'flag'});else if(s.k==='el')G.qe.push({...o,sv:o.v?i+4:i});else if(s.k==='lead')G.qe.push({...o,spr:'ring',dest:1});
        else if(s.k==='race'&&(G.race?i===G.race.i:i===0))G.qe.push({...o,spr:'ring'})})}
    if(S.stage===1||S.stage===2)Story.dummies.forEach((c,i)=>G.qe.push({id:'',i,x:c.x,y:c.y,spr:'dummy',kind:'dummy',v:G.dum?.has(i)?1:0}));
    for(const i of S.pg.length<10&&S.stage>=7?PAGES.keys():[])if(!S.pg.includes(i)&&(i===0||S.stage>=8)&&(i!==9||S.stage>=9))G.qe.push({id:'',i,x:W.pages[i].x,y:W.pages[i].y,spr:'paper',kind:'page',v:0})},
  kill(f){for(const id of this.active()){const s=this.step(id);if(s.k==='kill'&&!S.q[id].d&&(s.foe===f.k||s.foe==='*'))this.bump(id)}},
  magic(q,el){if(q.kind==='dummy'){if(!q.v){q.v=1;(G.dum||(G.dum=new Set())).add(q.i);num(q.x,q.y-30,pick(['Nice!','Bonk!','Yes!']),'#ffe05a',true);Snd.play('hit');burst(q.x,q.y-18,'#e8d090',10,50)}return}
    if(q.kind==='el'){const need=REG[REGK[q.i]].el;if(el===need){q.v=1;Snd.play('shrine');ring(q.x,q.y-14,50,ECOL[need],.6,4);burst(q.x,q.y-18,ECOL2[need],26,80);this.bump(q.id,q.i)}else if(!(q.no>G.t)){q.no=G.t+2;UI.tip('This altar wants '+ELN[need].toLowerCase()+' magic. Swap your element first.')}}},
  spell(i){if(S.stage===2)G.spelled=true},dodge(){if(S.stage===3){G.dodges=(G.dodges||0)+1;if(G.dodges<=3)num(G.p.x,G.p.y-36,G.dodges+' of 3','#ffe05a',true)}},
  use(q){q.v=1;Snd.play({soil:'earth',spring:'water',hearth:'fire',hammer:'hit'}[q.spr]||'pick');burst(q.x,q.y-10,{soil:'#8ae05a',spring:'#8ae0ff',hearth:'#ffb03a',hammer:'#ffe8b0'}[q.spr]||'#fff',18,60);this.bump(q.id,q.i)},
  /* the glowing stones */
  seq(id){const r=rng(QIDS.indexOf(id)*97+5),n=this.step(id).n,o=[];while(o.length<n){const v=r()*4|0;if(v!==o[o.length-1])o.push(v)}if(new Set(o.slice(0,4)).size<3)o[1]=(o[0]+2)%4===o[2]?(o[0]+1)%4===o[2]?(o[0]+3)%4:(o[0]+1)%4:(o[0]+2)%4;return o},
  stone(q){let O=G.order;if(!O||O.id!==q.id){G.order={id:q.id,seq:this.seq(q.id),i:-1,t:G.t+.4,x:q.x,y:q.y,lit:-1};UI.tip('Watch the order they glow in...');return}
    if(O.i<0)return;this.light(q.i);if(O.seq[O.i]===q.i){if(++O.i>=O.seq.length){G.order=null;Snd.play('quest');for(const e of G.qe)if(e.id===q.id)ring(e.x,e.y-12,30,'#fff4a0',.6,3);S.q[q.id].n=this.step(q.id).n;this.finishStep(q.id)}}else{Snd.play('no');UI.tip('Not quite. Touch a stone to watch again.');G.order=null}},
  light(i){if(G.order){G.order.lit=i;G.order.lt=G.t+.42}else G.flash={i,t:G.t+.42};Snd.play('n'+i)},
  /* races */
  ringTouch(q){if(!G.race){const P=W.qs[q.id][0];let l=0;for(let i=1;i<P.length;i++){const r=route(P[i-1].x,P[i-1].y,P[i].x,P[i].y);l+=(r?r.length*TS:hyp(P[i].x-P[i-1].x,P[i].y-P[i-1].y)*1.4)}G.race={id:q.id,i:1,n:P.length,t:l*1.18/92+5};UI.tip('Go! Follow the arrow to the next ring!')}else G.race.i++;Snd.play('n'+Math.min(3,G.race.i%4));ring(q.x,q.y,40,'#ffe05a',.4,4);if(G.race.i>=G.race.n)this.raceEnd(true);this.build();UI.hudDirty=true},
  raceEnd(ok){const R=G.race;G.race=null;if(!R)return;if(ok){S.q[R.id].n=R.n;Snd.play('quest');this.finishStep(R.id)}else{Snd.play('no');UI.tip('Out of time! Touch the first ring to try again.');this.build()}UI.hudDirty=true},
  /* monsters in waves */
  waveGo(q){G.wave={id:q.id,w:-1,x:q.x,y:q.y,f:[]};q.v=1;Snd.play('warn');UI.tip('Here they come! Stay near the flag.')},
  waveFail(){const w=G.wave;if(!w)return;G.wave=null;for(const f of w.f)f.dead=true;G.foes=G.foes.filter(f=>!f.dead);S.q[w.id].n=0;this.build();UI.hudDirty=true},
  tick(dt){const p=G.p;for(const q of G.qe){if(q.kind==='get'&&(hyp(q.x-p.x,q.y-p.y)<17||petAwake()&&hyp(q.x-G.pet.x,q.y-G.pet.y)<17)&&p.hp>0){Snd.play('pick');burst(q.x,q.y-6,'#fff4a0',12,50);this.bump(q.id,q.i);break}
      if(q.kind==='race'&&hyp(q.x-p.x,q.y-p.y)<24&&p.hp>0){this.ringTouch(q);break}
      if(q.dest&&G.lead&&G.lead.id===q.id&&hyp(q.x-p.x,q.y-p.y)<44&&hyp(q.x-G.lead.x,q.y-G.lead.y)<70){const id=q.id;S.q[id].n=1;S.q[id].d=1;Cine.run(async()=>{G.cam={x:q.x,y:q.y};await Cine.move(G.lead,q.x+10,q.y+4);G.lead.dir=3;if(id==='sit')await Story.sit(q);await this.turnIn(id);G.lead=null});return}}
    for(const id of this.active()){const s=this.step(id);if(S.q[id].d)continue;if(s.k==='bond'&&hearts()>=s.n){S.q[id].n=s.n;this.finishStep(id)}else if(s.k==='bond')S.q[id].n=hearts();if(s.k==='pages'&&S.q[id].n!==S.pg.length){S.q[id].n=S.pg.length;UI.hudDirty=true;if(S.pg.length>=10)this.finishStep(id)}
      if(id==='j1'){const live=G.foes.filter(f=>f.k==='scarecrow').length;if(live<Math.min(3,s.n-S.q[id].n)){const c=W.qs.j1[0].filter(c=>{const d=hyp(c.x-p.x,c.y-p.y);return d>90&&!G.foes.some(f=>hyp(f.x-c.x,f.y-c.y)<50)}).sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0];if(c)spawn('scarecrow',c.x,c.y,{wild:1})}}}
    const O=G.order;if(O){if(O.lit>=0&&G.t>O.lt)O.lit=-1;if(O.i<0&&G.t>O.t){const k=O.k=(O.k??-1)+1;if(k>=O.seq.length){O.i=0;UI.tip('Now you! Touch them in the same order.')}else{this.light(O.seq[k]);O.t=G.t+.62}}if(hyp(O.x-p.x,O.y-p.y)>240)G.order=null}
    if(G.race&&(G.race.t-=dt)<=0)this.raceEnd(false);
    const w=G.wave;if(w){w.f=w.f.filter(f=>!f.dead);if(hyp(w.x-p.x,w.y-p.y)>330){UI.tip('You left the flag. Raise it to try again.');this.waveFail();return}if(!w.f.length&&!w.gap)w.gap=G.t+(w.w<0?1.2:2);if(w.gap&&G.t>w.gap){w.gap=0;const L=this.step(w.id).w;w.w++;if(w.w>0&&S.q[w.id]){S.q[w.id].n=w.w;UI.hudDirty=true}if(w.w>=L.length){const id=w.id;G.wave=null;this.finishStep(id);return}UI.tip('Wave '+(w.w+1)+' of '+L.length);Snd.play('warn');w.f=L[w.w].map((k,i)=>{const a=i/L[w.w].length*TAU+w.w,c=freeNear(w.x+Math.cos(a)*95,w.y+Math.sin(a)*80);burst(c.x,c.y-6,'#a050e0',14,60);return spawn(k,c.x,c.y,{agro:true,keep:true})})}}},
  /* where the arrow should point */
  goal(id){const Q=QUESTS[id],q=S.q[id],s=this.step(id),p=G.p,nearestOf=l=>l.slice().sort((a,b)=>hyp(a.x-p.x,a.y-p.y)-hyp(b.x-p.x,b.y-p.y))[0];if(!q)return null;const by=()=>{const n=G.npcs.find(n=>n.id===Q.by);return n||null};if(q.d)return by();
    if(s.k==='lead'&&!G.lead)return by();if(s.k==='kill'){const f=nearestOf(G.foes.filter(f=>!f.dead&&(f.k===s.foe||s.foe==='*')));if(f)return f;if(id==='j1')return nearestOf(W.qs.j1[0]);return nearestOf(W.camps.filter((c,i)=>(S.stage<11||!(i%2))&&(s.foe==='*'||c.l.includes(s.foe))&&(c.foes.length||G.t-c.dead>110)))||nearestOf(W.camps.filter((c,i)=>(S.stage<11||!(i%2))&&(s.foe==='*'||c.l.includes(s.foe))))}
    if(s.k==='pages')return nearestOf(G.qe.filter(e=>e.kind==='page'));return nearestOf(G.qe.filter(e=>e.id===id&&!e.v))||nearestOf(G.qe.filter(e=>e.id===id))}};

/* ---------- the main story ---------- */
const LINES={
  maren:[['Take your time. Good magic is slow magic.'],['Each warden guards its land from the far corner. Beat all four, in any order you like.','The warden with your own element will be the hardest. It knows all your tricks.'],['I have taught for fifty years. You are the first student who ever taught ME something.']],
  oda:[['Eat something! Wizards forget to eat.'],['Soup is on. Soup is always on.'],['Cake. Pie. Bread. I have not slept. I have never been happier.']],
  halden:[['All quiet. Just how I like it.'],['Watch the marks on the ground. When you see one, MOVE.'],['All quiet. REALLY quiet. I am almost bored. It is wonderful.']],
  juno:[['A pet that eats well fights well.'],['Do not forget to feed, play with and brush your pet. A sad pet gives you no perk.'],['Golden fur! Golden scales! I have never seen anything like it.']],
  pip:[['When I am big I want to be a wizard!'],['I am practising my wizard face. Grrr.'],['Did you know I can already say eleven spells? They do not DO anything yet.']],
  rilla:[['Best prices in Hearthmere!'],['Best prices in the whole camp! Do not ask how many shops are in the camp.'],['Best prices anywhere! And a hero discount. It is zero. But it is there!']],
  ash:[['Same element, same day, same teacher. We are going to be unstoppable.'],[],['I keep my staff in the cupboard now. One element. That is plenty.','Thanks for coming to get me.']],
  ferno:[['Mind the turnips.']],linden:[['Trees remember people who are kind to them.']],tovi:[['Come in, dear, you look thin. Are they feeding you?']],marlo:[['Tide comes in, tide goes out. Good system.']],nell:[['I am drawing a sea monster. It is friendly.']],suri:[['Blue sky, blue sea. The purple does not suit it at all.']],
  brann:[['Hot enough for you? Ha!']],kesh:[['I counted my eyebrows this morning. Still two. Good day.']],vera:[['Stand up straight, wizard.']],dot:[['Do not touch that. Or that. Definitely not that.']],ivo:[['Fascinating! I have forgotten what, but fascinating!']],zara:[['Cannot talk, running. Okay, I can talk a bit.']]};
const Story={dummies:[[86,95],[89,97],[84,92],[87,90]].map(([x,y])=>({x:tileC(x),y:tileC(y)})),
  phase:()=>S.stage<7?0:S.stage<11?1:2,
  allSide:()=>SIDE.every(q=>S.q[q]?.d===2),
  place(){if(!S)return;const ph=this.phase(),o=[],hideP=S.q.hide&&!S.q.hide.d;for(const id in NPC){const n=NPC[id];let x,y;if(id==='ash'){if(ph===1||S.stage===5||S.stage===6)continue;[x,y]=ph===2?[MC-4,MC+7]:n.v}else if(n.r){const t=W.towns[n.r];x=t.x+n.o[0];y=t.y+n.o[1]}else[x,y]=ph===1?n.c:n.v;
      if(id==='pip'&&S.stage===11&&this.allSide()){x=W.glade.hill.x+1;y=W.glade.hill.y}if(id==='pip'&&hideP)continue;if(G.lead&&G.lead.npc===id)continue;
      o.push({id,x:tileC(x),y:tileC(y),hx:tileC(x),hy:tileC(y),dir:0,walk:0,t:rand(3)})}G.npcs=o;
    if(S.stage===5||S.stage===6){if(!G.ash){G.ash={x:G.p.x+16,y:G.p.y,dir:0,walk:0,a:0}}}else G.ash=null},
  npc:id=>G.npcs.find(n=>n.id===id)||{x:G.p.x,y:G.p.y,dir:0,walk:0},
  /* what to do next, shown in the corner and on the map */
  goal(){const st=S.stage,N=id=>this.npc(id),near=l=>l.sort((a,b)=>hyp(a.x-G.p.x,a.y-G.p.y)-hyp(b.x-G.p.x,b.y-G.p.y))[0];
    if(st===1){const l=G.qe.filter(q=>q.kind==='dummy'&&!q.v);return{t:'Hit the practice dummies with your staff ('+(4-l.length)+' of 4)',p:near(l)}}
    if(st===2)return{t:'Stand by the dummies and cast '+SPELL[S.el][0][0],p:this.dummies[0]};if(st===3)return{t:'Dodge three times ('+Math.min(3,G.dodges||0)+' of 3)'};
    if(st===4)return{t:'Open the pet page. Feed '+S.pet.name+' and play together'};
    if(st===5){const l=['j1','j2','j3'].filter(q=>S.q[q]?.d!==2),n=3-l.length;return{t:'Do three quests with Ash ('+n+' of 3)',p:near(l.map(q=>S.q[q]?Quest.goal(q):N(QUESTS[q].by)).filter(Boolean))}}
    if(st===6)return{t:'Meet at the old hill, west of the village',p:{x:tileC(W.glade.hill.x),y:tileC(W.glade.hill.y)}};
    if(st===7)return S.pg.includes(0)?{t:'Show the page to Master Maren',p:N('maren')}:{t:'A page blew into the camp. Read it',p:W.pages[0]};
    if(st===8){const n=Object.keys(S.b).length;return{t:'Beat the four wardens, in any order ('+n+' of 4)',p:near(REGK.filter(k=>!S.b[REG[k].boss]).map(k=>({x:tileC(W.arena[k].x),y:tileC(W.arena[k].y)})))}}
    if(st===9)return{t:'The wall is down. Find Ash in Hearthmere',p:W.sq};
    if(st===11)return this.allSide()?{t:'Pip is waiting for you on the old hill',p:N('pip')}:{t:'Help everyone. Side quests done: '+Quest.doneN()+' of '+SIDE.length,p:near(G.npcs.filter(n=>Quest.offer(n.id)||Quest.ready(n.id)))};
    return{t:S.fin?'The story is complete. Explore as long as you like!':''}},
  target(){if(S.track!=='main'&&S.q[S.track]&&S.q[S.track].d<2){const q=S.q[S.track],s=Quest.step(S.track),Q=QUESTS[S.track];return{n:Q.n,t:q.d?'Go back to '+NPC[Q.by].n.split(',')[0]:s.t+(s.n>1?' ('+Math.min(q.n,s.n)+' of '+s.n+')':''),p:Quest.goal(S.track)}}const g=this.goal();return{n:'Main story',...g}},
  tick(dt){const st=S.stage,p=G.p;
    if(st===1&&G.dum?.size>=4){S.stage=1.5;Cine.run(()=>this.lesson2())}
    else if(st===2&&G.spelled){G.spelled=false;S.stage=2.5;Cine.run(()=>this.lesson3())}
    else if(st===3){G.orbT=(G.orbT||0)-dt;if(G.orbT<=0){G.orbT=1.7;const m=this.npc('maren');shoot({x:m.x,y:m.y,r:6},Math.atan2(p.y-m.y,p.x-m.x),75,1,'#c8a8ff',6)}p.hp=Math.max(p.hp,40);if((G.dodges||0)>=3){S.stage=3.5;G.shots=[];Cine.run(()=>this.lesson4())}}
    else if(st===4&&G.fed&&G.played){S.stage=4.5;Cine.run(()=>this.lesson5())}
    else if(st===5&&['j1','j2','j3'].every(q=>S.q[q]?.d===2)){S.stage=6;UI.hudDirty=true;S.track='main';Cine.run(async()=>{G.ash.dir=0;await talk('ash',['We did it! All three!','Hey, meet me on our hill. The sunset is going to be amazing.'])})}
    else if(st===6&&hyp(p.x-tileC(W.glade.hill.x),p.y-tileC(W.glade.hill.y))<46)Cine.run(()=>this.sunset());
    else if(st===8&&!G.fight&&!G.wave){for(const k of REGK){const b=REG[k].boss,a=W.arena[k];if(!S.b[b]&&hyp(p.x-tileC(a.x),p.y-tileC(a.y))<9*TS&&p.hp>0){this.warden(k);break}}}
    else if(st===9&&!G.fight&&hyp(p.x-W.sq.x,p.y-W.sq.y)<6.5*TS&&p.hp>0)this.lastFight();
    if(G.ash&&st===5&&S.track!=='main'&&QUESTS[S.track]?.ashsay&&!Cine.on){G.ashT=(G.ashT??9)-dt;if(G.ashT<=0){G.ashT=rand(13,20);const l=QUESTS[S.track].ashsay;G.asi=((G.asi??-1)+1)%l.length;UI.bubble(G.ash,l[G.asi])}}},
  async begin(){await Cine.run(async()=>{Cine.song='home';this.place();const p=G.p,A=()=>this.npc('ash'),M=()=>this.npc('maren');p.x=tileC(MC-3);p.y=tileC(98);p.dir=1;const a=A();a.x=tileC(MC+1);a.y=tileC(98);a.dir=1;G.cam={x:tileC(MC),y:tileC(90)};G.camx=G.cam.x;G.camy=G.cam.y;G.fade=1;await Cine.fade(0,.9);
      Cine.move(p,tileC(MC-2),tileC(91));await Cine.move(a,tileC(MC+1),tileC(91));p.dir=1;a.dir=1;
      await talk('maren',['Welcome, {me}. Welcome, Ash. Today is Choosing Day.','Everyone in Hearthmere masters one element. Fire, water, earth or electricity. One for each of us, for life.','{me}, you go first. Which one calls to you?']);
      S.el=S.cur=await UI.pickElement();Snd.play(S.el);ring(p.x,p.y-10,60,ECOL[S.el],.5,4);burst(p.x,p.y-12,ECOL2[S.el],30,80);UI.hudDirty=true;await wait(.5);a.dir=3;p.dir=2;
      await talk('ash',['{El}! Then I am picking it too!'.replace('{El}',ELN[S.el]),'We learn it together, {me}. Deal?']);a.dir=1;p.dir=1;
      await talk('maren',['The same element for two best friends. I like that.','Here are your staffs. They are bound to you now, and you to them. That is why we are called the Staffbound.','And no wizard walks alone. Look who came to meet you!']);
      const k=await UI.pickPet(S.el);const nm=await UI.namePet(k);S.pet={k,name:nm,food:70,joy:60,bond:0};G.pet={x:p.x-18,y:p.y+4,cd:0,act:0};Snd.play('pet');burst(G.pet.x,G.pet.y-6,'#ffd0e8',16,50);
      await talk('maren',['{pet} likes you already. Now, let us see some magic!','Hit all four practice dummies.']);S.stage=1;G.dum=new Set();S.hp=p.hp=stat.hp();p.mp=stat.mp()});UI.help('cast')},
  async lesson2(){await talk('ash',['Mine wobbled. Did yours wobble?']);await talk('maren',['Lovely aim. Magic also comes in bigger pieces, called spells. Spells use mana, the blue bar.','Stand near the dummies and cast '+SPELL[S.el][0][0]+'.']);S.stage=2;G.dum=new Set();G.spelled=false;UI.help('spell')},
  async lesson3(){await wait(.7);await talk('maren',['Ha! They heard that one in the next valley.','Now the most important lesson of all: not getting hit. I will throw some light at you.','Dodge right through it, three times!']);S.stage=3;G.dodges=0;G.orbT=1;UI.help('dodge')},
  async lesson4(){await talk('maren',['Quick feet! While you dodge, nothing can touch you.','One more thing, and it matters just as much. {pet} needs you.']);await talk('juno',['A pet that is fed and happy fights beside you AND gives you a special perk.','Forget about it, and it will be too sad to help. Open your pet page. Feed {pet}, then play!']);S.stage=4;G.fed=G.played=false;UI.help('pet')},
  async lesson5(){await talk('juno',['Look at that tail go! You two will be fine.']);await talk('ash',['Come on, {me}! People need help all over the village. Let us do it together!']);S.stage=5;S.xp+=10;this.place();UI.hudDirty=true;UI.tip('Look for people with a ! over their heads.')},
  /* the last good evening */
  async sunset(){Cine.song='home_';const p=G.p,h={x:tileC(W.glade.hill.x),y:tileC(W.glade.hill.y)};G.cam={x:h.x,y:h.y};await Cine.fade(1);p.x=h.x-14;p.y=h.y+4;p.dir=2;const a=G.ash;if(a){a.x=h.x+14;a.y=h.y+4;a.dir=3;a.mov=false}if(G.pet){G.pet.x=h.x-30;G.pet.y=h.y+12}G.night=.5;await Cine.fade(0);
    await talk('ash',['Best day ever.','Hey, {me}. When we woke those spring stones, all four of them glowed at once.','Doesn\'t it bother you? That we only get ONE?']);await wait(.6);
    await talk('ash',['...Never mind. Forget I said it.','You are my best friend. You know that, right?']);await wait(.6);await Cine.fade(1,.8);
    Cine.song='dark';G.pic={k:'absorb',t:0};G.fadeTo=0;await talk('',['That night, while Hearthmere slept, Ash went back to the four stones.']);await wait(1.2);await talk('ash',['Water. It worked. Now earth...','Now fire, and lightning. I have them. I have ALL of them!'.replace('fire, and lightning',({fire:'water, and lightning',water:'fire, and lightning',earth:'water, and lightning',volt:'fire, and water'})[S.el])]);G.pic={k:'absorb',t:0,full:1};Snd.play('dark');await wait(2.4);await talk('ash',['Wait. It won\'t stop. {me}? {ME}!'.replace('{ME}',S.name.toUpperCase())]);
    Snd.play('dark');G.pic={k:'hollow',t:0};await wait(2.2);await talk('',['The magic of all four elements poured into one person. Nobody is built to hold that much.','The darkness took him. Then it took Hearthmere. By morning it had covered the land.']);await Cine.fade(1,.7);
    G.pic=null;G.night=0;S.stage=7;S.track='main';S.rest='c';S.sh={c:1};G.ash=null;p.x=tileC(MC-2);p.y=tileC(55);p.dir=2;p.hp=stat.hp();this.place();bring();G.cam={x:tileC(MC),y:tileC(53)};G.camx=G.cam.x;G.camy=G.cam.y;Cine.song='home_';const m=this.npc('maren');m.x=tileC(MC+1);m.y=tileC(55);m.dir=3;await Cine.fade(0,.8);
    await talk('maren',['{me}! You are awake. Thank goodness. Slowly, now.','We got everyone out and made a camp. We call it Willowrest. But Hearthmere is gone, behind a wall of black thorns.']);await talk('pip',['Something blew in with the wind. A piece of paper. It has writing on it!'])},
  async readPage(i){S.pg.push(i);S.pg.sort((a,b)=>a-b);Snd.play('page');Quest.build();UI.hudDirty=true;await UI.letter(i);gainXp(12*(1+.4*tier()));Save.auto()},
  async wardens(){await talk('maren',['Let me see that page.','...Oh, Ash. This is his handwriting. He was asking me for help and I did not hear it.','His darkness is held up by four wardens, one in each corner of the land. Earth, water, fire and lightning.','Beat all four and the wall around Hearthmere will fall. Go in any order you like.','But be careful. The warden of '+ELN[S.el].toLowerCase()+' will know your magic as well as you do. It will be the hardest one.']);await talk('maren',['Lands stay gray on your map until their warden is beaten. That is how you will know.','The glowing shrines will heal you, and you can travel between them.','You have one element, {me}. One is enough. I promise.']);S.stage=8;UI.hudDirty=true},
  warden(k){const a=W.arena[k],b=REG[k].boss,x=tileC(a.x),y=tileC(a.y),same=REG[k].el===S.el;Cine.run(async()=>{G.foes=[];G.shots=[];G.tel=[];G.cam={x,y:y-30};Cine.song='dark';const B={boss:true,k:b,x,y:y-34,st:0,z:0,fl:0,ph:0,safe:true,r:BOSS[b][4],hp:1,h:84,cy:26};G.foes=[B];G.shake=6;Snd.play('dark');await wait(1);B.st=2;Snd.play('boom');G.shake=9;ring(x,y-30,120,EC(REG[k].el),.7,5);await wait(.7);
      await talk('',[{gnarl:'The oldest tree in Mosswild pulls up its roots and opens its eyes.',tide:'Three heads rise out of one dark pool.',lion:'A lion with a furnace in its chest shakes out its burning mane.',spider:'Something with eight copper legs unfolds from the storm.'}[b]+(same?' It has YOUR element. It knows every trick you know.':'')]);G.foes=[]}).then(()=>{if(G.p.hp<=0)return;G.fight=new Fight(b,x,y,12*TS,B=>this.won(k,B))})},
  won(k,B){const b=REG[k].boss;Cine.run(async()=>{G.cam={x:B.x,y:B.y-20};Cine.song=null;for(let i=0;i<6;i++){burst(B.x+rand(-30,30),B.y-rand(0,60),i%2?'#ff4fc3':EC(REG[k].el),24,120,.7);Snd.play('boom');G.shake=6;await wait(.24)}ring(B.x,B.y-30,160,'#ffffff',.7,6);G.fight=null;G.foes=[];S.b[b]=1;const r=RELIC[b];Snd.play('quest');Cine.song=k;G.p.inv=2;
      await talk('',['The purple cracks fade. '+BOSS[b][0].split(',')[0]+' bows its head to you, and is free.','The color comes back to '+REG[k].n+' on your map, and its music with it.']);UI.toast('Found: '+r[0],r[1],'level');gainXp(150*(1+.5*(tier()-1)));coins(80+tier()*20);G.p.hp=stat.hp();G.p.mp=stat.mp();for(const s of['b'+k,k])S.sh[s]=1;
      if(tier()===4){await wait(.6);await Cine.fade(1);G.cam={x:tileC(MC),y:tileC(MC-26)};G.camx=G.cam.x;G.camy=G.cam.y;Cine.song='dark';await Cine.fade(0);await wait(.6);for(let i=0;i<5;i++){G.shake=8;Snd.play('boom');burst(tileC(MC)+rand(-90,90),tileC(MC-27)+rand(-20,30),'#ff4fc3',26,120,.8);await wait(.25)}S.stage=9;await wait(.8);await talk('',['Far away, the wall of thorns around Hearthmere cracks, and falls.']);await Cine.fade(1);const q=freeNear(B.x,B.y+50);G.p.x=q.x;G.p.y=q.y;bring();G.cam={x:q.x,y:q.y};G.camx=q.x;G.camy=q.y;await Cine.fade(0);
        if(S.staff<4){S.staff=4;UI.toast('Your staff has changed!','The four wardens made it a Warden Staff.','level')}await talk('maren',['{me}, can you hear me? I am speaking through the wind. I have never tried this before.','The way is open. Go and bring our Ash home.'])}S.track='main'})},
  lastFight(){const{x,y}=W.sq;Cine.run(async()=>{G.foes=[];G.shots=[];G.tel=[];G.cam={x,y};Cine.song='dark';const p=G.p,B={boss:true,k:'ash',x,y:y-40,st:0,z:0,fl:0,ph:0,safe:true,r:9,hp:1,h:36,cy:10};G.foes=[B];const g=freeNear(x,y+60);await Cine.move(p,g.x,g.y,70);p.dir=1;bring();await wait(.6);
      await talk('hollow',['{me}. You came. With your ONE little element.','I have all four. Do you know what that feels like?']);await talk('',['His mask cracks a little. For a moment you can see his eyes.']);await talk('hollow',['...it feels cold.','NO. Come then. Show me what one element can do!']);B.st=2;G.shake=9;Snd.play('dark');ring(x,y-40,150,'#ff4fc3',.7,6);await wait(.7);G.foes=[]}).then(()=>{if(G.p.hp<=0)return;G.fight=new Fight('ash',x,y+4,9.2*TS,B=>this.ending1(B))})},
  ending1(B){Cine.run(async()=>{const p=G.p;G.cam={x:B.x,y:B.y};Cine.song=null;for(let i=0;i<8;i++){burst(B.x+rand(-12,12),B.y-rand(0,24),ECOL[ELS[i%4]],26,130,.8);Snd.play('boom');G.shake=7;await wait(.2)}ring(B.x,B.y-10,200,'#fff',.8,7);await talk('hollow',['How? You only have one...']);
      await Cine.fade(1,.6);G.fight=null;G.foes=[];G.pic={k:'gold',t:0};G.fadeTo=0;Cine.song='gold';Snd.play('gold');await talk('',['The darkness lets go of Ash. The four elements come loose, with nobody left to hold them.','They circle you slowly. They do not push. They do not pull. They ask.']);S.gold=true;S.staff=5;S.stage=11;S.track='main';G.pic={k:'gold',t:0,on:1};Snd.play('gold');await wait(2.2);
      await talk('',['You did not take this power. You beat the thing that wanted it. So it cannot hurt you.','Fire, water, earth and lightning. You have mastered all four.']);await Cine.fade(1,.7);G.pic=null;Ground.m.clear();for(const c of W.camps)c.foes=[];S.sh.h=1;S.rest='h';p.x=tileC(MC-1);p.y=tileC(96);p.dir=2;p.hp=stat.hp();p.mp=stat.mp();this.place();bring();const a=this.npc('ash');a.x=tileC(MC+1);a.y=tileC(96);a.dir=3;G.cam={x:tileC(MC),y:tileC(94)};G.camx=G.cam.x;G.camy=G.cam.y;await Cine.fade(0,.8);
      await talk('ash',['...{me}? You are all... shiny.','I am so sorry. I wanted to be more than I was. I ended up being nobody at all.']);await talk('maren',['You are home, Ash. We will do the rest slowly.','And you, {me}. Four elements, and not one shadow on you. Look at your hands!']);await talk('maren',['The land is healing. But people still need help out there. Will you finish what you started?'])});
    later(.1,()=>{});},
  async sit(q){Cine.song='gold';G.night=.35;await wait(.8);await talk('ash',['It looks the same up here. I thought it would look different.','I kept thinking you would be angry with me for ever.']);await wait(.8);await talk('ash',['You are not even a little angry? ...You are the strangest wizard I know.']);G.night=0},
  /* the very last scene */
  finale(){Cine.run(async()=>{Cine.song='gold';const p=G.p,h={x:tileC(W.glade.hill.x),y:tileC(W.glade.hill.y)};await Cine.fade(1);p.x=h.x-16;p.y=h.y+4;p.dir=2;bring();const k=this.npc('pip');k.x=h.x+14;k.y=h.y+4;k.dir=3;G.cam={x:h.x,y:h.y};G.camx=h.x;G.camy=h.y;G.night=.22;await Cine.fade(0,.8);
      await talk('pip',['I have my staff. I have my snack. I am READY.']);await talk('',['So you teach him, the way Master Maren taught you.']);k.staff=true;
      await talk('pip',['Like this? And then I... whoa. WHOA!']);const e=S.el;for(let i=0;i<3;i++){burst(k.x-4,k.y-20,ECOL[e],16,60);ring(k.x,k.y-14,24,ECOL2[e],.4,2);Snd.play(e);await wait(.45)}await talk('pip',['I did it! I did MAGIC! It felt warm. Like the staff knew me!','Thank you, {me}. This is the best day of my whole life.']);await wait(.5);await Cine.fade(1,.8);
      G.night=0;Cine.song='home_';G.pic={k:'desk',t:0};await Cine.fade(0,.8);await talk('',['That night, Pip is too happy to sleep. He lights a candle, finds some paper, and starts to write.']);await wait(1);await UI.letter(0,'pip');Cine.song='dark';await wait(.4);await UI.letter(0,'both');
      /* you have seen how this story goes, and you do not let it happen twice */
      G.pic={k:'desk',t:0,two:1};await wait(.9);await talk('me',['Pip. Stop writing for a moment.']);await talk('pip',['{me}! I was only wondering about it. Is that bad?']);
      await talk('me',['Wondering is not bad. But I had a friend who wondered the same thing, and he kept it a secret.','It hurt him, Pip. I nearly lost him. I will not let that happen to you, or to anyone else.']);await wait(.5);
      await talk('me',['So put the pen down. Forget about all four. Practice your one element, the one you are mastering, and nothing else.','And if you ever start to wonder again, do not write it down in secret. Come and tell me.']);
      Cine.song='gold';await talk('pip',['One element. Only mine. I promise.','...Can we practice again tomorrow?']);await talk('me',['First thing in the morning.']);await wait(.5);await Cine.fade(1,1);G.pic={k:'candle',t:0};await Cine.fade(0,.6);await wait(2.4);await Cine.fade(1,.8);G.pic=null;S.fin=true;S.stage=12;S.track='main';this.place();const c=freeNear(tileC(MC),tileC(96));p.x=c.x;p.y=c.y;bring();G.cam={x:c.x,y:c.y};G.camx=c.x;G.camy=c.y;await Cine.fade(0,.6)}).then(()=>{Save.auto();UI.credits()})}};

/* ---------- talking and touching ---------- */
async function talkTo(n){const id=n.id,p=G.p;n.dir=Math.abs(p.x-n.x)>Math.abs(p.y-n.y)?(p.x>n.x?2:3):p.y>n.y?0:1;
  if(id==='maren'&&S.stage===7&&S.pg.includes(0))return Story.wardens();
  if(id==='pip'&&S.stage===11&&Story.allSide()){later(.05,()=>Story.finale());return}
  const r=Quest.ready(id);if(r)return Quest.turnIn(r);
  const L=QIDS.find(q=>QUESTS[q].by===id&&S.q[q]?.d===0&&Quest.step(q).k==='lead');if(L){await talk(id,[id==='ash'?'Lead the way. I will be right behind you.':'I am ready! Do not walk too fast.']);G.lead={id:L,npc:id,x:n.x,y:n.y,dir:0,walk:0};S.track=L;return}
  const o=Quest.offer(id);if(o){const Q=QUESTS[o];await talk(id,Q.ask);const c=Cine.fast?0:await UI.ask(Q.n,['I will do it','Maybe later'],Quest.step(o).t);if(c===0){Quest.start(o);if(Quest.step(o).k==='lead'){G.lead={id:o,npc:id,x:n.x,y:n.y,dir:0,walk:0}}}return}
  if(id==='rilla'){await say(id,LINES.rilla[Story.phase()][0]);UI.shop();return}
  const a=QIDS.find(q=>QUESTS[q].by===id&&S.q[q]?.d===0);if(a){await say(id,'Still working on it? '+Quest.step(a).t+'.');S.track=a;UI.hudDirty=true;return}
  const l=LINES[id]||[['Hello!']];const q=l[Math.min(l.length-1,Story.phase())];await talk(id,q.length?q:['...'])}
function findNear(){const p=G.p,c=[];const add=(x,y,r,l,go,k)=>{const d=hyp(x-p.x,y-p.y);if(d<r)c.push({x,y,d,l,go,k})};
  for(const n of G.npcs)add(n.x,n.y,30,'Talk to '+NPC[n.id].n.split(',')[0].replace('Master ',''),()=>Cine.run(()=>talkTo(n)),'npc');
  if(!G.fight){for(const k in W.shrines){const s=W.shrines[k];if(S.stage<7&&k!=='h')continue;add(s.x,s.y,32,S.sh[k]||S.stage<7?'Rest at the shrine':'Wake the shrine',()=>shrine(k),'shrine')}
    if(S.stage>=8)for(const h of W.chests)if(!S.ch.includes(h.i))add(h.x,h.y,28,'Open the chest',()=>{S.ch.push(h.i);Snd.play('quest');burst(h.x,h.y-10,'#ffe05a',24,70);const n=coins(30+h.i*2+tier()*12),k=['berry','potion','fish','treat','potion','fish'][h.i%6],m=k==='berry'?4:1;give(k,m);UI.toast('Treasure!',n+' coins and '+m+' '+ITEMS[k][0],'quest');gainXp(14*(1+.4*tier()));Save.auto()},'chest')}
  for(const q of G.qe){if(q.v)continue;if(q.kind==='use')add(q.x,q.y,30,q.nm,()=>Quest.use(q));if(q.kind==='page')add(q.x,q.y,30,'Read the page',()=>Cine.run(()=>Story.readPage(q.i)));if(q.kind==='order')add(q.x,q.y,26,'Touch the stone',()=>Quest.stone(q));if(q.kind==='wave'&&!G.wave)add(q.x,q.y,32,'Raise the flag',()=>Quest.waveGo(q));
    if(q.kind==='find')add(q.x,q.y,34,'Found you!',()=>{const s=Quest.step(q.id),l=s.say[S.q[q.id].n];Cine.run(async()=>{Snd.play('pet');await say('pip',l);Quest.bump(q.id,q.i)})})}
  return c.sort((a,b)=>a.d-b.d)[0]||null}
function shrine(k){const n=!S.sh[k]&&S.stage>=7;S.sh[k]=1;S.rest=S.stage<7?'h':k;G.p.hp=stat.hp();G.p.mp=stat.mp();G.rev=false;Snd.play('shrine');const s=W.shrines[k];ring(s.x,s.y-24,50,'#8affd8',.6,3);burst(s.x,s.y-28,'#c8fff0',24,60);Save.auto();UI.hudDirty=true;if(n)UI.toast(s.n,'Shrine woken. You can travel here from any shrine.','quest');else if(S.stage>=8)UI.map(true);else UI.tip('You feel rested. Game saved.')}
function travel(k){const s=W.shrines[k],q=freeNear(s.x,s.y+22);if(G.wave)Quest.waveFail();if(G.race)Quest.raceEnd(false);G.order=null;Snd.play('shrine');G.foes=[];G.shots=[];G.tel=[];for(const c of W.camps)c.foes=[];G.p.x=q.x;G.p.y=q.y;G.p.inv=1.5;S.rest=k;bring();G.camx=q.x;G.camy=q.y;ring(q.x,q.y-10,50,'#8affd8',.6,3);Save.auto()}
/* villagers potter about a little */
function updNpcs(dt){for(const n of G.npcs){if(Cine.on||n.id==='pip'&&S.stage===11&&Story.allSide())continue;n.t-=dt;if(n.t<=0){n.t=rand(2,5);n.go=Math.random()<.5?{x:n.hx+rand(-14,14),y:n.hy+rand(-10,10)}:null}if(n.go&&hyp(G.p.x-n.x,G.p.y-n.y)>34){const d=hyp(n.go.x-n.x,n.go.y-n.y);if(d<2){n.go=null;n.mov=false}else{const a=Math.atan2(n.go.y-n.y,n.go.x-n.x);walk(n,Math.cos(a)*20*dt,Math.sin(a)*20*dt,4);n.walk+=dt*5;n.mov=true;n.dir=Math.abs(Math.cos(a))>.7?(Math.cos(a)>0?2:3):Math.sin(a)>0?0:1}}else n.mov=false}}
/* looking after your pet */
const Care={cool:{},feed(k){if(!S.inv[k])return false;const F=FOOD[k];S.inv[k]--;S.pet.food=Math.min(100,S.pet.food+F[0]);S.pet.joy=Math.min(100,S.pet.joy+F[1]);S.pet.bond+=F[2];G.fed=true;Snd.play('pet');this.fx();return true},
  ready(k){return !(this.cool[k]>G.t)},play(k){if(!this.ready(k))return false;this.cool[k]=G.t+45;S.pet.joy=Math.min(100,S.pet.joy+(k==='play'?35:22));S.pet.bond+=k==='play'?4:3;if(k==='play')G.played=true;Snd.play('pet');this.fx();return true},
  fx(){if(G.pet)for(let i=0;i<5;i++)G.fx.push({k:'h',x:G.pet.x+rand(-10,10),y:G.pet.y-16-rand(8),t:0,l:1+i*.1});UI.hudDirty=true;Save.auto()}};
