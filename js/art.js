'use strict';
/* ---------- Staffbound's own look: flat colours, crisp light and shadow edges, tinted outlines ----------
   Each shape is lit from the top left by itself. No picture files anywhere. */
const hexc=memo(h=>{if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]});
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const tohex=c=>'#'+c.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
const mixh=memo((a,b,t)=>tohex(mix(hexc(a),hexc(b),t)));
const tones=memo(h=>{const c=hexc(h);return[mix(c,[28,14,58],.38),c,mix(c,[255,246,214],.38)]});
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.g=c.getContext('2d');c.g.imageSmoothingEnabled=false;return c}
function mk(w,h,fn,outline=true){const c=cv(w,h),im=c.g.createImageData(w,h),D=im.data,M=new Uint8Array(w*h);
  const put=(x,y,k)=>{if(x<0||y<0||x>=w||y>=h)return;const i=(y*w+x)*4;D[i]=k[0];D[i+1]=k[1];D[i+2]=k[2];D[i+3]=255};
  /* paint a shape: test(x,y) says what is inside. A colour starting with ! is flat, with no light or shadow */
  const part=(col,x0,y0,x1,y1,test)=>{const flat=col[0]==='!',T=tones(flat?col.slice(1):col);x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(w-1,Math.ceil(x1));y1=Math.min(h-1,Math.ceil(y1));if(x1<x0||y1<y0)return;M.fill(0);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(test(x+.5,y+.5))M[y*w+x]=1;const s=Math.max(1,Math.round(Math.min(x1-x0,y1-y0)/11)),at=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&M[y*w+x];
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(M[y*w+x])put(x,y,flat?T[1]:!at(x+s,y+s*2)?T[0]:!at(x-s,y-s)?T[2]:T[1])};
  const p={w,h,
    px(c,x,y){put(Math.round(x),Math.round(y),hexc(c[0]==='!'?c.slice(1):c))},
    box(c,x,y,a,b){x=Math.round(x);y=Math.round(y);part(c,x,y,x+a-1,y+b-1,(X,Y)=>X>x&&X<x+a&&Y>y&&Y<y+b)},
    el(c,x,y,a,b=a){part(c,x-a,y-b,x+a,y+b,(X,Y)=>((X-x)/a)**2+((Y-y)/b)**2<=1)},
    poly(c,...q){let a=1e9,b=1e9,d=-1e9,e=-1e9;for(let i=0;i<q.length;i+=2){a=Math.min(a,q[i]);d=Math.max(d,q[i]);b=Math.min(b,q[i+1]);e=Math.max(e,q[i+1])}
      part(c,a,b,d,e,(X,Y)=>{let r=false;for(let i=0,j=q.length-2;i<q.length;j=i,i+=2){const yi=q[i+1],yj=q[j+1];if(yi>Y!==yj>Y&&X<(q[j]-q[i])*(Y-yi)/(yj-yi)+q[i])r=!r}return r})},
    line(c,x0,y0,x1,y1,t=1){const dx=x1-x0,dy=y1-y0,L=dx*dx+dy*dy||1,R=t/2+.15;part(c,Math.min(x0,x1)-t,Math.min(y0,y1)-t,Math.max(x0,x1)+t,Math.max(y0,y1)+t,(X,Y)=>{const u=clamp(((X-.5-x0)*dx+(Y-.5-y0)*dy)/L,0,1);return hyp(X-.5-x0-dx*u,Y-.5-y0-dy*u)<=R})},
    path(c,q,t=1){for(let i=0;i+3<q.length;i+=2)this.line(c,q[i],q[i+1],q[i+2],q[i+3],t)},
    /* the magenta cracks that every corrupted thing carries */
    crack(...q){for(let i=0;i+3<q.length;i+=2)this.line('!#ff4fc3',q[i],q[i+1],q[i+2],q[i+3],1)}};
  fn(p);
  if(outline){const A=new Uint8Array(w*h);for(let i=0;i<w*h;i++)A[i]=D[i*4+3]?1:0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(A[y*w+x])continue;for(const[a,b]of[[0,1],[0,-1],[1,0],[-1,0]]){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<w&&Y<h&&A[Y*w+X]){const i=(Y*w+X)*4;put(x,y,mix([D[i],D[i+1],D[i+2]],[14,8,30],.74));break}}}}
  c.g.putImageData(im,0,0);return c}
function recolor(s,f){const c=cv(s.width,s.height),im=s.g.getImageData(0,0,s.width,s.height),D=im.data;for(let i=0;i<D.length;i+=4)if(D[i+3]){const k=f(D[i],D[i+1],D[i+2]);D[i]=k[0];D[i+1]=k[1];D[i+2]=k[2]}c.g.putImageData(im,0,0);return c}
const whiteOf=s=>s.wh||(s.wh=recolor(s,()=>[255,252,240]));
const sickOf=s=>s.sk||(s.sk=recolor(s,(r,g,b)=>mix([r,g,b],[52,26,74],.34)));
const goldOf=s=>s.go||(s.go=recolor(s,(r,g,b)=>{const l=(r*.35+g*.5+b*.15)/255;return l<.16?[72,44,20]:l<.4?mix([110,66,20],[214,146,34],(l-.16)/.24):l<.7?mix([214,146,34],[255,214,84],(l-.4)/.3):mix([255,214,84],[255,252,224],(l-.7)/.3)}));
const flipOf=s=>{if(s.fp)return s.fp;const c=cv(s.width,s.height);c.g.translate(s.width,0);c.g.scale(-1,1);c.g.drawImage(s,0,0);return s.fp=c};

const ECOL={fire:'#ff7a2e',water:'#38a8f0',earth:'#8cc63f',volt:'#ffd93b'},ECOL2={fire:'#ffe07a',water:'#d6f6ff',earth:'#f0e29a',volt:'#ffffff'},EDARK={fire:'#8a2416',water:'#1c4a9a',earth:'#5a4028',volt:'#6a4a9a'};

