'use strict';
/* ---------- co-op: one player is the wizard, the other is the pet ----------
   Same screen: the pet player uses their own controller, or the arrow keys.
   Online: the wizard's device runs the whole game. It sends what is happening about 13 times a second, and the pet player's device draws it.
   The pet player moves their own pet at once, so it never feels slow, and tells the wizard's device where it is. */
const Co={mode:'',src:'',pad:-1,claim:0,c:{mx:0,my:0,fire:false,aim:null,power:0,dash:0},
  on(){return(this.mode==='local'||(this.mode==='host'&&!!Net.peer))&&!!S&&!!S.pet&&!!G.pet},
  start(src,pad=-1){Net.close();this.mode='local';this.src=src;this.pad=pad;this.claim=0;this.fresh();UI.toast('Co-op is on!',S.pet?S.pet.name+' has a player now.':'Player two becomes the pet as soon as you choose one.','quest');Snd.play('quest')},
  fresh(){this.c={mx:0,my:0,fire:false,aim:null,power:0,dash:0};const e=G.pet;if(e){e.hp=petMax();e.ko=0;e.pw=0;e.ds=0;e.inv=0;e.mv=null}},
  stop(q){const was=this.mode;this.mode='';this.src='';this.pad=-1;this.claim=0;if(G.pet){G.pet.ko=0;G.pet.mv=null}if(was&&!q&&S)UI.toast('Co-op is off',S.pet?S.pet.name+' looks after itself again.':'','')},
  /* the pet player's own controller */
  padIn(r){const c=this.c;c.mx=r.x;c.my=r.y;c.fire=r.now.fire||!!(r.rx||r.ry);c.aim=r.rx||r.ry?Math.atan2(r.ry,r.rx):null;if(r.edge.s1||r.edge.use)c.power=1;if(r.edge.dodge)c.dash=1},
  keysIn(){const k=v=>Inp.keys.has(v),c=this.c;let x=(k('ArrowRight')?1:0)-(k('ArrowLeft')?1:0),y=(k('ArrowDown')?1:0)-(k('ArrowUp')?1:0);const m=hyp(x,y);if(m>1){x/=m;y/=m}c.mx=x;c.my=y;c.fire=k('Comma')||k('ShiftRight');c.aim=null},
  /* on one screen, both of you have to stay on it */
  cam(){const p=G.p,e=G.pet;return this.mode==='local'&&this.on()&&!Cine.on?{x:(p.x+e.x)/2,y:(p.y+e.y)/2}:null}};
const petMax=()=>60+7*S.lv+(S.gold?25:0),petAwake=()=>Co.on()&&!(G.pet.ko>0)&&!(G.pet.under>0);
function hurtPet(d,fx,fy){const e=G.pet;if(!Co.on()||e.ko>0||e.inv>0||e.under>0||Cine.on||UI.block())return false;d=Math.max(1,Math.round(d*DIFFS[S.diff][2]*.7));e.hp-=d;e.inv=.9;num(e.x,e.y-30,'-'+d,'#ff9ab0',true);Snd.play('hurt');G.shake=Math.max(G.shake,2);
  if(e.hp<=0){e.hp=0;e.ko=11;e.mv=null;Snd.play('die');burst(e.x,e.y-8,'#ffd0e0',18,60);UI.toast(S.pet.name+' is knocked out!','The wizard can stand close to wake it up faster.','bad')}return true}
/* moving the pet by hand. The same code runs for one screen and for the pet player's own device */
function movePet(e,c,dt){const p=G.p,fly=['owl','phoenix','jelly'].includes(S.pet.k);e.ds=(e.ds||0)-dt;if(c.dash){c.dash=0;if(e.ds<=0&&!(e.dt>0)){e.dt=.2;e.ds=1;e.da=c.mx||c.my?Math.atan2(c.my,c.mx):e.fx?Math.PI:0;e.inv=Math.max(e.inv||0,.3);e.dn=(e.dn||0)+1;Snd.play('dodge')}}
  const sp=S.pet.k==='fox'?1.06:1;let vx=c.mx*106*sp,vy=c.my*106*sp;if(e.dt>0){e.dt-=dt;vx=Math.cos(e.da)*300;vy=Math.sin(e.da)*300;if(Math.random()<.7)G.fx.push({k:'p',x:e.x,y:e.y-6,vx:0,vy:-6,t:0,l:.3,c:ECOL[PETS[S.pet.k].el],s:2})}
  e.mov=hyp(vx,vy)>5;if(e.mov){walk(e,vx*dt,vy*dt,4,fly);e.walk=(e.walk||0)+dt*8;e.a=Math.atan2(vy,vx);if(Math.abs(vx)>4)e.fx=vx<0}
  if(G.bnd)keepIn(e);const dx=e.x-p.x,dy=e.y-p.y,LX=Co.mode==='local'?View.w*.78:270,LY=Co.mode==='local'?View.h*.62:230,ox=clamp(dx,-LX,LX),oy=clamp(dy,-LY,LY);
  if(ox!==dx||oy!==dy){const x=p.x+ox,y=p.y+oy;if(Math.abs(dx)>LX+50||Math.abs(dy)>LY+50||(!fly&&boxHit(x,y,4))){const q=freeNear(p.x-12,p.y+4);e.x=q.x;e.y=q.y;burst(q.x,q.y-6,'#fff4b0',10,50);return'jump'}e.x=x;e.y=y}
  if(!fly&&boxHit(e.x,e.y,3)){const q=freeNear(e.x,e.y);e.x=q.x;e.y=q.y}}
