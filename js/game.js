'use strict';
/* ---------- the saved game ---------- */
let S=null;
const fresh=()=>({v:1,name:'Robin',look:{sk:0,hs:0,hc:0,rb:0,hat:1},el:null,cur:null,pet:null,lv:1,xp:0,coins:20,inv:{berry:3,fish:0,treat:0,potion:2},stage:0,q:{},b:{},pg:[],ch:[],sh:{},rest:'h',staff:1,hats:[0,1,2,3],gold:false,fin:false,x:MC*TS,y:(MC+3)*TS,hp:100,diff:1,t:0,track:'main',told:{},kills:0});
const badTime=()=>!!S&&S.stage>=7&&S.stage<11;
const DIFFS=[['Relaxed','Monsters hit softly. Best for enjoying the story.',.55,.8],['Normal','A fair challenge.',1,1],['Heroic','Monsters hit hard. Dodge a lot!',1.35,1.15]];
const Save={slot:0,key:i=>'staffbound-'+i,mem:{},
  raw(i){try{return localStorage.getItem(this.key(i))}catch{return this.mem[i]||null}},
  fix(o){if(!o||typeof o!=='object'||o.v!==1)return null;const f=fresh();for(const k in f)if(o[k]===undefined||(f[k]!==null&&typeof o[k]!==typeof f[k]))o[k]=f[k];o.inv={...f.inv,...o.inv};o.look={...f.look,...o.look};if(o.stage>0&&(!ELS.includes(o.el)||!o.pet||!PETS[o.pet.k]))return null;if(!isFinite(o.x)||!isFinite(o.y)){o.x=f.x;o.y=f.y}return o},
  peek(i){try{return this.fix(JSON.parse(this.raw(i)))}catch{return null}},
  put(){if(!S||!G.on||G.guest)return;S.ts=Date.now();const s=JSON.stringify(S);this.mem[this.slot]=s;try{localStorage.setItem(this.key(this.slot),s)}catch{}if(typeof Cloud!=='undefined')Cloud.put(this.slot,s)},
  /* never save in the middle of a story scene or a boss fight: it would load into half a scene */
  auto(){if(G.on&&!G.guest&&!Cine.on&&!G.fight&&G.p.hp>0){S.x=Math.round(G.p.x);S.y=Math.round(G.p.y);S.hp=Math.ceil(G.p.hp);this.put()}},
  del(i){delete this.mem[i];try{localStorage.removeItem(this.key(i))}catch{}if(typeof Cloud!=='undefined')Cloud.del(i)},
  code(){return btoa(unescape(encodeURIComponent(JSON.stringify(S))))},
  from(t){try{return this.fix(JSON.parse(decodeURIComponent(escape(atob(t.trim())))))}catch{return null}}};

/* ---------- the running game ---------- */
const G={on:false,t:0,p:{x:0,y:0,hp:100,mp:60,dir:0,a:Math.PI/2,walk:0,cast:0,cd:0,inv:0,dg:0,dcd:0,cds:[0,0,0],mov:false},pet:null,ash:null,lead:null,foes:[],shots:[],tel:[],fx:[],nums:[],rings:[],npcs:[],qe:[],shake:0,fight:null,camx:0,camy:0,cam:null,nid:1,rev:false,near:null,wave:null,race:null,timers:[],still:0,saveT:0,hurtT:0,combat:0,healz:[]};
const later=(s,f)=>G.timers.push({t:G.t+s,f});
const stat={hp:()=>90+10*S.lv+(S.b.gnarl?20:0)+(perk('golem')?25:0)+(S.gold?30:0),mp:()=>60+4*S.lv+(S.gold?20:0),
  dmg:()=>(1+.11*(S.lv-1))*STAFFM[S.staff-1]*(S.b.lion?1.12:1)*(perk('dragon')?1.15:1),spd:()=>92*(perk('fox')?1.15:1),
  reg:()=>5*(S.b.tide?1.3:1)*(perk('deer')?1.4:1),crit:()=>.06+(perk('owl')?.12:0),take:()=>DIFFS[S.diff][2]*(perk('turtle')?.8:1)};
const hearts=()=>{const b=S.pet?.bond||0;return[10,30,60,100,150,210,280,360,450,550].filter(v=>b>=v).length};
const petOk=()=>S.pet&&S.pet.food>20&&S.pet.joy>20,perk=k=>!!S.pet&&S.pet.k===k&&petOk();
const petAge=()=>S.lv>=11?2:S.lv>=5?1:0;
const tier=()=>S.stage>=11?5:Object.keys(S.b).length;
const matk=()=>S.gold?ELS:[S.el];

function gainXp(n){if(!S.el||n<=0)return;if(S.lv>=MAXLV)return;S.xp+=Math.round(n);let up=false;while(S.lv<MAXLV&&S.xp>=xpFor(S.lv)){S.xp-=xpFor(S.lv);S.lv++;up=true;const i=SPLV.indexOf(S.lv),a=petAge();
    UI.toast('Mastery '+S.lv+'!','Your '+(S.gold?'magic':ELN[S.el].toLowerCase()+' magic')+' grows stronger.','level');
    if(i>0)UI.toast('New spell: '+SPELL[S.el][i][0],SPELL[S.el][i][1],'level');const t=PERKLV[S.el][S.lv];if(t)UI.toast('Stronger magic!',t,'level');
    if((S.lv===5||S.lv===11)&&S.pet){UI.toast(S.pet.name+' is growing up!','Your pet looks bigger and fights harder.','level');burst(G.pet.x,G.pet.y-8,'#fff4a0',24,70)}}
  if(S.lv>=MAXLV)S.xp=0;if(up){Snd.play('level');G.p.hp=stat.hp();G.p.mp=stat.mp();ring(G.p.x,G.p.y-10,60,ECOL[S.cur]);burst(G.p.x,G.p.y-12,ECOL2[S.cur],30,90)}UI.hudDirty=true}
function coins(n){n=Math.round(n*(perk('otter')?1.3:1));S.coins+=n;UI.hudDirty=true;return n}
const give=(k,n=1)=>{S.inv[k]=(S.inv[k]||0)+n;UI.hudDirty=true};

