(()=>{
const $=id=>document.getElementById(id),W=360,H=640,cv=$('c'),g=cv.getContext('2d');
// The fight happens in a W x H box. The canvas shows that box plus OX either side, OY above and OB below, so the arena fills any screen.
let K=1,PX=2,OX=0,OY=0,OB=0;
function fit(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const base=w>h?560:H;K=Math.min(w/W,h/base);PX=Math.min(devicePixelRatio||1,2);cv.width=w*PX|0;cv.height=h*PX|0;OX=(w/K-W)/2;const ex=h/K-H;OY=ex<0?ex*.35:ex*.55;OB=ex-OY;$('stage').style.setProperty('--s',K)}
addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(cv);
const CFG={dur:120,ext:.26,ret:.32,cool:.4,pull:105,combo:{3:5,5:10,10:25},reset:2.5,crit:4};
const DODGE={Easy:.03,Normal:.1,Hard:.22},HIP=470,GY=545,R=38,INK='#2b1646',EDGE='rgba(43,22,70,.3)'; // EDGE: soft shading around the fighters
const MSG=["WOW!","NICE HIT!","SUPER SLAP!","WHAT WAS THAT?!","PERFECT!","CRAZY HIT!","BOOM!","UNBELIEVABLE!","SLAP MASTER!","ABSOLUTE LEGEND!","WHAT A HIT!","SMACK!"];
const HURT=["OWWW!","MY FACE!","WHY?!","AYYY!","OOF!","MY NOSE!"],MISS=["WHIFF!","TOO SLOW!","MISSED!","NOPE!"];
let S='setup',step='menu',diff='Normal',mode='solo',me=0,best=0,lastMsg=-1,muted=false,ac=null,G,net=null;
const AVLM=[.328,.4375,.672,.4375,.5,.72],avs=[null,null],pics={},avPic=k=>pics[k]||(pics[k]=Faces.image(k)); // characters from the lobby
const names=['Player','Bonkers'],imgs=[null,null],skins=['#ffc58a','#ffc233'],my={img:null,skin:'#ffc58a'},opp={img:null,skin:'#ffc233'},lms=[null,null],lcs=[null,null],mcs=[null,null],DEF=[.31,.44,.69,.44,.5,.75];
try{best=+localStorage.getItem('ss_best')||0}catch(e){}
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,back=t=>1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function mk(i){return{i,dir:i?-1:1,x:i?292:68,x0:i?292:68,lx:0,wp:null,wcool:0,egg:0,pcool:0,belly:0,sp:0,name:names[i],img:imgs[i],av:imgs[i]?null:avs[i],skin:skins[i],shirt:i?'#ff7a2f':'#5b3df5',pants:i?'#3b2f5c':'#27346b',score:0,combo:0,bestCombo:0,lastHit:-9,atk:0,hit:0,miss:0,dodges:0,bestAtk:0,dmg:0,cool:0,arm:null,kx:0,rot:0,sq:0,stun:0,crit:false,ox:0,oy:0,dT:0,dCD:0,pend:null,lean:0,mark:0,joy:0,lm:lms[i],lc:lcs[i],mc:mcs[i],nb:1+Math.random()*3,stunMax:0}}
const fresh=()=>({t:0,phase:'idle',clock:3,lastC:0,paused:false,F:[mk(0),mk(1)],parts:[],txt:[],shake:0,flash:0,drag:null});
function sfx(f,d,type='square',v=.08,s=0){if(muted)return;try{ac=ac||new AudioContext();const o=ac.createOscillator(),a=ac.createGain(),n=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);if(s)o.frequency.exponentialRampToValueAtTime(s,n+d);a.gain.setValueAtTime(v,n);a.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(a);a.connect(ac.destination);o.start();o.stop(n+d)}catch(e){}}
const LP=(f,lx,ly)=>{const hy=HIP+f.oy*.6,bx=f.x+f.kx*.8+f.ox,c=Math.cos(f.lean),s=Math.sin(f.lean);return{x:bx+lx*c-ly*s,y:hy+lx*s+ly*c}};
function head(f){const p=LP(f,0,-112),sw=Math.sin(G.t*1.1+f.i*2)*(mode!=='solo'?3:f.i?10:0);return{x:p.x+sw+f.kx*.2,y:p.y+f.oy*.4+Math.sin(G.t*2.2+f.i)*2.5+(f.i&&mode==='solo'?Math.sin(G.t*1.4)*9:0)}}
const shoulder=f=>LP(f,f.dir*15,-74),rest=f=>({x:-f.dir*4,y:58});
const say=(s,x,y,c='#ff3d81',sz=32)=>G.txt.push({s,x,y,c,sz,t:0});
function burst(x,y,n,crit){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=80+Math.random()*180;G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,t:0,life:.6+Math.random()*.4,star:Math.random()<.6,c:crit?'#ffd400':'#fff'})}}
// ---------- slingshot launch ----------
function launch(f,px,py,force){
 if(f.arm||f.wp||(!force&&(G.phase!=='go'||G.paused||f.cool>0||f.stun>0||f.dT>0||f.belly>0)))return null;
 let l=Math.hypot(px,py);if(l>CFG.pull){px*=CFG.pull/l;py*=CFG.pull/l;l=CFG.pull}
 if(l<18||px*f.dir>0)return null;
 const v=G.F[1-f.i],sh=shoulder(f);let a=Math.atan2(-py,-px),L=80+270*l/CFG.pull;
 if(mode==='solo'&&f.i===0){const h=head(v),dd=Math.hypot(h.x-sh.x,h.y-sh.y);let da=Math.atan2(h.y-sh.y,h.x-sh.x)-a;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)*dd<60&&L>dd-45){a+=da*.7;L=Math.max(L,dd+20)}}
 const dx=Math.cos(a),dy=Math.sin(a),sg=Math.sign(-dy*px+dx*py)||1;
 f.arm={px,py,dx,dy,L,arc:sg*34*l/CFG.pull,p:0,ph:'ext',hit:false,dodged:false,rx:px,ry:py,fx:0,fy:0};f.atk++;
 sfx(300+l*4,.22,'sawtooth',.05,120);
 if(mode==='solo'&&!v.pend&&v.dT<=0&&v.dCD<=0&&v.stun<=0&&Math.random()<DODGE[diff])v.pend=.1;
 return{x:px,y:py};
}
function dodge(f){if(S==='play'&&G.phase==='go'&&!G.paused&&f.dCD<=0&&f.dT<=0&&f.stun<=0&&f.belly<=0&&!f.arm&&!f.wp){f.dT=.4;f.dCD=1.1;sfx(300,.15,'sine',.05,600);return true}}
function startPunch(f,force){
 if(f.arm||f.wp||(!force&&(G.phase!=='go'||G.paused||f.pcool>0||f.stun>0||f.dT>0||f.belly>0)))return false;
 const v=G.F[1-f.i],st=LP(v,0,-38);f.wp={k:3,p:0,done:false,tx:st.x,ty:st.y};f.atk++;f.pcool=.75;sfx(420,.15,'sawtooth',.05,140);
 if(mode==='solo'&&f.i===0&&!v.pend&&v.dT<=0&&v.dCD<=0&&v.stun<=0&&Math.random()<DODGE[diff])v.pend=.1;
 return true}
function doPunch(){if(S!=='play')return;if(mode==='guest')send('atk',{p:1});else if(startPunch(G.F[me])&&mode==='host')send('launch',{i:0,p:1})}
function tap(x,y){const h=head(G.F[1-me]);if(Math.abs(x-h.x)<58&&y>h.y-R&&y<GY)doPunch()}
function fist(x,y,ang,f){g.save();g.translate(x,y);g.rotate(ang);g.scale(1,f.dir);g.fillStyle=f.skin;g.strokeStyle=EDGE;g.lineWidth=3.5;g.beginPath();g.roundRect(-9,-12,24,24,8);g.fill();g.stroke();g.lineWidth=2.5;for(const y2 of[-4,2,8]){g.beginPath();g.moveTo(5,y2-1);g.lineTo(15,y2-1);g.stroke()}g.restore()}
function clutchArm(f,sd){const bp=LP(f,0,-36),sh=LP(f,sd*15,-74),H={x:bp.x+sd*8+f.dir*6,y:bp.y+(sd>0?-3:4)};arm(f,sh,H,0);hand(H.x,H.y,Math.PI/2+f.dir*.9,f,.1,.8)}
function startWeapon(f,k,force){
 if(f.arm||f.wp||(!force&&(G.phase!=='go'||!G.bonus||G.paused||f.wcool>0||f.stun>0||f.dT>0||f.belly>0)))return false;
 const v=G.F[1-f.i],h=head(v);f.wp={k,p:0,done:false,tx:h.x,ty:h.y};f.atk++;f.wcool=1.3;
 if(k===1)sfx(500,.25,'sine',.06,900);else sfx(260,.3,'sawtooth',.06,90);
 if(mode==='solo'&&f.i===0&&!v.pend&&v.dT<=0&&v.dCD<=0&&v.stun<=0&&Math.random()<DODGE[diff])v.pend=k===1?.3:.12;
 return true}
function weaponResolve(f,v,w){const h=head(v);
 if(v.dT>0){const e={a:f.i,d:1,m:Math.random()*4|0};applyMiss(e);send('miss',e);return}
 const c=f.hit+1,e={a:f.i,pts:w.k===1?12:w.k===3?8:25,b:CFG.combo[f.combo+1]||0,c:w.k===2?1:0,x:Math.round(h.x),y:Math.round(h.y),m:Math.random()*MSG.length|0,h:Math.random()*6|0,ln:c%2===0?pickLine():-1,k:w.k};
 applyHit(e);send('hit',e)}