/* ---------- people. dir 0 down, 1 up, 2 side. Feet stand at 14,33 of a 28 by 36 picture ---------- */
const SKINS=['#ffdcb8','#f2c094','#d99a68','#b0713f','#83502c','#5c3620'],HAIRC=['#3a2a24','#1c1a28','#8a4a24','#d8902e','#f4d878','#c8402e','#e8e8f0','#5a7ae0','#d868a8','#48a878'];
const HSTY=['short','spiky','long','puffy','braid','bald'],ROBEC=['#3a6ad8','#c83a3a','#3a9a58','#8a48c0','#e08a28','#2a8a9a','#d85a90','#4a4a62','#f0f0e8'];
const HATS=['none','wizard','hood','band','cap','crown','leaf','goggles','bigstar'],HATN={none:'No hat',wizard:'Wizard hat',hood:'Hood',band:'Headband',cap:'Baker cap',crown:'Little crown',leaf:'Leaf wreath',goggles:'Goggles',bigstar:'Star hat'};
const person=memo((sk,hs,hc,rb,hat,dir,f,x='')=>mk(28,36,p=>{
  const kid=x.includes('kid'),y=kid?5:0,b=f===1||f===3?1:0,st=[0,2,0,-2,0][f],S=sk,trim=x.includes('ash')?'#f0b040':mixh(rb,'#fff4c8',.55),dk=mixh(rb,'#1a1030',.45),mask=x.includes('hollow');
  const eye=mask?'!#ff4fc3':'!#2a1a30',bt=mask?'#1a1424':'#5a3a28',H=20+y+b;
  /* boots */
  if(dir===2){p.box(bt,12+st,30,4,4);p.box(bt,12-st,30,4,4)}else{p.box(bt,9,30-(st>0?1:0),4,4);p.box(bt,15,30-(st<0?1:0),4,4)}
  /* robe */
  if(dir===2){p.poly(rb,10,H-3,18,H-3,20,32,8,32);p.line(trim,8,31,19,31,1);p.box(dk,10,H+4,8,2)}
  else{p.poly(rb,9,H-3,19,H-3,22,32,6,32);p.line(trim,7,31,20,31,1);if(dir===0){p.line(trim,14,H-1,14,30,1);p.box(dk,9,H+4,10,2);p.px(trim,13,H+4);p.px(trim,14,H+4)}else p.box(dk,9,H+4,10,2)}
  if(x.includes('apron')&&dir===0)p.box('#f4efe0',10,H+4,8,7);
  /* arms */
  if(dir===2){p.line(mixh(rb,'#1a1030',.15),14,H,17,H+5-(f===4?5:0),4);p.el(S,18,H+6-(f===4?6:0),1.8)}
  else{p.line(rb,8,H,6,H+5+(st>0?1:0),4);p.line(rb,20,H,22,H+5-(f===4?6:0)+(st<0?1:0),4);p.el(S,6,H+7,1.7);p.el(S,22,H+7-(f===4?7:0),1.7)}
  /* head */
  const h=11+y+b;p.el(S,14,h,6,5.6);
  if(dir===0){p.px(eye,11,h+1);p.px(eye,11,h+2);p.px(eye,16,h+1);p.px(eye,16,h+2);p.px(mixh(S,'#e85a5a',.4),10,h+3);p.px(mixh(S,'#e85a5a',.4),17,h+3);if(x.includes('beard')){p.poly(hc,9,h+3,19,h+3,14,h+11)}if(x.includes('glass')){p.box('!#e8d8a0',10,h,3,1);p.box('!#e8d8a0',15,h,3,1)}
    if(mask){p.poly('#f0ecf8',8,h-3,14,h-5,14,h+5,9,h+3);p.box('!#1a0a24',10,h,2,3);p.crack(12,h-4,13,h,11,h+4)}}
  if(dir===2){p.px(eye,17,h+1);p.px(eye,17,h+2);if(x.includes('beard'))p.poly(hc,14,h+2,20,h+2,17,h+10)}
  /* hair */
  if(hs!=='bald'){
    if(dir===1)p.el(hc,14,h-.5,6.4,hs==='long'||hs==='braid'?7:5.8);
    else if(dir===0)p.poly(hc,7.5,h+(hs==='short'?0:2),8,h-4,11,h-7,17,h-7,20,h-4,20.5,h+(hs==='short'?0:2),18.5,h-1,16,h-3,12,h-2,9.5,h-1);
    else p.poly(hc,8,h+4,8,h-4,11,h-7,17,h-7,20,h-4,19,h-2,15,h-2,13,h+1,12,h+4);
    if(hs==='spiky')for(const[a,c]of[[8,-6],[11,-9],[15,-10],[19,-7]])p.poly(hc,a-2,h-3,a+3,h-4,a+(a<14?-1:2),h+c-1);
    if(hs==='long'){if(dir===0){p.box(hc,7,h-1,3,9);p.box(hc,18,h-1,3,9)}else if(dir===2)p.box(hc,8,h-2,5,11);else p.box(hc,9,h,10,9)}
    if(hs==='puffy')for(const[a,c]of[[8,-2],[10,-6],[14,-7.5],[18,-6],[20,-2]])p.el(hc,a,h+c,3);
    if(hs==='braid'){const bx=dir===2?9:dir===1?14:20;for(let i=0;i<4;i++)p.el(hc,bx,h+2+i*3,2);p.px('#ff6a6a',bx,h+13)}}
  /* hat */
  const hh=mixh(rb,'#1a1030',.2);
  if(hat==='wizard'){p.el(hh,14,h-4,10,2.4);p.poly(hh,8,h-4,20,h-4,dir===2?11:17,h-11,dir===2?8:19,h-10);p.line(trim,9,h-5,19,h-5,1)}
  if(hat==='hood'){if(dir===1)p.el(hh,14,h,7.4,7.4);else if(dir===0)p.poly(hh,6,h+5,6,h-4,14,h-10,22,h-4,22,h+5,19,h+4,19,h-2,14,h-4,9,h-2,9,h+4);else p.poly(hh,7,h+6,7,h-4,13,h-10,21,h-4,19,h-2,15,h-2,14,h+6)}
  if(hat==='band')p.box('#e8503a',8,h-4,12,2);
  if(hat==='cap'){p.el('#fbf6ea',14,h-7,7,4);p.box('#e8dcc4',9,h-5,10,2)}
  if(hat==='crown'){p.poly('#ffcf3a',9,h-4,8,h-10,11,h-7,14,h-11,17,h-7,20,h-10,19,h-4);p.px('#ff5a6a',14,h-6)}
  if(hat==='leaf')for(let i=0;i<6;i++)p.el(i%2?'#6ab84a':'#4a9a3a',8+i*2.4,h-5-Math.sin(i/5*3.1)*1.6,2,1.4);
  if(hat==='goggles'){p.box('#6a4a30',8,h-5,12,2);if(dir!==1){p.el('#8ae0ff',dir===2?17:11,h-5,2.4);if(!dir)p.el('#8ae0ff',17,h-5,2.4)}}
  if(hat==='bigstar'){p.el('#3a3a8a',14,h-4,10,2.4);p.poly('#3a3a8a',8,h-4,20,h-4,15,h-11);p.poly('!#ffe05a',14,h-9,15,h-7,17,h-7,15,h-6,16,h-4,14,h-5,12,h-4,13,h-6,11,h-7,13,h-7)}
}));
const lookSpr=(L,dir,f)=>person(SKINS[L.sk]||L.sk,HSTY[L.hs]||L.hs,HAIRC[L.hc]||L.hc,ROBEC[L.rb]||L.rb,HATS[L.hat]||L.hat,dir,f,L.x||'');
/* staffs: one shape for each element, richer with every tier */
const staffSpr=memo((el,t)=>mk(16,34,p=>{const w=['#8a5a34','#8a5a34','#6a4a8a','#4a5a78','#f0c040'][t-1],c=ECOL[el],d=ECOL2[el];p.line(w,8,12,8,32,2);if(t>1)p.box(d,7,20,3,1);if(t>2){p.box(d,7,24,3,1);p.box(d,7,16,3,1)}
  if(el==='fire'){p.line(w,8,12,4,7,2);p.line(w,8,12,12,7,2);p.poly(c,8,1,11,6,10,10,6,10,5,6);p.el('!'+d,8,8,1.4)}
  if(el==='water'){p.path(w,[8,12,4,9,4,4,8,2,12,4],2);p.el(c,8,7.5,2.8);p.px(d,7,6)}
  if(el==='earth'){p.poly(w,4,13,8,10,12,13,10,15,6,15);p.poly(c,8,2,12,6,10,11,6,11,4,6);p.line('!'+d,8,4,8,9,1)}
  if(el==='volt'){p.line(w,8,12,8,4,2);p.line('#c8783a',5,10,11,9,1);p.line('#c8783a',5,7,11,6,1);p.poly(c,10,0,3,7,7,7,5,13,13,5,9,5)}
  if(t>3){p.px('#fff',3,3);p.px('#fff',13,5)}}));