/* ---------- sparkles ---------- */
function burst(x,y,c,n=10,v=60,l=.5){if(n>4&&Net.host())Net.send('b',Math.round(x),Math.round(y),c,Math.round(n),Math.round(v),Math.round(l*100));for(let i=0;i<n;i++){const a=rand(TAU),s=rand(v*.3,v);if(G.fx.length<420)G.fx.push({k:'p',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,l:rand(l*.5,l),c,s:Math.random()<.3?2:1})}}
const ring=(x,y,r,c,l=.35,w=2)=>G.fx.push({k:'r',x,y,r,c,t:0,l,w}),glow=(x,y,r,c,l=.25)=>G.fx.push({k:'g',x,y,r,c,t:0,l}),bolt=(x,y,x2,y2,c='#fff6a0',l=.16)=>{const p=[x,y],n=Math.max(2,hyp(x2-x,y2-y)/12|0);for(let i=1;i<n;i++)p.push(lerp(x,x2,i/n)+rand(-5,5),lerp(y,y2,i/n)+rand(-5,5));p.push(x2,y2);G.fx.push({k:'b',p,c,t:0,l})};
const num=(x,y,s,c='#fff',big)=>{if(G.nums.length<50)G.nums.push({x:x+rand(-4,4),y,s:String(s),c,t:0,big})};
const spr=(x,y,k,v,l=.5,o={})=>G.fx.push({k:'s',x,y,sp:k,v,t:0,l,...o});

/* ---------- hurting monsters ---------- */
function hitFoe(f,d,el,kx=0,ky=0,src='p'){if(f.dead||f.hide||f.safe)return false;
  const m=matchup(el,f.el),cr=src!=='pet'&&Math.random()<stat.crit();d=d*m*(cr?1.8:1)*(f.tired?1.4:1)*rand(.92,1.08);f.hp-=d;f.fl=.1;f.agro=true;G.combat=5;
  if(!f.boss){f.kx=(f.kx||0)+kx;f.ky=(f.ky||0)+ky}
  num(f.x,f.y-(f.h||20),Math.max(1,Math.round(d)),cr?'#ffe05a':src==='pet'?'#a8f0c8':m>1.1?'#ffb0f0':m<.9?'#b8b8c8':'#fff',cr);Snd.play(cr?'crit':'hit');
  if(!f.boss&&f.hp<=0)killFoe(f);if(f.boss&&f.hp<=0){f.hp=0;f.onZero?.()}return true}
function killFoe(f){if(f.dead)return;f.dead=true;const F=FOE[f.k];burst(f.x,f.y-10,'#7a4a9a',14,80);burst(f.x,f.y-10,ECOL[f.el]||'#ff9ae8',8,60);Snd.play('die');S.kills++;
  if(!f.noxp){gainXp(F[7]*(1+.42*tier()));const c=Math.round(F[8]*rand(.7,1.4)*(1+.2*tier()));drop(f.x,f.y,'coin',c);if(Math.random()<.09)drop(f.x+6,f.y,Math.random()<.2?'potion':Math.random()<.75?'berry':'fish',1);if(perk('mole')&&Math.random()<.16)drop(f.x-6,f.y+4,...pick([['coin',9],['berry',1],['coin',14],['fish',1]]))}
  if(S.pet&&hyp(G.pet.x-f.x,G.pet.y-f.y)<220)S.pet.bond+=.35;
  if(f.k==='candle'&&!f.wild)tele(f.x,f.y,22,.7,8,'#ff7a2e');Quest.kill(f)}
const drop=(x,y,k,n)=>{const q=boxHit(x,y,3)?freeNear(x,y):{x,y};G.rings.push({k,n,x:q.x,y:q.y,t:0,vy:-60,z:0})};
const slow=(f,t,k=.5)=>{if(!f.boss){f.slow=Math.max(f.slow||0,t);f.slk=k}},stun=(f,t)=>{if(!f.boss)f.stun=Math.max(f.stun||0,t)},burn=(f,d)=>{f.burn=3;f.bd=d};
const near=(x,y,r)=>G.foes.filter(f=>!f.dead&&!f.hide&&hyp(f.x-x,f.y-(f.cy||6)-y)<r+f.r);
const nearest=(x,y,r,not)=>{let b=null,bd=r;for(const f of G.foes){if(f.dead||f.hide||f.safe||(not&&not.has(f)))continue;const d=hyp(f.x-x,f.y-(f.cy||6)-y)-f.r;if(d<bd){bd=d;b=f}}return b};

/* ---------- hurting you ---------- */
function hurt(d,fx,fy){const p=G.p;if(p.inv>0||p.dg>0||p.hp<=0||Cine.on||UI.block())return false;const sh=G.shots.find(s=>s.k==='guard');if(sh){sh.dead=true;p.inv=.5;burst(sh.x,sh.y,'#c8b088',12,70);Snd.play('earth');num(p.x,p.y-34,'Blocked!','#e8d8a8');return false}
  d=Math.max(1,Math.round(d*stat.take()));p.hp-=d;p.inv=.75;p.bl=.75;G.hurtT=.3;G.shake=Math.max(G.shake,4);G.combat=5;num(p.x,p.y-34,'-'+d,'#ff6a7a',true);Snd.play('hurt');if(fx!==undefined){const a=Math.atan2(p.y-fy,p.x-fx);p.kx=Math.cos(a)*120;p.ky=Math.sin(a)*120}
  UI.hudDirty=true;if(p.hp<=0){if(perk('phoenix')&&!G.rev){G.rev=true;p.hp=Math.round(stat.hp()*.5);p.inv=2.5;ring(p.x,p.y-10,90,'#ff9a3a',.6);burst(p.x,p.y-10,'#ffd84a',50,130);Snd.play('gold');UI.toast(S.pet.name+' brought you back!','Rest at a shrine and it can do it again.','')}else die()}return true}
