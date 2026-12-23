'use strict';
/* ---------- the map: one big land. Top left earth, top right water, bottom left fire, bottom right electric, Hearthmere in the middle ---------- */
const TS=16,MW=184,MC=92,CH=16,CPX=CH*TS;
const GROUND=0,PATH=1,LIQ=2,ROCK=3,PLAZA=4,BRIDGE=5;
const BAR_R=27.5*TS,START_R=44*TS;/* the dark wall around Hearthmere, and how far you may wander on the first day */
const W={T:new Uint8Array(MW*MW),R:new Uint8Array(MW*MW),sol:new Uint8Array(MW*MW),reach:new Uint8Array(MW*MW),objs:[],bk:new Map(),clear:[],towns:{},arena:{},glade:{},camps:[],chests:[],pages:[],qs:{},shrines:{},sq:{x:MC*TS,y:(MC-1)*TS}};
const RK=['h','e','w','f','v'],RI={h:0,e:1,w:2,f:3,v:4},SGN={e:[-1,-1],w:[1,-1],f:[-1,1],v:[1,1]};
const ti=(x,y)=>y*MW+x,inM=(x,y)=>x>=0&&y>=0&&x<MW&&y<MW;
const regAt=(px,py)=>{const x=clamp(px/TS|0,0,MW-1),y=clamp(py/TS|0,0,MW-1);return RK[W.R[ti(x,y)]]};
const tileC=v=>(v+.5)*TS;