function doWeapon(k){if(S!=='play'||!G.bonus)return;if(mode==='guest')send('atk',{w:k});else if(startWeapon(G.F[me],k)&&mode==='host')send('launch',{i:0,w:k})}
function setCtl(){const on=S==='play'&&(mode!=='solo'||G.bonus);$('ctl').classList.toggle('hide',!on);$('dodge').classList.toggle('hide',mode==='solo');$('egg').classList.toggle('hide',!G.bonus);$('lathi').classList.toggle('hide',!G.bonus)}
function wpDraw(f){const w=f.wp;if(!w)return;const sh=shoulder(f),d=f.dir;
 if(w.k===1){const pre=w.p<.14,H={x:sh.x+d*(pre?-24:36),y:sh.y+(pre?-36:-22)};arm(f,sh,H,.2);hand(H.x,H.y,d>0?(pre?-1:-.2):(pre?Math.PI+1:Math.PI+.2),f,.4,.9);
  const t=Math.max(0,(w.p-.14)/.86),x=pre?H.x:H.x+(w.tx-H.x)*t,y=pre?H.y:H.y+(w.ty-H.y)*t-100*Math.sin(Math.PI*t);
  g.save();g.translate(x,y);g.rotate(t*14);g.fillStyle='#fff8e1';g.strokeStyle=EDGE;g.lineWidth=2.5;g.beginPath();g.ellipse(0,0,8,11,0,0,6.28);g.fill();g.stroke();g.fillStyle='rgba(255,255,255,.85)';g.fillRect(-4,-6,3,5);g.restore()}
 else if(w.k===3){const e=w.p<.5?ease(w.p/.5):1-ease((w.p-.5)/.5),H={x:sh.x+(w.tx-sh.x)*e,y:sh.y+(w.ty-sh.y)*e};arm(f,sh,H,Math.min(1,e*.8));fist(H.x,H.y,Math.atan2(w.ty-sh.y,w.tx-sh.x),f)}
 else{const p=w.p,a=p<.3?-2.5:p<.55?-2.5+2.1*ease((p-.3)/.25):-.4+(p-.55)*.5,aw=d>0?a:Math.PI-a,c=Math.cos(aw),sn=Math.sin(aw),H={x:sh.x+c*28,y:sh.y+sn*28},L=118,tip={x:H.x+c*L,y:H.y+sn*L};
  arm(f,sh,H,.3);g.lineCap='round';for(const[wd,col]of[[17,EDGE],[11,'#a0652a']]){g.strokeStyle=col;g.lineWidth=wd;g.beginPath();g.moveTo(H.x-c*12,H.y-sn*12);g.lineTo(tip.x,tip.y);g.stroke()}
  g.strokeStyle='#f2c94c';g.lineWidth=4;for(const t of[.12,.45,.96]){const x=H.x+c*L*t,y=H.y+sn*L*t;g.beginPath();g.moveTo(x+sn*7,y-c*7);g.lineTo(x-sn*7,y+c*7);g.stroke()}
  hand(H.x,H.y,aw,f,0,.8)}}
function applyHit(e){
 const f=G.F[e.a],v=G.F[1-e.a],crit=!!e.c;f.joy=crit?2.6:1.8;if(e.k===1)v.egg=4;if(e.k===3){v.belly=1.8;f.sp++}
 f.hit++;f.combo++;f.lastHit=G.t;f.bestCombo=Math.max(f.bestCombo,f.combo);f.score+=e.pts+e.b;f.bestAtk=Math.max(f.bestAtk,e.pts+e.b);
 v.dmg++;v.kx=-v.dir*(crit?44:26);v.rot=.5*f.dir;v.sq=1;v.stun=crit?(mode==='solo'?1.6:1):(mode==='solo'?.8:.35);v.crit=crit;v.stunMax=v.stun;v.mark=1.5;v.dT=0;v.pend=null;v.dCD=Math.max(v.dCD,.8);
 if(f.arm&&!f.arm.hit){f.arm.hit=true;retr(f.arm)}
 G.shake=crit?6:3;if(crit)G.flash=.55;burst(e.x,e.y,crit?24:12,crit);
 const hh=head(v),tot=e.pts+e.b;say(e.k===1?'EGG-CELLENT! +'+tot:e.k===2?'LATHI CHARGE! +'+tot:e.k===3?'GUT PUNCH! +'+tot:crit?'CRITICAL! +'+tot:MSG[e.m%MSG.length]+' +'+tot,W/2,230+f.i*40,crit?'#ffd400':'#ff3d81',crit?38:30);if(e.k===1){noise(.18,.3,'lowpass',900);sfx(300,.2,'sine',.1,80)}else if(e.k===2){noise(.12,.5,'highpass',1200);sfx(110,.2,'square',.25,45);v.kx=-v.dir*62}else if(e.k===3){noise(.1,.4,'lowpass',500);sfx(120,.3,'sawtooth',.15,60);v.kx=-v.dir*20;v.stun=mode==='solo'?1.2:.9;v.stunMax=v.stun}
 say(HURT[e.h%HURT.length],hh.x,hh.y-60,'#fff',28);say(crit?'HAHAHA!':'HA HA!',head(f).x,head(f).y-R-34,'#ffd400',26);[0,110,220].forEach(ms=>setTimeout(()=>sfx(520+ms,.08,'triangle',.05,700+ms),ms+120));
 if(e.b)say(f.combo+'-HIT COMBO! +'+e.b,W/2,300,'#ffd400',26);
 sfx(160,.15,'square',.12,60);sfx(300,.25,'sine',.08,900);if(crit)sfx(700,.5,'triangle',.07,250);if(e.b)sfx(880,.25,'triangle',.08,1320);if(f.hit%2===0&&e.ln>=0)tryLine(e.ln)
}
function applyMiss(e){const f=G.F[e.a],v=G.F[1-e.a],h=head(v);f.miss++;sfx(200,.2,'triangle',.06,90);
 if(e.d){v.dodges++;v.score+=5;v.joy=1.2;say('DODGED! +5',h.x,h.y-70,'#5b3df5',28)}else say(MISS[e.m%4],h.x,h.y-70,'#5b3df5',26)}