function die(){const p=G.p;p.hp=0;G.shots=[];G.tel=[];Snd.play('dark');burst(p.x,p.y-10,ECOL[S.cur],40,90);if(G.fight)S.told['l_'+G.fight.k]=(S.told['l_'+G.fight.k]||0)+1;UI.fallen()}
function respawn(){const p=G.p;if(G.fight)G.fight.stop();if(G.wave)Quest.waveFail();if(G.race)Quest.raceEnd(false);G.foes=[];G.shots=[];G.tel=[];for(const c of W.camps)c.foes=[];const s=S.stage<7?W.shrines.h:W.shrines[S.sh[S.rest]?S.rest:'c']||W.shrines.c,q=freeNear(s.x,s.y+20);p.x=q.x;p.y=q.y;p.hp=stat.hp();p.mp=stat.mp();p.inv=2;p.kx=p.ky=0;G.rev=false;if(Co.on())Co.fresh();if(!S.inv.potion){give('potion');UI.toast('A gift: Red Potion','Somebody left it by the shrine for you.','','potion')}bring();G.camx=p.x;G.camy=p.y;Save.auto();UI.hudDirty=true}
function bring(){const p=G.p;if(G.pet)G.pet.ep=(G.pet.ep||0)+1;for(const e of[G.pet,G.ash,G.lead])if(e){e.x=p.x-14;e.y=p.y+4;if(boxHit(e.x,e.y,4)){e.x=p.x;e.y=p.y}e.path=null}}
/* foes attack with shots, and with marks on the ground that show where to run from */
function shoot(f,a,v,d,c='#ff9ae8',r=4,o={}){if(G.shots.length<260)G.shots.push({k:'orb',own:'f',x:f.x+Math.cos(a)*(f.r||8),y:f.y-(f.sy||10)+Math.sin(a)*(f.r||8),vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:3.2,r,d,c,...o})}
function tele(x,y,r,t,d,c='#ff5a8a',o={}){G.tel.push({x,y,r,t:0,T:t,d,c,...o})}

/* ---------- your magic ---------- */
function aimAngle(){const p=G.p;if(Inp.aim==='mouse'){const w=UI.toWorld(Inp.mouse.x,Inp.mouse.y);return Math.atan2(w.y-(p.y-10),w.x-p.x)}if(typeof Inp.aim==='number')return Inp.aim;
  let b=null,bs=1e9;for(const f of G.foes){if(f.dead||f.hide||f.safe)continue;const d=hyp(f.x-p.x,f.y-p.y)-f.r;if(d>175)continue;const s=d+Math.abs(angDiff(p.a,Math.atan2(f.y-p.y,f.x-p.x)))*22;if(s<bs){bs=s;b=f}}
  for(const q of G.qe)if((q.kind==='dummy'&&!q.v||q.kind==='el'&&!q.v)&&hyp(q.x-p.x,q.y-p.y)<150&&!b)return Math.atan2(q.y-8-(p.y-10),q.x-p.x);
  return b?Math.atan2(b.y-(b.cy||6)-(p.y-10),b.x-p.x):p.a}
const shot=(k,a,v,d,o={})=>{const p=G.p,x=o.x??p.x+Math.cos(a)*10,y=o.y??p.y-11+Math.sin(a)*8;delete o.x;delete o.y;const s={k,own:'p',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,a,l:1,r:5,d,el:S.cur,hit:new Set(),pierce:0,kb:40,...o};G.shots.push(s);return s};
function castBolt(){const p=G.p,e=S.cur,B=BOLT[e],a=aimAngle(),d=B[0]*stat.dmg();p.cd=B[1];p.cast=.18;p.a=a;faceA(a);Snd.play(e);const lv=S.lv,o={l:B[3]};
  if(e==='fire'){shot('fire',a,B[2],d,{...o,burn:1,boom:lv>=12});if(lv>=6)for(const s of[-.26,.26])shot('fire',a+s,B[2]*.95,d*.35,{...o,r:3,small:1,l:.6})}
  if(e==='water'){const n=lv>=12?[-.1,.1]:[0];for(const s of n)shot('water',a+s,B[2],d*(n.length>1?.68:1),{...o,pierce:lv>=6?4:1,slow:1,r:6})}
  if(e==='earth')shot('earth',a,B[2],d,{...o,kb:150,shatter:lv>=6,stun:lv>=12,r:6});
  if(e==='volt')shot('volt',a,B[2],d,{...o,chain:lv>=12?4:lv>=6?2:1,kb:20})}