function genWorld(){const T=W.T,R=W.R,sol=W.sol,r=rng(7321);
  const circ=(k,x,y,rad)=>{const o={k,x,y,r:rad};W.clear.push(o);return o};
  circ('village',MC,MC,24);circ('camp',MC,50,10);W.glade.hill=circ('hill',58,MC,5);W.glade.spring=circ('spring',126,MC,5);W.glade.south=circ('south',MC,126,6);
  for(const k of REGK){const[a,b]=SGN[k];W.towns[k]=circ('town',MC+a*44,MC+b*42,9);W.arena[k]=circ('arena',MC+a*70,MC+b*70,13);W.glade[k]=[[28,64],[69,30],[50,62]].map(q=>circ('glade',MC+a*q[0],MC+b*q[1],5))}
  W.towns.h={x:MC,y:MC+5};W.towns.c={x:MC,y:50};
  const inClear=(x,y,m=0)=>W.clear.some(c=>hyp(x-c.x,y-c.y)<c.r+m);
  for(let y=0;y<MW;y++)for(let x=0;x<MW;x++){const i=ti(x,y),d=hyp(x-MC,y-MC)+(noise(x/7,y/7,3)-.5)*7,wx=x+(noise(y/8,x/20,4)-.5)*12,wy=y+(noise(x/8,y/20,5)-.5)*12;
    const k=d<29||hyp(x-MC,y-50)<10.5+noise(x/3,y/3,8)*2?'h':wy<MC?(wx<MC?'e':'w'):(wx<MC?'f':'v');R[i]=RI[k];
    const n=noise(x/8,y/8,11)*.75+noise(x/3,y/3,12)*.25,m=noise(x/7,y/7,21)*.75+noise(x/3,y/3,22)*.25;let t=GROUND;
    if(k==='e')t=n>.66?ROCK:m>.76?LIQ:GROUND;if(k==='w')t=n>.59?LIQ:m>.76?ROCK:GROUND;if(k==='f')t=n>.65?LIQ:m>.69?ROCK:GROUND;if(k==='v')t=n>.66?ROCK:m>.72?LIQ:GROUND;if(k==='h')t=n>.74?LIQ:GROUND;
    const e=Math.min(x,y,MW-1-x,MW-1-y)+(noise(x/5,y/5,31)-.5)*3;if(inClear(x,y,(noise(x/3,y/3,9)-.5)*2+.8))t=GROUND;if(e<4)t=k==='w'||k==='f'?LIQ:ROCK;T[i]=t}
  /* roads */
  const road=(a,b,w=1.5)=>{const L=hyp(b.x-a.x,b.y-a.y),nx=-(b.y-a.y)/L,ny=(b.x-a.x)/L,s=r()*50;for(let i=0;i<=L*2;i++){const t=i/L/2,o=(noise(t*L/9+s,s,41)-.5)*9*Math.sin(t*Math.PI),cx=lerp(a.x,b.x,t)+nx*o,cy=lerp(a.y,b.y,t)+ny*o;
      for(let y=Math.floor(cy-w);y<=cy+w;y++)for(let x=Math.floor(cx-w);x<=cx+w;x++)if(inM(x,y)&&hyp(x-cx,y-cy)<=w){const j=ti(x,y);if(T[j]===LIQ||T[j]===BRIDGE)T[j]=BRIDGE;else if(T[j]!==PLAZA)T[j]=PATH}}};
  const cen={x:MC,y:MC},camp={x:MC,y:50},G4=W.glade,Tn=W.towns;
  for(const g of[camp,G4.hill,G4.spring,G4.south])road(cen,g);
  road(camp,Tn.e);road(camp,Tn.w);road(G4.hill,Tn.e);road(G4.hill,Tn.f);road(G4.spring,Tn.w);road(G4.spring,Tn.v);road(G4.south,Tn.f);road(G4.south,Tn.v);
  for(const k of REGK){road(Tn[k],W.arena[k]);road(Tn[k],G4[k][0],1.2);road(Tn[k],G4[k][1],1.2);road(G4[k][0],G4[k][2],1.2)}
  for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++)if(hyp(x,y)<8.4)T[ti(MC+x,MC-1+y)]=PLAZA;
  for(let i=0;i<MW*MW;i++)sol[i]=T[i]===LIQ||T[i]===ROCK?1:0;

  /* scenery */
  const add=(k,x,y,v=0,s=1,o={})=>{const q={k,v,x,y,...o};W.objs.push(q);if(s){const X=x/TS|0,Y=(y-2)/TS|0;for(let a=-(s-1);a<=s-1;a++)sol[ti(X+a,Y)]=1}return q};
  const house=(tx,ty,v)=>{W.objs.push({k:'house',v,x:tileC(tx),y:(ty+1)*TS});for(let y=ty-1;y<=ty;y++)for(let x=tx-2;x<=tx+2;x++)sol[ti(x,y)]=1};
  for(const[x,y,v]of[[78,82,0],[106,80,5],[76,96,5],[109,97,0],[81,107,0],[103,109,5],[92,76,0]])house(x,y,v);
  add('well',tileC(100),tileC(100),0,2);add('stall',tileC(104),tileC(82)+6,0,2);
  for(const[x,y]of[[84,84],[100,84],[84,100],[99,96]])add('lampost',tileC(x),tileC(y),0,1);
  for(let i=0;i<44;i++){const a=i/44*TAU,x=MC+Math.cos(a)*24.6,y=MC+Math.sin(a)*24.6;const X=Math.round(x),Y=Math.round(y);if(T[ti(X,Y)]===GROUND&&!sol[ti(X,Y)])add(i%3?'tree_h':'bush',tileC(X),tileC(Y)+6,i%3?i%2:0,1)}
  for(const[x,y,v]of[[86,46,0],[97,43,1],[104,48,2],[82,50,2]])add('tent',tileC(x),tileC(y)+7,v,2);
  add('fire',tileC(92),tileC(53),0,1,{an:1});add('stall',tileC(84),tileC(46)-2,3,2);
  for(const k of REGK){const t=Tn[k],v=RI[k];house(t.x-6,t.y-3,v);house(t.x+6,t.y-3,v);house(t.x-5,t.y+7,v);house(t.x+6,t.y+7,v);add('lampost',tileC(t.x-2),tileC(t.y+4),0,1);add('well',tileC(t.x+2),tileC(t.y-1),0,2);
    const a=W.arena[k],s=SGN[k];W.objs.push({k:'arch',v,x:tileC(a.x-s[0]*9.5),y:tileC(a.y-s[1]*9.5)})}
  const shr=(k,x,y,n)=>{W.shrines[k]={k,x:tileC(x),y:tileC(y),n};sol[ti(x,y)]=1};
  shr('h',MC+5,MC+13,'Hearthmere');shr('c',MC+4,56,'Willowrest Camp');for(const k of REGK){const t=Tn[k],a=W.arena[k],s=SGN[k];shr(k,t.x,t.y+3,REG[k].town);shr('b'+k,Math.round(a.x-s[0]*12),Math.round(a.y-s[1]*8),REG[k].n+' Gate')}
  /* keep every person's spot open */
  const keep=new Set();const kp=(x,y)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)keep.add(ti(Math.round(x)+a,Math.round(y)+b))};
  for(const id in NPC){const n=NPC[id];if(n.v)kp(...n.v);if(n.c)kp(...n.c);if(n.r)kp(Tn[n.r].x+n.o[0],Tn[n.r].y+n.o[1])}
  const nearPath=(x,y)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(inM(x+a,y+b)){const t=T[ti(x+a,y+b)];if(t===PATH||t===BRIDGE||t===PLAZA)return true}return false};
  const TREE={h:'tree_h',e:'tree_e',w:'tree_w',f:'tree_f',v:'tree_v'},DEN={h:.05,e:.14,w:.07,f:.07,v:.075};
  for(let y=3;y<MW-3;y++)for(let x=3;x<MW-3;x++){const i=ti(x,y);if(T[i]!==GROUND||sol[i]||keep.has(i))continue;const k=RK[R[i]],h=hash(x,y,77),g=noise(x/6,y/6,55),cl=inClear(x,y,.5);
    if(!cl&&!nearPath(x,y)&&h<DEN[k]*(g>.5?1.7:.5)&&!sol[i-1]&&!sol[i+1]&&!sol[i-MW]&&!sol[i-MW-1]&&!sol[i-MW+1]){const q=hash(x,y,78);if(q<.72)add(TREE[k],tileC(x),tileC(y)+7,q<.4?1:0);else if(k==='v'&&q<.86)add('crystal',tileC(x),tileC(y)+7);else add('rock',tileC(x),tileC(y)+7,R[i])}
    else if(h>.955){const q=hash(x,y,79),o={k:k==='w'&&q<.5?'reed':q<.6?'flower':'bush',v:R[i],x:tileC(x),y:tileC(y)+4,soft:1};if(o.k==='bush'&&(cl||nearPath(x,y)))o.k='flower';W.objs.push(o)}}
  /* which ground can be walked to from the camp */
  const Q=[ti(MC,58)];W.reach[Q[0]]=1;while(Q.length){const i=Q.pop();for(const d of[1,-1,MW,-MW]){const j=i+d;if(j>=0&&j<MW*MW&&!W.reach[j]&&!sol[j]){W.reach[j]=1;Q.push(j)}}}
  /* spread-out open spots for monsters, treasure and quests: all of them can be reached */
  const open=(x,y)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(!inM(x+a,y+b)||!W.reach[ti(x+a,y+b)]||T[ti(x+a,y+b)]===BRIDGE)return false;return true};
  const pool=(ok,gap,n)=>{const o=[];for(let t=0;t<9000&&o.length<n;t++){const x=4+r()*(MW-8)|0,y=4+r()*(MW-8)|0;if(ok(x,y)&&open(x,y)&&!keep.has(ti(x,y))&&!o.some(p=>hyp(p.tx-x,p.ty-y)<gap))o.push({tx:x,ty:y,x:tileC(x),y:tileC(y)})}return o};
  const P={m:pool((x,y)=>{const d=hyp(x-MC,y-MC);return d>29.5&&d<40&&!inClear(x,y,2)},5.5,30),c:pool((x,y)=>{const d=hyp(x-MC,y-50);return d<19&&d>4&&hyp(x-MC,y-MC)>30&&!(d<10&&nearPath(x,y))},4,24),h:pool((x,y)=>{const d=hyp(x-MC,y-MC);return d<21&&d>10&&!nearPath(x,y)},6,9)};
  for(const k of REGK)P[k]=pool((x,y)=>RK[R[ti(x,y)]]===k&&hyp(x-MC,y-MC)>45&&!inClear(x,y,3)&&!nearPath(x,y),7,90);
  const take=(k,n)=>{const o=P[k].splice(0,n);if(o.length<n)throw new Error('not enough room in '+k+' '+o.length+'/'+n);return o};
  /* quests get their places first, always in the same order, so a saved game always finds them again */
  let gl={e:0,w:0,f:0,v:0};const glade=k=>k==='m'?W.glade.spring:W.glade[k][gl[k]++];const px=g=>({x:tileC(g.x),y:tileC(g.y)});
  for(const id of QIDS){W.qs[id]=QUESTS[id].steps.map(s=>{const at=s.at;
    if(s.k==='get'||s.k==='use'||s.k==='find')return at==='*'?REGK.map(k=>take(k,1)[0]):take(at,s.n);
    if(s.k==='kill'&&at==='m')return take('m',6);
    if(s.k==='order'){const g=px(glade(at)),m=Math.min(4,s.n);return[...Array(m)].map((_,i)=>({x:g.x+[-34,34,-34,34][i],y:g.y+[-22,-22,30,30][i]}))}
    if(s.k==='wave')return[at==='m'?px(W.glade.south):px(glade(at))];
    if(s.k==='lead')return[at==='hill'?px(W.glade.hill):px(glade(at))];
    if(s.k==='el')return REGK.map(k=>px(W.glade[k][1]));
    if(s.k==='race'){let c={tx:Tn[at].x,ty:Tn[at].y};const o=[];for(let i=0;i<s.n;i++){const l=P[at].filter(p=>{const d=hyp(p.tx-c.tx,p.ty-c.ty);return d>7&&d<22}).sort((a,b)=>hyp(a.tx-c.tx,a.ty-c.ty)-hyp(b.tx-c.tx,b.ty-c.ty));const q=l[0]||P[at][0];P[at].splice(P[at].indexOf(q),1);o.push(q);c=q}return o}
    return[]})}
  /* pages 1 to 8 in the four lands, page 9 by the wall, and the first one at the camp */
  W.pages[0]={x:tileC(MC-5),y:tileC(57)};let pi=1;for(const k of REGK)for(const s of take(k,2))W.pages[pi++]={x:s.x,y:s.y};W.pages[9]={x:tileC(MC),y:tileC(MC+20)};
  for(const k of REGK){for(const s of take(k,6))W.chests.push({x:s.x,y:s.y,r:k,i:W.chests.length});const F=REG[k].foes;
    take(k,Math.min(21,P[k].length)).forEach((s,i)=>{const a=F[i%3],l=[a,a];if(i%4===1)l.push(F[(i+1)%3]);if(i%5===2)l.push(a);W.camps.push({x:s.x,y:s.y,r:k,l,dead:-1e9,foes:[]})})}
  for(const o of W.objs){const k=(o.x/CPX|0)+','+(o.y/CPX|0);if(!W.bk.has(k))W.bk.set(k,[]);W.bk.get(k).push(o)}}