function hitNow(f,v,d,hx,hy){
 const c=f.hit+1;let m=0;do{m=Math.random()*MSG.length|0}while(m===lastMsg);lastMsg=m;
 const e={a:f.i,pts:d<22?20:d<36?15:10,b:CFG.combo[f.combo+1]||0,c:(c%CFG.crit===0||d<22)?1:0,x:Math.round(hx),y:Math.round(hy),m,h:Math.random()*6|0,ln:c%2===0?pickLine():-1};
 applyHit(e);send('hit',e);
}
const retr=A=>{A.ph='ret';A.p=0;A.fx=A.rx;A.fy=A.ry};
function update(dt){
 const F=G.F,guest=mode==='guest';
 if(G.phase==='count'){G.clock-=dt;if(G.clock<=0){G.phase='go';G.clock=CFG.dur;say('GO!',W/2,300,'#ffd400',72)}else if(Math.ceil(G.clock)!==G.lastC){G.lastC=Math.ceil(G.clock);sfx(440,.1)}}
 else if(G.phase==='go'){G.clock-=dt;if(G.clock<=0){G.clock=0;G.phase='end';if(!guest)endRound();else{const r=G;setTimeout(()=>{if(S==='play'&&G===r)endRound()},3000)/* not if a rematch has begun */}}}
 G.t+=dt;
 {const el=CFG.dur-G.clock,bn=G.phase==='go'&&((el>=15&&el<55)||(el>=70&&el<110));
  if(bn!==!!G.bonus){G.bonus=bn;setCtl();if(bn){sub('BONUS ROUND!','Throw EGGS and swing the LATHI!','⏱ 40 seconds',3.5);sfx(500,.2,'square',.07,1000);setTimeout(()=>sfx(800,.3,'square',.07,1400),180)}else if(G.phase==='go')sub('BONUS OVER','Back to slaps only','',2)}}
 for(const f of F){
  f.x=f.x0+(f.lx||0);f.wcool-=dt;f.pcool-=dt;f.belly=Math.max(0,f.belly-dt);f.egg=Math.max(0,f.egg-dt);
  if(f.pend!=null){f.pend-=dt;if(f.pend<=0){f.pend=null;if(f.stun<=0){f.dT=.4;f.dCD=1.1}}}
  f.dT=Math.max(0,f.dT-dt);f.dCD-=dt;f.cool-=dt;f.stun=Math.max(0,f.stun-dt);if(f.stun<=0)f.crit=false;
  const tx=f.dT>0?-f.dir*16:0,ty=f.dT>0?60:f.belly>0?26:0,k=Math.min(1,dt*18);f.ox+=(tx-f.ox)*k;f.oy+=(ty-f.oy)*k;
  f.kx*=Math.max(0,1-dt*5);f.sq=Math.max(0,f.sq-dt*3.5);f.mark-=dt;f.joy=Math.max(0,f.joy-dt);
  f.rot+=((f.stun>0?Math.sin(G.t*26)*.18*Math.min(1,f.stun):0)+(f.joy>0&&f.stun<=0?Math.sin(G.t*20)*.07:0)-f.rot)*Math.min(1,dt*10);
  if(f.combo&&G.t-f.lastHit>CFG.reset)f.combo=0;
  if(f.stun>0&&f.stunMax-f.stun>.3&&Math.random()<dt*14){const h=head(f),sd=Math.random()<.5?-1:1;G.parts.push({x:h.x+sd*R*.3,y:h.y-R*.05,vx:sd*(40+Math.random()*50),vy:-90-Math.random()*50,t:0,life:.8,star:false,c:'#6ad0ff'})}
  if(!f.arm&&!f.wp){const D=G.drag,pw=D&&f.i===me?Math.min(1,Math.hypot(D.dx,D.dy)/CFG.pull):0;f.lean+=((f.belly>0?f.dir*.55:-f.dir*.22*pw)-f.lean)*Math.min(1,dt*12)}
 }
 for(const f of F){const A=f.arm;if(!A)continue;const v=F[1-f.i],sh=shoulder(f);
  if(A.ph==='ext'){A.p+=dt/CFG.ext;const p=Math.min(1,A.p),e=ease(p),s=Math.sin(Math.PI*e);
   A.rx=A.px+(A.dx*A.L-A.px)*e-A.dy*A.arc*s;A.ry=A.py+(A.dy*A.L-A.py)*e+A.dx*A.arc*s;f.lean=f.dir*.3*Math.sin(p*Math.PI*.9);
   const hx=sh.x+A.rx,hy=sh.y+A.ry,h=head(v),d=Math.hypot(hx-h.x,hy-h.y);
   if(v.dT>0)A.dodged=true;
   if(!A.hit&&G.phase==='go'&&!guest&&d<R+16){hitNow(f,v,d,hx,hy)}
   else if(A.p>=1){retr(A);if(!A.hit&&!guest){const e2={a:f.i,d:A.dodged?1:0,m:Math.random()*4|0};applyMiss(e2);send('miss',e2)}}
  }else{A.p+=dt/CFG.ret;const e=ease(Math.min(1,A.p)),r=rest(f);A.rx=A.fx*(1-e)+r.x*e;A.ry=A.fy*(1-e)+r.y*e;f.lean*=Math.max(0,1-dt*9);if(A.p>=1){f.arm=null;f.cool=CFG.cool}}
 }
 for(const f of F){const w=f.wp;if(!w)continue;const v=F[1-f.i];w.p+=dt/(w.k===1?.6:w.k===3?.45:.8);
  if(w.k>=2){const sn=Math.sin(Math.min(1,w.p)*Math.PI);f.lx=(w.k===3?95:105)*sn;f.lean=f.dir*(w.k===3?.15:.25)*sn}
  if(!w.done&&(w.k===1?w.p>=1:w.p>=(w.k===3?.5:.55))){w.done=true;if(!guest)weaponResolve(f,v,w)}
  if(w.p>=1){f.wp=null;f.lx=0;f.cool=.3}}
 for(const q of G.parts){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=400*dt}G.parts=G.parts.filter(q=>q.t<q.life);
 for(const q of G.txt)q.t+=dt;G.txt=G.txt.filter(q=>q.t<1);if(G.sub){G.sub.t+=dt;if(G.sub.t>G.sub.d)G.sub=null}
 G.shake=Math.max(0,G.shake-dt*30);G.flash=Math.max(0,G.flash-dt*3);
 if(net&&G.phase==='go'&&!guest){net.acc=(net.acc||0)+dt;if(net.acc>=1){net.acc=0;send('sync',{t:G.t,c:G.clock,f:statsOf()})}}
}
const statsOf=()=>G.F.map(f=>[f.score,f.combo,f.bestCombo,f.hit,f.atk,f.miss,f.dodges,f.bestAtk,f.dmg,f.sp]);
function setStats(a){if(!Array.isArray(a))return;a.slice(0,2).forEach((s,i)=>{if(!Array.isArray(s))return;const f=G.F[i];[f.score,f.combo,f.bestCombo,f.hit,f.atk,f.miss,f.dodges,f.bestAtk,f.dmg,f.sp]=s.map(n=>+n||0)})}
function ttl(f){const c=f.atk?f.hit/f.atk:0;if(f.score>=450&&c>=.7)return'ULTIMATE CHAMPION';if(f.bestCombo>=10)return'COMBO MASTER';if(f.score>=350)return'SLAP KING';if(f.dodges>=8)return'THE DODGE MASTER';if(c>=.6&&f.atk>20)return'PERFECT STRIKER';if(f.score>=150)return'SUPER HITTER';return'BEGINNER BUT DANGEROUS'}
// Points for this room only, worked out the same way on both phones.
function roomScore(a,b){if(!net)return;const s=[a.score,b.score];net.rounds++;
 const rows=s.map((v,i)=>{const place=v>=s[1-i]?1:2,gained=Faces.POINTS[place-1];net.pts[i]+=gained;if(v>s[1-i])net.wins[i]++;return{name:i===me?'You':G.F[i].name,face:avs[i]?avs[i].face:0,tint:avs[i]?avs[i].tint:0,img:imgs[i],place,gained,points:net.pts[i],wins:net.wins[i],detail:v+' pts'}});
 Faces.podium($('pod'),rows,net.rounds)}