/* the pet's turn, when a player is steering it. Runs on the wizard's device */
function ctrlPet(e,dt){const c=Co.c,p=G.p,P=S.pet,el=PETS[P.k].el,ok=petOk();e.inv=(e.inv||0)-dt;e.pw=(e.pw||0)-dt;if(!(e.hp>=0))e.hp=petMax();
  if(e.ko>0){const n=hyp(p.x-e.x,p.y-e.y)<30&&p.hp>0;e.ko-=dt*(n?4:1);if(n&&Math.random()<.2)G.fx.push({k:'h',x:e.x+rand(-8,8),y:e.y-14,t:0,l:.8});e.mov=false;c.power=c.dash=0;if(e.ko<=0){e.ko=0;e.hp=petMax()*.7;e.inv=2;e.ep=(e.ep||0)+1;Snd.play('pet');ring(e.x,e.y-6,30,'#8affb0');UI.toast(P.name+' is back up!','','quest')}return}
  if(G.combat<=0)e.hp=Math.min(petMax(),e.hp+4*dt);
  if(Co.mode==='local'){if(movePet(e,c,dt)==='jump')e.ep=(e.ep||0)+1}
  else{const n=c.dn||0;if(n!==e.rdn){if(e.rdn!==undefined)e.inv=Math.max(e.inv,.3);e.rdn=n}if(c.ep===(e.ep||0)&&isFinite(c.x)){const k=Math.min(1,dt*20),ox=e.x;e.x+=(c.x-e.x)*k;e.y+=(c.y-e.y)*k;e.mov=!!c.mov;if(Math.abs(e.x-ox)>.15)e.fx=e.x<ox;if(e.mov)e.walk=(e.walk||0)+dt*8}
    if(Math.abs(e.x-p.x)>330||Math.abs(e.y-p.y)>290){const q=freeNear(p.x-12,p.y+4);e.x=q.x;e.y=q.y;e.ep=(e.ep||0)+1}}
  const pow=(6+1.7*S.lv)*(1+hearts()*.05)*(ok?1:.45)*(1+petAge()*.12)*(S.gold?1.25:1);
  let t=null,bs=1e9;for(const f of G.foes){if(f.dead||f.hide||f.safe)continue;const d=hyp(f.x-e.x,f.y-e.y)-f.r;if(d>190)continue;const a=Math.atan2(f.y-e.y,f.x-e.x),s=d+(typeof c.aim==='number'?Math.abs(angDiff(c.aim,a))*150:0);if(s<bs){bs=s;t=f}}
  if(c.fire&&e.cd<=0){const a=typeof c.aim==='number'?c.aim:e.a??(e.fx?Math.PI:0),D={owl:150,deer:120,otter:110,axolotl:90}[P.k]||60;const far=t&&hyp(t.x-e.x,t.y-e.y)>{owl:190,deer:180,otter:160,axolotl:140,mole:150}[P.k];petAttack(e,t&&!far?t:{x:e.x+Math.cos(a)*D,y:e.y+Math.sin(a)*D,r:4,gone:1},pow,el,ok);e.cd*=.5}
  if(c.power){c.power=0;if(e.pw<=0){e.pw=10;e.act=.5;const R=76;G.shake=Math.max(G.shake,5);ring(e.x,e.y-6,R,ECOL[el],.45,5);ring(e.x,e.y-6,R*.6,'#fff',.35,3);burst(e.x,e.y-8,ECOL[el],34,170,.6);burst(e.x,e.y-8,ECOL2[el],20,120,.6);Snd.play('boom');Snd.play(el);for(const f of near(e.x,e.y-4,R)){const a=Math.atan2(f.y-e.y,f.x-e.x);hitFoe(f,pow*2.4,el,Math.cos(a)*170,Math.sin(a)*170,'pet');stun(f,.9)}for(const s of G.shots)if(s.own==='f'&&hyp(s.x-e.x,s.y-e.y)<R)s.dead=true;
      if(p.hp>0&&hyp(p.x-e.x,p.y-e.y)<110){const h=Math.round(stat.hp()*(ok?.12:.05));p.hp=Math.min(stat.hp(),p.hp+h);p.mp=Math.min(stat.mp(),p.mp+20);num(p.x,p.y-34,'+'+h,'#8affb0')}}}}