/* ---------- walking into things ---------- */
const solidAt=(px,py)=>{const x=px/TS|0,y=py/TS|0;return !inM(x,y)||W.sol[ti(x,y)]===1};
const boxHit=(x,y,r)=>solidAt(x-r,y-r)||solidAt(x+r,y-r)||solidAt(x-r,y+r*.6)||solidAt(x+r,y+r*.6);
function walk(e,dx,dy,r=5,fly=false){if(fly){e.x=clamp(e.x+dx,40,MW*TS-40);e.y=clamp(e.y+dy,40,MW*TS-40);return false}
  let h=false;const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/6)||1;dx/=n;dy/=n;for(let i=0;i<n;i++){if(!boxHit(e.x+dx,e.y,r))e.x+=dx;else h=true;if(!boxHit(e.x,e.y+dy,r))e.y+=dy;else h=true}return h}
function freeNear(x,y,r=6){if(!boxHit(x,y,r)&&W.reach[ti(x/TS|0,y/TS|0)])return{x,y};const X=x/TS|0,Y=y/TS|0;for(let d=1;d<24;d++)for(let a=-d;a<=d;a++)for(let b=-d;b<=d;b++)if(Math.max(Math.abs(a),Math.abs(b))===d&&inM(X+a,Y+b)&&W.reach[ti(X+a,Y+b)]&&!boxHit(tileC(X+a),tileC(Y+b),r))return{x:tileC(X+a),y:tileC(Y+b)};return{x:tileC(MC),y:tileC(58)}}
/* shortest walk between two places, used by friends who follow you */
function route(x0,y0,x1,y1,block,max=1e9){const s=ti(x0/TS|0,y0/TS|0),g=ti(x1/TS|0,y1/TS|0);if(s===g)return[];const from=new Int32Array(MW*MW).fill(-1);let q=[s],n=0;from[s]=s;while(q.length&&from[g]<0&&n<max){const nx=[];for(const i of q){n++;const x=i%MW,y=i/MW|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b,j=ti(X,Y);if(!inM(X,Y)||from[j]>=0||(W.sol[j]&&j!==g)||(block&&block(X,Y)))continue;from[j]=i;nx.push(j)}}q=nx}
  if(from[g]<0)return null;const o=[];for(let i=g;i!==s;i=from[i])o.push({x:tileC(i%MW),y:tileC(i/MW|0)});return o.reverse()}