/* ---------- pets. s = growth 0,1,2. f 0-1 walking, 2 attacking. Drawn facing right, feet near the bottom middle ---------- */
const petSpr=memo((k,s,f)=>{const z=1+s*.2,W=36,X=v=>18+(v-18)*z,Y=v=>33+(v-33)*z,b=f===1?1:0,a=f===2;return mk(W,36,p=>{
  const E=(c,x,y,r,q=r)=>p.el(c,X(x),Y(y),r*z,q*z),P=(c,...q)=>p.poly(c,...q.map((v,i)=>i%2?Y(v):X(v))),L=(c,x,y,x2,y2,t=2)=>p.line(c,X(x),Y(y),X(x2),Y(y2),Math.max(1,t*z)),eye=(x,y)=>{p.px('!#1a1024',X(x),Y(y));p.px('!#1a1024',X(x),Y(y)+1);p.px('!#ffffff',X(x)+1,Y(y))};
  const legs=(c,xs)=>xs.forEach((x,i)=>L(c,x,28,x+(i%2?b:-b)*2,32,2));
  ({fox(){P('#ff8a3a',10,27,3,24-b,2,16,8,20);P('!#ffe07a',4,22,2,16,7,20);legs('#5a2a20',[13,16,21,23]);E('#ff8a3a',17,26,6.5,3.6);E('#ff8a3a',24,21,4.6,4);P('#ff8a3a',21,19,21,13,25,17);P('#c8501e',24,18,27,13,28,19);P('#fff0dc',25,22,31,23,25,25);p.px('!#1a1024',X(30),Y(22));eye(25,20);if(s)P('!#ffd040',12,23,14,18,16,23);if(s>1)P('!#ffd040',16,22,19,17,20,22)},
  dragon(){P('#d8402e',12,28,4,31,3,27,9,25);const w=a?-3:b*2;P('#ffb03a',14,22,7,13+w,4,17+w,9,23);legs('#a82a20',[14,17,20,22]);E('#e8503a',17,26,6,4.6);E('#ffd890',18,28,4,2.6);E('#e8503a',24,19,5,4.4);P('#e8503a',26,18,32,20,31,23,25,23);P('#ffe0a0',21,16,19,10,23,15);if(s)P('#ffe0a0',24,15,23,9,26,15);eye(26,18);if(a)P('!#ffe07a',32,20,36,18,35,24)},
  phoenix(){const w=a?-5:b*3;P('#ffb02e',12,24,3,30,6,24,4,20);P('#ff6a2a',15,22,8,12+w,14,14+w,19,21);L('#d88a20',16,29,16,33,1);L('#d88a20',20,29,20,33,1);E('#ffc83a',18,24,5.6,5.4);E('#ffd95a',22,17,4.4,4);P('#ff6a2a',20,14,17,8,22,11,23,7,25,13);P('#e87820',26,17,30,18,26,20);eye(23,16);if(s>1)P('#ff6a2a',11,26,1,34,8,29)},
  otter(){L('#6a4a34',10,28,4,25+b,3);legs('#5a3c2a',[13,16,21,23]);E('#8a6244',17,26,7,4);E('#e8d0a8',19,28,4,2);E('#8a6244',25,20,4.8,4.2);E('#e8d0a8',28,22,2.8,2.2);p.px('!#1a1024',X(30),Y(21));E('#6a4a34',22,16.5,1.5);eye(26,19);E('#ff9ac0',a?32:21,a?18:24,2.4,2);if(s)L('#48b8f0',20,24,24,25,2)},
  turtle(){legs('#4aa88a',[11,15,21,25]);if(!a){E('#5ac8a0',28,25,4,3.4);eye(29,24)}P('#2a6ab0',7,28,9,20,14,16,21,16,26,20,28,28);P('#58b0e8',12,26,13,20,17,18,17,26);P('#58b0e8',19,26,19,18,23,20,24,26);if(s)for(const x of[11,17,23])P('#d6f6ff',x-1,18,x+1,12,x+3,18)},
  axolotl(){L('#ff9ac8',10,27,3,24+b,4);legs('#e87ab0',[12,16,21,24]);E('#ffb0d8',16,27,7,3.4);E('#ffb0d8',25,23,6,5);for(const[x,y]of[[20,15],[17,18],[17,22]])L('#ff5a90',21,y+3,x,y-(b?1:0),1.6);p.px('!#1a1024',X(24),Y(22));p.px('!#1a1024',X(29),Y(22));L('!#c84a80',25,25,28,25,1);if(s)E('#58c8f0',14,24,2,1.4);if(s>1)E('#58c8f0',18,24,2,1.4)},
  mole(){E('#5a4638',16,27,8,5.6);E('#6a5444',24,25,5.4,4.8);P('#ffb0b0',28,23,33,25,28,27);for(const x of[15,25]){P('#f0d8b8',x-3,30,x+4,30,x+5,34,x-3,34)}L('!#1a1024',24,23,26,23,1);if(s)P('#d8a03a',18,22,26,18,29,22);if(s>1)E('!#fff4b0',26,20,1.6)},
  golem(){p.box('#7a8a6a',X(12),Y(28),5*z,5*z);p.box('#7a8a6a',X(21),Y(28)-b,5*z,5*z);P('#94a47c',9,29,10,18,16,15,25,17,28,24,26,30);P('#7ab84a',10,19,16,14,24,16,18,19);p.box('!#2a2a20',X(17),Y(21),8*z,4*z);p.px('!#f0e29a',X(19),Y(23));p.px('!#f0e29a',X(23),Y(23));if(s)P('#c8d8a0',13,16,12,9,17,14);if(s>1)P('#c8d8a0',20,15,23,8,24,16)},
  deer(){legs('#a8683a',[13,15,21,23]);E('#c8844a',17,25,6,3.8);for(const[x,y]of[[14,23],[17,22],[19,24]])p.px('#fff0dc',X(x),Y(y));L('#c8844a',22,24,24,18,4);E('#d8945a',26,17,4,3.2);p.px('!#1a1024',X(29),Y(18));P('#d8945a',22,16,18,13,23,14);P('#7ab84a',24,14,22,9,26,12);eye(26,16);if(s){L('#7a5a34',24,14,21,8,1);L('#7a5a34',26,14,28,8,1)}if(s>1){E('#ff9ac0',21,7,2);E('#ff9ac0',28,7,2)}E('#fff0dc',11,24,1.8)},
  ferret(){P('#ffe05a',9,27,2,20,6,21,4,15,12,24);legs('#5a4a40',[12,15,22,24]);E('#f4e4c0',17,27,8,3);E('#f4e4c0',26,23,4.4,3.6);P('#5a4a50',24,21,30,21,29,24,24,24);p.px('!#ffe05a',X(27),Y(22));E('#f4e4c0',24,19,1.6);if(s)L('#ffd93b',12,25,18,24,1.4);if(s>1)P('#ffd93b',17,24,20,19,20,24)},
  owl(){const w=a?-6:b*3;P('#4a4a8a',15,20,5,15+w,6,24+w,14,27);E('#5a5aa0',18,23,6,7);E('#e0e0f8',20,26,3.4,4);E('#5a5aa0',19,15,5.6,4.6);P('#5a5aa0',14,13,12,6,18,11);P('#5a5aa0',21,11,25,6,24,13);E('!#ffe05a',18,15,2);E('!#ffe05a',23,15,2);p.px('!#1a1024',X(18),Y(15));p.px('!#1a1024',X(23),Y(15));P('#ff9a3a',20,17,22,17,21,20);if(s)P('!#ffe05a',18,22,16,26,19,25,17,29,22,24,19,24)},
  jelly(){for(let i=0;i<4;i++)p.path('#b8a0ff',[X(12+i*4),Y(22),X(11+i*4+(i+b)%2*2),Y(27),X(13+i*4-(i+b)%2*2),Y(a?34:32)],1);P('#8a78f0',8,22,9,14,14,9,22,9,27,14,28,22);E('!#d8d0ff',14,14,2.6,2);E('!#ffe05a',18,18,3,2);p.px('!#1a1024',X(16),Y(20));p.px('!#1a1024',X(21),Y(20));if(s)P('!#ffe05a',18,9,16,4,20,6,19,2);if(s>1){E('#ffe05a',10,23,1.4);E('#ffe05a',26,23,1.4)}}})[k]()})});