const spellCost=i=>Math.round(SPELL[S.cur][i][2]*(perk('jelly')?.75:1));
function castSpell(i){const p=G.p,e=S.cur;if(!e||p.hp<=0)return;if(S.lv<SPLV[i]){UI.tip('You learn '+SPELL[e][i][0]+' at mastery '+SPLV[i]+'.');Snd.play('no');return}if(p.cds[i]>0)return;const c=spellCost(i);if(p.mp<c){UI.tip('Not enough mana. It fills back up by itself.');Snd.play('no');return}
  p.mp-=c;p.cds[i]=SPELL[e][i][3]*(S.b.spider?.85:1);p.cast=.35;UI.hudDirty=true;const D=stat.dmg(),a=aimAngle(),X=p.x,Y=p.y-8;p.a=a;faceA(a);Quest.spell(i);
  const area=(x,y,r,d,fn)=>{for(const f of near(x,y,r)){const q=Math.atan2(f.y-y,f.x-x);hitFoe(f,d,e,Math.cos(q)*130,Math.sin(q)*130);fn&&fn(f)}hitThings(x,y,r,e)};
  const tgt=()=>{if(Inp.aim==='mouse')return UI.toWorld(Inp.mouse.x,Inp.mouse.y);const f=nearest(X,Y,190);return f?{x:f.x,y:f.y}:{x:X+Math.cos(a)*90,y:Y+Math.sin(a)*90}};
  if(i===0){const R=e==='earth'?62:e==='volt'?58:56,d={fire:19,water:15,earth:19,volt:17}[e]*D;ring(X,Y,R,ECOL[e],.35,4);ring(X,Y,R*.7,ECOL2[e],.3,2);G.shake=Math.max(G.shake,3);Snd.play(e);Snd.play('boom');
    for(let j=0;j<18;j++){const q=j/18*TAU;G.fx.push({k:'p',x:X,y:Y,vx:Math.cos(q)*R*2.6,vy:Math.sin(q)*R*2.6,t:0,l:.36,c:j%2?ECOL[e]:ECOL2[e],s:3})}
    area(X,Y,R,d,f=>{if(e==='fire')burn(f,d*.1);if(e==='water')slow(f,3);if(e==='earth')stun(f,1.1);if(e==='volt'){stun(f,.4);bolt(X,Y,f.x,f.y-8)}});for(const s of G.shots)if(s.own==='f'&&hyp(s.x-X,s.y-Y)<R)s.dead=true;return}
  if(i===1){
    if(e==='fire'){for(let j=-3;j<=3;j++)shot('fire',a+j*.15,175,15*D,{l:.75,r:7,pierce:9,burn:1,big:1});Snd.play('boom')}
    if(e==='water'){G.healz.push({x:X,y:p.y,r:64,t:5,n:0});Snd.play('heal')}
    if(e==='earth'){G.shots=G.shots.filter(s=>s.k!=='guard');for(let j=0;j<4;j++)G.shots.push({k:'guard',own:'p',j,x:X,y:Y,l:12,r:8,d:10*D,el:e,hit:new Map(),pierce:99});Snd.play('earth')}
    if(e==='volt'){const o={x:p.x,y:p.y},m=Inp.mx||Inp.my?Math.atan2(Inp.my,Inp.mx):a;for(let j=0;j<16;j++){if(walk(p,Math.cos(m)*6,Math.sin(m)*6))break;keepIn(p);for(const f of near(p.x,p.y-6,15))if(!f.zt||f.zt<G.t){f.zt=G.t+.3;hitFoe(f,24*D,e);stun(f,.5)}}bolt(o.x,o.y-10,p.x,p.y-10,'#ffe86a',.3);bolt(o.x,o.y-12,p.x,p.y-8,'#fff',.24);p.inv=Math.max(p.inv,.4);Snd.play('volt');Snd.play('dodge')}return}
  const T=tgt();
  if(e==='fire'){spr(T.x,T.y,'meteor',0,.75);G.tel.push({x:T.x,y:T.y,r:54,t:0,T:.75,own:'p',c:'#ffb03a',fn:()=>{G.shake=9;Snd.play('boom');burst(T.x,T.y-4,'#ff7a2e',46,170,.7);burst(T.x,T.y-4,'#ffe07a',26,120,.6);ring(T.x,T.y,60,'#ffb03a',.4,5);area(T.x,T.y,54,64*D,f=>burn(f,5*D))}})}
  if(e==='water')G.healz.push({x:T.x,y:T.y,r:70,t:3.4,n:0,whirl:1,d:7.4*D}),Snd.play('water');
  if(e==='earth')for(let j=0;j<8;j++){const x=X+Math.cos(a)*(24+j*21),y=Y+8+Math.sin(a)*(24+j*21);later(j*.06,()=>{spr(x,y,'spike',j%2,.7);G.shake=Math.max(G.shake,3);Snd.play('earth');for(const f of near(x,y-4,19))if(!(f.sk>G.t)){f.sk=G.t+.8;hitFoe(f,52*D,e,Math.cos(a)*120,Math.sin(a)*120);stun(f,1.2)}hitThings(x,y,20,e)})}
  if(e==='volt')for(let j=0;j<11;j++)later(j*.13,()=>{const l=near(p.x,p.y,160),f=l.length?l[j%l.length]:null,x=f?f.x:p.x+rand(-80,80),y=f?f.y:p.y+rand(-60,60);bolt(x+rand(-20,20),y-130,x,y-6,'#fff6a0',.2);glow(x,y,26,'#ffe86a');Snd.play('volt');if(f)hitFoe(f,14.5*D,e);hitThings(x,y,20,e)})}
/* magic also touches practice dummies and altars */
function hitThings(x,y,r,el){for(const q of G.qe)if(!q.v&&(q.kind==='dummy'||q.kind==='el')&&hyp(q.x-x,q.y-8-y)<r+10)Quest.magic(q,el)}
const faceA=a=>{G.p.dir=Math.abs(Math.cos(a))>.75?(Math.cos(a)>0?2:3):Math.sin(a)>0?0:1};

/* round walls: the dark barrier, boss arenas, and the edge of the first day */
function bounds(){const o=[];if(G.fight)o.push({x:G.fight.x,y:G.fight.y,r:G.fight.r,in:1});if(S.stage<7)o.push({x:MC*TS,y:MC*TS,r:START_R,in:1,msg:'Master Maren said not to go too far today.'});if(S.stage>=7&&S.stage<9)o.push({x:MC*TS,y:MC*TS,r:BAR_R+12,in:0,msg:'A wall of dark thorns. Beat the four wardens to break it.'});return o}
function keepIn(e){for(const b of G.bnd){const d=hyp(e.x-b.x,e.y-b.y);if(b.in?d>b.r:d<b.r){const a=d?Math.atan2(e.y-b.y,e.x-b.x):-Math.PI/2;const nx=b.x+Math.cos(a)*b.r,ny=b.y+Math.sin(a)*b.r;if(!boxHit(nx,ny,4)){e.x=nx;e.y=ny}else{const q=freeNear(b.x+Math.cos(a)*(b.r+(b.in?-14:14)),b.y+Math.sin(a)*(b.r+(b.in?-14:14)));e.x=q.x;e.y=q.y}if(e===G.p&&b.msg)UI.tip(b.msg)}}}

