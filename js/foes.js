'use strict';
/* ---------- monsters ---------- st: 0 waiting, 1 moving, 2 winding up (watch out), 3 attacking, 4 resting */
const FH={scarecrow:38,root:34,hand:38,menhir:44,angler:32,heron:44,urn:38,candle:40,salam:22,brazier:36,coil:42,kite:40,hound:30,hollow:40,lamp:52,blot:28};
function spawn(k,x,y,o={}){const F=FOE[k],co=Co.on()?1.3:1,t=Math.max(tier(),clamp((S.lv-3)/3,0,4.5)),hp=Math.round(co*F[2]*(1+.42*t)*DIFFS[S.diff][3]);const f={id:G.nid++,k,x,y,hx:x,hy:y,hp,mhp:hp,dmg:F[3]*(1+.17*t),v:F[4],r:F[5],el:F[6],st:0,tm:rand(.4,1.4),a:rand(TAU),h:FH[k],cy:8,sg:G.nid%2?1:-1,born:G.t,...o};G.foes.push(f);return f}
const toP=f=>{const q=f.tp||G.p;return Math.atan2(q.y-f.y,q.x-f.x)};
/* in co-op a monster goes for the closer one of you */
const whom=f=>petAwake()&&hyp(G.pet.x-f.x,G.pet.y-f.y)<hyp(G.p.x-f.x,G.p.y-f.y)*.85?G.pet:G.p;
const step=(f,a,v,dt,fly)=>walk(f,Math.cos(a)*v*dt*(f.slow>0?f.slk:1),Math.sin(a)*v*dt*(f.slow>0?f.slk:1),Math.min(7,f.r),fly);
function rest(f,t){f.st=4;f.tm=t}
const BRAIN={
  hopper(f,dt,d,a){if(f.st===1){step(f,f.a,f.v*2.2,dt);f.z=Math.sin(clamp(f.tm/.4,0,1)*Math.PI)*12;if(f.tm<=0){f.z=0;rest(f,rand(.35,.8))}}else if(f.tm<=0){f.st=1;f.tm=.4;f.a=d<150?a+rand(-.3,.3):rand(TAU)}},
  stalk(f,dt,d,a){if(f.st===2){if(f.tm<=0){f.st=3;f.tm=.24;Snd.play('dodge')}}else if(f.st===3){step(f,f.a,190,dt);if(f.tm<=0)rest(f,.7)}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(.3,.8)}}else{step(f,d>46?a:a+1.5*f.sg,f.v,dt);if(d<58&&f.tm<=0){f.st=2;f.tm=.45;f.a=a}}},
  hand(f,dt,d,a){if(f.st===0||f.st===4){if(f.tm<=0&&d<170){f.hide=true;f.st=5;f.tm=.45;burst(f.x,f.y,'#6a4a30',10,50)}}else if(f.st===5){if(f.tm<=0){const T=f.tp||G.p,m=T===G.p?22:0,q=freeNear(T.x+(Inp.mx||0)*m,T.y+(Inp.my||0)*m,5);f.x=q.x;f.y=q.y;tele(f.x,f.y,21,.75,f.dmg,'#8cc63f');f.st=2;f.tm=.75}}else if(f.st===2){if(f.tm<=0){f.hide=false;rest(f,rand(1.5,2.1))}}},
  slam(f,dt,d,a){f.z=5+Math.sin(G.t*2+f.id)*2;if(f.st===2){f.z=5+(1-f.tm/.8)*16;if(f.tm<=0){f.z=0;G.shake=Math.max(G.shake,4);for(let i=0;i<5;i++)shoot(f,f.a+(i-2)*.32,95,f.dmg*.6,'#d8d0a0',4);rest(f,1.2)}}else if(f.st===4){f.z=0;if(f.tm<=0){f.st=1;f.tm=rand(.8,1.4)}}else{step(f,a,f.v,dt);if(d<70&&f.tm<=0){f.st=2;f.tm=.8;f.a=a;tele(f.x,f.y,36,.8,f.dmg,'#f0e29a')}}},
  lunge(f,dt,d,a){if(f.st===2){if(f.tm<=0){f.st=3;f.tm=.5;Snd.play('dodge')}}else if(f.st===3){step(f,f.a,165,dt);if(f.tm<=0)rest(f,.9)}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(.7,1.4)}}else{step(f,d>80?a:a+1.7*f.sg,f.v,dt);if(d<115&&f.tm<=0){f.st=2;f.tm=.6;f.a=a;glow(f.x+Math.cos(a)*10,f.y-26,20,'#ffe86a',.5)}}},
  stab(f,dt,d,a){if(f.st===2){if(f.tm<=0)rest(f,.9)}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(.6,1.3)}}else{step(f,d>74?a:d<52?a+Math.PI:a+1.6*f.sg,f.v,dt);if(d<92&&f.tm<=0){f.st=2;f.tm=.6;f.a=a;tele(f.x,f.y-4,0,.6,f.dmg,'#9fd8ff',{len:98,w:12,a})}}},
  lob(f,dt,d,a){if(f.st===2){if(f.tm<=0){for(let i=0;i<3;i++)tele((f.tp||G.p).x+(i?rand(-34,34):0),(f.tp||G.p).y+(i?rand(-28,28):0),19,.85+i*.15,f.dmg,'#58b8e8');Snd.play('water');rest(f,rand(1.7,2.4))}}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=.4}}else{step(f,d<80?a+Math.PI:a,f.v,dt);if(d<180&&f.tm<=0){f.st=2;f.tm=.5}}},
  shooter(f,dt,d,a){if(f.st===2){if(f.tm<=0){shoot(f,toP(f),120,f.dmg,'#ff8a3a',5);Snd.play('fire');rest(f,.4)}}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(.8,1.5)}}else{step(f,d<70?a+Math.PI:d>120?a:a+1.6*f.sg,f.v,dt);if(d<165&&f.tm<=0){f.st=2;f.tm=.5}}},
  charge(f,dt,d,a){if(f.st===2){if(f.tm<=0){f.st=3;f.tm=.8;f.fd=0;Snd.play('fire')}}else if(f.st===3){const h=step(f,f.a,185,dt);f.fd-=dt;if(f.fd<=0){f.fd=.14;tele(f.x,f.y,10,.55,f.dmg*.6,'#ff7a2e',{hush:1})}if(h||f.tm<=0)rest(f,1)}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(.6,1.2)}}else{step(f,d>90?a:a+1.5*f.sg,f.v,dt);if(d<125&&f.tm<=0){f.st=2;f.tm=.55;f.a=a}}},
  burst(f,dt,d,a){if(f.st===2){if(f.tm<=0){for(let i=0;i<9;i++)shoot(f,i/9*TAU+f.a,88,f.dmg*.8,'#ff8a3a',4);Snd.play('boom');rest(f,1.1)}}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(1,1.8)}}else{step(f,a,f.v,dt);if(d<120&&f.tm<=0){f.st=2;f.tm=.65;f.a=a}}},
  shock(f,dt,d,a){if(f.st===2){if(f.tm<=0)rest(f,1.2)}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(.6,1.2)}}else{step(f,a,f.v,dt);if(d<78&&f.tm<=0){f.st=2;f.tm=.8;tele(f.x,f.y,48,.8,f.dmg,'#ffe86a')}else if(d<170&&f.tm<=-1.2){shoot(f,a,140,f.dmg*.7,'#ffe86a',4);Snd.play('volt');f.tm=.8}}},
  swoop(f,dt,d,a){f.z=16+Math.sin(G.t*3+f.id)*4;f.sy=22;if(f.st===2){f.z=22;if(f.tm<=0){f.st=3;f.tm=.7;Snd.play('dodge')}}else if(f.st===3){f.z=5;step(f,f.a,200,dt,1);if(f.tm<=0)rest(f,.6)}else{const w=a+1.3*f.sg+(d>95?-1*f.sg:0);step(f,w,f.v*(f.st===4?.4:1),dt,1);if(f.tm<=0&&d<135){f.st=2;f.tm=.5;f.a=a}else if(f.st===4&&f.tm<=0)f.st=1}},
  zigzag(f,dt,d,a){if(f.st===2){if(f.tm<=0){f.st=3;f.n=3;f.tm=.2;f.a=a+.7*f.sg}}else if(f.st===3){step(f,f.a,240,dt);if(Math.random()<.5)G.fx.push({k:'p',x:f.x,y:f.y-8,vx:0,vy:0,t:0,l:.25,c:'#ffe05a',s:2});if(f.tm<=0){if(--f.n<=0)rest(f,.85);else{f.sg*=-1;f.a=toP(f)+(f.n>1?.7*f.sg:0);f.tm=.2;Snd.play('volt')}}}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(.7,1.3)}}else{step(f,d>84?a:a+1.6*f.sg,f.v,dt);if(d<120&&f.tm<=0){f.st=2;f.tm=.45}}},
  caster(f,dt,d,a){if(f.st===2){if(f.tm<=0){for(const o of[-.35,.35])shoot(f,a+o,84,f.dmg,'#d060ff',5,{home:1.3,l:2.7});Snd.play('dark');rest(f,.6)}}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(1.1,1.8)}}else{step(f,d<80?a+Math.PI:d>130?a:a+1.6*f.sg,f.v,dt);if(d<175&&f.tm<=0){f.st=2;f.tm=.6}}},
  beam(f,dt,d,a){if(f.st===2){if(f.tm<=0)rest(f,1)}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=rand(.7,1.3)}}else{step(f,a,f.v,dt);if(d<170&&f.tm<=0){f.st=2;f.tm=.85;f.a=a;tele(f.x,f.y-6,0,.85,f.dmg,'#ff4fc3',{len:190,w:16,a})}}},
  grabber(f,dt,d,a){if(f.st===2){if(f.tm<=0){f.st=3;f.tm=.4}}else if(f.st===3){if(f.tm<=0)rest(f,.8)}else if(f.st===4){if(f.tm<=0){f.st=1;f.tm=.5}}else{step(f,a,f.v*(d>90?1.25:1),dt);if(d<42&&f.tm<=0){f.st=2;f.tm=.6;tele(f.x,f.y,34,.6,f.dmg,'#a050e0')}}}};