/* ---------- monsters. f 0-1 moving, 2 winding up or attacking. All face right, feet at the bottom middle ---------- */
const foeSpr=memo((k,f)=>{const b=f===1?1:0,a=f===2,I='#2a1838',M='!#ff4fc3';const A={
  scarecrow:[34,42,p=>{p.line('#7a5434',17,26,17,40,2);p.line('#a8743c',5,20-(a?6:b),29,20+(a?-6:b),2);p.poly('#c8a04a',4,17,1,24,8,23);p.poly('#c8a04a',30,17,33,24,26,23);p.poly('#b84a3a',10,18,24,18,26,30,8,30);p.box('#e8c86a',13,24,4,4);p.el('#e8d09a',17,12+b,6,6);p.line('!#3a2418',13,10+b,15,12+b);p.line('!#3a2418',15,10+b,13,12+b);p.line('!#3a2418',19,10+b,21,12+b);p.line('!#3a2418',21,10+b,19,12+b);p.line('!#3a2418',13,16+b,21,16+b);p.poly('#6a4a2a',7,8+b,27,8+b,20,1+b,14,2+b)}],
  root:[34,38,p=>{p.path('#6a4a30',[12,24,6,30+b*2,5,36],3);p.path('#6a4a30',[17,26,16,32,18-b*2,36],3);p.path('#6a4a30',[22,24,28,30-b*2,30,36],3);p.poly('#8a6440',8,26,10,8,14,11,17,5,20,10,25,7,26,26);p.el('#c89a64',18,8,6,2.4);p.poly('!'+I,12,15,16,17,12,20);p.poly('!'+I,24,15,20,17,24,20);p.px(M,13,17);p.px(M,23,17);p.poly('!'+I,13,22,23,22,20,a?27:24,16,a?27:24);p.path('#7a5636',[25,16,31,12-(a?5:0),33,8-(a?5:0)],2);p.el('#6ab04a',32,8-(a?5:0),2.6,2);p.crack(10,12,13,15,11,22)}],
  hand:[32,42,p=>{const q=a?4:0;p.poly('#4a7a34',10,41,12,26,21,26,24,41);p.poly('#5a9440',7,26,9,17,23,17,26,25,21,30,11,30);for(const[x,y,x2,y2]of[[9,18,5+q,8+q],[13,17,12+q/2,4+q],[18,17,19,3+q],[23,18,26-q,7+q]]){p.line('#5a9440',x,y,x2,y2,4);p.el('#ff9ac0',x2,y2,1.8)}p.line('#5a9440',25,25,30-q,19,4);p.el(M,16,23,3,2.4);p.el('!#2a1838',16,23,1.2);p.crack(12,38,15,33,13,29)}],
  menhir:[36,48,p=>{const y=b;p.poly('#8a8a78',8,45,10,34+y,27,33+y,29,45);p.poly('#a0a08a',6,31+y,9,19+y,26,18+y,31,30+y);p.poly('#b4b49a',11,16,14,4,23,3,27,15);p.line(M,9,32+y,28,32+y,1);p.line(M,12,17+y/2,25,17+y/2,1);p.poly('!'+(a?'#ff4fc3':'#f0e29a'),18,7,21,10,18,13,15,10);p.path('!#5a6a40',[13,23+y,17,26+y,23,22+y],1);p.poly('#6aa03a',6,31+y,8,26+y,13,30+y)}],
  angler:[40,36,p=>{p.box('#c87a4a',14,28,3,6-b);p.box('#c87a4a',22,28,3,5+b);p.poly('#c87a4a',12,33,18,35,12,35);p.poly('#c87a4a',21,33,27,35,21,35);p.poly('#2a5a7a',9,18,1,11,3,26);p.poly('#3a7a9a',7,18,14,10,26,9,33,16,32,27,20,31,10,27);p.poly('!'+I,20,a?17:20,34,a?14:18,32,a?28:25,21,a?28:25);for(let i=0;i<4;i++){p.poly('!#fff',21+i*3,a?17:20,23+i*3,a?17:20,22+i*3,a?21:23);}p.el('!#fff4c0',23,14,2.6);p.px('!#1a1024',24,14);p.path('#2a5a7a',[20,10,24,3,31,3],1);p.el(a?M:'!#ffe86a',33,5,3);p.crack(10,16,14,19,12,25)}],
  heron:[36,50,p=>{p.path('#d89a4a',[16,32,13+b*2,40,16,48],2);p.path('#d89a4a',[20,32,23-b*2,40,20,48],2);p.poly('#5a78a8',4,30,10,20,22,20,26,28,18,34);p.poly('#3a5484',3,31,9,24,18,26,10,34);if(a){p.path('#8aa8d0',[22,22,27,16,28,22],4);p.poly('#ffb03a',27,20,36,32,26,25);p.el('#8aa8d0',27,21,3)}else{p.path('#8aa8d0',[22,22,26,15,22,8],4);p.el('#8aa8d0',24,7,4,3.4);p.poly('#ffb03a',26,5,36,9,26,9);p.poly('!'+I,22,4,14,1,22,6);p.px(M,25,6)}p.crack(9,24,14,27,20,25)}],
  urn:[34,42,p=>{const t=a?4:0;p.poly('#3a94c8',7+t,8,14+t,1,17+t,8);p.poly('#58b8e8',20+t,8,24+t,0,28+t,9);p.poly('#c8a87a',9+t,8,27+t,8,25+t,13,11+t,13);p.poly('#d8b88a',11,13,25,13,31,22,26,36,10,36,5,22);p.box('#a88458',11,36,14,4);p.path('#3a6ab0',[7,20,12,23,17,20,22,23,29,20],2);p.poly('!'+I,11,26,16,28,11,30);p.poly('!'+I,25,26,20,28,25,30);p.path('#a88458',[7,17,2,20,5,27],2);p.path('#a88458',[29,17,34,20,31,27],2);p.crack(20,14,18,19,21,24)}],
  candle:[30,44,p=>{p.el('#c89a4a',15,40,10,3);p.poly('#f4e8d0',8,38,9,18,21,18,22,38);p.poly('#fff8e8',7,24,8,17,14,16,13,27,10,30);p.poly('#fff8e8',18,17,23,18,22,31,19,28);p.line('#3a2a20',15,17,15,13,1);const s=a?3:0;p.poly('!#ff7a2e',15,1-s+b,21,10,18,15,12,15,9,10);p.poly('!#ffe07a',15,6-s+b,18,11,15,14,12,11);p.box('!'+I,11,23,2,4);p.box('!'+I,17,23,2,4);p.el('!'+I,15,31,2,a?3:1.4);p.line('#f4e8d0',8,29,3,32-(a?8:0),3);p.line('#f4e8d0',22,29,27,32-(a?8:0),3);p.crack(20,20,17,29,20,36)}],
  salam:[46,26,p=>{p.path('#b8382a',[12,16,5,14+b*2,2,8],4);p.poly('!#ffb03a',2,10,0,2,6,6);for(const x of[14,28])p.line('#8a2a20',x,17,x-3+(x%4?b:-b)*2,24,3);p.poly('#d84a30',9,16,16,11,32,11,37,15,32,20,15,20);for(let i=0;i<5;i++)p.poly('!#ffb03a',15+i*4,12,17+i*4,6-(a?3:0)+(i%2),19+i*4,12);p.poly('#d84a30',31,12,39,9,45,14,43,a?18:17,32,19);p.poly('!'+I,36,16,45,15,43,a?21:17,37,a?21:17);p.px(M,38,12);p.px('!#fff',39,12);p.crack(14,17,20,15,26,18)}],
  brazier:[34,40,p=>{p.path('#4a4a5a',[12,24,6+b,38],2);p.path('#4a4a5a',[22,24,28-b,38],2);p.path('#4a4a5a',[17,26,17,38-b],2);p.poly('#5a5a6e',3,16,31,16,26,27,8,27);p.box('#7a7a90',3,14,28,3);const s=a?4:0;p.poly('!#ff5a26',5,14,8,4-s,12,9,16,1-s,20,8,26,3-s,29,14);p.poly('!#ffd040',10,14,13,8-s,17,6-s,20,11,24,14);p.box('!#ffe07a',11,19,3,3);p.box('!#ffe07a',20,19,3,3);p.line('!'+I,12,24,22,24,1);p.crack(7,17,10,22,9,26)}],
  coil:[30,46,p=>{p.poly('#5a6478',5,44,8,38,22,38,25,44);for(let i=0;i<5;i++)p.el(i%2?'#c8783a':'#e8984a',15+(b?Math.sin(i)*1.4:0),36-i*4.6,8-i*.9,2.6);p.line('#8a94a8',15,38,15,14,2);p.el('#c8d0e0',15,9,8,7);p.el('!'+(a?'#ff4fc3':'#ffe05a'),15,9,4);p.el('!#2a1838',15,9,1.6);if(a){p.path('!#fff8a0',[7,7,3,3,4,8,0,6],1);p.path('!#fff8a0',[23,7,27,3,26,8,30,5],1)}p.crack(9,13,11,9,8,6)}],
  kite:[46,44,p=>{const s=b*2;p.path('#e8e0f0',[13,28,8,34+s,14,38-s,6,43],1);p.poly('#ff6a5a',8,33+s,11,36+s,6,37+s);p.poly('#4ad0c0',12,37-s,16,40-s,11,41-s);p.poly('#4a5aa8',11,29,15,8,36,4,34,24);p.poly('#6a7ad0',11,29,24,16,15,8);p.poly('#ffd93b',34,24,24,16,36,4);p.line('#2a2a4a',11,29,36,4,1);p.line('#2a2a4a',15,8,34,24,1);p.el('!#fff',22,12,2.6);p.el('!#fff',29,16,2.6);p.px(a?M:'!#1a1024',23,13);p.px(a?M:'!#1a1024',30,17);p.crack(17,22,21,20,20,25)}],
  hound:[44,34,p=>{p.path('!#ffe05a',[10,18,4,14,7,12,1,6],2);const l=b?3:0;p.path('#3a4468',[13,20,10-l,26,13-l,32],3);p.path('#3a4468',[17,21,18+l,26,15+l,32],3);p.path('#3a4468',[27,20,26-l,26,29-l,32],3);p.path('#3a4468',[30,19,33+l,25,31+l,32],3);p.poly('#5a68a0',9,15,20,17,31,11,34,18,28,22,18,20,11,23);p.poly('!#ffe05a',13,15,18,8,18,14,24,6,24,13,30,5,30,12);p.poly('#5a68a0',29,14,32,6,36,9,43,13,42,a?14:16,34,18);p.poly('!'+I,36,15,43,14,41,a?20:16,36,a?20:16);p.px(M,36,11);p.px(M,37,11);p.crack(12,18,18,19,22,16)}],
  hollow:[32,44,p=>{p.poly('#4a3a5e',6,42,10,18,22,18,27,42,23,39,20,42,16,39,12,42,9,39);p.poly('#5e4a78',8,22,9,8,16,3,23,8,25,22,16,25);p.poly('#f4f0fa',11,9,21,9,21,17,16,22,11,17);p.box('!#1a0a24',12,12,3,2);p.box('!#1a0a24',18,12,3,2);p.line('!#1a0a24',15,18,18,18,1);p.crack(19,9,17,13,20,16);p.line('#5e4a78',9,25,4,31-(a?12:b),4);p.line('#5e4a78',23,25,29,31-(a?12:b),4);if(a)p.el(M,16,30,3)}],
  lamp:[30,56,p=>{p.poly('#3a3a50',9,54,12,48,18,48,21,54);const x=a?20:15+b;p.path('#4a4a64',[15,49,13,34,x-2,20],3);p.line('#4a4a64',13,34,6,40-b,2);p.line('#4a4a64',13,34,22,39+b,2);p.poly('#4a4a64',x-8,17,x-6,5,x+6,5,x+8,17);p.poly('!'+(a?'#ff4fc3':'#8a6ad0'),x-5,16,x-4,7,x+4,7,x+5,16);p.poly('#4a4a64',x-7,5,x,0,x+7,5);p.px('!#fff',x-2,11);p.px('!#fff',x+2,11);p.box('#4a4a64',x-8,16,17,2)}],
  blot:[40,34,p=>{p.el('#241232',20,28,17+b,5);if(a){for(const[x,y,x2]of[[10,28,4],[16,27,14],[24,27,26],[30,28,36]]){p.path('#241232',[x,y,x2,16,x2+2,5],4);p.el(M,x2+2,5,1.4)}p.el('#3a1e50',20,24,8,6)}else{p.el('#3a1e50',20,24,9,6-b);p.poly('#3a1e50',13,22,14,14+b,18,20);p.poly('#3a1e50',27,22,26,15-b,22,20)}p.el('!#fff',16,24,2.4);p.el('!#fff',24,24,2.4);p.px('!#1a0a24',17,24);p.px('!#1a0a24',24,24);p.crack(8,29,14,30,19,28)}]};
  const q=A[k];return mk(q[0],q[1],q[2])});