function updPlayer(dt){const p=G.p;p.bl-=dt;p.inv-=dt;p.cd-=dt;p.cast-=dt;p.dcd-=dt;for(let i=0;i<3;i++)if(p.cds[i]>0)p.cds[i]-=dt;
  if(p.hp<=0)return;p.mp=Math.min(stat.mp(),p.mp+stat.reg()*dt*(G.combat>0?1:3));if(perk('axolotl'))p.hp=Math.min(stat.hp(),p.hp+.9*dt);if(G.combat<=0)p.hp=Math.min(stat.hp(),p.hp+2.2*dt);
  if(p.kx||p.ky){walk(p,p.kx*dt,p.ky*dt);p.kx*=Math.exp(-9*dt);p.ky*=Math.exp(-9*dt);if(hyp(p.kx,p.ky)<6)p.kx=p.ky=0}
  if(Inp.hit('dodge')&&p.dcd<=0&&p.dg<=0){p.dg=.24;p.dcd=perk('ferret')?.45:.8;const m=Inp.mx||Inp.my?Math.atan2(Inp.my,Inp.mx):p.a;p.da=m;Snd.play('dodge');Quest.dodge()}
  if(p.dg>0){p.dg-=dt;walk(p,Math.cos(p.da)*270*dt,Math.sin(p.da)*270*dt);if(Math.random()<.8)G.fx.push({k:'p',x:p.x+rand(-4,4),y:p.y-rand(4,18),vx:0,vy:-8,t:0,l:.3,c:S.cur?ECOL[S.cur]:'#fff',s:2});p.mov=true}
  else{const m=hyp(Inp.mx,Inp.my);p.mov=m>.05;if(p.mov){const v=stat.spd()*(p.cast>0?.72:1)*(G.pull?.8:1);walk(p,Inp.mx*v*dt,Inp.my*v*dt);p.walk+=dt*8*m;if(p.cast<=0){p.a=Math.atan2(Inp.my,Inp.mx);p.dir=Math.abs(Inp.mx)>Math.abs(Inp.my)*1.05?(Inp.mx>0?2:3):Inp.my>0?0:1}}}
  keepIn(p);if(boxHit(p.x,p.y,4)){const q=freeNear(p.x,p.y);p.x=q.x;p.y=q.y}
  if(S.el&&S.staff){if(Inp.fire&&p.cd<=0&&p.dg<=0)castBolt();for(let i=0;i<3;i++)if(Inp.hit('s'+(i+1)))castSpell(i);if(Inp.hit('el')&&S.gold)swapEl()}
  if(Inp.hit('potion'))drink();if(Inp.hit('use')&&G.near)G.near.go()}
function swapEl(e){S.cur=e||ELS[(ELS.indexOf(S.cur)+1)%4];G.p.cds=[0,0,0].map((v,i)=>Math.max(1,G.p.cds[i]*.5));Snd.play(S.cur);ring(G.p.x,G.p.y-10,34,ECOL[S.cur]);UI.hudDirty=true}
function drink(){const p=G.p;if(!S.inv.potion){UI.tip('You are out of potions. Rilla sells them.');Snd.play('no');return}if(p.hp>=stat.hp()-1){UI.tip('Your health is already full.');return}S.inv.potion--;p.hp=Math.min(stat.hp(),p.hp+stat.hp()*.5);Snd.play('heal');burst(p.x,p.y-12,'#ff8a9a',20,50);UI.hudDirty=true}

/* ---------- shots, marks, sparkles ---------- */
function updShots(dt){const p=G.p;
  for(const s of G.shots){s.l-=dt;if(s.l<=0)s.dead=true;if(s.dead)continue;
    if(s.k==='guard'){const a=G.t*3.2+s.j*Math.PI/2;s.x=p.x+Math.cos(a)*26;s.y=p.y-8+Math.sin(a)*20;for(const f of near(s.x,s.y,8))if((s.hit.get(f)||0)<G.t){s.hit.set(f,G.t+.6);hitFoe(f,s.d,s.el,Math.cos(a)*90,Math.sin(a)*90)}for(const o of G.shots)if(o.own==='f'&&!o.dead&&hyp(o.x-s.x,o.y-s.y)<11)o.dead=true;continue}
    if(s.home){let t=s.own==='f'?p:s.tg;if(s.own!=='f'&&(!t||t.dead||t.hide))t=s.tg=nearest(s.x,s.y,170,s.hit);if(t){const a=Math.atan2(t.y-8-s.y,t.x-s.x),v=hyp(s.vx,s.vy);let c=Math.atan2(s.vy,s.vx);c+=clamp(angDiff(c,a),-s.home*dt,s.home*dt);s.vx=Math.cos(c)*v;s.vy=Math.sin(c)*v}}
    s.x+=s.vx*dt;s.y+=s.vy*dt;s.a=Math.atan2(s.vy,s.vx);
    if(!s.thru&&solidAt(s.x,s.y+7)&&W.T[ti(clamp(s.x/TS|0,0,MW-1),clamp((s.y+7)/TS|0,0,MW-1))]!==LIQ){if(s.bounce>0){s.bounce--;s.vx*=-1;s.vy*=-1}else{s.dead=true;burst(s.x,s.y,s.c||ECOL[s.el],5,40);if(s.own!=='f')endShot(s,null);continue}}
    if(s.own==='f'&&petAwake()&&hyp(s.x-G.pet.x,s.y-(G.pet.y-8))<s.r+7&&!(G.pet.inv>0)){hurtPet(s.d);s.dead=true;burst(s.x,s.y,s.c,6,50);continue}
    if(s.own==='f'){if(hyp(s.x-p.x,s.y-(p.y-10))<s.r+6){if(hurt(s.d,s.x-s.vx*.1,s.y-s.vy*.1)||p.dg<=0){s.dead=true;burst(s.x,s.y,s.c,6,50);if(s.slow&&p.dg<=0)G.pull=1.2}}}
    else{hitThings(s.x,s.y,s.r-4,s.el);for(const f of near(s.x,s.y,s.r))if(!s.hit.has(f)){s.hit.add(f);const a=s.a;if(!hitFoe(f,s.d,s.el,Math.cos(a)*s.kb,Math.sin(a)*s.kb,s.own))continue;if(s.burn)burn(f,s.d*.12);if(s.slow)slow(f,1.8,.6);if(s.stun)stun(f,.45);if(s.bub)stun(f,1.8);
        if(s.chain){let c=f,seen=new Set([f]);for(let i=0;i<s.chain;i++){const n=nearest(c.x,c.y,80,seen);if(!n)break;seen.add(n);bolt(c.x,c.y-8,n.x,n.y-8);hitFoe(n,s.d*.5,s.el,0,0,s.own);c=n}}
        if(s.hop>0){s.hop--;const n=nearest(s.x,s.y,120,s.hit);if(n){const q=Math.atan2(n.y-8-s.y,n.x-s.x),v=hyp(s.vx,s.vy);s.vx=Math.cos(q)*v;s.vy=Math.sin(q)*v;s.l=.8;break}}
        if(s.pierce-->0)continue;s.dead=true;endShot(s,f);break}}}
  G.shots=G.shots.filter(s=>!s.dead)}