/* ---------- online ---------- */
const FK=Object.keys(FOE).concat(Object.keys(BOSS)),SK=['orb','fire','water','earth','volt','guard','shell','bub','leaf','feather'],r1=v=>Math.round(v*10)/10,okC=c=>typeof c==='string'&&/^(#\w{3,8}|rgba?\([\d., ]+\))$/.test(c)?c:'#ffffff',N0=v=>{v=+v;return isFinite(v)?v:0};
const Net={role:'',code:'',tr:null,peer:null,seq:1,ev:[],acc:0,room:null,tried:false,last:0,S:null,sh:'',si:0,parts:{},got:'',sid:1,live:new Map(),sy:null,lt:null,
  host(){return this.role==='host'&&!!this.peer},
  async claudeRoom(){if(this.room||this.tried)return this.room;try{this.room=window.claude?.use?await Promise.race([claude.use('room'),new Promise(r=>setTimeout(()=>r(null),8000))]):null}catch{}this.tried=!window.claude?.use||!!this.room;return this.room},
  async open(code,role){this.close();const h=(id,o)=>this.recv(id,o),bye=id=>this.gone(id);let tr;if(location.hash==='#local')tr=TrLocal(code,h,bye);else if(await this.claudeRoom())tr=await TrClaude(this.room,code,h,bye);else tr=await TrPeer(code,role==='host',h,bye);
    this.tr=tr;this.role=role;this.code=code;this.peer=null;this.ev=[];this.seq=1;this.lseq=-1;this.live=new Map();this.parts={};this.got='';this.S=null;this.t0=performance.now()},
  close(){if(!this.role)return;try{this.tr.close()}catch{}this.role='';this.tr=null;this.peer=null},
  gone(id){if(this.role==='host'&&this.peer?.id===id){this.peer=null;Co.fresh();UI.toast('The pet player left','They can join again with the same code.','');UI.coopRefresh()}else if(this.role==='guest'&&this.peer?.id===id)this.lost('The wizard left the game.')},
  lost(m){if(this.role!=='guest')return;this.close();toTitle();setTimeout(()=>UI.tip(m),50)},
  send(...e){if(!this.host())return;const q=[this.seq++,...e];q.at=performance.now();this.ev.push(q);if(this.ev.length>90)this.ev.shift()},
  recv(id,o){if(!o||typeof o!=='object')return;const now=performance.now();
    if(this.role==='host'){if(o.k!=='pet')return;if(!this.peer){this.peer={id,n:clean(o.n||'Friend')||'Friend',t:now};Co.mode='host';Co.src='net';Co.fresh();this.pc=undefined;if(G.pet)G.pet.rdn=undefined;this.live=new Map();this.sh='';UI.toast(this.peer.n+' joined as the pet!','','quest');Snd.play('quest');UI.coopRefresh()}if(this.peer.id!==id)return;this.peer.t=now;const c=Co.c;c.x=N0(o.x);c.y=N0(o.y);c.ep=N0(o.ep);c.mov=!!o.mv;c.fire=!!o.f;c.aim=typeof o.a==='number'&&isFinite(o.a)?o.a:null;c.dn=N0(o.dn);if(this.pc===undefined)this.pc=N0(o.pc);if(N0(o.pc)>this.pc){this.pc=N0(o.pc);c.power=1}return}
    if(this.role!=='guest'||o.k!=='wiz')return;if(this.peer&&this.peer.id!==id)return;if(!this.peer)this.peer={id,t:now};this.peer.t=now;if(o.g&&o.g!==this.tr.id){this.lost('That game already has a pet player.');return}if(o.g)this.apply(o)},
  tick(dt){if(!this.role)return;const now=performance.now();this.acc+=dt;if(this.role==='host'){if(this.peer&&now-this.peer.t>12000)this.gone(this.peer.id);if(this.acc>=.075){this.acc=0;this.tr.send(this.pack(now))}}
    else{if(this.peer&&now-this.peer.t>12000){this.lost('The connection to the wizard was lost.');return}if(!this.peer&&now-this.t0>16000){this.lost('Nobody answered. Check the code, and that the wizard is still playing.');return}if(this.acc>=.06){this.acc=0;const e=G.pet||{},c=Co.c;this.tr.send({k:'pet',n:UI.set.nick||'Friend',x:r1(e.x||0),y:r1(e.y||0),ep:e.ep||0,mv:e.mov?1:0,f:c.fire?1:0,a:c.aim===null?null:r1(c.aim),dn:e.dn||0,pc:this.gpc||0})}}},
  /* what the wizard's device says */
  pack(now){if(!this.peer||!S)return{k:'wiz',g:''};const p=G.p,e=G.pet,R=Math.round;this.ev=this.ev.filter(v=>now-v.at<850);
    for(const f of G.fx)if(f.k!=='p'&&!f._n){f._n=1;if(f.k==='b')this.send('fb',f.p.map(R),f.c,r1(f.l));else if(f.k==='s')this.send('fs',R(f.x),R(f.y),f.sp,f.v,r1(f.l));else if(f.k==='h')this.send('fh',R(f.x),R(f.y));else if(f.k!=='l')this.send('f',f.k,R(f.x),R(f.y),R(f.r||0),f.c,Math.round(f.l*100),f.w||0)}
    for(const n of G.nums)if(!n._n){n._n=1;this.send('n',R(n.x),R(n.y),n.s,n.c,n.big?1:0)}
    const seen=new Set();for(const s of G.shots){if(!s.sid){s.sid=this.sid++;this.send('s',s.sid,SK.indexOf(s.k),s.own==='f'?1:0,R(s.x),R(s.y),R(s.vx),R(s.vy),r1(s.l),r1(s.r),s.c||'',ELS.indexOf(s.el),(s.small?1:0)|(s.big?2:0)|(s.bubble?4:0)|(s.home?8:0)|(s.thru?16:0),s.j||0)}seen.add(s.sid);this.live.set(s.sid,1)}
    const dead=[];for(const id of this.live.keys())if(!seen.has(id)){dead.push(id);this.live.delete(id)}if(dead.length)this.send('x',dead.slice(0,60));
    for(const t of G.tel)if(!t._n){t._n=1;this.send('t',R(t.x),R(t.y),R(t.r||0),Math.round((t.T-t.t)*100),t.c,t.own==='p'?1:0,t.sp||'',t.len||0,t.w||0,Math.round((t.a||0)*100))}
    const own=!!(Cine.on||UI.block()||(e&&(e.mv||e.under>0||e.ko>0)));if(e&&this.own&&!own)e.ep=(e.ep||0)+1;this.own=own;
    const inn=(q,m=430)=>hyp(q.x-p.x,q.y-p.y)<m,act=(q,x)=>q?[R(q.x),R(q.y),q.dir|0,q.mov?1:0,x]:0;
    const o={k:'wiz',g:this.peer.id,p:[r1(p.x),r1(p.y),p.dir,p.mov?1:0,p.cast>0?1:0,R(p.hp),stat.hp(),p.bl>0?1:0,R(p.mp)],e:e?[r1(e.x),r1(e.y),e.fx?1:0,e.mov?1:0,e.act>0||e.mv?1:0,R(e.hp||0),petMax(),r1(Math.max(0,e.ko||0)),e.under>0?1:0,e.ep||0,own?1:0,R(Math.max(0,e.pw||0)*10),R(Math.max(0,e.cd||0)*10)]:0,
      f:G.foes.filter(f=>!f.dead&&(f.boss||inn(f))).slice(0,24).map(f=>[f.id||0,FK.indexOf(f.k),R(f.x),R(f.y),Math.ceil(f.hp),f.mhp||1,f.st,(f.hide?1:0)|(f.fx?2:0)|(f.boss?4:0)|(f.stun>0?8:0)|(f.slow>0?16:0)|(f.tired>0?32:0)|(f.mv&&!f.boss?64:0)|(f.safe?128:0),R(f.z||0),f.boss?ELS.indexOf(f.el):0]),
      n:G.npcs.filter(n=>inn(n,360)).slice(0,9).map(n=>[n.id,R(n.x),R(n.y),n.dir,n.mov?1:0,n.staff?1:0]),as:act(G.ash,G.ash?.cast>0?1:0),ld:act(G.lead,G.lead?.npc),
      r:G.rings.slice(0,12).map(c=>[c.k,R(c.x),R(c.y)]),z:G.healz.map(z=>[R(z.x),R(z.y),z.r,z.whirl?1:0]),
      G:[Cine.on?1:0,r1(G.fade||0),G.night||0,G.pic?[G.pic.k,G.pic.full?1:0,G.pic.on?1:0,G.pic.two?1:0]:0,G.cam?[R(G.cam.x),R(G.cam.y)]:0,G.order?[G.order.id,G.order.lit]:0,G.race?G.race.i:0,UI.pan&&!this.lt?1:0,r1(G.shake)],
      w:G.fight&&!G.fight.over?[G.fight.k,R(G.fight.x),R(G.fight.y),R(G.fight.r)]:0,o:[UI.ln||'',(UI.lt||'').slice(0,90),UI.tgt?.p?R(UI.tgt.p.x):0,UI.tgt?.p?R(UI.tgt.p.y):0],mu:Snd.want||'',sy:this.sy,lt:this.lt,v:this.ev};
    /* the saved game goes over in slices, whenever it has changed */
    if(!this.S||(this.si>=this.S.length*2&&now-this.last>1500)){const{told,ts,...q}=S,j=JSON.stringify(q);if(j!==this.sj){this.sj=j;this.sh=String((Math.random()*1e6)|0);this.S=j.match(/[\s\S]{1,900}/g);this.si=0}this.last=now}
    if(this.si<this.S.length*2||(this.acc2=(this.acc2||0)+1)%9===0){const i=this.si++%this.S.length;o.s=[this.sh,i,this.S.length,this.S[i]]}
    let n=JSON.stringify(o).length;if(this.tr.cap){if(n>3700&&o.s&&o.v.length){delete o.s;this.si--;n=JSON.stringify(o).length}while(n>3800&&o.v.length>3){o.v=o.v.slice(Math.ceil(o.v.length/4));n=JSON.stringify(o).length}while(n>3900&&o.f.length>6){o.f=o.f.slice(0,-3);n=JSON.stringify(o).length}}return o},
  /* what the pet player's device does with it */
  apply(o){
    if(Array.isArray(o.s)){const[h,i,n,t]=o.s;if(h!==this.got){const P=this.parts.h===h?this.parts:this.parts={h,a:[]};if(i>=0&&n<60&&typeof t==='string')P.a[i]=t;if(P.a.filter(v=>v!==undefined).length===n){let s=null;try{s=Save.fix({told:{},...JSON.parse(P.a.join(''))})}catch{}this.got=h;if(s)this.gotSave(s)}}}
    if(!G.guest||!S)return;this.o=o;const A=v=>Array.isArray(v)?v:[],p=G.p,q=A(o.p),g=A(o.G);[p.tx,p.ty]=[N0(q[0]),N0(q[1])];if(hyp(p.tx-p.x,p.ty-p.y)>120){p.x=p.tx;p.y=p.ty}p.dir=q[2]&3;p.mov=!!q[3];p.cast=q[4]?.1:0;p.hp=N0(q[5]);p.mhp=N0(q[6])||1;p.bl=q[7]?.2:0;p.mp=N0(q[8]);
    const e=A(o.e);if(e.length&&S.pet){if(!G.pet)G.pet={x:N0(e[0]),y:N0(e[1]),cd:0,act:0,ep:-1};const m=G.pet;m.hx=N0(e[0]);m.hy=N0(e[1]);m.own=!!e[10];if(m.ep!==e[9]&&!m.own){m.ep=e[9];m.x=m.hx;m.y=m.hy}if(m.own){m.fx=!!e[2];m.mov=!!e[3]}m.act=e[4]?.1:0;m.hp=N0(e[5]);m.mhp=N0(e[6])||1;m.ko=N0(e[7]);m.under=e[8]?1:0;m.pw=N0(e[11])/10;m.cd=N0(e[12])/10}
    const old=new Map(G.foes.map(f=>[f.id+f.k,f]));G.foes=[];for(const a of A(o.f).slice(0,30)){if(!Array.isArray(a))continue;const k=FK[a[1]];if(!k)continue;const b=!!(a[7]&4),F=old.get(a[0]+k)||{id:a[0],k,x:N0(a[2]),y:N0(a[3]),r:b?BOSS[k][4]:FOE[k][5],h:b?(k==='ash'?36:84):FH[k],cy:b?(k==='ash'?10:26):8,boss:b,fl:0,ph:0,hp:1e9};F.tx=N0(a[2]);F.ty=N0(a[3]);if(hyp(F.tx-F.x,F.ty-F.y)>90){F.x=F.tx;F.y=F.ty}if(N0(a[4])<F.hp-.5&&F.hp<1e8)F.fl=.1;F.hp=N0(a[4]);F.mhp=N0(a[5])||1;F.st=a[6]|0;const w=a[7]|0;F.hide=!!(w&1);F.fx=!!(w&2);F.stun=w&8?1:0;F.slow=w&16?1:0;F.tired=w&32?1:0;F.mv=!!(w&64);F.safe=!!(w&128);F.z=N0(a[8]);F.el=b?ELS[a[9]]||'':FOE[k][6];G.foes.push(F)}
    const w=A(o.w);if(w.length&&BOSS[w[0]]){const b=G.foes.find(f=>f.boss);if(b){if(!G.fight||G.fight.k!==w[0])UI.boss(b,BOSS[w[0]][0]);UI.boss_=b;G.fight={k:w[0],x:N0(w[1]),y:N0(w[2]),r:N0(w[3]),b,over:false}}}else if(G.fight){G.fight=null;UI.boss(null)}
    for(const a of A(o.n)){const n=G.npcs.find(n=>n.id===a[0]);if(n){n.x=N0(a[1]);n.y=N0(a[2]);n.dir=a[3]&3;n.mov=!!a[4];n.staff=!!a[5]}}
    const wk=(v,old,x)=>v?{...(old||{walk:0}),x:N0(v[0]),y:N0(v[1]),dir:v[2]&3,mov:!!v[3],scr:true,...x}:null;G.ash=wk(o.as,G.ash,{cast:o.as&&o.as[4]?1:0});G.lead=o.ld&&NPC[o.ld[4]]?wk(o.ld,G.lead,{npc:o.ld[4]}):null;
    G.rings=A(o.r).filter(c=>c[0]==='coin'||ITEMS[c[0]]).map(c=>({k:c[0],x:N0(c[1]),y:N0(c[2]),t:2}));G.healz=A(o.z).map(z=>({x:N0(z[0]),y:N0(z[1]),r:N0(z[2]),whirl:z[3]}));
    const cine=!!g[0];if(cine!==Cine.on){Cine.on=cine;document.body.classList.toggle('cine',cine);UI.hudDirty=true}G.fade=clamp(N0(g[1]),0,1);G.night=clamp(N0(g[2]),0,1);const P=A(g[3]);if(P.length&&['absorb','hollow','gold','desk','candle'].includes(P[0])){if(!G.pic||G.pic.k!==P[0]||!!G.pic.full!==!!P[1]||!!G.pic.on!==!!P[2])G.pic={k:P[0],t:0,full:P[1],on:P[2]};G.pic.two=P[3]}else G.pic=null;G.cam=g[4]?{x:N0(g[4][0]),y:N0(g[4][1])}:null;
    G.order=g[5]?{id:String(g[5][0]),lit:N0(g[5][1])}:null;const ri=N0(g[6]);if(ri!==(G.race?.i||0)){const id=Object.keys(S.q).find(q=>QUESTS[q]&&Quest.step(q).k==='race'&&!S.q[q].d);G.race=ri?{i:ri,id}:null;Quest.build()}G.wait=!!g[7];G.shake=Math.max(G.shake,Math.min(6,N0(g[8])*.7));
    const ob=A(o.o);UI.tgt={n:String(ob[0]||''),t:String(ob[1]||''),p:ob[2]?{x:N0(ob[2]),y:N0(ob[3])}:null};Snd.want=typeof o.mu==='string'&&Snd.SONG[o.mu.replace('_','')]?o.mu:null;UI.guestTalk(o.sy,o.lt);
    for(const v of A(o.v)){if(!Array.isArray(v)||!(v[0]>this.lseq))continue;this.lseq=v[0];try{this.event(v[1],v.slice(2))}catch(x){console.warn('skipped a bad message',x)}}},
  gotSave(s){const nw=!G.guest;if(nw){G.guest=true;Co.mode='guest';start(-1,s);G.pet=null;UI.toast('You are the pet!',s.pet?'You are '+s.pet.name+', and '+s.name+' is your wizard.':s.name+' is choosing a pet. That will be you!','quest');Snd.play('quest')}else{const c=S.stage!==s.stage,q=JSON.stringify([S.q,S.pg,S.ch,S.sh,S.b])!==JSON.stringify([s.q,s.pg,s.ch,s.sh,s.b]);S=s;if(c||q){Story.place();Quest.build()}UI.hudDirty=true}},
  event(k,a){const C=okC;switch(k){
    case'b':burst(N0(a[0]),N0(a[1]),C(a[2]),clamp(N0(a[3]),0,60),clamp(N0(a[4]),0,300),clamp(N0(a[5])/100,.1,2));break;
    case'f':if(a[0]==='r')ring(N0(a[1]),N0(a[2]),clamp(N0(a[3]),0,400),C(a[4]),N0(a[5])/100||.3,clamp(N0(a[6]),1,9));else if(a[0]==='g')glow(N0(a[1]),N0(a[2]),clamp(N0(a[3]),0,90),C(a[4]),N0(a[5])/100||.2);break;
    case'fb':if(Array.isArray(a[0]))G.fx.push({k:'b',p:a[0].slice(0,60).map(N0),c:C(a[1]),t:0,l:N0(a[2])||.2});break;case'fs':if(['meteor','spike'].includes(a[2]))spr(N0(a[0]),N0(a[1]),a[2],a[3]|0,N0(a[4])||.6);break;case'fh':G.fx.push({k:'h',x:N0(a[0]),y:N0(a[1]),t:0,l:1});break;
    case'n':num(N0(a[0]),N0(a[1]),String(a[2]).slice(0,12),C(a[3]),!!a[4]);break;
    case's':{const K=SK[a[1]];if(!K||G.shots.length>300)break;const f=a[11]|0;G.shots.push({sid:a[0],k:K,own:a[2]?'f':'p',x:N0(a[3]),y:N0(a[4]),vx:N0(a[5]),vy:N0(a[6]),a:Math.atan2(N0(a[6]),N0(a[5])),l:clamp(N0(a[7]),0,14),r:clamp(N0(a[8]),1,12),c:a[9]?C(a[9]):undefined,el:ELS[a[10]]||S.el,small:f&1,big:f&2,bubble:f&4,home:f&8,thru:f&16,j:a[12]|0});break}
    case'x':{const d=new Set(a[0]);G.shots=G.shots.filter(s=>!d.has(s.sid));break}
    case't':G.tel.push({x:N0(a[0]),y:N0(a[1]),r:N0(a[2]),t:0,T:Math.max(.05,N0(a[3])/100),c:C(a[4]),own:a[5]?'p':'f',sp:String(a[6]),len:N0(a[7]),w:N0(a[8]),a:N0(a[9])/100});break;
    case'q':Snd.play(String(a[0]).slice(0,8));break;case'u':UI.toast(String(a[0]).slice(0,60),String(a[1]).slice(0,120),['level','quest','bad'].includes(a[2])?a[2]:'',ITEMS[a[3]]?a[3]:undefined);break;case'bu':{const e=a[0]==='ash'?G.ash:G.foes.find(f=>f.boss);if(e)UI.bubble(e,String(a[1]).slice(0,80));break}}},
  /* between messages, keep everything moving smoothly */
  guestTick(dt){G.t+=dt;const p=G.p,k=Math.min(1,dt*12),e=G.pet,c=Co.c;G.near=null;G.bnd=bounds();if(p.tx!==undefined){p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k}if(p.mov)p.walk+=dt*8;for(const f of G.foes){f.fl-=dt;if(f.tx!==undefined){f.x+=(f.tx-f.x)*k;f.y+=(f.ty-f.y)*k}}for(const n of[...G.npcs,G.ash,G.lead])if(n?.mov)n.walk=(n.walk||0)+dt*8;
    if(e){const lock=e.own||Cine.on;e.inv=(e.inv||0)-dt;if(e.pw>0)e.pw-=dt;if(lock||!(Inp.mx||Inp.my||e.dt>0)&&e.ep<0){e.x+=(e.hx-e.x)*k;e.y+=(e.hy-e.y)*k;if(e.mov)e.walk=(e.walk||0)+dt*8;if(lock)e.dt=0;Inp.press.clear()}
      c.mx=lock?0:Inp.mx;c.my=lock?0:Inp.my;c.fire=Inp.fire;c.aim=typeof Inp.aim==='number'?Inp.aim:Inp.aim==='mouse'?(w=>Math.atan2(w.y-e.y+8,w.x-e.x))(UI.toWorld(Inp.mouse.x,Inp.mouse.y)):null;if(Inp.hit('dodge'))c.dash=1;if(Inp.hit('s1')||Inp.hit('use'))this.gpc=(this.gpc||0)+1;if(!lock)movePet(e,c,dt)}
    if(Inp.hit('map'))UI.map();else if(Inp.hit('menu'))UI.guestMenu();Inp.press.clear();
    for(const s of G.shots){s.l-=dt;if(s.k==='guard'){const a=G.t*3.2+s.j*Math.PI/2;s.x=p.x+Math.cos(a)*26;s.y=p.y-8+Math.sin(a)*20;continue}if(s.home&&s.own==='f'){const a=Math.atan2(p.y-8-s.y,p.x-s.x),v=hyp(s.vx,s.vy);let q=Math.atan2(s.vy,s.vx);q+=clamp(angDiff(q,a),-1.1*dt,1.1*dt);s.vx=Math.cos(q)*v;s.vy=Math.sin(q)*v}s.x+=s.vx*dt;s.y+=s.vy*dt;s.a=Math.atan2(s.vy,s.vx)}G.shots=G.shots.filter(s=>s.l>0);
    for(const t of G.tel){t.t+=dt;if(t.t>=t.T&&t.own!=='p'){if(t.len)G.fx.push({k:'l',x:t.x,y:t.y,a:t.a,len:t.len,w:t.w,c:t.c,t:0,l:.18});else{if(t.sp==='spike')spr(t.x,t.y,'spike',0,.6);ring(t.x,t.y,t.r,t.c,.22,2)}}}G.tel=G.tel.filter(t=>t.t<t.T);
    updFx(dt);G.shake=Math.max(0,G.shake-dt*14);const q=G.cam||(e&&!Cine.on?e:p),m=1-Math.exp(-dt*(G.cam?3.2:9));if(hyp(q.x-G.camx,q.y-G.camy)>700){G.camx=q.x;G.camy=q.y}G.camx+=(q.x-G.camx)*m;G.camy+=(q.y-10-G.camy)*m}};
/* three ways to connect: Claude's live room, two tabs of one browser (for testing), or straight between two browsers */
async function TrClaude(room,code,h,bye){const r=await room.join('staffbound-'+code.toLowerCase());const me=r.peers?.().find(p=>p.sameTab),id=me?me.peer:'me'+Math.random(),own=me?null:id;
  r.onPeers(c=>{for(const p of c.joined.concat(c.updated))if(!p.sameTab&&p.presence?.m)h(p.peer,p.presence.m);for(const p of c.left)bye(p.peer)},()=>{if(Net.role==='guest')Net.lost('The connection was lost.');else if(Net.peer)Net.gone(Net.peer.id)});
  return{get id(){return own?r.peers?.().find(p=>p.sameTab)?.peer||own:id},cap:true,send(o){try{r.presence({m:o})?.catch?.(()=>{})}catch{}},close(){r.leave()?.catch?.(()=>{})}}}
function TrLocal(code,h,bye){const b=new BroadcastChannel('staffbound-'+code),id='t'+Math.random().toString(36).slice(2,8);b.onmessage=e=>e.data.bye?bye(e.data.id):h(e.data.id,e.data.o);return{id,cap:true,send(o){b.postMessage({id,o:JSON.parse(JSON.stringify(o))})},close(){b.postMessage({id,bye:1});b.close()}}}
function TrPeer(code,host,h,bye){return new Promise((res,rej)=>{const go=()=>{const pre='staffbound-v1-',P=host?new Peer(pre+code):new Peer(),con=new Map();let ok=false;const fail=m=>{if(!ok){ok=true;try{P.destroy()}catch{}rej(new Error(m))}};setTimeout(()=>fail('Could not connect. Check the code and your internet.'),15000);
      const tr={send(o){for(const c of con.values())if(c.open)c.send(o)},close(){P.destroy()}},wire=c=>{c.on('data',d=>h(c.peer,d));c.on('close',()=>{con.delete(c.peer);bye(c.peer)})};
      P.on('error',e=>fail(e.type==='unavailable-id'?'That code is taken. Try again.':e.type==='peer-unavailable'?'No game with that code.':'Could not connect.'));
      P.on('open',()=>{tr.id=P.id;if(host){ok=true;res(tr)}else{const c=P.connect(pre+code,{serialization:'json'});c.on('open',()=>{con.set(c.peer,c);wire(c);ok=true;res(tr)})}});
      if(host)P.on('connection',c=>c.on('open',()=>{if(con.size)return c.close();con.set(c.peer,c);wire(c)}))};
    if(window.Peer)go();else{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js';s.onload=go;s.onerror=()=>rej(new Error('Online co-op could not start here. Check your internet.'));document.head.append(s)}})}