/* ---------- the four wardens ---------- */
const bossSpr=memo((k,f)=>{const b=f===1?1:0,a=f===2,I='#22122e',M='!#ff4fc3',B={
  gnarl:[118,112,p=>{for(const[x,x2,d]of[[42,26,b],[50,44,-b],[66,74,b],[76,94,-b]])p.path('#5a4028',[x,78,x2,94+d*2,x2+(x2<58?-6:6),110],9);
    p.path('#6a4c30',[34,52,14,a?30:58,6,a?14:76],10);p.path('#6a4c30',[84,52,104,a?30:58,112,a?14:76],10);for(const s of[-1,1])for(const d of[-6,0,6])p.line('#6a4c30',59+s*53,a?14:76,59+s*(55+d*.4),(a?4:88)+Math.abs(d)*(a?.6:-.5),3);
    p.poly('#7a5836',30,86,34,44,44,28,74,28,86,44,90,86,60,92);for(const[x,y,r]of[[24,26,17],[94,26,17],[42,14,16],[76,14,16],[59,20,20]])p.el('#4a8a38',x,y,r,r*.74);for(const[x,y]of[[30,18],[52,10],[84,20],[70,24],[40,24]])p.el('#8cc63f',x,y,5,3);
    p.poly('!'+I,38,46,52,50,48,57,39,54);p.poly('!'+I,82,46,68,50,72,57,81,54);p.el(M,46,52,2.6);p.el(M,74,52,2.6);p.poly('!'+I,42,66,60,62,78,66,72,a?84:76,48,a?84:76);p.el('!#ffd070',60,a?76:71,6,4);p.crack(36,60,42,66,38,76,44,84);p.crack(84,58,78,64,83,74)}],
  tide:[124,112,p=>{p.el('#1c5a90',62,100,50,11);p.el('#48a8e0',62,97,40,6);const N=(x0,x1,x2,y,d,c)=>{p.path(c,[x0,96,x1,66,x2,y+12],13);for(let i=0;i<4;i++)p.line('#bfeee0',lerp(x1,x2,i/4)-5,lerp(66,y+16,i/4),lerp(x1,x2,i/4)+5,lerp(66,y+16,i/4)+1,1);
      const s=d;p.poly(c,x2-9*s,y+16,x2-8*s,y,x2+6*s,y-3,x2+20*s,y+6,x2+19*s,y+(a?9:11),x2,y+18);p.poly('!'+I,x2+6*s,y+10,x2+20*s,y+8,x2+17*s,y+(a?20:13),x2+4*s,y+(a?20:14));p.poly('#ff7ab0',x2-8*s,y+2,x2-18*s,y-9,x2-3*s,y-2);p.poly('#ff7ab0',x2-9*s,y+10,x2-20*s,y+6,x2-8*s,y+4);p.el('!#fff4a0',x2+5*s,y+3,3);p.px('!#1a1024',x2+6*s,y+3);p.px('!#1a1024',x2+6*s,y+4)};
    N(44,24,24,38-b*2,-1,'#2a7aa8');N(80,100,100,38+b*2,1,'#2a7aa8');N(62,52,60,16+b*2,1,'#3a9ac0');p.crack(58,84,54,74,60,66);p.crack(34,80,28,72);p.crack(88,82,95,74)}],
  lion:[124,96,p=>{p.path('#b8582a',[24,54,10,46+b*3,6,28],6);p.poly('!#ff8a2e',6,32,-2,14,6,18,10,6,16,22,12,32);
    for(const[x,d]of[[32,b],[46,-b],[78,b],[90,-b]]){p.line('#c8682e',x,64,x+d*4,88,11);p.box('#e8a050',x+d*4-6,86,15,7)}p.poly('#d87a34',20,50,34,40,74,38,92,50,88,70,32,72);p.poly('#5a4a54',38,42,60,38,62,64,40,68);for(let i=0;i<3;i++)p.box('!#ffb03a',43,46+i*7,14,3);
    const n=13;for(let i=0;i<n;i++){const t=i/n*TAU,r=a?36:31+((i+b)%2)*4;p.poly('!#ff5a1e',86+Math.cos(t-.3)*17,42+Math.sin(t-.3)*17,86+Math.cos(t)*r,42+Math.sin(t)*r,86+Math.cos(t+.3)*17,42+Math.sin(t+.3)*17)}p.el('!#ffa030',86,42,22);p.el('!#ffe07a',86,42,18);
    for(const x of[72,100])p.el('#d87a34',x,28,5);p.el('#e8a050',86,43,17,16);p.el('#fff0d0',86,52,10,7);p.poly('!'+I,81,45,91,45,86,50);p.poly('!'+I,79,54,93,54,91,a?66:57,81,a?66:57);p.poly('!#fff',80,54,84,54,82,59);p.poly('!#fff',88,54,92,54,90,59);p.poly('!'+I,73,34,83,40,82,44,74,41);p.poly('!'+I,99,34,89,40,90,44,98,41);p.el(M,79,40.5,2);p.el(M,93,40.5,2);p.poly('!#ffe07a',86,28,89,33,86,38,83,33);p.crack(76,32,82,36,78,48)}],
  spider:[128,92,p=>{const L=(s,i)=>{const d=((i+(b?1:0))%2)*3;const X=v=>64+s*v;p.path('#4a5478',[X(14),52+i*3,X(34+i*2),(a?14:22)+i*9-d,X(46+i*4),50+i*9+d],4);p.poly('#ffd93b',X(43+i*4),48+i*9+d,X(50+i*4),48+i*9+d,X(48+i*4),66+i*6+d);p.el('#c8783a',X(34+i*2),(a?14:22)+i*9-d,3.4)};for(let i=0;i<4;i++){L(-1,i);L(1,i)}
    p.el('#3a4468',64,34,24,22);p.el('!'+(a?'#ff9ae0':'#7ae8ff'),64,32,16,14);p.path('!#fff',[56,24,64,31,60,34,70,42],2);for(const y of[14,52])p.box('#c8783a',48,y,32,4);
    p.poly('#5a6894',46,58,54,50,74,50,82,58,78,74,64,80,50,74);for(const[x,y,r]of[[55,60,3],[73,60,3],[60,65,2],[68,65,2]]){p.el('!#ffe05a',x,y,r);p.px('!#1a1024',x,y)}p.poly('#ffd93b',57,74,60,84-(a?-4:0),63,76);p.poly('#ffd93b',71,74,68,84-(a?-4:0),65,76);p.crack(48,60,52,66,50,72);p.crack(80,28,74,34,78,44)}]};
  const q=B[k];return mk(q[0],q[1],q[2])});