function endShot(s,f){burst(s.x,s.y,ECOL[s.el],7,60);if(s.boom){ring(s.x,s.y,26,'#ffb03a');for(const o of near(s.x,s.y,24))if(o!==f)hitFoe(o,s.d*.5,s.el)}if(s.shatter&&!s.small)for(let i=0;i<4;i++)shot('earth',s.a+(i-1.5)*.7,150,s.d*.3,{x:s.x,y:s.y,l:.3,r:3,small:1,hit:new Set(f?[f]:[])})}
const inTel=(t,x,y)=>{const dx=x-t.x,dy=y-t.y;if(t.len){const c=Math.cos(t.a),s=Math.sin(t.a),u=dx*c+dy*s;return u>-4&&u<t.len&&Math.abs(-dx*s+dy*c)<t.w/2+4}const d=hyp(dx,dy*1.25);return d<t.r+3};
function updTel(dt){const p=G.p;for(const t of G.tel){t.t+=dt;if(t.t<t.T)continue;t.dead=true;if(t.fn)t.fn();if(t.own==='p')continue;
    let h;if(t.len){const c=Math.cos(t.a),s=Math.sin(t.a),dx=p.x-t.x,dy=p.y-t.y,u=dx*c+dy*s,v=Math.abs(-dx*s+dy*c);h=u>-4&&u<t.len&&v<t.w/2+4;for(let i=0;i<t.len/14;i++)burst(t.x+c*i*14,t.y+s*i*14,t.c,2,40,.35);G.fx.push({k:'l',x:t.x,y:t.y,a:t.a,len:t.len,w:t.w,c:t.c,t:0,l:.18})}
    else{const d=hyp(p.x-t.x,(p.y-t.y)*1.25);h=d<t.r+3&&(!t.r0||d>t.r0);if(t.sp)spr(t.x,t.y,t.sp,0,.6);burst(t.x,t.y,t.c,t.r*.5|0,t.r*2.6,.4);ring(t.x,t.y,t.r,t.c,.22,2)}
    if(petAwake()&&inTel(t,G.pet.x,G.pet.y))hurtPet(t.d);if(!t.hush)Snd.play('boom');if(h)hurt(t.d,t.x,t.y)}G.tel=G.tel.filter(t=>!t.dead)}
function updFx(dt){for(const f of G.fx){f.t+=dt;if(f.k==='p'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=.94;f.vy*=.94}}G.fx=G.fx.filter(f=>f.t<f.l);for(const n of G.nums){n.t+=dt;n.y-=dt*(26-n.t*20)}G.nums=G.nums.filter(n=>n.t<.8);if(G.guest)return;
  const w=G.p;for(const c of G.rings){c.t+=dt;const p=petAwake()&&hyp(c.x-G.pet.x,c.y-G.pet.y)<hyp(c.x-w.x,c.y-w.y)?G.pet:w,d=hyp(c.x-p.x,c.y-p.y);if(c.t>.3&&d<60&&w.hp>0){const v=Math.min(260,60+c.t*200);c.x+=(p.x-c.x)/d*v*dt||0;c.y+=(p.y-c.y)/d*v*dt||0}if(c.t>.3&&d<12&&w.hp>0){c.dead=true;if(c.k==='coin'){coins(c.n);Snd.play('coin')}else{give(c.k,c.n);Snd.play('pick');UI.toast('Found '+ITEMS[c.k][0],'','',c.k)}}if(c.t>60)c.dead=true}G.rings=G.rings.filter(c=>!c.dead);
  const p=G.p;for(const z of G.healz){z.t-=dt;z.n-=dt;if(z.n<=0){z.n=.5;if(z.whirl){for(const f of near(z.x,z.y,z.r)){if(!f.boss){const a=Math.atan2(z.y-f.y,z.x-f.x);f.kx=(f.kx||0)+Math.cos(a+.9)*120;f.ky=(f.ky||0)+Math.sin(a+.9)*120}hitFoe(f,z.d,'water')}hitThings(z.x,z.y,z.r,'water');Snd.play('water')}
        else{if(hyp(p.x-z.x,p.y-z.y)<z.r&&p.hp>0){const h=stat.hp()*.032;p.hp=Math.min(stat.hp(),p.hp+h);num(p.x,p.y-34,'+'+Math.round(h),'#8affb0')}for(const f of near(z.x,z.y,z.r)){slow(f,1.2);hitFoe(f,4*stat.dmg(),'water')}hitThings(z.x,z.y,z.r,'water')}}}G.healz=G.healz.filter(z=>z.t>0)}

/* ---------- your pet ---------- */
function updPet(dt){const e=G.pet,p=G.p,P=S.pet;if(!e||!P)return;if(!Cine.on){P.food=Math.max(0,P.food-dt*.13);P.joy=Math.max(0,P.joy-dt*.1);if(!petOk()&&!G.sad){G.sad=true;UI.toast(P.name+(P.food<=20?' is hungry':' feels lonely'),'No perk, and weak attacks, until you take care of it.','bad');UI.hudDirty=true}else if(petOk()&&G.sad){G.sad=false;UI.hudDirty=true}}
  e.cd-=dt;e.act-=dt;const fly=P.k==='owl'||P.k==='phoenix'||P.k==='jelly',ok=petOk(),pw=(6+1.7*S.lv)*(1+hearts()*.05)*(ok?1:.45)*(1+petAge()*.12)*(S.gold?1.25:1),el=PETS[P.k].el;
  if(e.mv){const m=e.mv;m.t-=dt;if(fly||m.fly){e.x+=m.vx*dt;e.y+=m.vy*dt}else walk(e,m.vx*dt,m.vy*dt,3);if(m.hit)for(const f of near(e.x,e.y-4,m.r||10))if(!m.s.has(f)){m.s.add(f);hitFoe(f,m.d,el,m.vx*.3,m.vy*.3,'pet');if(m.b)burn(f,m.d*.12)}if(m.tr&&Math.random()<.8)G.fx.push({k:'p',x:e.x,y:e.y-6,vx:0,vy:-6,t:0,l:.35,c:m.tr,s:3});if(m.t<=0){e.mv=null;if(m.end)m.end()}return}
  if(Co.on()&&!Cine.on&&!UI.block()){ctrlPet(e,dt);return}
  const t=!Cine.on&&!UI.block()?nearest(p.x,p.y,170):null;
  if(t&&e.cd<=0&&hyp(t.x-e.x,t.y-e.y)<{owl:180,deer:170,otter:150,jelly:52,golem:56,dragon:62,turtle:60,axolotl:130,mole:140}[P.k]||t&&e.cd<=0&&['fox','ferret','phoenix'].includes(P.k)&&hyp(t.x-e.x,t.y-e.y)<120){petAttack(e,t,pw,el,ok);return}
  let gx,gy,v=stat.spd()*1.06;if(t&&hyp(t.x-p.x,t.y-p.y)<165){const d=hyp(t.x-e.x,t.y-e.y),w={owl:110,deer:100,otter:90,axolotl:90}[P.k]||34;if(d>w+8){gx=t.x;gy=t.y}else if(d<w-30){gx=e.x*2-t.x;gy=e.y*2-t.y}else return void(e.mov=false)}
  else{const d=hyp(p.x-e.x,p.y-e.y);if(d<26){e.mov=false;return}gx=p.x;gy=p.y;if(d>70)v*=1.35}
  follow(e,gx,gy,v,dt,fly)}