function endRound(){
 if(S==='over')return;bgStop();const[a,b]=G.F;G.F.forEach(f=>f.arm=null);S='over';G.phase='end';
 if(mode==='host')send('end',{f:statsOf()});
 const acc=f=>(f.atk?Math.round(f.hit/f.atk*100):0)+'%',st=$('stats');let rows;
 if(!a.score&&!b.score&&mode==='solo'&&!a.atk){}
 if(mode!=='solo'){$('win').textContent=a.score===b.score?'DRAW!':(a.score>b.score?a:b).name+' WINS!';$('title').textContent='';roomScore(a,b);
  st.style.gridTemplateColumns='1.3fr 1fr 1fr';rows=[['',a.name,b.name],['Score',a.score,b.score],['Hits',a.hit,b.hit],['Accuracy',acc(a),acc(b)],['Best combo',a.bestCombo,b.bestCombo],['Dodges',a.dodges,b.dodges],['Gut punches',a.sp,b.sp]]}
 else{$('pod').replaceChildren();if(a.score>best){best=a.score;try{localStorage.setItem('ss_best',best)}catch(e){}}$('win').textContent=a.score+' pts';$('title').textContent=ttl(a);st.style.gridTemplateColumns='1fr 1fr';
  rows=[['Hits',a.hit],['Attacks',a.atk],['Accuracy',acc(a)],['Best combo',a.bestCombo],['Best slap',a.bestAtk],['Gut punches',a.sp],['Best score',best]]}
 st.replaceChildren(...rows.flatMap(r=>r.map((v,i)=>{const e=document.createElement(i?'b':'span');e.textContent=v;return e})));
 const ag=$('again');ag.disabled=mode==='guest';ag.textContent=mode==='guest'?'Waiting for host…':'Rematch';
 finale();
 setTimeout(()=>{if(S==='over'){$('over').classList.remove('hide');$('hud').classList.add('hide');$('ctl').classList.add('hide')}},700);
}
// ---------- drawing ----------
const wear=(i,a)=>{avs[i]=a;if(a&&!imgs[i]){avPic(a.face);skins[i]=Faces.skin(a.face);lms[i]=AVLM;lcs[i]=mcs[i]=null}};
const asg=(i,o)=>{imgs[i]=o.img;skins[i]=o.skin;lms[i]=o.lm||null;avs[i]=null;lcs[i]=o.lc||null;mcs[i]=o.mc||null};
function sampleC(c,u,v){try{const x=cl(u*128-3,0,122)|0,y=cl(v*128-3,0,122)|0,d=c.getContext('2d').getImageData(x,y,6,6).data;let r=0,gg=0,b=0;const n=d.length/4;for(let k=0;k<d.length;k+=4){r+=d[k];gg+=d[k+1];b+=d[k+2]}return`rgb(${r/n|0},${gg/n|0},${b/n|0})`}catch(e){return null}}
function prep(o,c,lm){o.lm=lm;o.lc=sampleC(c,lm[0],lm[1]+.09)||o.skin;o.mc=sampleC(c,lm[4],lm[5]+.12)||o.skin}
function expr(f,E,M,iod){
 const t=G.t,mode=f.stun>0?((f.stunMax||1)-f.stun<.35?'ouch':'cry'):f.belly>0?'ouch':f.joy>0?'laugh':'idle';
 let k=0;if(t>f.nb&&t<f.nb+.16)k=Math.sin(Math.PI*(t-f.nb)/.16);else if(t>=f.nb+.16)f.nb=t+1.8+Math.random()*3;
 let mo=0;if(mode==='laugh'){k=Math.max(k,.9);mo=.45+.5*Math.abs(Math.sin(t*13))}else if(mode==='ouch'){k=1;mo=1}else if(mode==='cry'){k=Math.max(k,.6+.1*Math.sin(t*9))}
 const lc=f.lc||f.skin,mc=f.mc||f.skin;
 if(mode!=='idle'){g.fillStyle=mc;g.globalAlpha=.5;for(const z of[1,.8,.62]){g.beginPath();g.ellipse(M[0],M[1],iod*.5*z,iod*.26*z,0,0,6.28);g.fill()}g.globalAlpha=1;
  if(mode==='cry'){g.strokeStyle='#6b2233';g.lineWidth=3.5;g.lineCap='round';const w=iod*.3;g.beginPath();g.moveTo(M[0]-w,M[1]+iod*.1);g.quadraticCurveTo(M[0],M[1]-iod*.12+Math.sin(t*18)*1.2,M[0]+w,M[1]+iod*.1);g.stroke()}
  else{const rx=iod*(.3+.12*mo),ry=iod*(.04+.28*mo);g.fillStyle='#c0506a';g.beginPath();g.ellipse(M[0],M[1],rx+2.5,ry+2.5,0,0,6.28);g.fill();g.fillStyle='#3b0f1a';g.beginPath();g.ellipse(M[0],M[1],rx,ry,0,0,6.28);g.fill();
   g.save();g.beginPath();g.ellipse(M[0],M[1],rx,ry,0,0,6.28);g.clip();g.fillStyle='#fff';g.fillRect(M[0]-rx,M[1]-ry,rx*2,ry*.55);g.fillStyle='#ff5b7a';g.beginPath();g.ellipse(M[0],M[1]+ry*.8,rx*.6,ry*.5,0,0,6.28);g.fill();g.restore()}}
 if(k>.05)E.forEach(([x,y])=>{g.fillStyle=lc;g.beginPath();g.ellipse(x,y,iod*.27,iod*.2*Math.min(1,k*1.15),0,0,6.28);g.fill();
  if(k>.5){g.strokeStyle='#2b1646';g.lineWidth=2.6;g.lineCap='round';g.beginPath();if(mode==='laugh')g.arc(x,y+iod*.07,iod*.19,Math.PI*1.12,Math.PI*1.88);else g.arc(x,y-iod*.1,iod*.19,Math.PI*.12,Math.PI*.88);g.stroke();
   if(mode==='ouch')for(const d of[-1,1]){g.beginPath();g.moveTo(x+d*iod*.3,y-iod*.12);g.lineTo(x+d*iod*.38,y-iod*.2);g.stroke()}}});
 if(mode==='cry')E.forEach(([x,y],i)=>{const sd=i?1:-1;g.strokeStyle='rgba(120,210,255,.5)';g.lineWidth=3;g.beginPath();g.moveTo(x,y+iod*.1);g.lineTo(x+sd*2,y+iod*1.05);g.stroke();
  for(let j=0;j<3;j++){const q=(t*.8+j/3+i*.2)%1;g.fillStyle='#8fe0ff';g.strokeStyle='#2b8bb5';g.lineWidth=1.5;g.beginPath();g.arc(x+sd*q*3,y+iod*.15+q*iod*.9,iod*.07,0,6.28);g.fill();g.stroke()}})
}
// ---------- voice lines + cinematic sound ----------
const A=()=>{try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume();return ac}catch(e){return null}};
let nbuf=null,vv=[],bg=null;try{vv=speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>vv=speechSynthesis.getVoices()}catch(e){}
function noise(dur,v,type,freq,q=1,delay=0,swell=.01){const c=A();if(!c||muted)return;if(!nbuf){nbuf=c.createBuffer(1,c.sampleRate*3,c.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const sr=c.createBufferSource(),f=c.createBiquadFilter(),gn=c.createGain(),n=c.currentTime+delay;sr.buffer=nbuf;f.type=type;f.frequency.value=freq;f.Q.value=q;
 gn.gain.setValueAtTime(.0001,n);gn.gain.exponentialRampToValueAtTime(v,n+swell);gn.gain.exponentialRampToValueAtTime(.0001,n+dur);sr.connect(f);f.connect(gn);gn.connect(c.destination);sr.start(n);sr.stop(n+dur+.05)}
function speak(hi,rom,pitch,rate){if(muted||!('speechSynthesis' in window))return;try{speechSynthesis.cancel();const hv=vv.find(v=>/^hi/i.test(v.lang)),en=vv.find(v=>/^en-IN/i.test(v.lang)),u=new SpeechSynthesisUtterance(hv?hi:rom);
 if(hv){u.voice=hv;u.lang=hv.lang}else{if(en)u.voice=en;u.lang=en?'en-IN':'en-US'}u.pitch=pitch;u.rate=rate;u.volume=1;if(bg)bg.volume=.12;const up=()=>{if(bg)bg.volume=.35};u.onend=u.onerror=up;setTimeout(up,5000);speechSynthesis.speak(u)}catch(e){}}
function rise(dur){const c=A();if(!c||muted)return;const n=c.currentTime,f=c.createBiquadFilter(),gn=c.createGain();f.type='lowpass';f.frequency.setValueAtTime(300,n);f.frequency.exponentialRampToValueAtTime(3500,n+dur);
 gn.gain.setValueAtTime(.0001,n);gn.gain.exponentialRampToValueAtTime(.06,n+dur);gn.gain.setValueAtTime(.0001,n+dur+.02);f.connect(gn);gn.connect(c.destination);
 for(const fr of[130.8,196,261.6,329.6,392]){const o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(fr,n);o.frequency.exponentialRampToValueAtTime(fr*1.5,n+dur);o.connect(f);o.start(n);o.stop(n+dur+.03)}}
const slapFx=()=>{noise(.14,.5,'highpass',1800);sfx(140,.16,'square',.2,50)};
const dhadaam=()=>{sfx(80,.4,'sine',.35,38);noise(.4,.4,'lowpass',250);setTimeout(()=>{sfx(60,.9,'sine',.45,28);noise(.9,.6,'lowpass',200)},300)};
const crowd=()=>{noise(2.6,.3,'bandpass',900,.5,0,.8);noise(2.4,.18,'highpass',3000,.7,.2,.9);sfx(600,.5,'sine',.05,1200);setTimeout(()=>sfx(700,.5,'sine',.05,1400),500)};
const jingle=()=>{[523,659,784,1047].forEach((f,i)=>setTimeout(()=>sfx(f,.18,'triangle',.1),i*130));setTimeout(()=>[523,659,784,1047].forEach(f=>sfx(f,.9,'triangle',.07)),560)};
const laugh=()=>{for(let k=0;k<7;k++)setTimeout(()=>sfx(380+(k%2)*70-k*8,.1,'sawtooth',.06,300),k*125)};
const sub=(s,r,e,d)=>{G.sub={s,r,e,t:0,d}};
const LINES=[
{h:'पिक्चर अभी बाकी है मेरे दोस्त!',r:'Picture abhi baaki hai mere dost!',e:'The movie isn’t over yet, my friend!',m:'🎬 DRAMATIC',p:.5,v:.7,fx:'cine'},
{h:'अरे वाह! क्या थप्पड़ मारा!',r:'Arey wah! Kya thappad maara!',e:'Wow! What a slap!',m:'🤩 EXCITED',p:1.3,v:1.15,fx:'cheer'},
{h:'ये तो सिर्फ़ ट्रेलर था!',r:'Yeh toh sirf trailer tha!',e:'That was just the trailer!',m:'😏 SMUG',p:.85,v:.9,fx:'smug'},
{h:'आउच! मेरा चेहरा!',r:'Ouch! Mera chehra!',e:'Ouch! My face!',m:'😖 PAIN',p:1.6,v:1.05,fx:'ouch'},
{h:'अब बोल, कैसा लगा?',r:'Ab bol, kaisa laga?',e:'Now say it, how did that feel?',m:'😈 TAUNTING',p:.75,v:.8,fx:'smug'},
{h:'बस बस! रहम करो!',r:'Bas bas! Raham karo!',e:'Stop, stop! Have mercy!',m:'😱 BEGGING',p:1.7,v:1.3,fx:'ouch'},
{h:'हा हा हा! मज़ा आ गया!',r:'Ha ha ha! Maza aa gaya!',e:'Ha ha ha! That was fun!',m:'😂 LAUGHING',p:1.3,v:1.2,fx:'laugh'},
{h:'ये क्या हुआ? मुझे चक्कर आ रहे हैं!',r:'Yeh kya hua? Mujhe chakkar aa rahe hain!',e:'What happened? I’m dizzy!',m:'😵 DIZZY',p:1,v:.65,fx:'dizzy'},
{h:'तूफ़ान आ गया!',r:'Toofaan aa gaya!',e:'A storm has arrived!',m:'🔥 HYPED',p:1.15,v:1.15,fx:'cheer'}];
let bag=[];
const pickLine=()=>{if(!bag.length)bag=[...LINES.keys()].sort(()=>Math.random()-.5);return bag.pop()};
const pickBG=()=>Scenes.next();
function bgPlay(){try{if(!bg){bg=new Audio(BGM_SRC);bg.loop=true}bg.volume=.35;bg.muted=muted;bg.currentTime=0;const p=bg.play();if(p)p.catch(()=>{})}catch(e){}}
const bgStop=()=>{try{bg&&bg.pause()}catch(e){}};
function tryLine(i){const L=LINES[i];if(!L||G.t<(G.lineUntil||0))return;const gg=G;G.lineUntil=G.t+(L.fx==='cine'?5:3.4);
 sub(L.h,L.r,L.m+' · '+L.e,L.fx==='cine'?3.8:3.2);speak(L.h,L.r,L.p,L.v);
 if(L.fx==='cine'){setTimeout(()=>{if(G===gg&&S==='play')rise(1.3)},1200);setTimeout(()=>{if(G!==gg||S!=='play')return;slapFx();G.shake=9;G.flash=.7;burst(W/2,360,30,true);say('SLAP!',W/2,230,'#ff3d81',64)},2850)}
 else if(L.fx==='cheer')noise(1.2,.15,'bandpass',900,.5,0,.4);
 else if(L.fx==='smug')sfx(220,.3,'sawtooth',.05,170);
 else if(L.fx==='ouch'){sfx(900,.2,'sine',.08,300);setTimeout(()=>sfx(700,.2,'sine',.06,250),220)}
 else if(L.fx==='laugh')laugh();
 else if(L.fx==='dizzy')for(let k=0;k<6;k++)setTimeout(()=>sfx(330+Math.sin(k*1.6)*130,.12,'sine',.06),k*110)}
function finale(){const gg=G,v='खेल खत्म! अब घर जाकर आराम कर!';$('vo').textContent='“'+v+'”';
 sub(v,'Khel khatam! Ab ghar jaakar aaram kar!','Game over! Now go home and get some rest!',4);
 speak(v,'Khel khatam! Ab ghar jaakar aaram kar',1.4,1.1);setTimeout(laugh,3000);setTimeout(dhadaam,3900);setTimeout(crowd,4200);setTimeout(jingle,5300)}
function drawSub(){const q=G.sub;if(!q)return;g.save();g.globalAlpha=Math.max(0,Math.min(1,q.t*4,(q.d-q.t)*3));chunk(12,130,W-24,74,18,'#fff');g.translate(0,5);
 g.textAlign='center';g.fillStyle='#fff';g.font='700 19px "Noto Sans Devanagari","Nirmala UI",Mangal,system-ui,sans-serif';g.fillText(q.s,W/2,152,W-40);g.fillStyle='#ffcb57';g.font='700 15px Figtree,sans-serif';g.fillText(q.r,W/2,172,W-40);
 g.fillStyle='#b3b7d4';g.font='700 13px Figtree,system-ui,sans-serif';g.fillText(q.e,W/2,189,W-40);g.restore()}
function star(x,y,r,c){g.save();g.translate(x,y);g.fillStyle=c;g.strokeStyle=INK;g.lineWidth=1.5;g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();g.fill();g.stroke();g.restore()}
function poly(P,wf,t0,t1,fill,ow){const a=[],b=[];P.forEach((p,k)=>{const t=k/(P.length-1);if(t<t0-1e-6||t>t1+1e-6)return;const w=wf(t)/2;a.push([p.x+p.nx*w,p.y+p.ny*w]);b.push([p.x-p.nx*w,p.y-p.ny*w])});
 g.beginPath();a.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));b.reverse().forEach(q=>g.lineTo(q[0],q[1]));g.closePath();g.fillStyle=fill;g.fill();g.lineWidth=ow;g.strokeStyle=EDGE;g.lineJoin='round';g.stroke()}