/* towns and the camp are safe: monsters turn back */
const safeZone=()=>S.stage>=7&&Object.entries(W.towns).some(([k,t])=>(k!=='h'||S.stage>=11)&&hyp(G.p.x-tileC(t.x),G.p.y-tileC(t.y))<9.5*TS);
function updFoes(dt){const p=G.p,safe=safeZone();for(const f of G.foes){if(f.dead||f.boss)continue;f.fl-=dt;f.slow-=dt;if(f.burn>0){f.burn-=dt;f.bt=(f.bt||0)-dt;if(f.bt<=0){f.bt=.6;hitFoe(f,f.bd,'fire',0,0,'burn');if(f.dead)continue}if(Math.random()<.2)G.fx.push({k:'p',x:f.x+rand(-6,6),y:f.y-rand(4,20),vx:0,vy:-20,t:0,l:.4,c:'#ff9a3a',s:2})}
    if(f.kx||f.ky){walk(f,f.kx*dt,f.ky*dt,5);const k=Math.exp(-8*dt);f.kx*=k;f.ky*=k;if(hyp(f.kx,f.ky)<5)f.kx=f.ky=0}
    if(f.stun>0){f.stun-=dt;if(f.st===5)f.tm-=dt;continue}
    f.tp=whom(f);const d=hyp(f.tp.x-f.x,f.tp.y-f.y),a=toP(f),B=FOE[f.k][1],ox=f.x;f.tm-=dt;
    if(!safe&&!f.agro&&d<(f.sight||150)&&p.hp>0)f.agro=true;const far=hyp(f.x-f.hx,f.y-f.hy);if(!f.keep&&(far>330||p.hp<=0||safe)&&f.agro&&f.st!==3&&f.st!==5&&f.st!==2){f.agro=false;f.back=true}
    if(f.agro&&!f.back){BRAIN[B](f,dt,d,a);G.combat=Math.max(G.combat,2)}
    else if(B==='hopper')BRAIN.hopper(f,dt,999,a);
    else if(f.v){if(f.back||far>50){step(f,Math.atan2(f.hy-f.y,f.hx-f.x),f.v,dt);if(far<24||(f.bk=(f.bk||0)+dt)>6){f.back=false;f.bk=0;f.hx=f.x;f.hy=f.y}}else{if(f.tm<=0){f.tm=rand(1,3);f.a=rand(TAU);f.st=Math.random()<.5?0:1}if(f.st===1)step(f,f.a,f.v*.4,dt)}}
    if(Math.abs(f.tp.x-f.x)>4&&f.agro)f.fx=f.tp.x<f.x;else if(Math.abs(f.x-ox)>.05)f.fx=f.x<ox;f.mv=Math.abs(f.x-ox)>.02||f.st===1;
    if(G.fight){const q=hyp(f.x-G.fight.x,f.y-G.fight.y);if(q>G.fight.r-6){f.x+=(G.fight.x-f.x)/q*3;f.y+=(G.fight.y-f.y)/q*3}}
    if(!f.hide&&(f.k==='scarecrow'?f.st===1:G.t-f.born>.6)){const h=f.dmg*(f.k==='scarecrow'?1:.7);if(hyp(p.x-f.x,p.y-f.y)<f.r+5)hurt(h,f.x,f.y);if(petAwake()&&hyp(G.pet.x-f.x,G.pet.y-f.y)<f.r+4)hurtPet(h)}}
  G.foes=G.foes.filter(f=>!f.dead)}