function petAttack(e,t,d,el,ok){const P=S.pet,a=Math.atan2(t.y-e.y,t.x-e.x),dist=hyp(t.x-e.x,t.y-e.y),cd=(b)=>{e.cd=b*(ok?1:1.8)};e.act=.35;e.fx=Math.cos(a)<0;
  switch(P.k){
    case'fox':cd(2);e.mv={vx:Math.cos(a)*250,vy:Math.sin(a)*250,t:(dist+30)/250,hit:1,d:d*1.3,s:new Set(),b:1,tr:'#ff8a3a'};Snd.play('fire');break;
    case'dragon':cd(2.4);Snd.play('fire');for(let i=0;i<14;i++)G.fx.push({k:'p',x:e.x,y:e.y-10,vx:Math.cos(a+rand(-.5,.5))*rand(90,210),vy:Math.sin(a+rand(-.5,.5))*rand(90,210),t:0,l:.4,c:pick(['#ff7a2e','#ffc04a']),s:3});for(const f of near(e.x,e.y,74))if(Math.abs(angDiff(a,Math.atan2(f.y-e.y,f.x-e.x)))<.7){hitFoe(f,d*1.25,el,0,0,'pet');burn(f,d*.12)}break;
    case'phoenix':cd(2.8);e.mv={vx:Math.cos(a)*230,vy:Math.sin(a)*230,t:dist/230,tr:'#ffc04a',end:()=>{ring(e.x,e.y,34,'#ff9a3a');burst(e.x,e.y,'#ffb03a',18,110);Snd.play('boom');for(const f of near(e.x,e.y,32))hitFoe(f,d*1.5,el,0,0,'pet')}};break;
    case'otter':cd(2.2);Snd.play('water');G.shots.push({k:'shell',own:'pet',x:e.x,y:e.y-8,vx:Math.cos(a)*190,vy:Math.sin(a)*190,a,l:1.1,r:5,d:d*.95,el,hit:new Set(),pierce:3,hop:3,kb:30});break;
    case'turtle':cd(2.6);Snd.play('dodge');for(let i=0;i<3;i++)later(i*.22,()=>{ring(e.x,e.y-4,40,'#58b0e8',.25,3);for(const f of near(e.x,e.y,42))hitFoe(f,d*.6,el,(f.x-e.x)*3,(f.y-e.y)*3,'pet')});e.act=.7;break;
    case'axolotl':cd(2.7);Snd.play('water');for(const s of[-.2,.2])G.shots.push({k:'bub',own:'pet',x:e.x,y:e.y-8,vx:Math.cos(a+s)*110,vy:Math.sin(a+s)*110,a,l:1.5,r:7,d:d*.7,el,hit:new Set(),pierce:0,kb:0,bub:1});break;
    case'mole':cd(2.8);burst(e.x,e.y,'#8a6a4a',12,50);e.under=.5;later(.5,()=>{e.under=0;if(!t.dead){const q=freeNear(t.x,t.y+4);e.x=q.x;e.y=q.y}burst(e.x,e.y,'#8a6a4a',22,110);Snd.play('earth');ring(e.x,e.y,30,'#c8a878');for(const f of near(e.x,e.y,28)){hitFoe(f,d*1.55,el,0,0,'pet');stun(f,.7)}});break;
    case'golem':cd(3);later(.2,()=>{G.shake=Math.max(G.shake,2);ring(e.x,e.y,58,'#c8d8a0',.35,4);Snd.play('boom');for(const f of near(e.x,e.y,56)){hitFoe(f,d*1.35,el,(f.x-e.x)*3,(f.y-e.y)*3,'pet');stun(f,.5)}});break;
    case'deer':cd(1.9);Snd.play('dodge');for(let i=0;i<3;i++)G.shots.push({k:'leaf',own:'pet',x:e.x,y:e.y-12,vx:Math.cos(a+(i-1)*.7)*150,vy:Math.sin(a+(i-1)*.7)*150,a,l:1.6,r:4,d:d*.45,el,hit:new Set(),pierce:0,kb:10,home:6,tg:t});break;
    case'ferret':{cd(2.4);const seen=new Set();const go=(n,c)=>{if(!c||n<=0)return;seen.add(c);const q=Math.atan2(c.y-e.y,c.x-e.x),D=hyp(c.x-e.x,c.y-e.y)+6;e.fx=Math.cos(q)<0;e.mv={vx:Math.cos(q)*360,vy:Math.sin(q)*360,t:D/360,hit:1,d:d*.8,s:new Set(),tr:'#ffe05a',fly:1,end:()=>{Snd.play('volt');go(n-1,nearest(e.x,e.y,100,seen))}}};go(4,t);break}
    case'owl':cd(1.7);Snd.play('volt');for(let i=0;i<2;i++)later(i*.14,()=>G.shots.push({k:'feather',own:'pet',x:e.x,y:e.y-16,vx:Math.cos(a+(i-.5)*.1)*270,vy:Math.sin(a+(i-.5)*.1)*270,a,l:.85,r:4,d:d*.62,el,hit:new Set(),pierce:1,kb:20}));break;
    case'jelly':cd(1.5);ring(e.x,e.y-8,54,'#ffe86a',.25,2);Snd.play('volt');for(const f of near(e.x,e.y,54).slice(0,5)){bolt(e.x,e.y-12,f.x,f.y-8);hitFoe(f,d*.62,el,0,0,'pet')}break}}