function arm(f,Sx,Hh,st){
 const dx=Hh.x-Sx.x,dy=Hh.y-Sx.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d,U=34,F2=32;let ex,ey;
 if(d<U+F2){const a=(U*U-F2*F2+d*d)/(2*d),h=Math.sqrt(Math.max(0,U*U-a*a)),s=(nx*-f.dir+ny*.8)>=0?1:-1;ex=Sx.x+dx/d*a+nx*h*s;ey=Sx.y+dy/d*a+ny*h*s}
 else{const b=Math.min(14,6+(d-U-F2)*.12)*f.dir;ex=(Sx.x+Hh.x)/2+nx*b;ey=(Sx.y+Hh.y)/2+ny*b}
 const cx=2*ex-.5*(Sx.x+Hh.x),cy=2*ey-.5*(Sx.y+Hh.y),P=[];
 for(let k=0;k<=12;k++){const t=k/12,u=1-t,tx=2*u*(cx-Sx.x)+2*t*(Hh.x-cx),ty=2*u*(cy-Sx.y)+2*t*(Hh.y-cy),l=Math.hypot(tx,ty)||1;P.push({x:u*u*Sx.x+2*u*t*cx+t*t*Hh.x,y:u*u*Sx.y+2*u*t*cy+t*t*Hh.y,nx:-ty/l,ny:tx/l})}
 const k=1-.35*st;poly(P,t=>(15-5*t)*k+(t>.35&&t<.65?2:0),0,1,f.skin,3.5);poly(P,t=>(18-4*t)*k,0,.3,f.shirt,3.5);
}
function hand(x,y,ang,f,sp=.2,sc=1){g.save();g.translate(x,y);g.rotate(ang);g.scale(sc,f.dir*sc);g.lineCap='round';g.lineJoin='round';
 const fy=[-8,-2.7,2.7,8],an=[-.3,-.1,.08,.28],ln=[15,18,17,14];
 for(let i=0;i<4;i++)for(const[w,c]of[[10,EDGE],[6.5,f.skin]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(9,fy[i]);g.lineTo(9+Math.cos(an[i]*sp*3)*ln[i],fy[i]+Math.sin(an[i]*sp*3)*ln[i]);g.stroke()}
 g.strokeStyle=EDGE;g.fillStyle=f.skin;g.lineWidth=3.5;g.beginPath();g.ellipse(2,0,12,13,0,0,6.28);g.fill();g.stroke();
 for(const[w,c]of[[10,EDGE],[6.5,f.skin]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(0,-9);g.lineTo(11,-20);g.stroke()}g.restore()}
function hang(f,s){const sh=LP(f,s*15,-74),w=Math.sin(G.t*1.8+s)*3+(f.stun>0?Math.sin(G.t*22+s)*9:0),r=rest(f),Hh={x:sh.x+r.x+w,y:sh.y+r.y};arm(f,sh,Hh,0);hand(Hh.x,Hh.y+4,Math.PI/2,f,.1,.8)}
function person(f){
 const bx=f.x+f.kx*.8+f.ox,hy=HIP+f.oy*.6,d=f.dir;
 g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(f.x+f.kx*.5,GY+4,46,9,0,0,6.28);g.fill();
 for(const s of[-1,1]){const fx=f.x+f.kx*.5+s*17,kn=f.oy*.2;g.lineCap='round';for(const[w,c]of[[22,EDGE],[15,f.pants]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(bx+s*10,hy);g.quadraticCurveTo(fx-d*kn-d*4,(hy+GY)/2,fx,GY-6);g.stroke()}
  g.fillStyle='#fff';g.strokeStyle=EDGE;g.lineWidth=3;g.beginPath();g.ellipse(fx+d*7,GY-3,16,8,0,0,6.28);g.fill();g.stroke()}
 f.belly>0?clutchArm(f,-d):hang(f,-d);
 g.save();g.translate(bx,hy);g.rotate(f.lean);g.fillStyle=f.skin;g.fillRect(-7,-98,14,18);
 g.fillStyle=f.shirt;g.strokeStyle=EDGE;g.lineWidth=4;g.beginPath();g.roundRect(-24,-84,48,84,15);g.fill();g.stroke();
 g.fillStyle='rgba(255,255,255,.3)';g.fillRect(-22,-52,44,9);g.fillStyle=INK;g.fillRect(-23,-10,46,7);g.restore();
 if(!f.arm&&!f.wp&&!(G.drag&&f.i===me&&G.phase==='go'&&f.cool<=0))(f.belly>0?clutchArm(f,d):hang(f,d));
 face(f,head(f));
}
function face(f,p){
 g.save();g.translate(p.x,p.y);const w=Math.sin(G.t*30)*(f.stun>0?.05:0);g.rotate(f.rot);g.scale(1+f.sq*.2+w,1-f.sq*.15-w);
 const L=f.lm||DEF,P=i=>(i-.5)*2*R,E2=[[P(L[0]),P(L[1])],[P(L[2]),P(L[3])]],M2=[P(L[4]),P(L[5])],iod=Math.hypot(E2[1][0]-E2[0][0],E2[1][1]-E2[0][1]),rx=R*.92,e=[E2[0][0],E2[1][0]],ey=(E2[0][1]+E2[1][1])/2;
 const av=f.av&&avPic(f.av.face);if(av&&av.width)g.drawImage(av,-R*1.5625,-R*1.6875,R*3.125,R*3.125);
 g.save();g.beginPath();g.ellipse(0,0,rx,R,0,0,6.28);g.clip();
 if(f.av){}else if(f.img)g.drawImage(f.img,-R,-R,2*R,2*R);
 else{g.fillStyle=f.skin;g.fillRect(-R,-R,2*R,2*R);g.fillStyle=INK;g.beginPath();g.ellipse(0,-R*.6,R,R*.5,0,0,6.28);g.fill();
  for(const x of e){g.fillStyle='#fff';g.beginPath();g.ellipse(x,ey,8,10,0,0,6.28);g.fill();g.fillStyle=INK;g.beginPath();g.arc(x,ey+2,4,0,6.28);g.fill()}
  g.strokeStyle=INK;g.lineWidth=3;g.beginPath();g.moveTo(-9,R*.5);g.quadraticCurveTo(0,R*.6,9,R*.5);g.stroke()}
 if(f.dmg>=2||f.crit){g.fillStyle='rgba(110,40,170,.62)';g.beginPath();g.ellipse(e[f.i?1:0],ey,R*.3,R*.23,0,0,6.28);g.fill();g.strokeStyle='rgba(50,10,90,.55)';g.lineWidth=2;g.stroke()}
 if(f.dmg>=4){g.fillStyle='rgba(255,60,80,.38)';g.beginPath();g.arc(-e[f.i?1:0]*.9,R*.38,R*.3,0,6.28);g.fill()}
 if(f.dmg>=3||f.crit){g.save();g.translate(0,-R*.66);g.rotate(-.2);g.fillStyle='#fff';g.strokeStyle=EDGE;g.lineWidth=2.5;g.fillRect(-R*.55,-6,R*1.1,12);g.strokeRect(-R*.55,-6,R*1.1,12);g.fillStyle='#e8c9a0';g.fillRect(-5,-6,10,12);g.restore()}
 if(f.mark>0){g.globalAlpha=Math.min(1,f.mark);g.fillStyle='rgba(255,40,40,.5)';const mx=f.dir*R*.42;g.beginPath();g.ellipse(mx,R*.3,R*.26,R*.3,0,0,6.28);g.fill();for(let i=-1;i<=1;i++){g.beginPath();g.ellipse(mx+i*8,0,3.5,9,0,0,6.28);g.fill()}g.globalAlpha=1}
 expr(f,E2,M2,iod);
 if(f.egg>0){const gr=1-Math.min(1,f.egg/4);g.globalAlpha=Math.min(1,f.egg);g.fillStyle='rgba(255,252,235,.92)';g.beginPath();g.ellipse(R*.1,-R*.2,R*.62,R*.42,.2,0,6.28);g.fill();g.beginPath();g.ellipse(-R*.35,R*.05,R*.28,R*.22,0,0,6.28);g.fill();
  g.fillStyle='#ffc400';g.beginPath();g.ellipse(R*.15,-R*.22,R*.22,R*.2,0,0,6.28);g.fill();g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(R*.08,-R*.3,R*.06,0,6.28);g.fill();
  g.fillStyle='rgba(255,252,235,.9)';for(const dx of[-.3,0,.35]){const l=R*(.3+gr*.8);g.fillRect(R*dx-3,-R*.1,6,l);g.beginPath();g.arc(R*dx,-R*.1+l,4,0,6.28);g.fill()}g.globalAlpha=1}
 g.restore();if(!f.av){g.lineWidth=4;g.strokeStyle=EDGE;g.beginPath();g.ellipse(0,0,rx,R,0,0,6.28);g.stroke()}g.restore();
 if(f.stun>0)for(let i=0;i<4;i++){const a=G.t*7+i*1.57;star(p.x+Math.cos(a)*(R+4),p.y-R*.85+Math.sin(a)*8,7,'#ffd400')}
}
function armDraw(f){const A=f.arm;if(!A)return;const sh=shoulder(f),Hh={x:sh.x+A.rx,y:sh.y+A.ry},st=cl(Math.hypot(A.rx,A.ry)/300,0,1);
 arm(f,sh,Hh,st);hand(Hh.x,Hh.y,Math.atan2(A.ph==='ext'?A.dy:A.ry,A.ph==='ext'?A.dx:A.rx),f,A.ph==='ext'?.6:.25,A.ph==='ext'?1+.25*A.p:1.2)}
function dragDraw(){
 const D=G.drag,f=G.F[me];if(!D||G.phase!=='go'||f.arm||f.cool>0||S!=='play')return;
 let px=D.dx,py=D.dy,l=Math.hypot(px,py);if(l>CFG.pull){px*=CFG.pull/l;py*=CFG.pull/l;l=CFG.pull}if(f.dir*px>0)px=0,l=Math.abs(py);
 const sh=shoulder(f),Hh={x:sh.x+px,y:sh.y+py};arm(f,sh,Hh,l/CFG.pull);hand(Hh.x,Hh.y,Math.atan2(-py,-px),f,.5,1.1);
 if(l<18)return;const a=Math.atan2(-py,-px),dx=Math.cos(a),dy=Math.sin(a),L=80+270*l/CFG.pull,sg=Math.sign(-dy*px+dx*py)||1,arc=sg*34*l/CFG.pull;
 for(let k=1;k<=9;k++){const e=ease(k/9),s=Math.sin(Math.PI*e),x=sh.x+px+(dx*L-px)*e-dy*arc*s,y=sh.y+py+(dy*L-py)*e+dx*arc*s;g.globalAlpha=1-k/11;g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=1.5;g.beginPath();g.arc(x,y,4.5-k*.25,0,6.28);g.fill();g.stroke()}g.globalAlpha=1;
}
function T(s,x,y,sz,c,al='center'){g.textAlign=al;g.font='800 '+sz+'px Figtree,sans-serif';g.lineJoin='round';g.lineWidth=3.5;g.strokeStyle=INK;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)}
const full=()=>g.fillRect(-OX-20,-OY-20,W+2*OX+40,H+OY+OB+40);
function chunk(x,y,w,h,r,c){g.fillStyle='rgba(20,22,46,.84)';g.beginPath();g.roundRect(x,y,w,h,12);g.fill()}
function panel(f,x,L,big,small){const w=128,x0=L?x:x-w;g.save();chunk(x0,8,w,52,17,f.shirt);
 const ax=L?x0+27:x0+w-27;g.save();g.beginPath();g.arc(ax,33,19,0,6.28);g.clip();if(f.av){g.fillStyle='#8fa0d8';g.fillRect(ax-19,14,38,38);g.drawImage(avPic(f.av.face),ax-19,14,38,38)}else if(f.img)g.drawImage(f.img,ax-19,14,38,38);else{g.fillStyle=f.skin;g.fillRect(ax-19,14,38,38);g.fillStyle=INK;g.beginPath();g.ellipse(ax,17,19,9,0,0,6.28);g.fill();for(const d of[-6,6]){g.beginPath();g.arc(ax+d,33,2.6,0,6.28);g.fill()}g.strokeStyle=INK;g.lineWidth=2.4;g.beginPath();g.arc(ax,37,6,.3,2.84);g.stroke()}g.restore();
 g.strokeStyle=EDGE;g.lineWidth=3;g.beginPath();g.arc(ax,33,19,0,6.28);g.stroke();
 const tx=L?x0+51:x0+w-51,ln='Figtree,sans-serif';g.textAlign=L?'left':'right';g.fillStyle='#fff';g.font='700 12px '+ln;g.fillText(f.name.length>9?f.name.slice(0,9)+'…':f.name,tx,25);
 g.fillStyle='#fff';g.font='800 25px Figtree,sans-serif';g.fillText(big,tx,49);const w2=g.measureText(big).width;g.fillStyle='#fff';g.font='500 11px '+ln;g.fillText(small,tx+(L?w2+6:-w2-6),48);g.restore()}
function mat(c,c2){g.fillStyle='rgba(28,20,51,.25)';g.beginPath();g.ellipse(W/2,GY+16,196,34,0,0,6.28);g.fill();g.fillStyle=c2;g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.ellipse(W/2,GY+10,190,32,0,0,6.28);g.fill();g.fillStyle=c;g.beginPath();g.ellipse(W/2,GY+3,190,32,0,0,6.28);g.fill();g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=3;g.beginPath();g.ellipse(W/2,GY+2,166,23,0,0,6.28);g.stroke()}
// the fight takes place in one of the shared backgrounds, on a mat in its colour
function drawBG(i){const m=Scenes.LIST[i].mat;Scenes.draw(g,i,{x:-OX-20,y:-OY-20,w:W+OX*2+40,h:H+OY+OB+40,hor:400},G.t);mat(m[0],m[1])}
function draw(){
 g.setTransform(K*PX,0,0,K*PX,OX*K*PX,OY*K*PX);g.save();if(G.shake)g.translate((Math.random()-.5)*G.shake,(Math.random()-.5)*G.shake);
 drawBG(G.bg|0);
 for(const f of G.F)person(f);for(const f of G.F){armDraw(f);wpDraw(f)}dragDraw();
 for(const f of G.F){const h=head(f);T(f.name,cl(h.x,50,W-50),h.y-R-(f.av?26:12),20,mode!=='solo'&&f.i===me?'#ffd400':'#fff')}
 for(const q of G.parts){g.globalAlpha=1-q.t/q.life;if(q.star)star(q.x,q.y,8,q.c);else{g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,3,0,6.28);g.fill()}}g.globalAlpha=1;
 for(const q of G.txt){const k=q.t,sc=k<.15?back(k/.15):1;g.save();g.globalAlpha=Math.min(1,(1-k)*2.2);g.translate(q.x,q.y-k*40);g.scale(sc,sc);T(q.s,0,0,q.sz,q.c);g.restore()}
 if(G.flash){g.fillStyle='rgba(255,255,255,'+G.flash+')';full()}
 g.restore();
 const[a,b]=G.F,two=mode!=='solo';g.save();g.translate(0,-OY);drawSub();g.restore();
 if(S==='setup'){g.fillStyle='rgba(28,20,51,.18)';full()}
 else{g.save();g.translate(0,-OY);panel(a,8,true,a.score,two?'Hits '+a.hit:'Best '+Math.max(best,a.score));panel(b,W-8,false,two?b.score:b.dmg,two?'Hits '+b.hit:'taken');
  const rem=Math.ceil(G.phase==='count'||G.phase==='idle'?CFG.dur:G.clock);chunk(W/2-36,8,72,46,15,rem<=10?'#ff3d81':'#ffd21f');
  g.textAlign='center';g.fillStyle=rem<=10?'#ff8fa6':'#fff';g.font='700 27px Figtree,sans-serif';g.fillText(Math.floor(rem/60)+':'+String(rem%60).padStart(2,'0'),W/2,39);
  for(const f of G.F)if(f.combo>1&&(two||f.i===0)){T('x'+f.combo+' combo',f.i?W-8:8,90,20,'#ffd400',f.i?'right':'left')}
  for(const f of G.F)if(f.sp>0)T(''+f.sp+' gut punch'+(f.sp>1?'es':''),f.i?W-8:8,110,15,'#ffd9ec',f.i?'right':'left');
  if(G.bonus){const el=CFG.dur-G.clock;T('Bonus '+Math.ceil((el<60?55:110)-el)+'s',W/2,74,18,'#ffd400')}g.restore()}
 if(G.phase==='count')T(Math.ceil(G.clock),W/2,330,120,'#ffd400');
 if(S==='play'&&G.phase==='go'&&G.t<CFG.dur-1&&a.atk+b.atk===0&&!G.paused){T('Drag back to slap',W/2,205,20,'#fff');T('Tap them to punch',W/2,230,20,'#fff')};
 if(G.paused){g.fillStyle='rgba(28,20,51,.55)';full();T('Paused',W/2,H/2,60,'#fff')}
}
let last=0;
function loop(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;if(S==='play'||S==='over'){if(!G.paused)update(dt)}else G.t+=dt;draw();requestAnimationFrame(loop)}
// ---------- input ----------
function pt(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/K-OX,(e.clientY-r.top)/K-OY]}
cv.addEventListener('pointerdown',e=>{e.preventDefault();if(S!=='play'||G.drag)return;const[x,y]=pt(e);G.drag={id:e.pointerId,sx:x,sy:y,dx:0,dy:0,t0:performance.now()};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{const D=G&&G.drag;if(D&&e.pointerId===D.id){const[x,y]=pt(e);D.dx=x-D.sx;D.dy=y-D.sy}});
const rel=e=>{const D=G.drag;if(!D||e.pointerId!==D.id)return;G.drag=null;if(S==='play'&&e.type!=='pointercancel'){if(Math.hypot(D.dx,D.dy)<12&&performance.now()-D.t0<400)tap(D.sx,D.sy);else fire(D.dx,D.dy)}};
cv.addEventListener('pointerup',rel);cv.addEventListener('pointercancel',rel);
function fire(dx,dy){
 if(mode==='guest'){const l=Math.hypot(dx,dy);if(l>CFG.pull){dx*=CFG.pull/l;dy*=CFG.pull/l}send('atk',{x:+dx.toFixed(1),y:+dy.toFixed(1)});return}
 const r=launch(G.F[me],dx,dy);if(r&&mode==='host')send('launch',{i:0,x:r.x,y:r.y})}
function autoSlap(){const f=G.F[me],h=head(G.F[1-me]),sh=shoulder(f),a=Math.atan2(h.y-sh.y,h.x-sh.x);fire(-Math.cos(a)*92,-Math.sin(a)*92)}
function doDodge(){if(mode==='guest')send('dodge',{});else if(dodge(G.F[me])&&mode==='host')send('dd',{i:0})}
$('dodge').addEventListener('pointerdown',e=>{e.preventDefault();doDodge()});$('egg').addEventListener('pointerdown',e=>{e.preventDefault();doWeapon(1)});$('lathi').addEventListener('pointerdown',e=>{e.preventDefault();doWeapon(2)});
addEventListener('keydown',e=>{if(S!=='play'||e.repeat)return;if(e.code==='Space'){e.preventDefault();autoSlap()}else if(e.code==='KeyS'||e.code==='ArrowDown'){e.preventDefault();if(mode!=='solo')doDodge()}else if(e.code==='KeyF')doPunch();else if(e.code==='KeyE')doWeapon(1);else if(e.code==='KeyL')doWeapon(2);else if((e.code==='KeyP'||e.code==='Escape')&&mode==='solo')togglePause()});
function togglePause(){if(G.phase==='end')return;G.paused=!G.paused;$('pause').innerHTML=G.paused?'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3.500 16 10 6 16.500z"/></svg>':'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.500 4h3v12h-3zM11.500 4h3v12h-3z"/></svg>';try{G.paused?bg.pause():bg.play()}catch(e){}}
$('pause').onclick=togglePause;$('mute').onclick=()=>{muted=!muted;if(bg)bg.muted=muted;if(muted)try{speechSynthesis.cancel()}catch(e){}$('mute').innerHTML=muted?'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.500h3L10.500 4v12L6 12.500H3zM13.500 8l4 4m0-4-4 4" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/></svg>':'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.500h3L10.500 4v12L6 12.500H3zM13 7a4 4 0 0 1 0 6M15 4.500a7.500 7.500 0 0 1 0 11" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
document.querySelectorAll('#s-diff button').forEach(b=>b.onclick=()=>{diff=b.textContent;document.querySelectorAll('#s-diff button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
// ---------- photo framing ----------
let C=null;const cc=$('cc'),cx2=cc.getContext('2d');
function sync(){$('cz').value=Math.round(cl((1.05-C.s/C.m)/.9*100,1,100))}
function clampC(){C.s=cl(C.s,C.m*.12,C.m);C.cx=cl(C.cx,C.s/2,C.img.width-C.s/2);C.cy=cl(C.cy,C.s/2,C.img.height-C.s/2)}
function drawCrop(){clampC();cx2.clearRect(0,0,260,260);cx2.drawImage(C.img,C.cx-C.s/2,C.cy-C.s/2,C.s,C.s,0,0,260,260);
 cx2.save();cx2.fillStyle='rgba(0,0,0,.55)';cx2.beginPath();cx2.rect(0,0,260,260);cx2.ellipse(130,130,120*.92,120,0,0,6.28);cx2.fill('evenodd');cx2.restore();
 cx2.strokeStyle='#fff';cx2.lineWidth=3;cx2.beginPath();cx2.ellipse(130,130,120*.92,120,0,0,6.28);cx2.stroke()}
function openCrop(i,img){mstage(false);const m=Math.min(img.width,img.height);C={i,img,m,cx:img.width/2,cy:img.height*.42,s:m*.62};$('cn').textContent='Drag to move, slide to zoom until the face fills the oval.';
 if('FaceDetector' in window){try{new FaceDetector({fastMode:true}).detect(img).then(r=>{if(r&&r[0]&&C&&C.img===img){const b=r[0].boundingBox;C.cx=b.x+b.width/2;C.cy=b.y+b.height/2;C.s=Math.max(b.width,b.height)*1.7;sync();drawCrop();$('cn').textContent='Face found. Adjust if needed.'}}).catch(()=>{})}catch(e){}}
 clampC();sync();$('crop').classList.remove('hide');drawCrop()}
$('cz').oninput=e=>{if(!C)return;C.s=C.m*(1.05-e.target.value/100*.9);drawCrop()};
const ptrs=new Map();let pd=0;
cc.addEventListener('pointerdown',e=>{if(C&&C.stage){const rc=cc.getBoundingClientRect();C.pts.push([cl((e.clientX-rc.left)/rc.width,0,1),cl((e.clientY-rc.top)/rc.height,0,1)]);if(C.pts.length===3){const q=C.pts,es=q.slice(0,2).sort((a,b)=>a[0]-b[0]);finish([es[0][0],es[0][1],es[1][0],es[1][1],q[2][0],q[2][1]])}else drawMark();return}ptrs.set(e.pointerId,[e.clientX,e.clientY]);cc.setPointerCapture(e.pointerId);pd=0});
cc.addEventListener('pointermove',e=>{if(!C||C.stage||!ptrs.has(e.pointerId))return;const o=ptrs.get(e.pointerId),k=C.s/cc.getBoundingClientRect().width;
 if(ptrs.size===1){C.cx-=(e.clientX-o[0])*k;C.cy-=(e.clientY-o[1])*k}ptrs.set(e.pointerId,[e.clientX,e.clientY]);
 if(ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)C.s/=d/pd;pd=d;sync()}drawCrop()});
for(const t of['pointerup','pointercancel'])cc.addEventListener(t,e=>{ptrs.delete(e.pointerId);pd=0});
cc.addEventListener('wheel',e=>{if(!C||C.stage)return;e.preventDefault();C.s*=e.deltaY>0?1.06:.94;sync();drawCrop()},{passive:false});
function avgSkin(c,i){try{const d=c.getContext('2d').getImageData(c.width*.35|0,c.height*.35|0,c.width*.3|0,c.height*.3|0).data;let r=0,gg=0,b=0;const n=d.length/4;for(let k=0;k<d.length;k+=4){r+=d[k];gg+=d[k+1];b+=d[k+2]}skins[i]=`rgb(${r/n|0},${gg/n|0},${b/n|0})`}catch(e){}}
const PR=['Tap the LEFT eye','Tap the RIGHT eye','Tap the MOUTH'];
function mstage(on){$('cz').classList.toggle('hide',on);$('cok').classList.toggle('hide',on);$('cno').textContent=on?'Skip':'Cancel'}
function drawMark(){cx2.clearRect(0,0,260,260);cx2.drawImage(C.c,0,0,260,260);cx2.strokeStyle='rgba(255,255,255,.5)';cx2.lineWidth=2;cx2.beginPath();cx2.ellipse(130,130,120*.92,120,0,0,6.28);cx2.stroke();
 C.pts.forEach((q,k)=>{cx2.fillStyle=k<2?'#19e6d4':'#ff3d81';cx2.beginPath();cx2.arc(q[0]*260,q[1]*260,6,0,6.28);cx2.fill();cx2.strokeStyle='#fff';cx2.stroke()});
 $('cn').textContent=C.pts.length<3?PR[C.pts.length]+' so the face can blink, laugh and cry.':''}
function finish(lm){const o=C.i===0?my:opp,c=C.c;avgSkin(c,C.i);o.img=c;o.skin=skins[C.i];prep(o,c,lm||DEF);const t=$('pt'+C.i);t.src=c.toDataURL('image/jpeg',.8);t.classList.remove('hide');mstage(false);C=null;$('crop').classList.add('hide')}
$('cok').onclick=()=>{const c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(C.img,C.cx-C.s/2,C.cy-C.s/2,C.s,C.s,0,0,128,128);C.c=c;C.pts=[];C.stage=1;mstage(true);drawMark()};
$('cno').onclick=()=>{if(C&&C.stage)finish(null);else{C=null;$('crop').classList.add('hide')}};
function pick(i,inp){const file=inp.files[0];inp.value='';if(!file)return;
 if(!/^image\//.test(file.type)||file.size>15e6){$('err').textContent='Please choose an image under 15 MB.';return}
 const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);$('err').textContent='';openCrop(i,im)};
 im.onerror=()=>{URL.revokeObjectURL(u);$('err').textContent='Couldn’t read that photo. Try a JPG or PNG.'};im.src=u}
$('pp').onchange=e=>pick(0,e.target);$('op').onchange=e=>pick(1,e.target);
// ---------- menu flow ----------
const blocks=['menu','two','me','opp','code','diff','lobby'];
function go(s){step=s;$('err').textContent='';const sh={menu:['menu'],solo:['me','opp','diff'],two:['two'],host:['me'],join:['me','code'],lobby:['lobby']}[s];
 blocks.forEach(k=>$('s-'+k).classList.toggle('hide',!sh.includes(k)));
 $('primary').classList.toggle('hide',['menu','two','lobby'].includes(s));$('primary').textContent={solo:'Play now',host:'Create room',join:'Join room'}[s]||'';$('back').classList.toggle('hide',s==='menu')}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$('mkhost').onclick=()=>go('host');$('mkjoin').onclick=()=>go('join');
$('back').onclick=()=>{if(step==='lobby'){leave();go('two')}else go(step==='solo'||step==='two'?'menu':'two')};
const nm=id=>$(id).value.trim().slice(0,16);
// the player's name comes from the lobby
try{$('pn').value=localStorage.getItem('pyramid-name')||'Player'}catch(e){}
$('primary').onclick=()=>{
 const a=nm('pn');if(!a){$('err').textContent='Please enter your name.';return}names[0]=a;
 if(step==='solo'){const b=nm('on');if(!b){$('err').textContent='Please enter the opponent’s name.';return}names[1]=b;asg(0,my);asg(1,opp);wear(0,Faces.mine());if(!opp.img)wear(1,{face:Faces.others(1)[0],tint:0});mode='solo';me=0;sfx(600,.08);begin()}
 else if(step==='host')openNet('host');
 else{const c=$('rc').value.trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(c)){$('err').textContent='Room codes have 5 letters or numbers.';return}openNet('guest',c)}};
function begin(bgi){G=fresh();G.bg=bgi===undefined?pickBG():bgi;bgPlay();G.phase='count';G.clock=3;S='play';['setup','over','dc'].forEach(k=>$(k).classList.add('hide'));$('hud').classList.remove('hide');
 setCtl();$('pause').classList.toggle('hide',mode!=='solo');$('pause').innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.500 4h3v12h-3zM11.500 4h3v12h-3z"/></svg>'}
$('again').onclick=()=>{if(mode==='host')startMatch();else if(mode==='solo')begin()};
function toHome(){leave();bgStop();try{speechSynthesis.cancel()}catch(e){}S='setup';mode='solo';me=0;G=fresh();['over','dc','hud','ctl'].forEach(k=>$(k).classList.add('hide'));$('setup').classList.remove('hide');go('menu')}
$('home').onclick=toHome;$('dcb').onclick=toHome;
// ---------- online (room capability) ----------
function send(t,d){if(net&&net.rm)net.rm.emit(t,d).catch(()=>{})}
const rcode=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<5;i++)s+=a[Math.random()*a.length|0];return s};
function leave(){if(!net)return;send('bye',{});clearInterval(net.tm);net.un.forEach(u=>u());try{net.rm.leave()}catch(e){}net=null}
async function openNet(role,code){
 $('err').textContent='Connecting…';let room=null;
 try{room=await getRoomAPI()}catch(e){}
 if(!room){$('err').textContent='Online play isn’t available right now. The game server is not configured or can’t be reached.';return}
 code=code||rcode();let rm;try{rm=await room.join('ss-'+code.toLowerCase())}catch(e){$('err').textContent='Couldn’t open the room. Check your connection and try again.';return}
 mode=role;me=role==='host'?0:1;{const mn=names[0];names[me]=mn;names[1-me]='Friend';asg(me,my);asg(1-me,{img:null,skin:'#ffc233'});wear(me,Faces.mine())}net={rm,code,role,peer:null,mine:null,have:false,peerHas:false,chunks:{},n:0,seen:performance.now(),un:[],gid:0,pn:'',rounds:0,pts:[0,0],wins:[0,0],joined:performance.now()};
 const own=my.img;if(own){const c=document.createElement('canvas');c.width=c.height=112;c.getContext('2d').drawImage(own,0,0,112,112);const u=c.toDataURL('image/jpeg',.55).split(',')[1];net.mine=u.match(/.{1,2800}/g)}
 net.peerHas=!net.mine;
 for(const t of['hello','img','start','atk','dodge','launch','hit','miss','dd','sync','end','ping','bye'])net.un.push(rm.on(t,m=>{if(!net||m.isMe)return;const d=m.data&&typeof m.data==='object'?m.data:{};
  if(t==='hello'){if(d.r===net.role)return;if(!net.peer){if(net.role==='guest'&&d.g&&false)return;net.peer=m.peer}}else if(m.peer!==net.peer)return;
  net.seen=performance.now();onMsg(t,d)},e=>{$('err').textContent='Connection error. Leave and try again.'}));
 go('lobby');$('lc').textContent=code;$('lh').textContent=role==='host'?'Send this code to your friend':'Joined room. Waiting for the host to start…';
 $('lstart').classList.toggle('hide',role!=='host');lobbyUI();
 net.tm=setInterval(tick,1000);tick()}
function tick(){if(!net)return;const T=performance.now();
 if(S==='play'||S==='over'){send('ping',{});if(T-net.seen>7000&&$('dc').classList.contains('hide')&&S==='play'){$('dc').classList.remove('hide')}return}
 send('hello',{r:net.role,n:names[me],f:my.img?null:[avs[me].face,avs[me].tint],lm:my.lm||null,ok:net.have,g:net.role==='host'?net.peer:null});
 if(net.mine&&!net.peerHas)net.mine.forEach((d,k)=>send('img',{k,n:net.mine.length,d}));
 if(net.role==='guest'&&!net.peer&&T-net.joined>7000){leave();go('join');$('err').textContent='No room found with that code. Check it and try again.'}}
function lobbyUI(){if(!net)return;const L=$('lst');L.replaceChildren();const row=(t,i)=>{const d=document.createElement('div');if(imgs[i]||avs[i])d.append(Faces.pic({...avs[i],img:imgs[i]}));d.append(t);L.appendChild(d)};
 row('You: '+names[me]+(imgs[me]?' ✓':''),me);row(net.peer?'Friend: '+(net.pn||'…')+(net.have||!net.hasImg?' ✓':' (loading photo…)'):'Friend: waiting…',net.peer?1-me:-1);
 $('lstart').disabled=!(net.role==='host'&&net.peer)}
function onMsg(t,d){
 const o=1-me;
 if(t==='hello'){net.pn=String(d.n||'').slice(0,16);if(Array.isArray(d.lm)&&d.lm.length===6)net.plm=d.lm.map(n=>cl(+n||0,0,1));names[o]=net.pn||'Friend';if(Array.isArray(d.f)&&(!avs[o]||avs[o].face!==(d.f[0]|0)))wear(o,{face:d.f[0]|0,tint:d.f[1]|0});net.peerHas=!!d.ok||!net.mine;if(d.s)net.hasImg=true;lobbyUI()}
 else if(t==='img'){if(typeof d.d!=='string'||d.d.length>3000||!/^[A-Za-z0-9+/=]*$/.test(d.d)||!(d.n>0&&d.n<=4))return;net.hasImg=true;net.chunks[d.k|0]=d.d;net.n=d.n|0;
  if(!net.have&&Object.keys(net.chunks).length===net.n){const u='data:image/jpeg;base64,'+Array.from({length:net.n},(_,k)=>net.chunks[k]||'').join('');const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(im,0,0,128,128);imgs[o]=c;avgSkin(c,o);{const q={skin:skins[o]};prep(q,c,net.plm||DEF);lms[o]=q.lm;lcs[o]=q.lc;mcs[o]=q.mc}net.have=true;lobbyUI();tick()};im.src=u}}
 else if(t==='start'){if(net.role==='guest'&&d.id!==net.gid){net.gid=d.id;begin(d.bg&7)}}
 else if(t==='atk'&&mode==='host'&&S==='play'&&d.p===1){if(startPunch(G.F[1]))send('launch',{i:1,p:1})}
 else if(t==='atk'&&mode==='host'&&S==='play'&&(d.w===1||d.w===2)){if(startWeapon(G.F[1],d.w))send('launch',{i:1,w:d.w})}
 else if(t==='atk'&&mode==='host'&&S==='play'){const x=+d.x,y=+d.y;if(isFinite(x)&&isFinite(y)){const r=launch(G.F[1],x,y);if(r)send('launch',{i:1,x:r.x,y:r.y})}}
 else if(t==='dodge'&&mode==='host'&&S==='play'){if(dodge(G.F[1]))send('dd',{i:1})}
 else if(mode==='guest'&&S==='play'&&t!=='bye'){
  if(t==='launch'){const i=d.i===1?1:0;if(d.w===1||d.w===2)startWeapon(G.F[i],d.w,true);else if(d.p===1)startPunch(G.F[i],true);else launch(G.F[i],+d.x||0,+d.y||0,true)}
  else if(t==='dd'){const f=G.F[d.i===1?1:0];f.dT=.4;f.dCD=1.1}
  else if(t==='hit'){const e={a:d.a===1?1:0,pts:+d.pts||10,b:+d.b||0,c:d.c?1:0,x:+d.x||0,y:+d.y||0,m:d.m|0,h:d.h|0,ln:d.ln===undefined?-1:d.ln|0,k:d.k>=1&&d.k<=3?d.k|0:0};applyHit(e)}
  else if(t==='miss'){applyMiss({a:d.a===1?1:0,d:d.d?1:0,m:d.m|0})}
  else if(t==='sync'){G.t=+d.t||G.t;if(G.phase==='go')G.clock=+d.c||0;setStats(d.f)}
  else if(t==='end'){setStats(d.f);G.clock=0;endRound()}}
 else if(t==='bye'&&S!=='over'){if(S==='play')$('dc').classList.remove('hide');else{$('err').textContent='Your friend left the room.';peerGone()}}}
function peerGone(){if(!net)return;net.peer=null;net.have=false;net.chunks={};net.pn='';lobbyUI()}
function startMatch(){if(!net||!net.peer)return;tick();/* say hello first, so a friend who only just joined accepts the start */const id=Date.now(),bgi=pickBG();net.gid=id;[0,400,800].forEach(ms=>setTimeout(()=>send('start',{id,bg:bgi}),ms));begin(bgi)}
$('lstart').onclick=startMatch;
$('copy').onclick=async()=>{const c=net&&net.code;if(!c)return;try{await navigator.clipboard.writeText(c);$('copy').textContent='Copied!'}catch(e){$('copy').textContent=c}setTimeout(()=>$('copy').textContent='Copy code',1500)};
const BGM_SRC='assets/bgm.mp3';
Faces.button($('myFace'));fit();G=fresh();G.bg=pickBG();go('menu');requestAnimationFrame(loop);
// the lobby's shortcuts open ?create or ?join=CODE
const from=new URLSearchParams(location.search);if(from.has('join')){go('join');$('rc').value=from.get('join')}else if(from.has('create'))go('host');
})();