/* ---------- wardens ----------
   Each attack is written as a little list of steps. "yield 0.6" means wait 0.6 seconds before the next step.
   mv: how it moves while waiting. If a warden has your own element it is tougher, faster, and knows one more attack. */
const EC=e=>ECOL[e]||'#ff4fc3';
const ATK={
  *ringShots(b,n=14,v=90,c){b.st=2;yield .55;const o=rand(TAU);for(let i=0;i<n;i++)shoot(b,o+i/n*TAU,v,b.dmg*.8,c||EC(b.el),5);Snd.play('boom');b.st=0;yield .5},
  *fan(b,n=5,v=130,times=2,c){for(let j=0;j<times;j++){b.st=2;yield .42;const a=toP(b);for(let i=0;i<n;i++)shoot(b,a+(i-(n-1)/2)*.2,v,b.dmg*.8,c||EC(b.el),5);Snd.play(b.el||'dark');b.st=0;yield .3}},
  /* earth */
  *roots(b){b.st=2;b.mv='';yield .4;const a=toP(b),n=b.hot?3:1;for(let j=0;j<n;j++)for(let i=0;i<9;i++){const q=a+(j-(n-1)/2)*.55;tele(b.x+Math.cos(q)*(34+i*21),b.y+Math.sin(q)*(34+i*21),15,.55+i*.08,b.dmg,'#8cc63f',{sp:'spike'})}yield 1.4;b.st=0},
  *acorns(b){b.st=2;yield .4;for(let i=0;i<(b.hot?14:9);i++){const c=i%3===0;tele(c?G.p.x:G.fight.x+rand(-130,130),c?G.p.y:G.fight.y+rand(-110,110),18,.85,b.dmg*.9,'#c8a04a',{sp:'nut'});yield .14}b.st=0;yield .6},
  *stomp(b){for(let i=0;i<(b.hot?3:2);i++){b.st=2;b.mv='chase';yield .55;b.mv='';tele(b.x,b.y,58,.5,b.dmg,'#d8c890');yield .5;b.st=0;const n=10;for(let j=0;j<n;j++)shoot(b,j/n*TAU+i*.3,80,b.dmg*.6,'#d8c890',4);G.shake=7;yield .35}b.tired=1.8;yield 1.8},
  *helpers(b){if(G.foes.length>3){yield .2;return}b.st=2;yield .6;const k={earth:'hand',water:'angler',fire:'candle',volt:'kite'}[b.el];for(let i=0;i<2;i++){const q=freeNear(b.x+(i?60:-60),b.y+30);spawn(k,q.x,q.y,{agro:true,keep:true,noxp:true});burst(q.x,q.y-6,EC(b.el),14,60)}b.st=0;yield .6},
  *forest(b){b.st=2;const g=rand(TAU);for(let w=0;w<3;w++){for(let i=0;i<14;i++){const a=i/14*TAU+g*w;if(i%7===3)continue;tele(G.fight.x+Math.cos(a)*(45+w*42),G.fight.y+Math.sin(a)*(38+w*36),19,.95,b.dmg,'#5cb458',{sp:'spike'})}yield .8}b.st=0;yield .5},
  /* water */
  *jets(b){b.st=2;b.mv='';yield .5;const s=pick([-1,1]),a0=toP(b)-s*.9;for(let i=0;i<(b.hot?34:24);i++){for(let h=0;h<(b.hot?3:2);h++)shoot(b,a0+s*i*.12+h*TAU/(b.hot?3:2),105,b.dmg*.7,'#58b8f0',4,{sy:14});if(i%3===0)Snd.play('water');yield .075}b.st=0;b.tired=1.3;yield 1.3},
  *wall(b){for(let w=0;w<(b.hot?3:2);w++){b.st=2;const s=w%2?-1:1,g=rand(-80,80);yield .5;for(let y=-140;y<=140;y+=15)if(Math.abs(y-g)>27)G.shots.push({k:'orb',own:'f',x:G.fight.x-s*180,y:G.fight.y+y,vx:s*100,vy:0,l:3.6,r:5,d:b.dmg*.8,c:'#58b8f0',thru:1});Snd.play('water');b.st=0;yield .85}yield .7},
  *whirl(b){b.st=2;b.mv='';b.pull=2.6;Snd.play('water');for(let i=0;i<13;i++){ring(b.x,b.y,130-i%4*30,'#58b8f0',.3,2);yield .2}tele(b.x,b.y,64,.55,b.dmg*1.1,'#58b8f0');yield .6;b.st=0;b.pull=0;yield .9},
  *bubbles(b){b.st=2;yield .3;for(let i=0;i<(b.hot?9:6);i++){shoot(b,rand(TAU),62,b.dmg*.8,'#a8e8ff',8,{home:1.1,l:4,bubble:1});yield .13}b.st=0;yield .7},
  *deluge(b){b.st=2;for(let j=0;j<4;j++){for(let i=0;i<3;i++)tele(G.p.x+rand(-10,10)+(i-1)*44,G.p.y+rand(-10,10)+(i%2)*30,24,.75,b.dmg,'#38a8f0');yield .55}b.st=0;yield .5},
  /* fire */
  *pounce(b){for(let i=0;i<(b.hot?3:2);i++){b.st=2;b.mv='';const x=G.p.x+Inp.mx*18,y=G.p.y+Inp.my*18;tele(x,y,44,.8,b.dmg*1.15,'#ff8a3a');yield .2;b.jx=b.x;b.jy=b.y;b.j=0;for(let k=1;k<=12;k++){const t=k/12;b.x=lerp(b.jx,x,t);b.y=lerp(b.jy,y,t);b.z=Math.sin(t*Math.PI)*50;yield .05}b.z=0;G.shake=8;for(let j=0;j<8;j++)shoot(b,j/8*TAU,80,b.dmg*.6,'#ff8a3a',4);b.st=0;yield .4}b.tired=1.4;yield 1.4},
  *trail(b){for(let i=0;i<(b.hot?3:2);i++){b.st=2;b.mv='';const a=toP(b);tele(b.x,b.y-4,0,.65,0,'#ffb03a',{len:220,w:26,a,hush:1});yield .65;b.st=3;b.da=a;b.mv='dash';for(let k=0;k<13;k++){tele(b.x,b.y,15,.8,b.dmg*.7,'#ff7a2e',{hush:1});yield .055}b.mv='';b.st=0;yield .35}yield .5},
  *roar(b){b.st=2;b.mv='';yield .65;Snd.play('boom');G.shake=8;for(let w=0;w<(b.hot?3:2);w++){const n=18,g=rand(n)|0;for(let i=0;i<n;i++)if((i-g+n)%n>3)shoot(b,i/n*TAU,98,b.dmg*.8,'#ff7a2e',5);yield .5}b.st=0;yield .6},
  *flares(b){b.st=2;yield .3;for(let i=0;i<(b.hot?16:11);i++){tele(i%2?G.p.x+rand(-20,20):G.fight.x+rand(-140,140),i%2?G.p.y+rand(-20,20):G.fight.y+rand(-110,110),20,.8,b.dmg*.9,'#ff7a2e',{sp:'meteor2'});yield .13}b.st=0;yield .7},
  *sunwheel(b){b.st=2;b.mv='';const s=pick([-1,1]);let a=toP(b)+.8;for(let i=0;i<34;i++){for(let k=0;k<4;k++)shoot(b,a+k*TAU/4,125,b.dmg*.65,i%2?'#ffb03a':'#ff5a26',5);a+=s*.095;yield .085}b.st=0;b.tired=1.2;yield 1.2},
  /* electric */
  *web(b){for(let j=0;j<(b.hot?3:2);j++){b.st=2;const v=j%2;for(let i=-2;i<=2;i++){const o=i*52+rand(-8,8);v?tele(G.fight.x+o,G.fight.y-170,0,.95,b.dmg,'#ffe86a',{len:340,w:13,a:Math.PI/2,hush:i!==0}):tele(G.fight.x-180,G.fight.y+o,0,.95,b.dmg,'#ffe86a',{len:360,w:13,a:0,hush:i!==0})}yield .85;Snd.play('volt');b.st=0;yield .35}yield .4},
  *skitter(b){for(let i=0;i<(b.hot?5:3);i++){b.st=3;b.da=toP(b)+rand(-.5,.5);b.mv='dash';yield .32;b.mv='';b.st=2;yield .18;const a=toP(b);for(const o of[-.25,0,.25])shoot(b,a+o,165,b.dmg*.7,'#ffe86a',4);Snd.play('volt');yield .24}b.st=0;b.tired=1.3;yield 1.3},
  *legs(b){for(let i=0;i<(b.hot?8:5);i++){b.st=2;const a=toP(b);tele(b.x,b.y-4,0,.5,b.dmg,'#a8e8ff',{len:170,w:14,a});yield .3}b.st=0;yield .7},
  *orbs(b){b.st=2;yield .4;for(let i=0;i<(b.hot?8:6);i++)shoot(b,i/(b.hot?8:6)*TAU,56,b.dmg*.8,'#c8a8ff',7,{home:.9,l:4.4});Snd.play('volt');b.st=0;yield .8},
  *storm(b){b.st=2;for(let i=0;i<14;i++){const x=G.p.x+Inp.mx*24*(i%2),y=G.p.y+Inp.my*24*(i%2);tele(x,y,17,.6,b.dmg,'#ffe86a',{sky:1});yield .2}b.st=0;yield .6},
  /* Ash: he moves like you do, but with everything at once */
  *blink(b){burst(b.x,b.y-10,'#ff4fc3',18,80);b.hide=true;yield .25;const a=rand(TAU),q=freeNear(G.fight.x+Math.cos(a)*80,G.fight.y+Math.sin(a)*64);b.x=q.x;b.y=q.y;b.hide=false;burst(b.x,b.y-10,'#ff4fc3',18,80);Snd.play('dodge');yield .25},
  *aFire(b){yield*ATK.blink(b);b.st=2;yield .35;for(let j=0;j<3;j++){const a=toP(b);for(let i=-2;i<=2;i++)shoot(b,a+i*.17,140,b.dmg*.8,'#ff7a2e',5);Snd.play('fire');yield .38}for(let i=0;i<5;i++){tele(G.p.x+(i?rand(-40,40):0),G.p.y+(i?rand(-34,34):0),23,.8,b.dmg,'#ff7a2e',{sp:'meteor2'});yield .13}b.st=0;yield .7},
  *aWater(b){yield*ATK.blink(b);yield*ATK.wall(b);b.st=2;for(let i=0;i<5;i++){shoot(b,toP(b)+rand(-.8,.8),70,b.dmg*.8,'#a8e8ff',7,{home:1.1,l:3.4,bubble:1});yield .14}b.st=0;yield .6},
  *aEarth(b){yield*ATK.blink(b);b.st=2;yield .35;const a=toP(b);for(const o of[-.45,0,.45])for(let i=0;i<8;i++)tele(b.x+Math.cos(a+o)*(24+i*22),b.y+Math.sin(a+o)*(24+i*22),14,.55+i*.07,b.dmg,'#8cc63f',{sp:'spike'});yield 1.1;tele(b.x,b.y,58,.6,b.dmg,'#d8c890');yield .65;for(let i=0;i<12;i++)shoot(b,i/12*TAU,85,b.dmg*.7,'#d8c890',4);b.st=0;yield .7},
  *aVolt(b){for(let i=0;i<4;i++){yield*ATK.blink(b);b.st=2;const a=toP(b);tele(b.x,b.y-8,0,.45,b.dmg,'#ffe86a',{len:230,w:13,a});yield .5;b.st=0}yield .7},
  *aAll(b){yield*ATK.blink(b);b.st=2;b.mv='';let a=rand(TAU);const C=['#ff7a2e','#38a8f0','#8cc63f','#ffe86a'];for(let i=0;i<40;i++){for(let k=0;k<4;k++)shoot(b,a+k*TAU/4,100,b.dmg*.7,C[k],5);a+=.13;if(i%13===6)tele(G.p.x,G.p.y,24,.75,b.dmg,C[i%4]);yield .085}b.st=0;b.tired=1.5;yield 1.5}};
