'use strict';
/* ---------- small helpers ---------- */
const TAU=Math.PI*2,hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(x,y,s){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,982451653)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function noise(x,y,s){const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return lerp(lerp(hash(X,Y,s),hash(X+1,Y,s),a),lerp(hash(X,Y+1,s),hash(X+1,Y+1,s),a),b)}
const memo=f=>{const m=new Map();return(...a)=>{const k=a.join('|');let v=m.get(k);if(v===undefined)m.set(k,v=f(...a));return v}};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- input: keyboard, mouse, touch and controller all end up in the same few numbers ---------- */
const Inp={mx:0,my:0,fire:false,aim:null,dev:'key',keys:new Set(),press:new Set(),mouse:{x:0,y:0,down:false},
  stick:null,tfire:false,bot:null,pad:{},uiHeld:0,pinfo:{},nin:true,npads:0,
  KEY:{KeyE:'use',Enter:'use',Space:'dodge',Digit1:'s1',KeyK:'s1',Digit2:'s2',KeyL:'s2',Digit3:'s3',Semicolon:'s3',KeyQ:'el',KeyF:'potion',KeyP:'pet',KeyM:'map',Escape:'menu',Tab:'menu',KeyC:'petcare'},
  setDev(d){if(this.dev!==d){this.dev=d;document.body.dataset.dev=d;if(typeof UI!=='undefined')UI.hudDirty=true}},
  init(cv){
    addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'){if(e.code==='Escape')e.target.blur();return}
      if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
      Snd.wake();if(e.repeat)return;this.keys.add(e.code);if(Co.src==='keys'&&!UI.open()&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Comma','Period','Slash','ShiftRight'].includes(e.code)){e.preventDefault();if(e.code==='Period')Co.c.power=1;if(e.code==='Slash')Co.c.dash=1;return}this.setDev('key');
      if(UI.open()){UI.key(e.code);return}
      const a=this.KEY[e.code];if(a)this.press.add(a)});
    addEventListener('keyup',e=>this.keys.delete(e.code));
    addEventListener('blur',()=>this.release());
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.release();if(typeof Save!=='undefined')Save.auto();Snd.pause(true)}else Snd.pause(false)});
    addEventListener('contextmenu',e=>{if(e.target.tagName!=='INPUT'&&e.target.tagName!=='TEXTAREA')e.preventDefault()});
    cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){this.mouse.x=e.clientX;this.mouse.y=e.clientY}else this.stickMove(e)});
    cv.addEventListener('pointerdown',e=>{Snd.wake();
      if(e.pointerType==='mouse'){this.setDev('key');this.mouse.x=e.clientX;this.mouse.y=e.clientY;if(e.button===0)this.mouse.down=true;else if(e.button===2)this.press.add('s1');return}
      e.preventDefault();this.setDev('touch');if(!this.stick&&e.clientX<innerWidth*.55){this.stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};try{cv.setPointerCapture(e.pointerId)}catch{}UI.stick(this.stick)}});
    const up=e=>{if(e.pointerType==='mouse'){this.mouse.down=false;return}if(this.stick&&this.stick.id===e.pointerId){this.stick=null;UI.stick(null)}};
    addEventListener('pointerup',up);addEventListener('pointercancel',up)},
  stickMove(e){const s=this.stick;if(!s||s.id!==e.pointerId)return;s.dx=e.clientX-s.x;s.dy=e.clientY-s.y;const m=hyp(s.dx,s.dy),R=46;if(m>R){s.dx*=R/m;s.dy*=R/m}UI.stick(s)},
  release(){this.keys.clear();this.mouse.down=false;this.tfire=false;this.stick=null;UI.stick(null)},
  /* Nintendo controllers put A on the right and B at the bottom, the reverse of Xbox. Every button here goes by the letter printed on it */
  padRead(gp){const nin=!/xbox|xinput|dualshock|dualsense|054c|045e|playstation/i.test(gp.id),b=gp.buttons.map(x=>!!x&&(x.pressed||x.value>.5));if(UI.set.swap){[b[0],b[1]]=[b[1],b[0]];[b[2],b[3]]=[b[3],b[2]]}
    const dz=(x,y)=>{x=+x||0;y=+y||0;const m=hyp(x,y);if(m<.24||m>2)return[0,0];const k=Math.min(1,(m-.24)/.66)/m;return[x*k,y*k]};let I=this.pinfo[gp.index];
    /* some browsers list the triggers between the two sticks. Those do not rest at 0, so the right stick is the next pair that does */
    if(!I||I.id!==gp.id){I=this.pinfo[gp.index]={id:gp.id,rs:[2,3]};if(gp.mapping!=='standard'&&gp.axes.length>4){const z=[...gp.axes.keys()].filter(i=>i>1&&Math.abs(gp.axes[i])<.3);if(z.length>1)I.rs=z.slice(0,2)}}
    const[x,y]=dz(gp.axes[0],gp.axes[1]),[rx,ry]=dz(gp.axes[I.rs[0]],gp.axes[I.rs[1]]);
    const now={use:nin?b[1]:b[0],dodge:nin?b[0]:b[1],fire:nin?b[2]:b[2],s1:b[3],el:b[4],s2:b[5],potion:b[6],s3:b[7],map:b[8],menu:b[9],pet:b[12],up:b[12],down:b[13],left:b[14],right:b[15]},edge={},pr=this.pad[gp.index]||now;for(const k in now)edge[k]=!!now[k]&&!pr[k];this.pad[gp.index]=now;return{i:gp.index,nin,now,edge,x,y,rx,ry,any:Object.values(edge).some(v=>v)}},
  pads(){let L=[];try{L=[...navigator.getGamepads?.()||[]].filter(g=>g&&g.connected&&g.buttons.length>5)}catch{}this.npads=L.length;let w=null;for(const gp of L){const r=this.padRead(gp);
      if(Co.claim){if(r.any&&performance.now()-Co.claim>500){UI.claimed(r.i);continue}}
      if(Co.src==='pad'&&Co.pad===r.i){Co.padIn(r);continue}const act=r.any||r.x||r.y||r.rx||r.ry||Object.values(r.now).some(v=>v);if(!w||act)w=r}
    if(Co.src==='pad'&&Co.mode==='local'&&!L.some(g=>g.index===Co.pad)){Co.stop(true);UI.toast('The pet player\'s controller is gone','Turn it on, then start co-op again from the menu.','bad')}
    if(w){if(w.nin!==this.nin){this.nin=w.nin;UI.hudDirty=true}if(w.any){Snd.wake();if(!this.sndTip&&Snd.ac&&Snd.ac.state!=='running'){this.sndTip=1;setTimeout(()=>{if(Snd.ac.state!=='running')UI.tip('No sound? Tap the screen once.')},900)}}}return Co.claim?null:w},
  poll(dt){
    if(this.bot){this.mx=this.bot.mx||0;this.my=this.bot.my||0;this.fire=!!this.bot.fire;this.aim=null;for(const k of this.bot.press||[])this.press.add(k);this.bot.press=[];return}
    const k2=Co.src==='keys';if(k2)Co.keysIn();const k=c=>(!k2||!c.startsWith('Arrow'))&&this.keys.has(c);let x=(k('KeyD')||k('ArrowRight')?1:0)-(k('KeyA')||k('ArrowLeft')?1:0),y=(k('KeyS')||k('ArrowDown')?1:0)-(k('KeyW')||k('ArrowUp')?1:0);
    this.fire=k('KeyJ')||this.mouse.down||this.tfire;this.aim=null;if(this.mouse.down)this.aim='mouse';
    if(this.stick){const R=46;x=this.stick.dx/R;y=this.stick.dy/R;if(hyp(x,y)<.2)x=y=0}
    const g=this.pads();
    if(g){if(Object.values(g.edge).some(v=>v)||g.x||g.y||g.rx||g.ry)this.setDev('pad');
      if(UI.open()){this.uiHeld-=dt;const dir=g.edge.up?'ArrowUp':g.edge.down?'ArrowDown':g.edge.left?'ArrowLeft':g.edge.right?'ArrowRight':null;
        if(dir)UI.key(dir);else if((g.x||g.y)&&this.uiHeld<=0){this.uiHeld=.22;UI.key(Math.abs(g.x)>Math.abs(g.y)?(g.x>0?'ArrowRight':'ArrowLeft'):(g.y>0?'ArrowDown':'ArrowUp'))}
        if(!g.x&&!g.y)this.uiHeld=0;if(g.ry)for(const e of[$('ui'),$('ui').firstElementChild])if(e)e.scrollTop+=g.ry*dt*700;if(g.edge.use)UI.key('Enter');if(g.edge.dodge||g.edge.menu)UI.key('Escape')}
      else{if(g.x||g.y){x=g.x;y=g.y}if(g.now.fire)this.fire=true;if(g.rx||g.ry){this.aim=Math.atan2(g.ry,g.rx);this.fire=true}
        for(const a of['use','dodge','s1','s2','s3','el','potion','map','menu','pet'])if(g.edge[a])this.press.add(a)}}
    const m=hyp(x,y);if(m>1){x/=m;y/=m}this.mx=x;this.my=y},
  hit(a){if(this.press.has(a)){this.press.delete(a);return true}return false}};