/* walking after somebody, finding a way round if stuck */
function follow(e,gx,gy,v,dt,fly){const d=hyp(gx-e.x,gy-e.y);if(d>330&&(e!==G.lead)){const q=freeNear(G.p.x-16,G.p.y);e.x=q.x;e.y=q.y;e.path=null;return}
  if(fly){const a=Math.atan2(gy-e.y,gx-e.x);e.x+=Math.cos(a)*v*dt;e.y+=Math.sin(a)*v*dt;e.mov=true;if(Math.abs(Math.cos(a))>.2)e.fx=Math.cos(a)<0;e.walk=(e.walk||0)+dt*8;e.a=a;return}
  let tx=gx,ty=gy;if(e.path){if(!e.path.length||(e.pt-=dt)<0)e.path=null;else{tx=e.path[0].x;ty=e.path[0].y;if(hyp(tx-e.x,ty-e.y)<7)e.path.shift()}}
  const a=Math.atan2(ty-e.y,tx-e.x),ox=e.x,oy=e.y;walk(e,Math.cos(a)*v*dt,Math.sin(a)*v*dt,e.path?2:3);e.mov=true;e.walk=(e.walk||0)+dt*8;e.a=a;if(Math.abs(Math.cos(a))>.2)e.fx=Math.cos(a)<0;
  if(hyp(e.x-ox,e.y-oy)<v*dt*.35){e.stk=(e.stk||0)+dt;if(e.stk>.25){e.stk=0;const r=route(e.x,e.y,gx,gy,null,5000);if(r){e.path=r;e.pt=3}else{const q=freeNear(G.p.x-14,G.p.y);e.x=q.x;e.y=q.y}}}else e.stk=0}
/* Ash fights next to you on the first day. The friend you lead walks along too */
function updAsh(dt){const e=G.ash,p=G.p;if(!e)return;e.cd=(e.cd||0)-dt;e.cast=(e.cast||0)-dt;const t=nearest(e.x,e.y,150);if(t&&e.cd<=0){e.cd=.75;e.cast=.2;const a=Math.atan2(t.y-14-e.y,t.x-e.x);e.a=a;G.shots.push({k:S.el,own:'pet',x:e.x,y:e.y-10,vx:Math.cos(a)*190,vy:Math.sin(a)*190,a,l:1,r:5,d:7,el:S.el,hit:new Set(),pierce:0,kb:40});Snd.play(S.el)}
  const d=hyp(p.x-e.x,p.y-e.y);if(d>42)follow(e,p.x,p.y,stat.spd()*(d>90?1.3:1),dt);else e.mov=false}
function updLead(dt){const e=G.lead;if(!e)return;const d=hyp(G.p.x-e.x,G.p.y-e.y);if(d>24&&d<400)follow(e,G.p.x,G.p.y,stat.spd()*(d>60?1.2:.92),dt);else e.mov=false;if(d>=400){e.x=G.p.x-14;e.y=G.p.y;if(boxHit(e.x,e.y,3)){e.x=G.p.x;e.y=G.p.y}}}

/* ---------- monster camps wake up when you come near ---------- */
function updCamps(){if(!badTime()&&S.stage<11)return;if(G.fight)return;const p=G.p;for(const[i,c]of W.camps.entries()){if(S.stage>=11&&i%2)continue;const d=hyp(c.x-p.x,c.y-p.y);if(c.foes.length){c.foes=c.foes.filter(f=>!f.dead);if(!c.foes.length)c.dead=G.t;else if(d>620){for(const f of c.foes)f.gone=true;c.foes=[]}}
    else if(d<360&&d>170&&G.t-c.dead>110)c.foes=c.l.map((k,j)=>{const q=freeNear(c.x+Math.cos(j*2.1)*20,c.y+Math.sin(j*2.1)*16);return spawn(k,q.x,q.y)})}
  G.foes=G.foes.filter(f=>!f.gone)}

/* ---------- one step of the game ---------- */
function tick(dt){Net.tick(dt);if(G.guest)return Net.guestTick(dt);G.t+=dt;for(const t of G.timers)if(t.t<=G.t&&!t.done){t.done=true;t.f()}G.timers=G.timers.filter(t=>!t.done);if(!G.on)return;
  const stop=UI.block();G.bnd=bounds();Cine.tick(dt);
  if(!stop){if(!Cine.on){S.t+=dt;G.combat-=dt;if(G.pull>0)G.pull-=dt;updPlayer(dt);G.near=G.p.hp>0?findNear():null;updCamps();updFoes(dt);if(G.fight)G.fight.tick(dt);updAsh(dt);updLead(dt);Quest.tick(dt);Story.tick(dt)}
    else{G.near=null;G.p.mov=!!G.p.scr}
    updPet(dt);updShots(dt);updTel(dt);updNpcs(dt)}
  updFx(dt);G.shake=Math.max(0,G.shake-dt*14);G.hurtT-=dt;
  if(!stop&&!Cine.on){if(Inp.hit('map'))UI.map();else if(Inp.hit('menu'))UI.menu();else if(Inp.hit('pet')||Inp.hit('petcare'))UI.menu('pet')}
  Inp.press.clear();
  G.saveT+=dt;if(G.saveT>12){G.saveT=0;Save.auto()}
  let c=G.cam||Co.cam()||G.p;if(!G.cam&&!Co.cam()&&G.fight&&!G.fight.over){const b=G.fight.b,q=G.p,mx=View.w*.24,my=View.h*.27;c={x:q.x+clamp((b.x-q.x)*.5,-mx,mx),y:q.y+clamp((b.y-b.h*.45-q.y)*.5,-my,my)}}const k=1-Math.exp(-dt*(G.cam?3.2:9));G.camx+=(c.x-G.camx)*k;G.camy+=(c.y-10-G.camy)*k;Snd.want=song()}
function song(){if(Cine.song!==undefined)return Cine.song;if(G.fight)return G.fight.k==='ash'?'ash':'boss';const b=badTime(),p=G.p;if(S.stage<7)return'home';const r=regAt(p.x,p.y);if(hyp(p.x-MC*TS,p.y-50*TS)<12*TS)return'home_';if(r==='h')return b?'dark':S.fin?'gold':'home';return b&&!S.b[REG[r].boss]?r+'_':r}