/* ---------- painting the ground, one square piece at a time ---------- */
const GPAL={h:['#7cc45a','#6ab44e','#8ed268'],e:['#7f9a44','#6e8a3c','#93ac50'],w:['#e6d49a','#dcc688','#f0e2b0'],f:['#8a5448','#7a463e','#9a6452'],v:['#6a8296','#5c7488','#7a94a6']};
const PPAL={h:['#d8b478','#c8a268'],e:['#b89860','#a88850'],w:['#c8a878','#b89868'],f:['#c08a68','#b07a5a'],v:['#a8a4b0','#9894a4']};
const LPAL={h:['#4aa0e0','#6ab8f0','#3a7ab0'],e:['#4a9ab8','#6ab8cc','#5a4a30'],w:['#38a0dc','#5ac0f0','#a88a5a'],f:['#ff7a2a','#ffc04a','#4a2028'],v:['#4a58b8','#6a80e0','#38405a']};
const KPAL={h:['#a0a088','#7a7a68'],e:['#8a7a58','#5e4e38'],w:['#b8b4a0','#8a8474'],f:['#5a3a40','#38222a'],v:['#7a80a0','#4c5070']};
const PT=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.map(hexc)]));const gP=PT(GPAL),pP=PT(PPAL),lP=PT(LPAL),kP=PT(KPAL),plz=['#c8b8a0','#b8a68c','#988870'].map(hexc),brg=['#a8764a','#8a5c38'].map(hexc);
const Ground={m:new Map(),bad:false,
  get(cx,cy,bad){if(bad!==this.bad){this.bad=bad;this.m.clear()}const k=cx+','+cy;let c=this.m.get(k);if(c){this.m.delete(k);this.m.set(k,c);return c}const J=this.job;c=J&&J.k===k&&J.bad===bad?J:this.paint(cx,cy,bad);if(c===J)this.job=null;c.rows(CPX);return this.keep(k,c.c)},
  keep(k,c){this.m.set(k,c);if(this.m.size>54)this.m.delete(this.m.keys().next().value);return c},
  /* paints a few rows at a time, ahead of where you are walking */
  ahead(cx,cy,bad){if(bad!==this.bad)return;const k=cx+','+cy;if(!this.job||this.job.k!==k){this.job=this.paint(cx,cy,bad);this.job.k=k;this.job.bad=bad}if(this.job.rows(22)){this.keep(k,this.job.c);this.job=null}},
  has(cx,cy){return this.m.has(cx+','+cy)},
  paint(cx,cy,bad){const c=cv(CPX,CPX),im=c.g.createImageData(CPX,CPX),D=im.data,X0=cx*CPX,Y0=cy*CPX,T=W.T,R=W.R;
    const jx=(x,y)=>Math.sin(y*.31+Math.sin(x*.13)*2)*2.1+Math.sin(y*.83+x*.2)*.9,jy=(x,y)=>Math.sin(x*.29+Math.sin(y*.12)*2)*2.1+Math.sin(x*.77+y*.2)*.9;
    const tile=(x,y)=>{const a=(x+jx(x,y))/TS|0,b=(y+jy(x,y))/TS|0;return a<0||b<0||a>=MW||b>=MW?ROCK:T[b*MW+a]};
    /* soft noise on a coarse grid keeps this quick */
    const N=[];for(const[s,f]of[[91,22],[92,60],[93,34]]){const w=CPX/4+1,a=new Float32Array(w*w);for(let y=0;y<w;y++)for(let x=0;x<w;x++)a[y*w+x]=noise((X0+x*4)/f,(Y0+y*4)/f,s);N.push(a)}
    const nz=(k,x,y)=>{const w=CPX/4+1,a=N[k],X=x>>2,Y=y>>2,u=(x&3)/4,v=(y&3)/4;return(a[Y*w+X]*(1-u)+a[Y*w+X+1]*u)*(1-v)+(a[Y*w+w+X]*(1-u)+a[Y*w+w+X+1]*u)*v};
    let y0=0;const rows=n=>{const y1=Math.min(CPX,y0+n);for(let y=y0;y<y1;y++)for(let x=0;x<CPX;x++){const wx=X0+x,wy=Y0+y,t=tile(wx,wy),n1=nz(1,x,y),rx=clamp((wx+(n1-.5)*46+(hash(wx>>1,wy>>1,5)-.5)*14)/TS|0,0,MW-1),ry=clamp((wy+(nz(0,x,y)-.5)*46)/TS|0,0,MW-1),k=RK[R[ry*MW+rx]],h=hash(wx,wy,6);let q;
      if(t===GROUND||t===PATH||t===PLAZA){const a=nz(0,x,y);
        if(t===PLAZA){const b=(wx+((wy>>3)&1)*6)%12,l=wy%8;q=b===0||l===0?plz[2]:h>.85?plz[1]:plz[0]}
        else if(t===PATH){q=h>.8?pP[k][1]:pP[k][0];if(tile(wx,wy-2)===GROUND||tile(wx-2,wy)===GROUND)q=pP[k][1]}
        else{q=gP[k][a>.62?2:a<.36?1:0];if(h>.985)q=gP[k][1];else if(h<.012)q=gP[k][2];
          if(k==='h'||k==='e'){const g=hash(wx>>2,wy>>2,8);if(g>.93&&(wx&3)===((wy&3)?1:2)&&(wy&3)<3)q=mix(gP[k][1],[20,50,30],.25)}
          if(k==='f'&&Math.abs(nz(2,x,y)-.5)<.008)q=[60,30,34];if(k==='v'&&Math.abs(nz(2,x,y)-.5)<.007)q=[214,196,110];if(k==='w'&&((wy+Math.sin(wx*.07)*4|0)%14===0)&&a>.5)q=gP.w[1]}
        const up=tile(wx,wy-5);if(up===ROCK)q=mix(q,[20,14,40],.3)}
      else if(t===LIQ){const L=lP[k],u4=tile(wx,wy-6);if(u4!==LIQ&&u4!==BRIDGE)q=u4===ROCK?kP[k][1]:tile(wx,wy-2)!==LIQ?mix(L[2],[255,240,200],.2):L[2];else if(tile(wx,wy-8)!==LIQ||tile(wx+2,wy)!==LIQ||tile(wx-2,wy)!==LIQ||tile(wx,wy+2)!==LIQ)q=L[1];else{const w=Math.sin(wx*.12+Math.sin(wy*.2)*2)+Math.sin(wy*.42);q=w>1.55?L[1]:L[0]}}
      else if(t===ROCK){const K=kP[k],dn=tile(wx,wy+10);if(dn!==ROCK){q=((wx+((wy>>2)&1)*3)%9===0)?mix(K[1],[16,10,30],.4):K[1];if(tile(wx,wy+2)!==ROCK)q=mix(K[1],[16,10,30],.45)}else if(tile(wx,wy+13)!==ROCK||tile(wx-2,wy)!==ROCK||tile(wx,wy-2)!==ROCK)q=mix(K[0],[255,250,220],.28);else q=h>.93?K[1]:nz(0,x,y)>.6?mix(K[0],[255,255,255],.07):K[0]}
      else q=wx%7===0||tile(wx,wy-2)===LIQ||tile(wx,wy+2)===LIQ?brg[1]:brg[0];
      if(bad&&t!==LIQ){const dc=hyp(wx-MC*TS,wy-50.5*TS);if(dc>12*TS){const in_=k==='h'?.52:.66,m=nz(2,x,y)*.7+nz(0,x,y)*.3;if(m>in_)q=mix(q,[58,26,78],m>in_+.05?.55:.38);if(Math.abs(m-in_)<.0045)q=[196,60,168];q=mix(q,[70,50,96],.1)}}
      const i=(y*CPX+x)*4;D[i]=q[0];D[i+1]=q[1];D[i+2]=q[2];D[i+3]=255}
    y0=y1;if(y0<CPX)return false;c.g.putImageData(im,0,0);return true};return{c,rows}}};