/* ---------- sound, all made by code ---------- */
const Snd={ac:null,mus:null,sfx:null,vol:{m:.6,s:.8},want:null,cur:null,step:0,next:0,last:{},
  wake(){if(this.ac){if(this.ac.state==='suspended'&&!document.hidden)this.ac.resume().catch(()=>{});return}
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{this.ac=new A()}catch{return}
    const c=this.ac,o=c.createDynamicsCompressor();o.connect(c.destination);this.mus=c.createGain();this.sfx=c.createGain();this.mus.connect(o);this.sfx.connect(o);this.setVol();
    const n=c.sampleRate,b=this.nb=c.createBuffer(1,n,n),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1},
  pause(p){if(!this.ac)return;(p?this.ac.suspend():this.ac.resume()).catch(()=>{})},
  setVol(){if(this.ac){this.mus.gain.value=this.vol.m*.34;this.sfx.gain.value=this.vol.s*.5}},
  tone(f,t,l,type,v,out,f2){const c=this.ac,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+l);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+l);o.connect(g);g.connect(out);o.start(t);o.stop(t+l+.03)},
  hiss(t,l,v,fr,out,type='lowpass',fr2){const c=this.ac,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;s.loop=true;f.type=type;f.frequency.setValueAtTime(fr,t);if(fr2)f.frequency.exponentialRampToValueAtTime(fr2,t+l);
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+l);s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+l+.02)},
  play(k){if(typeof Net!=='undefined'&&Net.host()&&k!=='talk'&&k!=='ui'){const n=performance.now();if(!(n-(this.nl?.[k]||0)<130)){(this.nl||(this.nl={}))[k]=n;Net.send('q',k)}}const c=this.ac;if(!c||c.state!=='running')return;const t=c.currentTime,o=this.sfx;if(t-(this.last[k]||-1)<.045)return;this.last[k]=t;const T=(...a)=>this.tone(a[0],t+a[1],a[2],a[3],a[4],o,a[5]),H=(...a)=>this.hiss(t+a[0],a[1],a[2],a[3],o,a[4],a[5]);
    switch(k){
      case'fire':H(0,.22,.35,1400,'lowpass',300);T(240,0,.12,'triangle',.18,120);break;
      case'water':T(420,0,.14,'sine',.28,760);H(0,.12,.12,2600,'bandpass');break;
      case'earth':T(130,0,.16,'square',.16,60);H(0,.12,.3,500);break;
      case'volt':T(1400,0,.07,'sawtooth',.09,300);H(0,.07,.2,5000,'highpass');break;
      case'boom':H(0,.5,.7,700,'lowpass',90);T(90,0,.4,'sine',.5,34);break;
      case'hit':T(300,0,.07,'square',.12,140);H(0,.05,.16,2200);break;
      case'crit':T(660,0,.08,'square',.12,330);T(990,.04,.1,'square',.09);break;
      case'hurt':T(220,0,.2,'sawtooth',.22,80);H(0,.12,.25,900);break;
      case'die':T(420,0,.22,'square',.12,70);H(.02,.2,.2,1600,'lowpass',300);break;
      case'dodge':H(0,.18,.3,900,'bandpass',3200);break;
      case'coin':T(988,0,.07,'square',.08);T(1319,.06,.16,'square',.08);break;
      case'pick':T(660,0,.08,'triangle',.22);T(880,.07,.14,'triangle',.22);break;
      case'page':H(0,.16,.22,3200,'bandpass');T(740,.08,.3,'triangle',.18);break;
      case'talk':T(rand(330,420),0,.045,'square',.035);break;
      case'ui':T(520,0,.05,'triangle',.15);break;case'no':T(180,0,.14,'square',.1,120);break;
      case'level':[523,659,784,1047].forEach((f,i)=>T(f,i*.09,.32,'triangle',.24));break;
      case'quest':[392,523,659,784,1047].forEach((f,i)=>T(f,i*.1,.4,'square',.07));break;
      case'heal':[523,784,1047].forEach((f,i)=>T(f,i*.06,.24,'sine',.2));break;
      case'warn':T(196,0,.16,'square',.09);T(196,.2,.16,'square',.09);break;
      case'pet':T(880,0,.09,'sine',.25,1180);T(1180,.1,.12,'sine',.22,1480);break;
      case'dark':T(70,0,1.4,'sawtooth',.22,38);H(0,1.2,.2,400,'lowpass',90);break;
      case'gold':[523,659,784,1047,1319,1568].forEach((f,i)=>{T(f,i*.12,.9,'triangle',.18);T(f*1.005,i*.12,.9,'sine',.12)});break;
      case'shrine':[440,554,659].forEach((f,i)=>T(f,i*.05,.6,'sine',.18));break;
      case'n0':case'n1':case'n2':case'n3':T([392,494,587,784][+k[1]],0,.4,'triangle',.3);break}},
  /* songs: [tempo, bass, chords, melody, lead voice]. null = rest. A song named "x_" is the hushed version of "x". */
  SONG:{
    home:[104,[48,0,55,0,53,0,55,0,45,0,52,0,53,0,55,0],[76,0,79,0,84,0,83,79,81,0,79,0,76,0,74,0,72,0,76,0,79,0,77,76,74,0,76,0,72,0,0,0],'triangle'],
    e:[96,[43,0,50,43,46,0,53,0,41,0,48,41,43,0,50,0],[67,0,70,0,74,72,70,0,69,0,65,0,67,0,0,0,70,0,74,0,77,75,74,0,72,70,69,0,67,0,0,0],'triangle'],
    w:[84,[45,0,52,0,57,0,52,0,41,0,48,0,53,0,48,0],[81,0,0,76,79,0,77,0,76,0,0,72,74,0,76,0,81,0,84,0,83,0,79,0,77,0,76,0,72,0,0,0],'sine'],
    f:[122,[40,40,0,40,43,0,40,0,45,45,0,45,47,0,46,0],[64,0,67,64,71,0,70,67,64,0,62,64,0,0,59,0,64,0,67,71,74,0,72,71,67,0,66,0,64,0,0,0],'sawtooth'],
    v:[132,[38,0,38,45,0,38,41,0,36,0,36,43,0,36,40,0],[74,0,77,0,81,77,0,74,72,0,76,0,79,0,76,72,74,77,81,0,86,0,84,81,79,0,77,76,74,0,0,0],'square'],
    dark:[72,[36,0,0,0,37,0,0,0,36,0,0,0,34,0,0,0],[60,0,0,63,0,0,61,0,0,0,56,0,0,0,0,0,60,0,0,66,0,0,63,0,61,0,0,0,60,0,0,0],'sine'],
    boss:[150,[36,36,48,36,39,39,51,39,41,41,53,41,43,42,41,39],[72,0,75,72,79,0,78,75,72,0,70,72,67,0,70,0,72,75,79,0,84,0,82,79,78,0,75,0,72,0,71,0],'square'],
    ash:[160,[33,33,45,33,36,36,48,36,38,38,50,38,40,40,39,38],[69,0,72,76,0,75,72,69,68,0,71,76,0,74,71,68,69,72,76,81,0,80,76,72,77,76,74,72,71,0,68,0],'sawtooth'],
    gold:[88,[48,0,55,60,53,0,60,65,45,0,52,57,43,0,50,55],[79,0,84,0,88,0,86,84,81,0,84,0,89,0,88,84,86,0,83,0,79,0,81,83,84,0,0,0,88,0,84,0],'triangle']},
  music(k){this.want=k},
  tick(){const c=this.ac;if(!c||c.state!=='running'||this.vol.m<=0)return;if(this.want!==this.cur){this.cur=this.want;this.step=0;this.next=c.currentTime+.12}if(!this.cur)return;
    const soft=this.cur.endsWith('_'),S=this.SONG[soft?this.cur.slice(0,-1):this.cur];if(!S)return;const sp=60/(S[0]*(soft?.62:1))/2;if(this.next<c.currentTime-.3)this.next=c.currentTime+.05;
    while(this.next<c.currentTime+.18){const i=this.step++,t=this.next,m=n=>440*2**((n-69)/12),b=S[1][i%S[1].length],l=S[2][i%S[2].length],o=this.mus;
      if(soft){if(b)this.tone(m(b-12),t,sp*3,'sine',.4,o);if(l&&i%4===0&&(i>>5)%2===0)this.tone(m(l-12)*.994,t,sp*4,'sine',.16,o)}
      else{if(b){this.tone(m(b),t,sp*1.7,'triangle',.5,o);if(i%4===0)this.tone(m(b+12),t,sp*3.4,'sine',.14,o)}if(l&&((i>>6)%3!==2||i%2===0)){this.tone(m(l),t,sp*1.8,S[3],S[3]==='sine'||S[3]==='triangle'?.3:.1,o);this.tone(m(l)*1.004,t+.02,sp*1.6,'sine',.1,o)}
        if(S[0]>90){if(i%8===0)this.tone(120,t,.12,'sine',.5,o,42);if(i%8===4)this.hiss(t,.09,.14,2400,o,'bandpass');if(i%2===1)this.hiss(t,.03,.05,7000,o,'highpass')}}
      this.next+=sp}}};