/* ---------- scenery ---------- */
const prop=memo((k,v=0)=>{const T={
  tree_h:[44,52,p=>{p.poly('#7a5434',18,50,19,34,25,34,27,50);p.el('#3f9a4a',22,20,19,17);p.el('#58b85a',17,15,11,9);for(const[x,y]of[[12,24],[30,18],[24,28],[20,10]])if(v)p.el('#f0504a',x,y,2.4)}],
  tree_e:[52,64,p=>{p.poly('#6a4a2c',20,62,22,40,30,40,34,62);p.poly('#2f7a3c',2,40,12,24,26,20,42,24,50,40,36,46,14,46);p.poly('#3f944a',7,28,16,14,26,10,38,14,46,28,32,33,16,33);p.poly('#5cb458',14,17,26,3,38,17,28,20)}],
  tree_w:[52,58,p=>{p.path('#8a6a4a',[24,56,27,40,24,24],5);for(const[x,y]of[[4,30],[10,14],[24,8],[40,12],[48,28],[34,34]]){p.path('#2fa08a',[25,22,(25+x)/2,y-3,x,y+6],5);p.line('#6ad8b0',25,21,(25+x)/2,y-4,1)}p.el('#c88a4a',22,24,3);p.el('#c88a4a',28,25,3)}],
  tree_f:[46,58,p=>{p.path('#3a2a30',[23,56,22,36,25,18],6);p.path('#3a2a30',[23,34,10,22,8,12],3);p.path('#3a2a30',[24,28,36,18,38,8],3);p.path('#3a2a30',[25,18,22,6],3);for(const[x,y]of[[8,10],[38,7],[22,5],[14,20],[33,18],[28,12]])p.poly('!'+(x%3?'#ff7a2e':'#ffc04a'),x,y-4,x+3,y,x,y+3,x-3,y);p.line('!#ff5a26',22,50,23,42,1)}],
  tree_v:[40,62,p=>{p.poly('#4a5a78',16,60,18,20,22,20,25,60);for(const[y,r]of[[46,15],[35,12],[25,9]]){p.poly('#3a7a8a',20-r,y,20,y-13,20+r,y);p.line('#8ae0d0',20-r+2,y-1,20+r-2,y-1,1)}p.poly('!#ffe05a',21,0,15,9,20,9,17,17,26,7,21,7)}],
  rock:[28,24,p=>{const c=['#9a9aa0','#8a8a70','#7a94a8','#5a4450','#5a6284'][v];p.poly(c,2,22,5,10,12,3,20,5,26,14,26,22);p.poly(mixh(c,'#ffffff',.25),9,9,13,5,18,7,14,11);if(v===3)p.path('!#ff7a2e',[8,18,13,14,18,18],1);if(v===4)p.poly('#ffd93b',18,8,22,0,24,10)}],
  bush:[26,20,p=>{const c=['#4aa84e','#3a8a3e','#3aa890','#8a4a34','#6a8a4a'][v];p.el(c,8,13,7,6);p.el(c,18,13,7,6);p.el(mixh(c,'#ffffff',.2),13,9,7,6);if(v===3)p.px('#ffb03a',12,8)}],
  flower:[12,12,p=>{const c=['#ff6a8a','#ffe05a','#e0f0ff','#ff8a3a','#b89aff'][v];p.line('#4a9a4a',6,6,6,11,1);for(const[x,y]of[[6,2],[3,5],[9,5],[6,7]])p.el(c,x,y,1.8);p.px('#fff4b0',6,5)}],
  reed:[16,26,p=>{for(const[x,y]of[[4,8],[8,3],[12,7]]){p.line('#4a9a7a',x,y,x+(x-8)*.1,25,1);p.box('#8a5a3a',x-1,y-2,3,6)}}],
  crystal:[22,28,p=>{p.poly('#6ac8e8',4,26,7,10,11,26);p.poly('#ffe05a',9,26,13,2,18,26);p.poly('#8ae0f8',15,26,19,14,21,26)}],
  house:[92,88,p=>{const[w,r]=[['#f0dcb4','#c85a3c'],['#d8c89a','#5a8a3a'],['#e8f0f0','#3a80b8'],['#c8a088','#7a3a34'],['#c8d0d8','#8a6a3a'],['#f0dcb4','#7a58a8']][v];p.box(w,12,42,68,44);for(const x of[12,44,77])p.box('#8a5a38',x,42,3,44);p.box('#8a5a38',12,62,68,3);p.poly(r,2,46,18,10,74,10,90,46);for(let i=0;i<4;i++)p.line(mixh(r,'#1a1030',.25),16-i*4,16+i*8,76+i*4,16+i*8,1);p.box('#9a8a8a',62,2,10,16);p.poly('#7a4a2c',38,86,38,66,46,60,54,66,54,86);p.px('#ffe05a',51,76);for(const x of[20,62]){p.box('!#ffe9a0',x,50,11,9);p.line('!#8a5a38',x+5,50,x+5,58,1);p.line('!#8a5a38',x,54,x+10,54,1)}}],
  tent:[62,52,p=>{const c=['#d8a860','#c86a4a','#6a9ac8'][v%3];p.poly(c,2,50,31,4,60,50);p.poly(mixh(c,'#1a1030',.3),31,4,60,50,40,50);p.poly('!#3a2430',24,50,31,22,38,50);p.line('#7a5434',31,0,31,6,2);p.poly('#ff6a5a',32,0,40,3,32,6)}],
  shrine:[30,44,p=>{p.poly('#8a94a8',3,42,6,36,24,36,27,42);p.poly('#a8b4c8',9,36,11,16,19,16,21,36);p.el('!'+(v?'#8affd8':'#5a6a80'),15,10,6);p.el('!'+(v?'#ffffff':'#7a8aa0'),14,8,2);p.path('#a8b4c8',[7,18,6,10,9,4],2);p.path('#a8b4c8',[23,18,24,10,21,4],2)}],
  chest:[24,20,p=>{p.box('#a86a34',3,8,18,11);if(v){p.box('#7a4a24',3,2,18,5);p.box('!#2a1a18',4,8,16,3)}else p.poly('#c88444',2,9,4,2,20,2,22,9);p.box('#ffd23f',10,8,4,5)}],
  fire:[26,26,p=>{p.line('#6a4428',4,24,20,20,3);p.line('#6a4428',22,24,6,20,3);const b=v?2:0;p.poly('!#ff6a26',13,1+b,20,12,17,20,9,20,6,12);p.poly('!#ffd84a',13,8+b,16,14,13,19,10,14)}],
  dummy:[24,34,p=>{p.line('#7a5434',12,16,12,33,3);p.line('#7a5434',3,16,21,16,3);p.el('#e0c080',12,18,7,8);p.el('#fff',12,18,4.6,5);p.el('#e8503a',12,18,2.2,2.4);p.el('#e0c080',12,7,5,5)}],
  sign:[24,26,p=>{p.box('#7a5434',11,12,3,13);p.box('#b8844a',2,3,20,10);p.line('!#6a4428',5,6,18,6,1);p.line('!#6a4428',5,9,15,9,1)}],
  well:[36,40,p=>{p.box('#7a5434',5,10,3,22);p.box('#7a5434',28,10,3,22);p.poly('#c85a3c',1,13,18,1,35,13);p.el('#9a9aa8',18,32,15,7);p.el('!#2a5a9a',18,30,10,4)}],
  stall:[52,46,p=>{p.box('#8a5a38',5,16,3,28);p.box('#8a5a38',44,16,3,28);p.box('#b8844a',4,30,44,13);for(let i=0;i<6;i++)p.poly(i%2?'#f8f0e0':['#e8503a','#5aa84a','#3a90d0','#e08a28','#8a6ad0'][v],2+i*8,6,10+i*8,6,10+i*8,18,6+i*8,21,2+i*8,18);p.el('#ff5a4a',14,30,3);p.el('#ffd04a',22,30,3);p.el('#6ac84a',30,30,3);p.el('#58b8f0',38,30,3)}],
  fence:[18,16,p=>{p.box('#a8784a',1,3,3,12);p.box('#a8784a',13,3,3,12);p.box('#c8945a',0,5,18,3);p.box('#c8945a',0,10,18,3)}],
  thorn:[34,46,p=>{const s=v%2?1:-1,X=x=>17+s*(x-17);p.path('#2a1838',[X(6),45,X(10),28,X(22),18,X(19),5],7);p.path('#3a2250',[X(28),45,X(24),32,X(12),24,X(15),12],5);for(const[x,y,a,b]of[[9,30,1,26],[22,18,30,13],[12,24,4,17],[25,34,33,30]])p.poly('#4a2c64',X(x),y-3,X(a),b,X(x),y+3);p.crack(X(8),40,X(11),30,X(20),20,X(18),9)}],
  lampost:[14,40,p=>{p.line('#4a4a5a',7,14,7,38,2);p.box('#4a4a5a',4,36,7,3);p.poly('#4a4a5a',2,14,4,4,10,4,12,14);p.poly('!'+(v?'#4a3a68':'#ffe48a'),4,13,5,6,9,6,10,13);p.poly('#4a4a5a',3,4,7,0,11,4)}],
  arch:[58,60,p=>{const c=['','#8cc63f','#38a8f0','#ff7a2e','#ffd93b'][v];p.poly('#7a7a8a',2,58,4,18,14,14,14,58);p.poly('#7a7a8a',44,58,44,14,54,18,56,58);p.poly('#9a9aac',2,18,10,4,29,0,48,4,56,18,46,20,29,12,12,20);p.el('!'+c,29,7,4);p.px('!'+c,8,30);p.px('!'+c,50,30)}],
  /* quest things. v: 0 waiting, 1 done */
  kitetoy:[24,24,p=>{p.poly('#ff6a5a',4,6,14,2,20,12,10,18);p.line('!#fff',4,6,20,12,1);p.line('!#fff',14,2,10,18,1);p.path('#4ad0c0',[10,18,6,20,9,23],1)}],
  stone:[26,36,p=>{const c=['#8cc63f','#38a8f0','#ff7a2e','#ffd93b'][v%4],on=v>3;p.poly('#8a8aa0',4,34,6,10,13,3,20,10,22,34);p.el(on?'!'+c:mixh(c,'#4a4a60',.62),13,18,5);if(on)p.el('!#fff',12,16,2)}],
  mush:[18,18,p=>{p.box('#f4e8d0',7,8,4,9);p.poly('#e8a04a',1,10,4,3,9,1,14,3,17,10);p.el('#fff4d8',7,5,1.6);p.el('#fff4d8',12,7,1.4)}],
  soil:[24,20,p=>{p.el('#6a4a30',12,15,10,4);if(v){p.line('#4a9a3a',12,15,12,6,2);p.poly('#7ad04a',12,8,4,4,10,3);p.poly('#7ad04a',12,7,20,2,15,1)}else{p.line('!#4a3220',6,14,10,15,1);p.line('!#4a3220',14,14,18,15,1)}}],
  bottle:[18,20,p=>{p.poly('#8ae0c8',5,18,4,9,7,6,7,2,11,2,11,6,14,9,13,18);p.box('#f8f0d8',7,9,4,7);p.box('#a8744a',7,0,4,3)}],
  spring:[34,24,p=>{p.el('#8a94a0',17,15,16,8);p.el('!'+(v?'#58c8f8':'#4a2c5e'),17,14,12,5);if(v){p.px('!#fff',12,12);p.px('!#fff',20,14)}else{p.px('!#ff4fc3',12,14);p.px('!#ff4fc3',21,13)}}],
  coal:[18,16,p=>{p.poly('#3a3440',2,14,4,5,10,2,16,7,15,14);p.path('!#ff7a2e',[5,10,9,7,12,11],1)}],
  hearth:[32,32,p=>{p.poly('#8a7a78',2,31,4,8,28,8,30,31);p.box('#a89a94',1,5,30,5);p.poly('!#2a1a20',8,30,9,16,23,16,24,30);if(v){p.poly('!#ff7a2e',10,30,13,20,16,24,19,18,22,30);p.poly('!#ffe05a',13,30,16,24,19,30)}}],
  cog:[18,18,p=>{for(let i=0;i<8;i++)p.line('#d8a04a',9,9,9+Math.cos(i*.785)*7,9+Math.sin(i*.785)*7,3);p.el('#e8b45a',9,9,5);p.el('!#4a3a30',9,9,2)}],
  flag:[24,36,p=>{p.line('#7a5434',6,2,6,34,2);p.poly(v?'#8a8a9a':'#e8503a',7,3,22,8,7,14)}],
  hammer:[26,30,p=>{p.box('#b8a08a',3,18,20,11);p.box('#a8784a',5,14,16,4);if(v)p.poly('#5ac85a',8,8,12,12,20,3,21,6,12,15,6,10);else{p.line('#8a5a38',8,14,18,4,2);p.box('#9aa4b4',14,1,9,6)}}],
  altar:[34,38,p=>{const c=['#8cc63f','#38a8f0','#ff7a2e','#ffd93b'][v%4],on=v>3;p.poly('#d8d0c0',3,36,7,28,27,28,31,36);p.poly('#e8e0d0',10,28,12,18,22,18,24,28);p.el('#d8d0c0',17,17,10,3);if(on){p.poly('!'+c,17,1,23,11,17,16,11,11);p.el('!#fff',17,11,2.4)}else p.el(mixh(c,'#5a5a6a',.6),17,14,4)}],
  part:[20,20,p=>{if(v===0)p.path('#a8744a',[3,18,10,9,17,2],3);if(v===1){p.poly('#8affd8',10,1,17,8,10,18,3,8);p.poly('!#fff',10,4,12,8,9,8)}if(v===2){p.path('#ffd23f',[3,10,8,5,13,13,17,7],2)}if(v===3){p.el('#f8f0e0',10,12,8,5);p.el('!#e08a3a',10,11,6,3)}}],
  paper:[18,20,p=>{p.poly('#f8efd4',3,3,14,1,16,17,5,19);for(let i=0;i<4;i++)p.line('!#8a7a6a',6,6+i*3,12-(i===3?3:0),5.6+i*3,1);p.px('!#ff4fc3',13,16)}],
  ring:[40,40,p=>{for(let i=0;i<28;i++){const t=i/28*TAU;p.el('!'+(v?'#ffffff':'#ffe05a'),20+Math.cos(t)*16,20+Math.sin(t)*16,1.8)}}],
  grave:[22,26,p=>{p.poly('#9a9aac',3,25,4,8,11,2,18,8,19,25)}]};
  const q=T[k];return mk(q[0],q[1],q[2])});