const BPAT={gnarl:['roots','acorns','stomp','fan','helpers'],tide:['jets','bubbles','wall','whirl','helpers'],lion:['pounce','roar','trail','flares','helpers'],spider:['skitter','web','legs','orbs','helpers'],ash:['aFire','aWater','aEarth','aVolt']};
const BSIG={gnarl:'forest',tide:'deluge',lion:'sunwheel',spider:'storm'},BSPD={gnarl:26,tide:24,lion:46,spider:52,ash:50};
class Fight{
  constructor(k,x,y,r,onWin){this.k=k;this.x=x;this.y=y;this.r=r;this.onWin=onWin;this.pi=0;this.g=null;this.w=1.2;this.t=0;const B=BOSS[k],same=B[3]&&B[3]===S.el,t=k==='ash'?4:tier();this.same=same;const lost=S.told['l_'+k]||0,ez=1-Math.min(.36,lost*.06);if(lost)later(1,()=>UI.tip('You wore it down last time. It is a little weaker now.'));
    const hp=Math.round((Co.on()?1.35:1)*B[1]*(1+.11*(S.lv-1))**1.9*(same?1.2:1)*DIFFS[S.diff][3]*ez);const b=this.b={boss:true,k,x,y:y-34,hp,mhp:hp,dmg:B[2]*(1+.13*t)*(same?1.1:1)*ez,r:B[4],el:k==='ash'?'fire':B[3],h:k==='ash'?36:84,cy:k==='ash'?10:26,sy:k==='ash'?12:30,st:0,z:0,fl:0,slow:0,mv:'chase',tired:0,ph:0,onZero:()=>this.zero()};
    G.foes=[];for(const c of W.camps)c.foes=[];G.foes.push(b);G.shots=[];G.tel=[];Snd.play('dark');UI.boss(b,B[0])}
  tick(dt){const b=this.b,p=G.p;this.t+=dt;b.fl-=dt;b.tired=Math.max(0,b.tired-dt);G.combat=5;if(p.hp<=0||this.over)return;b.fx=p.x<b.x;b.ph+=dt*6;
    if(b.burn>0){b.burn-=dt;b.bt=(b.bt||0)-dt;if(b.bt<=0){b.bt=.6;hitFoe(b,b.bd,'fire',0,0,'burn');if(this.over)return}}
    const f=b.hp/b.mhp;if(!b.hot&&f<.5&&this.k!=='ash'){b.hot=true;b.st=0;b.mv='';b.z=0;b.pull=0;this.g=null;this.w=1;G.shake=10;Snd.play('dark');ring(b.x,b.y-20,120,'#ff4fc3',.6,5);UI.tip(BOSS[this.k][0].split(',')[0]+' is furious!')}
    if(this.k==='ash'){const ph=f>.8?0:f>.6?1:f>.4?2:f>.2?3:4;if(ph!==this.ph){this.ph=ph;b.el=[...ELS,''][ph];b.mv='';b.hide=false;b.z=0;b.pull=0;this.g=null;this.w=1.4;G.shots=[];G.tel=[];ring(b.x,b.y-10,130,EC(b.el),.6,5);G.shake=9;Snd.play('dark');UI.bubble(b,['Fire was easy. It is ALWAYS easy.','Water listens to me now.','Even the ground does what I say.','Can you keep up? You only have ONE!','No... I need more... I need ALL of it!'][ph]);b.hot=ph>=2}}
    const v=BSPD[this.k]*(b.hot?1.25:1)*(this.same?1.15:1),d=hyp(p.x-b.x,p.y-b.y),a=toP(b);
    if(b.mv==='chase'&&d>this.near())step(b,a+Math.sin(this.t*.8)*.5,v,dt,1);else if(b.mv==='dash')step(b,b.da,250,dt,1);
    const q=hyp(b.x-this.x,b.y-this.y),L=this.r-(b.r+4);if(q>L){b.x=this.x+(b.x-this.x)/q*L;b.y=this.y+(b.y-this.y)/q*L}
    if(b.pull>0&&d>20&&p.dg<=0)walk(p,(b.x-p.x)/d*46*dt,(b.y-p.y)/d*46*dt);
    if(!b.hide&&b.z<14&&d<b.r+3)hurt(b.dmg*.8,b.x,b.y);if(!b.hide&&b.z<14&&petAwake()&&hyp(G.pet.x-b.x,G.pet.y-b.y)<b.r+2)hurtPet(b.dmg*.6);
    this.w-=dt;let n=0;while(this.w<=0&&n++<9){if(!this.g){b.mv='';b.tp=petAwake()&&Math.random()<.3?G.pet:null;this.g=this.next()}const r=this.g.next();if(r.done){this.g=null;b.mv='chase';b.st=0;b.z=0;this.w+=(b.hot?.5:.9)*(this.same?.85:1);if(this.w<=0)this.w=.1}else this.w+=r.value}}
  near(){return this.k==='ash'?90:this.k==='tide'?70:46}
  next(){const L=BPAT[this.k];let k;if(this.k==='ash'){k=this.ph<4?(this.pi%2?['fan','bubbles','stomp','orbs'][this.ph]:L[this.ph]):this.pi%3===0?'aAll':pick(L)}else{const l=this.same||this.b.hot&&tier()>1?[...L.slice(0,2),BSIG[this.k],...L.slice(2)]:L;k=l[this.pi%l.length]}this.pi++;return ATK[k](this.b)}
  zero(){if(this.over)return;this.over=true;G.shots=[];G.tel=[];const b=this.b;b.safe=true;b.st=0;for(const f of G.foes)if(f!==b)f.dead=true;UI.boss(null);G.p.inv=9;this.onWin(b)}
  stop(){this.over=true;UI.boss(null);G.fight=null;G.foes=[];G.shots=[];G.tel=[]}}