/* ---------- the picture of the whole map. A land has no colour until its warden is beaten ---------- */
const MapPic={key:'',c:null,get(){const g=k=>!badTime()||(k==='h'?S.stage>=11:!!S.b[REG[k].boss]),key=RK.map(g).join();if(key===this.key)return this.c;this.key=key;const c=cv(MW,MW),im=c.g.createImageData(MW,MW),D=im.data;
  for(let i=0;i<MW*MW;i++){const k=RK[W.R[i]],t=W.T[i],x=i%MW,y=i/MW|0;let q=t===LIQ?lP[k][0]:t===ROCK?kP[k][0]:t===PATH||t===BRIDGE?pP[k][0]:t===PLAZA?plz[0]:gP[k][noise(x/5,y/5,91)>.55?2:0];if(t===GROUND&&W.sol[i])q=mix(q,k==='f'?[60,30,40]:[30,80,60],.5);
    if(!g(k)&&hyp(x-MC,y-50)>11){const l=q[0]*.3+q[1]*.55+q[2]*.15;q=[l*.72+22,l*.72+22,l*.72+26]}D[i*4]=q[0];D[i*4+1]=q[1];D[i*4+2]=q[2];D[i*4+3]=255}
  c.g.putImageData(im,0,0);return this.c=c}};
