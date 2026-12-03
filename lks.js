/* unlock scene (v1033, Khalid 2026-12-02): the host lands on the locked island, the student drags the hammer up and brings it down three times, frees the stuck chisel, then the last blow breaks the shell, the real island appears and the host plants a flag with the student's name. One canvas, sounds made in code. window.lkScene({shell, real, name, label, player, sound, base, v, kind, at, onDone}). at = [x, y, ground y] inside the shell's box: where the tool works and where the host stands. kind 'bronze' (v1132): the host polishes a tarnished bronze shell with a cloth, the student rubs the island with a finger; the rubbed places turn to the real island. kind 'ice' (v1065): the host melts an ice shell with a brass heat blower: press and hold three times, shake the jammed blower, then hold and let go for the last blast. */
(function(){
const CP=window.CanvasRenderingContext2D&&CanvasRenderingContext2D.prototype;if(CP&&!CP.roundRect)CP.roundRect=function(x,y,w,h,r){r=Math.min(+r||0,w/2,h/2);this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()};
window.lkScene=function(o){
const ov=document.createElement('div');ov.className='lks-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','انفتحت جزيرة جديدة');
ov.innerHTML='<div class="lks-st"><canvas width="720" height="1280"></canvas><button class="lks-go" disabled>جاري التحميل…</button></div><button class="lks-skip">تخطّي</button>';
document.body.appendChild(ov);
const cv=ov.querySelector('canvas'),btn=ov.querySelector('.lks-go'),skip=ov.querySelector('.lks-skip'),WHO=String(o.player||'').trim().split(/\s+/)[0]||'',B=o.base||'img/ar/lks/',V=o.v?'?v='+o.v:'';
let dead=false,wonCls=false,hs=0,fullT=0;const ICE=o.kind==='ice',IRN=o.kind==='iron',BRZ=o.kind==='bronze'||IRN,FS=BRZ?.8:1,HO=[[-41,-109],[0,-199],[-21,-154]];
function close(){if(dead)return;dead=true;removeEventListener('keydown',onKey);try{ac&&ac.close()}catch(e){}ov.classList.add('out');setTimeout(()=>ov.remove(),280);o.onDone&&o.onDone()}
function onEnd(){btn.textContent='يلا ندخل';btn.hidden=false;btn.disabled=false;btn.classList.add('end');skip.hidden=true;try{btn.focus()}catch(e){}}
const W=720,H=1280,g=cv.getContext('2d');
const load=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(u));i.src=u});
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h||w;return c};
const ss0=k=>k*k*(3-2*k),cl=v=>Math.max(0,Math.min(1,v)),lerp=(a,b,k)=>a+(b-a)*k,eo=k=>1-Math.pow(1-k,3),back=k=>1+2.70158*Math.pow(k-1,3)+1.70158*Math.pow(k-1,2);
function rng(r){return()=>(r=(r*16807)%2147483647)/2147483647}
const S=680,IX=20,IY=450;
function fit(img){const c=mk(S),k=Math.min(S/img.width,S/img.height)*FS,w=img.width*k,h=img.height*k;c.getContext('2d').drawImage(img,(S-w)*(BRZ?.92:.5),(S-h)/2,w,h);return c}
function cut(c){const x=c.getContext('2d'),d=x.getImageData(0,0,S,S),p=d.data,seen=new Uint8Array(S*S),q=[];
 const push=i=>{if(!seen[i]){seen[i]=1;q.push(i)}};
 for(let i=0;i<S;i++){push(i);push(S*(S-1)+i);push(i*S);push(i*S+S-1)}
 while(q.length){const i=q.pop(),o=i*4,m=Math.max(p[o],p[o+1],p[o+2]);if(p[o+3]&&m>=34)continue;p[o+3]=Math.min(p[o+3],Math.max(0,(m-8)/26*255));const X=i%S;if(X)push(i-1);if(X<S-1)push(i+1);if(i>=S)push(i-S);if(i<S*(S-1))push(i+S)}
 x.putImageData(d,0,0);return c}
function box(c){const w=c.width,h=c.height,p=c.getContext('2d').getImageData(0,0,w,h).data;let a=w,b=h,e=0,f=0;for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(p[(y*w+x)*4+3]>120){if(x<a)a=x;if(x>e)e=x;if(y<b)b=y;if(y>f)f=y}return[a,b,e-a,f-b]}
function match(c,t){const s=box(c),o=mk(S),k=Math.min(t[2]/s[2],t[3]/s[3]);o.getContext('2d').drawImage(c,s[0],s[1],s[2],s[3],t[0]+(t[2]-s[2]*k)/2,t[1]+(t[3]-s[3]*k)/2,s[2]*k,s[3]*k);return o}
function clean(img){const c=mk(img.width,img.height),x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height),p=d.data;for(let i=3;i<p.length;i+=4)if(p[i]<110)p[i]=0;x.putImageData(d,0,0);return c}
let HAND,TIP=[0,0],FOOT=0,BC=[S/2,S/2],shell,col,sil,M=[],rocks=[],P,cracks,layers,work=mk(S),wx=work.getContext('2d');
/* sheikh: size on stage, and where the chisel tip sits inside the kneeling frames */
const Z=430;
function makeCracks(){const r=rng(29),o=[P[0]-IX,P[1]-IY],sets=[[1.75,3.05,.75],[2.45,.15,4.1],[1.2,2.1,3.6,-.4]];
 return sets.map(s=>s.map(a=>{const pts=[o];let x=o[0],y=o[1],an=a;for(let i=0;i<9;i++){an=a+(r()-.5)*1.5;const L=30+r()*34;x+=Math.cos(an)*L;y+=Math.sin(an)*L;pts.push([x,y])}return pts}))}
function strokeTaper(x,pts,k,w,color){const n=(pts.length-1)*k;x.strokeStyle=color;x.lineCap='round';for(let i=1;i<=Math.ceil(n);i++){const t=Math.min(1,n-i+1),p=pts[i-1],q=pts[i];x.lineWidth=Math.max(1,w*(1-(i-1)/pts.length));x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t);x.stroke()}}
const GC={},RC={};
function glow(x,y,r,rgb,al){if(al<=0||r<=0)return;let c=GC[rgb];if(!c){c=GC[rgb]=mk(128);const q=c.getContext('2d'),gr=q.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba('+rgb+',1)');gr.addColorStop(1,'rgba('+rgb+',0)');q.fillStyle=gr;q.fillRect(0,0,128,128)}const a=g.globalAlpha;g.globalAlpha=a*Math.min(1,al);g.drawImage(c,x-r,y-r,r*2,r*2);g.globalAlpha=a}
function star(x,y,r,al,c){if(al<=0||r<=0)return;g.save();g.globalAlpha=al;g.translate(x,y);g.fillStyle=c||'#fff';g.beginPath();[[0,-r],[r*.15,-r*.15],[r,0],[r*.15,r*.15],[0,r],[-r*.15,r*.15],[-r,0],[-r*.15,-r*.15]].forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.fill();g.restore()}
function rays(x,y,len,n,rot,al,rgb){if(al<=0)return;const key=n+rgb;let c=RC[key];if(!c){c=RC[key]=mk(640);const q=c.getContext('2d');q.translate(320,320);for(let i=0;i<n;i++){q.rotate(6.2832/n);const w=.05+.05*(i%3),gr=q.createRadialGradient(0,0,12,0,0,320);gr.addColorStop(0,'rgba('+rgb+',1)');gr.addColorStop(1,'rgba('+rgb+',0)');q.fillStyle=gr;q.beginPath();q.moveTo(0,0);q.arc(0,0,320,-w,w);q.fill()}}
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,al);g.translate(x,y);g.rotate(rot);g.drawImage(c,-len,-len,len*2,len*2);g.restore()}
function crackLayers(){return cracks.map(set=>{const o=mk(S),x=o.getContext('2d');for(const c of set){x.shadowColor='#ff9d00';x.shadowBlur=24;strokeTaper(x,c,1,17,'rgba(60,30,8,.95)');strokeTaper(x,c,1,10,'#FFB028');x.shadowBlur=0;strokeTaper(x,c,1,4,'#FFF6CF')}x.globalCompositeOperation='destination-in';x.drawImage(shell,0,0);return o})}
function hero(i,x,y,sc,rot,al,sx,sy){const m=M[i];if(al<=0||!m)return;g.save();g.globalAlpha=al;g.translate(x,y);g.rotate(rot||0);g.scale(sc*(sx||1)*(m.k||1),sc*(sy||1)*(m.k||1));g.drawImage(m.img,-m.ax*Z,-m.ay*Z,Z,Z);if(i==='m5'){const n=WHO;if(n){g.font='900 '+Math.min(40,150/Math.max(3,n.length)*1.9)+'px Cairo,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.direction='rtl';g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=4;g.save();g.translate((.815-m.ax)*Z,(.2-m.ay)*Z);g.rotate(.06);g.fillText(n,0,0,Z*.24);g.restore()}}g.restore()}
const DUST=ICE?'228,242,255':BRZ?'232,196,124':'206,192,168',RM=BRZ?[0,150,235,320]:[0,64,104,142],BLOB=(()=>{const r=rng(29);return Array.from({length:9},(_,i)=>[i/9*6.283+r()*.5,.5+r()*.22,.3+r()*.2])})();
/* ice: how far the melt has reached, the shell with a soft hole in it, the heat jet, steam and drips */
function meltR(t,hits,charge){const gi=waitAt===null?-1:GATES.indexOf(waitAt);let R=RM[hits];if(hits<3){const h=HIT[hits];R=lerp(R,RM[hits+1],.7*(gi===hits?vis:t>=h-.42?1:0))}if(hits){const d=t-HIT[hits-1];if(d<.4)R=lerp(lerp(RM[hits-1],RM[hits],.7),RM[hits],eo(d/.4))}return R+charge*46}
function iceShell(t,hits,charge,wall){const R=meltR(t,hits,charge);
 if(R>2){g.save();g.beginPath();g.arc(P[0],P[1],R*1.3,0,6.2832);g.clip();g.drawImage(col,IX,IY);g.restore()}
 wx.globalCompositeOperation='source-over';wx.clearRect(0,0,S,S);wx.drawImage(shell,0,0);
 if(R>2){wx.globalCompositeOperation='destination-out';const ox=P[0]-IX,oy=P[1]-IY,blob=(x,y,r)=>{const gr=wx.createRadialGradient(x,y,r*.55,x,y,r);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');wx.fillStyle=gr;wx.beginPath();wx.arc(x,y,r,0,6.2832);wx.fill()};
  blob(ox,oy,R*.88);for(const b of BLOB)blob(ox+Math.cos(b[0])*R*b[1],oy+Math.sin(b[0])*R*b[1]*.85,R*b[2]*(1+.05*Math.sin(wall*3+b[0]*5)))}
 g.drawImage(work,IX,IY)}
const hm=mk(S),hx=hm.getContext('2d'),tmp=mk(S),tx=tmp.getContext('2d'),SPR=(()=>{const c=mk(96),q=c.getContext('2d'),gr=q.createRadialGradient(48,48,12,48,48,48);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=gr;q.fillRect(0,0,96,96);return c})();
/* bronze: the tarnished shell with holes where it was rubbed; the real island shows through the holes */
function brzShell(t,hits,charge,wall){const R=meltR(t,hits,charge),ox=P[0]-IX,oy=P[1]-IY;
 hx.globalCompositeOperation='source-over';hx.clearRect(0,0,S,S);
 if(R>2)hx.drawImage(SPR,ox-R*1.15,oy-R*.95,R*2.3,R*1.9);
 for(const q of trail)hx.drawImage(SPR,q[0]-52,q[1]-52,104,104);
 tx.globalCompositeOperation='source-over';tx.clearRect(0,0,S,S);tx.drawImage(col,0,0);tx.globalCompositeOperation='destination-in';tx.drawImage(hm,0,0);g.drawImage(tmp,IX,IY);
 wx.globalCompositeOperation='source-over';wx.clearRect(0,0,S,S);wx.drawImage(shell,0,0);wx.globalCompositeOperation='source-atop';wx.fillStyle=IRN?'rgba(8,8,10,.26)':'rgba(38,20,6,.36)';wx.fillRect(0,0,S,S);wx.globalCompositeOperation='destination-out';wx.drawImage(hm,0,0);
 g.drawImage(work,IX,IY);
 if(R>20){const r=rng(5);g.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const a=i/9*6.283+wall*.5+r(),k=.5+.5*Math.sin(wall*3.2+i*1.7);star(P[0]+Math.cos(a)*R*1.05,P[1]+Math.sin(a)*R*.9,5+7*k,.5+.5*k,'#FFF1B8')}g.globalCompositeOperation='source-over'}}
function jet(nx,ny,h,wall){const dx=P[0]-nx,dy=P[1]-ny,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,px=-uy,py=ux,fl=.85+.15*Math.sin(wall*43),hh=Math.min(h,1),w0=12+6*hh,w1=(30+44*Math.min(h,2))*fl;
 g.save();g.globalCompositeOperation='lighter';
 const gr=g.createLinearGradient(nx,ny,P[0]+ux*40,P[1]+uy*40);gr.addColorStop(0,'rgba(255,238,176,'+.8*hh+')');gr.addColorStop(.6,'rgba(255,200,92,'+.5*hh+')');gr.addColorStop(1,'rgba(255,190,80,0)');
 g.fillStyle=gr;g.beginPath();g.moveTo(nx+px*w0,ny+py*w0);g.lineTo(P[0]+ux*40+px*w1,P[1]+uy*40+py*w1);g.lineTo(P[0]+ux*40-px*w1,P[1]+uy*40-py*w1);g.lineTo(nx-px*w0,ny-py*w0);g.fill();
 g.lineCap='round';g.lineWidth=4;for(let i=0;i<8;i++){const ph=(wall*2.8+i/8)%1,o=(i%2?1:-1)*(i/8)*.8,w=lerp(w0,w1,ph),a=nx+ux*L*ph+px*w*o,b=ny+uy*L*ph+py*w*o;g.strokeStyle='rgba(255,247,218,'+hh*.7*Math.sin(ph*3.1416)+')';g.beginPath();g.moveTo(a,b);g.lineTo(a+ux*26,b+uy*26);g.stroke()}
 glow(nx,ny,40+26*hh,'255,222,136',.8*hh);glow(P[0],P[1],70+70*Math.min(h,2.4),'255,216,136',.55*hh*fl);g.restore()}
function steam(R,h,wall){if(R<3)return;const r=rng(17),hh=Math.min(1,h),wet=Math.min(1,R/90);
 if(hh>.02)for(let i=0;i<12;i++){const ph=(wall*.8+r())%1,x=P[0]+(r()-.5)*R*1.5+Math.sin(wall*2+i)*10*ph,y=P[1]-R*.2-ph*(170+r()*90);glow(x,y,22+ph*62,'236,246,255',.42*hh*Math.sin(ph*3.1416))}
 const q=rng(23);for(let i=0;i<7;i++){const ph=(wall*.7+q())%1,x=P[0]+(q()-.5)*R*1.3,y=P[1]+R*.5+ph*ph*150;g.fillStyle='rgba(196,232,255,'+.85*wet*(1-ph)+')';g.beginPath();g.ellipse(x,y,3.5,7+ph*5,0,0,6.2832);g.fill()}}
function rock(i,x,y,sz,rot,al){if(al<=0)return;g.save();g.globalAlpha=al;g.translate(x,y);g.rotate(rot);g.drawImage(rocks[i%16],-sz/2,-sz/2,sz,sz);g.restore()}
const LAND=1.75,HIT=[3.05,4.35,5.65],PULL=6.2,FLY=7.15,UP=7.65,LEAP=8.3,SLAM=9.25,PULLG=PULL+.36,GATES=[...HIT.map(h=>h-.42),PULLG,SLAM],BOOM=9.55,END=16;
/* ---------- sound (made in code): soft drums, wooden knock, bells, warm chords, room echo ---------- */
let ac,out,wet,noiseBuf,soundOn=o.sound!==false,T0=0;
function graph(){const top=ac.createDynamicsCompressor();top.threshold.value=-14;top.ratio.value=3;top.connect(ac.destination);const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=7500;lp.connect(top);out=ac.createGain();out.gain.value=.75;out.connect(lp);
 const n=ac.sampleRate*2,ir=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}const rv=ac.createConvolver();rv.buffer=ir;wet=ac.createGain();wet.gain.value=.5;wet.connect(rv);rv.connect(out);
 noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.6+(Math.random()*2-1)*.4;d[i]=b*2}}
function audio(){if(!soundOn||dead)return;if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();graph()}if(soundOn)ac.resume()}
function env(v,t,a,d,rev){const n=ac.createGain();n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(v,t+a);n.gain.setTargetAtTime(0,t+a,d/4);n.connect(out);if(rev){const s=ac.createGain();s.gain.value=rev;n.connect(s);s.connect(wet)}return n}
function tone(f0,at,a,d,v,o={}){if(!ac)return;const t=ac.currentTime+T0+at,s=ac.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(f0,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.glide||d));let dest=env(v,t,a,d,o.rev);if(o.lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;f.connect(dest);dest=f}s.connect(dest);s.start(t);s.stop(t+a+d*1.6+.1)}
function noise(type,f,at,a,d,v,o={}){if(!ac)return;const t=ac.currentTime+T0+at,s=ac.createBufferSource(),fl=ac.createBiquadFilter();s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.Q.value=o.q||.7;fl.frequency.setValueAtTime(f,t);if(o.to)fl.frequency.exponentialRampToValueAtTime(o.to,t+a+d);s.connect(fl);fl.connect(env(v,t,a,d,o.rev));s.start(t);s.stop(t+a+d*1.6+.1)}
const bell=(f,at,v,d)=>{tone(f,at,.006,d||1.1,v,{rev:.9});tone(f*2,at,.004,(d||1.1)*.5,v*.3,{rev:.9});tone(f*3.01,at,.003,.18,v*.12,{rev:.6})};
const timp=(at,v)=>{tone(104,at,.008,.32,v,{to:78,rev:.35});noise('lowpass',320,at,.004,.09,v*.35,{rev:.3})};
const pad=(fs,at,a,d,v)=>fs.forEach(f=>{tone(f,at,a,d,v,{type:'triangle',rev:.7,lp:1800});tone(f*1.004,at,a,d,v*.45,{type:'sawtooth',rev:.7,lp:900})});
const SND={drum(){pad([130.8,196],0,1.4,.9,.035);for(let t=0,s=.2;t<1.55;t+=s,s=Math.max(.075,s*.89))timp(t,.08+t*.11)},
 whoosh(){noise('bandpass',280,0,.3,.25,.1,{to:1500,q:1.4,rev:.5})},
 land(){tone(92,0,.008,.35,.34,{to:44,rev:.3});noise('lowpass',420,0,.006,.18,.14,{rev:.3})},
 hit(n){noise('bandpass',1500+n*180,0,.002,.05,.22,{q:1.1,rev:.5});tone(175,0,.004,.28,.38,{to:58,rev:.25});const f=[523.3,659.3,784][n];bell(f,.012,.11);bell(f*1.5,.07,.05);noise('lowpass',900,.05,.02,.35+n*.12,.07,{to:200,rev:.6})},
 rise(){pad([261.6,329.6,392],0,.95,.35,.045);[784,880,987.8,1046.5,1174.7,1318.5,1568].forEach((f,i)=>bell(f,.08+i*.125,.022+i*.006,.5));for(const t of[0,.17,.5,.67])tone(62,t,.012,.16,.24,{to:46});noise('bandpass',500,0,.9,.15,.06,{to:3200,q:1.2,rev:.5})},
 boom(){tone(78,0,.012,1.5,.5,{to:32,rev:.2});tone(156,0,.01,.5,.16,{to:62,type:'triangle'});noise('lowpass',1700,0,.025,1.1,.26,{to:130,rev:.8});pad([130.8,261.6,392],0,.03,1.1,.045);bell(1046.5,.05,.1,1.8);bell(1568,.09,.06,1.8);for(let i=0;i<9;i++)noise('bandpass',260+((i*137)%700),.3+i*.1,.006,.08,.06,{q:2,rev:.5})},
 fanfare(){[[392,0],[523.3,.17],[659.3,.34],[784,.51],[659.3,.93],[1046.5,1.13]].forEach(([f,t],i)=>{bell(f,t,.1,i===5?2.4:.9);tone(f,t,.018,i===3||i===5?.9:.22,.075,{type:'triangle',rev:.6})});pad([261.6,329.6,392],.51,.08,.7,.035);pad([261.6,329.6,392,523.3],1.13,.1,2.4,.04);timp(.51,.28);timp(1.13,.34);[2093,2637,3136,2349,3520,2794,4186,3136].forEach((f,i)=>bell(f,1.45+i*.16,.018,.6))}};
SND.pull=()=>{tone(118,0,.15,.8,.09,{to:230,type:'triangle',rev:.3,lp:900});for(let i=0;i<6;i++)noise('bandpass',620+i*70,i*.15,.02,.07,.05,{q:5})};
SND.fall=()=>{tone(300,0,.004,.09,.2,{to:760});tone(820,.08,.02,.34,.08,{to:240,rev:.4});tone(88,.44,.006,.3,.34,{to:42,rev:.3});noise('lowpass',480,.44,.005,.2,.13,{rev:.3})};
SND.up=()=>{bell(392,0,.05,.4);bell(523.3,.16,.06,.5)};
SND.tick=k=>{noise('bandpass',900+k*900,0,.002,.05,.14,{q:3,rev:.3});tone(150+k*240,0,.006,.14,.2,{to:120+k*200,type:'triangle',rev:.3})};
SND.swish=p=>{noise('bandpass',1900,0,.015,.09,.1+p*.09,{to:350,q:1.2,rev:.4})};
SND.charge=()=>{tone(130,0,1.1,.35,.1,{to:520,glide:1.3,type:'triangle',rev:.5});tone(196,0,1.1,.35,.07,{to:784,glide:1.3,rev:.5});noise('bandpass',420,0,1.1,.3,.06,{to:2600,q:1.4,rev:.5})};
if(ICE){SND.hit=n=>{noise('highpass',2600,0,.01,.5,.18,{rev:.5});noise('bandpass',900,0,.02,.6+n*.15,.12,{to:300,rev:.6});const f=[1046.5,1318.5,1568][n];bell(f,.02,.09,.7);bell(f*1.5,.09,.05,.6);bell(f*2,.16,.03,.5);tone(140,0,.01,.3,.2,{to:70,rev:.2})};
 SND.pull=()=>{for(let i=0;i<5;i++)tone(210-i*16,i*.13,.01,.07,.07,{type:'square',lp:700});noise('bandpass',500,.1,.02,.3,.04,{q:3})};
 SND.fall=()=>{noise('bandpass',600,0,.02,.3,.2,{to:2400,q:1.2,rev:.4});tone(180,0,.02,.3,.16,{to:520});tone(820,.08,.02,.34,.06,{to:240,rev:.4});tone(88,.44,.006,.3,.34,{to:42,rev:.3});noise('lowpass',480,.44,.005,.2,.13,{rev:.3})};
 SND.swish=()=>noise('highpass',2200,0,.02,.3,.13,{rev:.4})}
if(BRZ){SND.hit=n=>{noise('highpass',3200,0,.01,.35,.16,{rev:.5});const f=[1318.5,1568,1864.7][n];bell(f,.02,.1,.8);bell(f*1.5,.1,.06,.7);bell(f*2,.19,.04,.6);tone(180,0,.01,.22,.14,{to:90,rev:.2})};
 SND.pull=()=>{for(let i=0;i<4;i++)noise('bandpass',1800+i*260,i*.1,.01,.1,.07,{q:4})};
 SND.fall=()=>{noise('bandpass',700,0,.02,.3,.2,{to:2600,q:1.2,rev:.4});tone(820,.08,.02,.34,.06,{to:240,rev:.4});tone(88,.44,.006,.3,.34,{to:42,rev:.3});noise('lowpass',480,.44,.005,.2,.13,{rev:.3})};
 SND.swish=()=>{noise('highpass',2600,0,.02,.3,.12,{rev:.4});bell(2093,0,.05,.5)}}
SND.rub=p=>{noise('bandpass',2300+p*1500,0,.012,.11,.05+p*.05,{q:5,to:1500,rev:.2})};
SND.hiss=p=>noise('highpass',1700+p*1700,0,.03,.15,.03+p*.045,{rev:.25});
if(IRN){SND.hit=n=>{noise('highpass',2400,0,.006,.25,.2,{rev:.4});tone(520,0,.004,.45,.12,{rev:.5});tone(780+n*120,0,.004,.35,.08,{rev:.5});tone(120,0,.01,.25,.22,{to:60});bell(1568+n*200,.04,.05,.5)};
 SND.rub=p=>{tone(1800+p*900,0,.003,.05,.05);noise('bandpass',3800,0,.004,.05,.05,{q:6})}}
const EV=[[0,()=>SND.drum()],[1.15,()=>SND.whoosh()],[LAND,()=>SND.land()],[PULL,()=>SND.pull()],[FLY,()=>SND.fall()],[UP+.1,()=>SND.up()],[HIT[0],()=>SND.hit(0)],[HIT[1],()=>SND.hit(1)],[HIT[2],()=>SND.hit(2)],[LEAP,()=>SND.rise()],[BOOM,()=>SND.boom()],[BOOM+.65,()=>SND.fanfare()]];
/* ---------- scene ---------- */
const stars=(()=>{const r=rng(3);return Array.from({length:90},()=>[r()*W,r()*H*.8,r()*1.8+.5,r()*6])})();
function scene(t,wall){g.setTransform(1,0,0,1,0,0);
 const won=t>=BOOM,u=t-BOOM;
 const bg=g.createLinearGradient(0,0,0,H);if(won){const k=cl(u/.8);bg.addColorStop(0,'rgb('+[lerp(11,18,k),lerp(20,70,k),lerp(38,110,k)]+')');bg.addColorStop(1,'#0B1426')}else{bg.addColorStop(0,'#0B1426');bg.addColorStop(1,'#04070F')}g.fillStyle=bg;g.fillRect(0,0,W,H);
 for(const s of stars){g.globalAlpha=.25+.35*Math.abs(Math.sin(wall*1.3+s[3]));g.fillStyle='#fff';g.fillRect(s[0],s[1],s[2],s[2])}g.globalAlpha=1;
 /* camera: slow push-in while the tension builds, a short punch on every blow */
 const ss=k=>k*k*(3-2*k);
 let z=1+.07*ss(cl((t-1.2)/6.6))+.09*ss(cl((t-LEAP)/1.2)),sx=0,sy=0;
 if(won)z=1+.16*(1-eo(cl(u/1.1)));
 for(const h of[LAND,FLY+.44,...HIT]){const d=t-h;if(d>=0&&d<.45){const e=Math.pow(1-d/.45,2);const pw=HIT.indexOf(h)>=0?.5+power[HIT.indexOf(h)]*.8:1;z+=.022*e*pw;sy+=Math.sin(d*30)*6*e*pw}}
 if(won&&u<.8){const e=Math.pow(1-u/.8,2);sx=Math.sin(u*34)*13*e;sy=Math.cos(u*27)*10*e}
 const fx=W/2,fy=won?H/2:P[1]+40;g.translate(fx+sx,fy+sy);g.scale(z,z);g.translate(-fx,-fy);
 const cx=IX+S/2,cy=IY+S/2;
 if(!won){const sp=cl(t/.8);const q=g.createLinearGradient(0,0,0,IY+S);q.addColorStop(0,'rgba(190,215,255,'+.2*sp+')');q.addColorStop(1,'rgba(190,215,255,0)');g.fillStyle=q;g.beginPath();g.moveTo(cx-70,-60);g.lineTo(cx+70,-60);g.lineTo(cx+370,IY+S);g.lineTo(cx-370,IY+S);g.fill()}
 else{const k=eo(cl(u/.9));rays(cx,cy-30,980,18,u*.16,.34*k,'255,205,90');rays(cx,cy-30,720,11,-u*.25,.26*k,'255,240,190');glow(cx,cy,520,'255,210,110',.55*k)}
 const hits=HIT.filter(h=>t>=h).length,charge=cl(cl((t-LEAP)/1.2)*(waitAt===SLAM?.72:1)+(waitAt===SLAM?vis*.45:0));
 if(!won){
  if(hits){rays(P[0],P[1],260+hits*90+charge*260,5+hits*2,wall*.25,.07*hits+.2*charge,'255,200,80')}
  if(ICE)iceShell(t,hits,charge,wall);else if(BRZ)brzShell(t,hits,charge,wall);else g.drawImage(shell,IX,IY);
  if(hits){const pulse=.86+.14*Math.sin(wall*(5+charge*10)),ox=P[0]-IX,oy=P[1]-IY;
   if(!ICE&&!BRZ)for(let n=0;n<hits;n++){const k=eo(cl((t-HIT[n])/.35));g.save();g.beginPath();g.arc(P[0],P[1],Math.max(1,k*520),0,6.2832);g.clip();g.globalAlpha=pulse;g.drawImage(layers[n],IX,IY);if(charge){g.globalCompositeOperation='lighter';g.globalAlpha=charge*.8;g.drawImage(layers[n],IX,IY)}g.restore()}
   g.globalCompositeOperation='lighter';glow(P[0],P[1],90+hits*40+charge*190,ICE||BRZ?'255,222,150':'255,170,50',(.16*hits+.45*charge)*pulse);g.globalCompositeOperation='source-over';
   if(charge){const r=rng(71);for(let i=0;i<46;i++){const s=r(),a=r()*6.283,L=(1-((t*1.4+s)%1))*(160+r()*260);star(P[0]+Math.cos(a)*L,P[1]+Math.sin(a)*L*.8,3+r()*8,charge*cl(1-L/400),'#FFE9A8')}}}
 }else{const k=cl(u/.7),s=.9+.1*back(k),bob=Math.sin(Math.max(0,u-.7)*1.8)*7*cl(u-.7);g.save();g.translate(cx,cy+bob);g.scale(s/FS,s/FS);g.drawImage(col,-BC[0],-BC[1]);g.restore()}
 /* the sheikh: one drawn pose per beat */
 const foot=FOOT,X=P[0],spring=(d,a)=>a*Math.exp(-d*10)*Math.cos(d*24);
 const kneel=(f,o)=>Object.assign({f,x:X,y:foot,r:0,q:0,s:0},o);
 const poseStone=tt=>{
  if(tt<1.15)return null;
  if(tt<LAND){const k=cl((tt-1.15)/(LAND-1.15));return{f:'a',x:X-70+20*k,y:lerp(-90,foot,k*k),r:-.12*(1-k),q:-.06*k,s:0}}
  if(tt<2.3){const d=tt-LAND;return{f:'b',x:X-50,y:foot,r:0,q:spring(d,.2),s:0}}
  for(const h of HIT){const d=tt-h;
   if(waitAt!==null&&Math.abs(waitAt-(h-.42))<1e-6&&Math.abs(tt-waitAt)<.06){const v=vis,w=cl((v-.5)*2);if(v<.1)return kneel('c',{q:Math.sin(wall*3.1)*.014});if(v<.5)return kneel('d',{y:foot-12*v,q:-.05*v});return kneel('m2',{x:X+(v>.9?Math.sin(wall*50)*2.5:0),y:foot-6-22*w,r:-.15*w,q:-.03-.07*w,aura:w*.8})}
   if(d>=-.42&&d<-.28)return kneel('d',{y:foot-5*ss((d+.42)/.14),q:spring(d+.42,.05)});
   if(d>=-.28&&d<-.1){const k=ss((d+.28)/.18);return kneel('m2',{r:-.09*k,y:foot-5-9*k,q:-.04*k})}
   if(d>=-.1&&d<0){const k=(d+.1)/.1;return kneel('mid',{r:lerp(-.05,.02,k*k),y:foot-8*(1-k)})}
   if(d>=0&&d<.24)return kneel('m3',{r:.03*Math.exp(-d*11),q:spring(d,.13)});
   if(d>=.24&&d<.5)return kneel('e',{x:X-7*Math.exp(-(d-.24)*7),r:-.035*Math.exp(-(d-.24)*8)+Math.sin(d*70)*.012*Math.exp(-(d-.24)*9),q:spring(d-.24,.05)})}
  if(tt<PULL)return kneel('c',{q:Math.sin(wall*3.1)*.014,s:spring(Math.max(0,tt-(HIT.filter(h=>tt>h+.5).slice(-1)[0]+.5||2.3)),.04)});
  if(tt<FLY){if(waitAt===PULLG){const k=Math.max(Math.exp(-(wall-tapAt)*7),vis*.9);return{f:'f',x:X-12-22*mash+Math.sin(wall*55)*(1+7*k),y:foot,r:-.04-.1*mash-.03*k,q:-.03-.07*mash-.06*k,s:0}}const d=tt-PULL,e=cl(d/(FLY-PULL));return{f:'f',x:X-8-26*ss(e)+Math.sin(d*46)*3.5*e,y:foot,r:-.1*ss(e)+Math.sin(d*29)*.02*e,q:-.07*ss(e),s:0}}
  if(tt<UP){const k=cl((tt-FLY)/.44),d=tt-FLY-.44;return{f:'g',x:X-14-44*eo(k),y:foot-Math.sin(k*3.1416)*100+14*k,r:-.38*Math.sin(k*3.1416),q:d>0?spring(d,.16):0,s:0}}
  if(tt<LEAP-.3){const d=tt-UP;return{f:'h',x:X-62+18*ss(cl(d/.35)),y:foot+8*(1-ss(cl(d/.3))),r:0,q:spring(d,.08),s:0}}
  if(tt<LEAP){const d=tt-(LEAP-.3);return{f:'i',x:X-55,y:foot,r:0,q:.15*ss(cl(d/.24)),s:spring(d,.04)}}
  if(tt<SLAM){const e=ss(cl((tt-LEAP)/.85));return{f:'m4',x:X-40,y:lerp(foot,foot-185,eo(cl((tt-LEAP)/.8)))+Math.sin(wall*2.4)*6*e,r:-.16*e,q:-.12*Math.exp(-(tt-LEAP)*7),s:.1*e,aura:e}}
  if(tt<BOOM){const k=cl((tt-SLAM)/(BOOM-SLAM)),e=k*k*k;return{f:'m4',x:X-40,y:lerp(foot-185,foot+20,e)-Math.sin(k*3.1416)*34,r:lerp(-.16,.45,e),q:-.1*e,s:lerp(.1,.05,k),trail:e}}
  const u2=tt-BOOM;
  if(u2<.62)return{f:'j',x:X+10,y:foot+18,r:0,q:spring(u2,.17),s:.05};
  const hop=u2<1.15?cl((u2-.62)/.53):1;
  if(u2<1.15)return{f:'k',x:lerp(X+10,W/2+150,eo(hop)),y:lerp(foot+18,P[1]+130,hop)-Math.sin(hop*3.1416)*150,r:.1*(1-hop),q:-.07*Math.sin(hop*3.1416),s:-.05*hop};
  return{f:'m5',x:W/2+150,y:P[1]+130-Math.abs(Math.sin((u2-1.15)*4.2))*26*cl(3.2-u2),r:0,q:spring(u2-1.15,.18),s:-.08}};
 const KX=X-232,NZ=[137,-107],NZJ=[150,-84],K=(f,o)=>Object.assign({f,x:KX,y:foot,r:0,q:0,s:0},o);
 const poseIce=tt=>{
  if(tt<1.15)return null;
  if(tt<LAND){const k=cl((tt-1.15)/(LAND-1.15));return{f:'ia',x:KX-50+50*k,y:lerp(-90,foot,k*k),r:-.12*(1-k),q:-.06*k,s:0}}
  if(tt<2.3)return K('ib',{q:spring(tt-LAND,.2)});
  for(const h of HIT){const d=tt-h;
   if(waitAt!==null&&Math.abs(waitAt-(h-.42))<1e-6&&Math.abs(tt-waitAt)<.06){const v=vis;return K(v<.06?'ic':v<.6?'id':'ie',{x:KX-6*v+(v>.06?Math.sin(wall*52)*(1+2*v):0),q:v<.06?Math.sin(wall*3.1)*.014:-.02*v,heat:v,nz:NZ})}
   if(d>=-.42&&d<0)return K('ie',{x:KX-6+Math.sin(wall*52)*3,q:-.02,heat:1,nz:NZ});
   if(d>=0&&d<.3)return K('ie',{x:KX-6-12*Math.exp(-d*9)+Math.sin(wall*52)*3*(1-d/.3),q:spring(d,.1),heat:1+.9*Math.exp(-d*7),nz:NZ});
   if(d>=.3&&d<.5)return K('id',{heat:.6*(1-(d-.3)/.2),nz:NZ,q:spring(d-.3,.04)})}
  if(tt<HIT[2]+.5)return K('ic',{q:Math.sin(wall*3.1)*.014});
  if(tt<PULL+.2)return K('if',{q:spring(tt-HIT[2]-.5,.07)});
  const shake=k=>K('is',{x:KX+Math.sin(wall*60)*5*k,y:foot+Math.sin(wall*38)*9*k,r:Math.sin(wall*38)*.05*k,q:-.03*k});
  if(tt<FLY){if(waitAt===PULLG){const k=Math.exp(-(wall-tapAt)*6);return k>.2?shake(Math.min(1,k+mash*.5)):K('it',{q:Math.sin(wall*9)*.02,r:Math.sin(wall*4.5)*.02})}
   const d=tt-PULL-.2;return d<.16&&!passed.has(PULLG)?K('it',{q:spring(d,.08)}):shake(1)}
  if(tt<UP){const k=cl((tt-FLY)/.44),d=tt-FLY-.44;return{f:'ih',x:KX-10-44*eo(k),y:foot-Math.sin(k*3.1416)*100+14*k,r:-.38*Math.sin(k*3.1416),q:d>0?spring(d,.16):0,s:0}}
  if(tt<LEAP-.3){const d=tt-UP;return K('ib',{x:KX-54+24*ss(cl(d/.35)),y:foot+8*(1-ss(cl(d/.3))),q:spring(d,.08)})}
  if(tt<LEAP){const d=tt-(LEAP-.3);return K('ig',{x:KX-20+Math.sin(wall*50)*3,q:.12*ss(cl(d/.24)),s:spring(d,.04)})}
  if(tt<SLAM){const e=ss(cl((tt-LEAP)/.85));return{f:'ij',x:KX-34,y:lerp(foot,foot-95,eo(cl((tt-LEAP)/.8)))+Math.sin(wall*2.4)*6*e,r:.24*e,q:-.12*Math.exp(-(tt-LEAP)*7),s:.03*e,aura:e,heat:.22*e,nz:NZJ}}
  if(tt<BOOM){const k=cl((tt-SLAM)/(BOOM-SLAM));return{f:'ij',x:KX-34-30*eo(k),y:foot-95-22*eo(k)+Math.sin(wall*60)*3,r:.24-.14*k,q:-.06*k,s:.03,heat:2.6,nz:NZJ}}
  const u2=tt-BOOM,HX=P[0]-104;
  if(u2<.62){const k=cl(u2/.3);return{f:'ik',x:lerp(KX-64,HX,eo(k)),y:lerp(foot-117,foot+18,k*k),r:-.12*(1-k),q:u2>.3?spring(u2-.3,.17):0,s:.05}}
  const hop=u2<1.15?cl((u2-.62)/.53):1;
  if(u2<1.15)return{f:'k',x:lerp(HX,W/2+150,eo(hop)),y:lerp(foot+18,P[1]+130,hop)-Math.sin(hop*3.1416)*150,r:.1*(1-hop),q:-.07*Math.sin(hop*3.1416),s:-.05*hop};
  return{f:'m5',x:W/2+150,y:P[1]+130-Math.abs(Math.sin((u2-1.15)*4.2))*26*cl(3.2-u2),r:0,q:spring(u2-1.15,.18),s:-.08}};
const poseBrz=tt=>{
  if(tt<1.15)return null;
  if(tt<LAND){const k=cl((tt-1.15)/(LAND-1.15));return{f:'ba',x:KX-50+50*k,y:lerp(-90,foot,k*k),r:-.12*(1-k),q:-.06*k,s:0}}
  if(tt<2.3)return K('bb',{q:spring(tt-LAND,.2)});
  const live=drag&&wall-moveAt<.2,swap=(w)=>Math.floor(rubD/w)%2?'bf':'bd',idle=()=>K('bb',{q:Math.sin(wall*3.1)*.014});
  for(const h of HIT){const d=tt-h;
   if(waitAt!==null&&Math.abs(waitAt-(h-.42))<1e-6&&Math.abs(tt-waitAt)<.06)return live?K(swap(90),{x:KX+Math.sin(wall*30)*3,q:Math.sin(wall*34)*.02}):idle();
   if(d>=-.42&&d<0)return K(swap(90),{q:Math.sin(wall*34)*.02});
   if(d>=0&&d<.3)return K('bf',{x:KX-6*Math.exp(-d*8),q:spring(d,.1)});
   if(d>=.3&&d<.5)return K('bb',{q:spring(d-.3,.04)})}
  if(tt<HIT[2]+.5)return idle();
  if(tt<PULL+.2)return K('bg',{q:spring(tt-HIT[2]-.5,.07)});
  if(tt<FLY){if(waitAt===PULLG)return live?K(swap(55),{x:KX+Math.sin(wall*55)*4,y:foot+Math.sin(wall*40)*5,q:Math.sin(wall*38)*.03}):K('bh',{q:Math.sin(wall*9)*.02,r:Math.sin(wall*4.5)*.02});
   const d=tt-PULL-.2;return d<.16&&!passed.has(PULLG)?K('bh',{q:spring(d,.08)}):K(swap(45),{x:KX+Math.sin(wall*50)*4})}
  if(tt<UP){const k=cl((tt-FLY)/.44),d=tt-FLY-.44;return{f:'bi',x:KX-10-44*eo(k),y:foot-Math.sin(k*3.1416)*100+14*k,r:-.38*Math.sin(k*3.1416),q:d>0?spring(d,.16):0,s:0}}
  if(tt<LEAP-.3){const d=tt-UP;return K('bb',{x:KX-54+24*ss(cl(d/.35)),y:foot+8*(1-ss(cl(d/.3))),q:spring(d,.08)})}
  if(tt<LEAP){const d=tt-(LEAP-.3);return K('bb',{x:KX-20+Math.sin(wall*50)*3,q:.12*ss(cl(d/.24)),s:spring(d,.04)})}
  if(tt<SLAM){const e=ss(cl((tt-LEAP)/.85));return{f:'bj',x:KX-34,y:lerp(foot,foot-120,eo(cl((tt-LEAP)/.8)))+Math.sin(wall*2.4)*6*e,r:.04*e,q:-.1*Math.exp(-(tt-LEAP)*7),s:.04*e,aura:e}}
  if(tt<BOOM){const k=cl((tt-SLAM)/(BOOM-SLAM));return{f:'bl',x:KX-34-10*eo(k),y:foot-120+30*eo(k)+Math.sin(wall*60)*3,r:.05,q:-.05*k,s:.04}}
  const u2=tt-BOOM,HX=P[0]-104;
  if(u2<.62){const k=cl(u2/.3);return{f:'bk',x:lerp(KX-44,HX,eo(k)),y:lerp(foot-90,foot+18,k*k),r:-.08*(1-k),q:u2>.3?spring(u2-.3,.17):0,s:.05}}
  const hop=u2<1.15?cl((u2-.62)/.53):1;
  if(u2<1.15)return{f:'k',x:lerp(HX,W/2+150,eo(hop)),y:lerp(foot+18,P[1]+130,hop)-Math.sin(hop*3.1416)*150,r:.1*(1-hop),q:-.07*Math.sin(hop*3.1416),s:-.05*hop};
  return{f:'m5',x:W/2+150,y:P[1]+130-Math.abs(Math.sin((u2-1.15)*4.2))*26*cl(3.2-u2),r:0,q:spring(u2-1.15,.18),s:-.08}};
 const pose=BRZ?(IRN?tt=>{const q=poseBrz(tt);if(q&&q.f.length===2&&q.f[0]==='b')q.f='r'+q.f[1];return q}:poseBrz):ICE?poseIce:poseStone;
 const put=(p,al)=>{const sc=1+p.s;hero(p.f,p.x,p.y,sc,p.r,al,1+p.q*.75,1-p.q)};
 const now=pose(t);if(now&&waitAt===SLAM){now.y-=14*vis;now.x+=Math.sin(wall*47)*5*vis;now.r-=(ICE?-.06:.12)*vis;now.s-=.02*vis;now.aura=1+vis;if(ICE)now.heat=.22+vis*.9}if(now){if(now.aura){g.globalCompositeOperation='lighter';glow(now.x+(ICE?150:BRZ?60:-120),now.y-Z*(ICE?.2:BRZ?.55:.62),170,'255,200,90',.5*now.aura*(.8+.2*Math.sin(wall*7)));g.globalCompositeOperation='source-over'}
  if(now.trail)for(let i=3;i>0;i--)hero('m4',now.x,now.y-i*55*now.trail,1+now.s,now.r-i*.07*now.trail,.13*now.trail);
  put(now,1);const old=pose(t-.03);if(old&&old.f!==now.f&&!won)put(old,.18)}
 if(IRN&&!won&&fp){for(let i=shards.length-1;i>=0;i--){const q=shards[i],k=(wall-q.t)/.55;if(k>=1){shards.splice(i,1);continue}const e=k*k;rock(q.i,lerp(q.x,fp.x,e),lerp(q.y,fp.y,e),q.s*(1-.45*k),k*9,1-k*k*k)}}
 if(BRZ&&!won&&fp&&wall-moveAt<.35){const a=1-(wall-moveAt)/.35;g.globalCompositeOperation='lighter';glow(fp.x,fp.y,74,'255,228,150',.6*a);g.globalCompositeOperation='source-over';const r2=rng(Math.floor(wall*14)+3);for(let i=0;i<4;i++)star(fp.x+(r2()-.5)*120,fp.y+(r2()-.5)*90,6+r2()*14,a*.95,'#FFF3C4')}
 if(ICE&&!won){const ht=now&&now.heat||0;if(ht>0&&now.nz){const sc=1+now.s,c0=Math.cos(now.r),s0=Math.sin(now.r);jet(now.x+(now.nz[0]*c0-now.nz[1]*s0)*sc,now.y+(now.nz[0]*s0+now.nz[1]*c0)*sc,ht,wall)}
  let res=0;for(const h of HIT){const d=t-h;if(d>=0&&d<1.4)res=Math.max(res,1-d/1.4)}steam(meltR(t,hits,charge),Math.max(ht,res*.8),wall)}
 /* impact sparks, chips and dust */
 const r=rng(41);
 HIT.forEach((h,n)=>{const d=t-h;if(d<0||d>1)return;g.globalCompositeOperation='lighter';glow(P[0],P[1],130+n*40,'255,225,150',1-cl(d/.25));g.globalCompositeOperation='source-over';star(P[0],P[1],70+n*22,1-cl(d/.2));
  for(let i=0;i<26+n*10;i++){const a=-3.14*r(),v=250+r()*560,l=.2+r()*.45;if(d>l)continue;const x=P[0]+Math.cos(a)*v*d,y=P[1]+Math.sin(a)*v*d+700*d*d;g.strokeStyle=(ICE?'rgba('+(190+(i%60))+',238,255,':BRZ?'rgba(255,'+(214+(i%40))+',140,':'rgba(255,'+(180+(i%70))+',80,')+(1-d/l)+')';g.lineWidth=3.5;g.beginPath();g.moveTo(x,y);g.lineTo(x-Math.cos(a)*22,y-Math.sin(a)*22);g.stroke()}
  for(let i=0;i<4+n*2;i++){const dir=(r()-.5)*2;rock(i+n*5,P[0]+dir*320*d,P[1]-(260+r()*240)*d+1100*d*d,30+r()*34,dir*7*d,1-cl((d-.55)/.35))}
  for(let i=0;i<5;i++)glow(P[0]+(r()-.5)*260*(.3+d),P[1]+30-r()*70*d,30+90*d,DUST,.45*(1-cl(d/.7)))});
 for(const L of[LAND,FLY+.44])if(t>=L&&t<L+.65){const d=t-L;for(let i=0;i<7;i++)glow(P[0]-(ICE||BRZ?232:30)+(i-3)*(24+130*d),FOOT-12,24+60*d,DUST,.5*(1-cl(d/.55)))}
 if(won){
  const rr=rng(53);
  for(let i=0;i<58;i++){const a=rr()*6.283,v=330+rr()*900,near=i%9===0,sz=near?150+rr()*120:34+rr()*74,m=v*(1-Math.exp(-2.2*u))/1.5,x=cx+Math.cos(a)*(rr()*220+m),y=cy+Math.sin(a)*(rr()*170+m*.85)+(near?420:620)*u*u-120*u;rock(i,x,y,sz*(near?1+u*1.4:1),(rr()-.5)*11*u,1-cl((u-(near?.45:.95))/.45))}
  if(u<1.2){g.strokeStyle='rgba(255,236,180,'+(1-u/1.2)+')';g.lineWidth=26*(1-u/1.2)+2;g.beginPath();g.ellipse(cx,cy+40,70+eo(u/1.2)*620,36+eo(u/1.2)*290,0,0,6.2832);g.stroke()}
  for(let i=0;i<18;i++)glow(cx+(rr()-.5)*(380+u*480),IY+S*.8+(rr()-.5)*110-u*90*rr(),50+u*150,DUST,.5*(1-cl(u/1.5)));
  for(let i=0;i<34;i++){const s=rr()*6,x=rr()*W,y=200+rr()*900;star(x,y,6+rr()*18,cl(u-.5)*Math.max(0,Math.sin(wall*2.6+s))*.9,'#FFF1B8')}}
 g.setTransform(1,0,0,1,0,0);
 if(!won){const v=g.createRadialGradient(W/2,P[1]+100,230,W/2,P[1]+100,880);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,'+(.55+.35*charge)+')');g.fillStyle=v;g.fillRect(0,0,W,H)}
 g.textAlign='center';g.textBaseline='middle';g.direction='rtl';
 const say=(s,y,px,col,al,sc,stroke)=>{if(al<=0)return;g.save();g.globalAlpha=al;g.translate(W/2,y);g.scale(sc||1,sc||1);g.font='900 '+px+'px Cairo,system-ui,sans-serif';if(stroke){g.lineJoin='round';g.lineWidth=px*.2;g.strokeStyle=stroke;g.strokeText(s,0,0,660)}g.fillStyle=col;g.fillText(s,0,0,660);g.restore()};
 /* praise after every blow: everybody wins */
 if(tap&&!won)HIT.forEach((h,n)=>{const d=t-h;if(d>.06&&d<.85){const k=cl((d-.06)/.25);g.save();g.globalAlpha=cl((d-.06)/.1)*(1-cl((d-.62)/.23));g.translate(W/2,1010-d*40);g.scale(.5+.5*back(k),.5+.5*back(k));g.rotate([-.06,.05,-.03][n]);g.font='900 '+(62+n*10)+'px Cairo,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.direction='rtl';g.lineJoin='round';g.lineWidth=14;g.strokeStyle='#3A1D00';const pw=power[n],w=pw>=.95?['رهيبة!','أسطورية!','يا بطل!'][n]:pw>=.7?'قوية!':'حلوة!';g.strokeText(w,0,0);g.fillStyle=['#FFE08A','#FFC940','#FFB020'][n];g.fillText(w,0,0);g.restore()}});
 if(t>PULL+.15&&t<UP)say(IRN?'قطعة ملتصقة!':BRZ?'بقعة عنيدة!':ICE?'الجهاز علّق!':'الإزميل علق!',230,60,'#DCEBFF',cl((t-PULL-.15)/.15)*(1-cl((t-FLY-.35)/.15)),1+.04*Math.sin(wall*11),'#0B1426');
 if(t>0&&t<1.8)say('جزيرة جديدة…',230,62,'#DCEBFF',cl(t/.4)*(1-cl((t-1.4)/.4)),1);
 if(t>LEAP+.1&&t<BOOM-.1)say(IRN?'السحبة الأخيرة!':BRZ?'اللمعة الأخيرة!':ICE?'النفخة الأخيرة!':'الضربة الأخيرة!',190,68,'#FFE08A',cl((t-LEAP-.1)/.25),1+.035*Math.sin(wall*6),'#3A1D00');
 if(won&&u>.65){const k=cl((u-.65)/.45);say('انفتحت '+(o.name||'الجزيرة')+'!',148,84,'#FFD458',cl(k*3),back(k),'#4A2500');
  const k2=cl((u-1.15)/.4);if(k2>0){g.save();g.globalAlpha=k2;const y=1010+(1-eo(k2))*80;g.fillStyle='rgba(8,20,36,.82)';g.beginPath();g.roundRect(70,y-62,580,150,30);g.fill();g.strokeStyle='#FFC940';g.lineWidth=3;g.stroke();g.restore();say(o.label||'',y-14,46,'#fff',k2);say(WHO?'فتحها البطل '+WHO:'جزيرة جديدة لك',y+46,34,'#FFE08A',k2)}
  const rr=rng(91),C=['#FFC940','#39C7CF','#7FD3FF','#7CE08A','#fff'];for(let i=0;i<130;i++){const s=rr()*1.6,d=u-.65-s*.7;const x0=rr()*W,v=170+rr()*230,ph=rr()*6;if(d<0)continue;const y=((d*v)%(H+80))-40;g.save();g.translate(x0+Math.sin(d*3+ph)*34,y);g.rotate(d*4+ph);g.scale(1,Math.cos(d*7+ph));g.fillStyle=C[i%5];g.fillRect(-7,-4,14,8+(i%3)*4);g.restore()}}
 if(waitAt!==null){const isPull=waitAt===PULLG,isSlam=waitAt===SLAM,v=isPull?mash:vis,bx=ICE||BRZ?W-48:48,top=640,len=470;
  /* power bar */
  g.fillStyle='rgba(8,20,36,.7)';g.beginPath();g.roundRect(bx-18,top-18,36,len+36,18);g.fill();g.fillStyle=v>=.97?'#7CE08A':v>=.45||isPull?'#39C7CF':'#EAF6FF';if(v>.01){g.beginPath();g.roundRect(bx-10,top+len*(1-v),20,len*v,10);g.fill()}
  if(!isPull&&!ICE&&!BRZ){g.fillStyle='#fff';g.fillRect(bx-22,top+len*.55-2,44,4)}
  /* coaching hand: touches the tool, drags it up, then swings it down */
  if(!drag){const c=(wall*.5)%1,ss2=k=>k*k*(3-2*k),press=ss2(cl((c-.06)/.12)),rise=ss2(cl((c-.22)/.36)),end=cl((c-(isPull?.66:.7))/(isPull?.2:.12)),al=cl(c/.1)*(1-cl((c-.88)/.1));
   const A=BRZ?[P[0]-50,P[1]+55]:ICE?[P[0]+30,P[1]+205]:isPull?[P[0]+HO[0][0],P[1]+HO[0][1]]:isSlam?[P[0]+HO[1][0],P[1]+HO[1][1]]:[P[0]+HO[2][0],P[1]+HO[2][1]],L=ICE||BRZ?0:isSlam?250:215,y=A[1]-L*rise+(isPull?L*ss2(end):L*end*end),x=A[0]+(BRZ?Math.sin(c*31.4)*88*press:ICE?(isPull?Math.sin(c*37.7)*74*press:0):isPull?0:18*Math.sin(rise*3.1416));
   g.save();
   /* soft ring where the finger touches, and a faint trail while dragging */
   const touch=ICE&&!isPull?((c-.16)/.3)%1:cl((c-.16)/.2);if(!BRZ&&touch>0&&touch<1&&c>.16&&c<.86){g.strokeStyle='rgba(255,255,255,'+(.8*(1-touch))+')';g.lineWidth=5;g.beginPath();g.arc(A[0],A[1],16+touch*70,0,6.2832);g.stroke()}
   if(!ICE&&!BRZ&&rise>0&&end<.05){const gr=g.createLinearGradient(0,y,0,A[1]);gr.addColorStop(0,'rgba(255,255,255,'+.5*al+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=gr;g.lineWidth=16;g.lineCap='round';g.beginPath();g.moveTo(A[0],A[1]);g.quadraticCurveTo(A[0]+26,(A[1]+y)/2,x,y);g.stroke()}
   const sc=.62*(1.12-.12*press);glow(x,y,34,'255,255,255',.55*al*press);g.globalAlpha=.82*al;g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=16;g.shadowOffsetY=10*(1.4-press);g.translate(x+(1-press)*22,y+(1-press)*30);g.scale(sc,sc);g.drawImage(HAND,-TIP[0],-TIP[1]);g.restore()}
  const weak=wall-weakAt<1.4;
  const msg=BRZ?(isPull?(drag?'أسرع… بعد شوي!':IRN?'حرّك أسرع! القطعة ملتصقة':'افرك أسرع! البقعة عنيدة'):isSlam?(!drag?IRN?'السحبة الأخيرة! حرّك بكل قوتك':'اللمعة الأخيرة! افرك بكل قوتك':lift<.97?'كمّل… قربت!':'بعد شوي!'):!drag?IRN?'مرّر إصبعك على الجزيرة':'افرك الجزيرة بإصبعك':IRN?'كمّل… المغناطيس يلتقط الحديد!':'كمّل… لمّعها!'):ICE?(isPull?(drag?'بعد… هزّه بعد!':'هزّ الجهاز! حرّك إصبعك بسرعة'):isSlam?(!drag?(weak?'خلّك ضاغط للآخر!':'اضغط وخلّك ضاغط للآخر'):vis<.97?'بعد… بعد…':'فلت الحين!'):!drag?'اضغط وخلّك ضاغط… ذوّب الثلج':'خلّك ضاغط…'):isPull?(drag?'اسحب بقوة!':'اسحب الإزميل لفوق… كم مرة!'):weak&&!drag?'ارفعها أعلى!':!drag?(isSlam?'ارفع المطرقة بكل قوتك':'اسحب المطرقة لفوق'):peak<.45?'أعلى…':peak<.97?'الحين انزل فيها!':'قوة كاملة! انزل فيها!';
  say(msg,1215,46,'#FFE08A',1,1+(drag&&peak>=.97?.05*Math.sin(wall*16):0),'#0B1426')}
 const f=t-BOOM;if(f>-.1&&f<.75){g.fillStyle='rgba(255,248,222,'+(f<0?.85*(1+f/.1):.85*(1-ss0(cl(f/.75))))+')';g.fillRect(0,0,W,H)}}
/* ---------- clock ---------- */
let mash=0,lift=0,vis=0,peak=0,idle=0,tapAt=-9,drag=null,weakAt=-9,tug=0,power=[1,1,1],moveAt=-9,rubD=0,fp=null,trail=[],shards=[];
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
let ended=false,t=0,last=0,wall=0,playing=false,tap=true,waitAt=null,passed=new Set(),fired=new Set(),ready=false;
function loop(now){if(dead)return;const dt=Math.min(.05,(now-last)/1000||0);last=now;wall+=dt;if(playing&&waitAt!==null&&waitAt!==PULLG&&!drag){idle+=dt;if(idle>9){idle=0;peak=.75;strike()}}if(t>=BOOM&&!wonCls){wonCls=true;ov.classList.add('won')}if(playing&&t>=BOOM+2.6&&!ended){ended=true;onEnd()}
 if(playing&&waitAt===PULLG){idle+=dt;if(idle>5){mash=Math.min(1,mash+dt*.3);if(mash>=1)pass()}}
 if(BRZ&&playing&&waitAt!==null&&waitAt!==PULLG){if(wall-moveAt>.3)lift=Math.max(0,lift-dt*.18);peak=lift}
 if(ICE&&playing&&waitAt!==null&&waitAt!==PULLG){const sl=waitAt===SLAM,was=lift;
  if(drag){lift=cl(lift+dt/(sl?1.5:1.15));if((hs+=dt)>.11){hs=0;SND.hiss(lift)}if(sl&&was<.04&&lift>=.04)SND.charge();if(was<.5&&lift>=.5)buzz(12);if(was<1&&lift>=1){SND.tick(1);buzz(30)}
   if(lift>=1){if(!sl){peak=1;strike()}else if((fullT+=dt)>2.4){fullT=0;peak=1;strike()}}}
  else{lift=Math.max(0,lift-dt*.6);fullT=0}peak=lift}
 vis+=(lift-vis)*Math.min(1,dt*20);
 if(playing&&waitAt===null){let n=Math.min(END,t+dt);if(tap){const gt=GATES.find(x=>!passed.has(x)&&n>=x);if(gt!==undefined){n=gt;waitAt=gt}}
  EV.forEach(([at,fn],i)=>{if(!fired.has(i)&&n>=at){fired.add(i);fn();if(HIT.includes(at))buzz(35+HIT.indexOf(at)*25);if(at===FLY+0)buzz(20);if(at===BOOM)buzz([70,40,180])}});t=n}
 if(ready)scene(t,wall);requestAnimationFrame(loop)}
function pass(){passed.add(waitAt);waitAt=null;drag=null;lift=0}
/* the student raises the hammer with a finger and brings it down; the higher the lift, the mightier the blow */
function strike(){const i=GATES.indexOf(waitAt),p=peak;buzz(20);if(i<3){power[i]=p;passed.add(waitAt);t=HIT[i]-.1;waitAt=null;drag=null;lift=0;vis=0}else{pass()}SND.swish(p)}
function down(y,x){audio();if(waitAt===null)return;drag={y0:y,last:y,lx:x||0,moved:0};idle=0;if(ICE||BRZ)return;peak=0;lift=0}
function move(y,x){if(!drag||waitAt===null)return;idle=0;
 if(BRZ){const d=Math.hypot((x||0)-drag.lx,y-drag.last);drag.lx=x||0;drag.last=y;drag.moved+=d;rubD+=d;moveAt=wall;fp={x:x||0,y};if(IRN&&d>5&&Math.random()<.6){shards.push({x:fp.x+(Math.random()-.5)*150,y:fp.y+(Math.random()-.5)*110,t:wall,s:20+Math.random()*26,i:shards.length*5|0});if(shards.length>44)shards.shift()}
  if(d>1.5&&fp.x>IX&&fp.x<IX+S&&fp.y>IY&&fp.y<IY+S){const q=[fp.x-IX,fp.y-IY],l=trail[trail.length-1];if(!l||Math.hypot(l[0]-q[0],l[1]-q[1])>16){trail.push(q);if(trail.length>320)trail.shift()}}
  if((tug+=d)>150){tug=0;SND.rub(waitAt===PULLG?mash:lift);buzz(8)}
  if(waitAt===PULLG){mash=Math.min(1,mash+d/2100);tapAt=wall;if(mash>=1)pass()}else{lift=cl(lift+d/(waitAt===SLAM?3600:2400));peak=lift;if(lift>=1){peak=1;strike()}}return}
 if(ICE){if(waitAt===PULLG){const d=Math.hypot((x||0)-drag.lx,y-drag.last);drag.lx=x||0;drag.last=y;drag.moved+=d;mash=Math.min(1,mash+d/1700);tapAt=wall;if((tug+=d)>130){tug=0;SND.tick(mash);buzz(16)}if(mash>=1)pass()}return}
 drag.moved+=Math.abs(y-drag.last);
 if(waitAt===PULLG){const up=drag.last-y;drag.last=y;lift=cl((drag.y0-y)/260);if(up>0){mash=Math.min(1,mash+up/1150);tapAt=wall;if((tug+=up)>110){tug=0;SND.tick(mash);buzz(16)}}else drag.y0=Math.max(y,drag.y0+up*.2);if(mash>=1)pass();return}
 drag.last=y;const was=peak;lift=cl((drag.y0-y)/330);if(lift>peak)peak=lift;
 if(was<.45&&peak>=.45){SND.tick(.4);buzz(14)}if(was<.97&&peak>=.97){SND.tick(1);buzz(30);if(waitAt===SLAM)SND.charge()}
 if(peak>=.45&&peak-lift>=.2)strike()}
function up(){if(!drag||waitAt===null){drag=null;return}
 if(waitAt===PULLG){if(drag.moved<20){mash=Math.min(1,mash+.07);tapAt=wall;SND.tick(mash);if(mash>=1)return pass()}drag=null;lift=0;return}
 if(BRZ){drag=null;return}
 if(ICE){if(waitAt===SLAM){if(lift>=.999){peak=1;return strike()}if(lift>.25)weakAt=wall}drag=null;return}
 if(peak>=.45)return strike();weakAt=wall;drag=null;lift=0}
function reset(){shards.length=0;trail.length=0;fp=null;rubD=0;moveAt=-9;mash=lift=vis=peak=idle=tug=hs=fullT=0;tapAt=weakAt=-9;drag=null;power=[1,1,1];t=0;playing=false;waitAt=null;passed.clear();fired.clear()}
function start(){audio();reset();playing=true;btn.hidden=true}
btn.onclick=()=>{if(ended)return close();if(ready)start()};
skip.onclick=()=>{if(ended||!ready)return close();btn.hidden=true;playing=true;waitAt=null;drag=null;GATES.forEach(x=>passed.add(x));EV.forEach((_,i)=>fired.add(i));t=BOOM+2.2;if(soundOn){audio();T0=0;SND.fanfare()}};
const py=e=>{const r=cv.getBoundingClientRect();return(e.clientY-r.top)*H/r.height},px=e=>{const r=cv.getBoundingClientRect();return(e.clientX-r.left)*W/r.width};
cv.onpointerdown=e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}down(py(e),px(e))};
cv.onpointermove=e=>move(py(e),px(e));cv.onpointerup=cv.onpointercancel=up;cv.oncontextmenu=e=>e.preventDefault();
const onKey=e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat&&waitAt!==null&&!e.target.closest('button')){e.preventDefault();if(waitAt===PULLG){down(900,300);move(660,300);up()}else{peak=1;strike()}}};addEventListener('keydown',onKey);
/* per frame: [scale, anchor x]; kneeling frames share one heel position, others are pinned at the feet or the tool */
const FRB={ba:[1.15,0],bb:[.97,0],bd:[1,0],bf:[1,0],bg:[.98,0],bh:[.98,0],bi:[1.05,0],bj:[1.1,0],bl:[1.1,0],bk:[1.02,0],k:[1.38,.5],m5:[1,.5]},FR=BRZ?(IRN?Object.fromEntries(Object.entries(FRB).map(([k,v])=>[k[0]==='b'?'r'+k[1]:k,v])):FRB):ICE?{ia:[1.15,0],ib:[.97,0],ic:[.98,0],id:[.98,0],ie:[1,0],'if':[.98,0],ig:[1,0],ih:[1.05,0],it:[.98,0],is:[.98,0],ij:[1.1,0],ik:[1.02,0],k:[1.38,.5],m5:[1,.5]}:{a:[1.22,.5],b:[.97,.5],c:[.96,.80],d:[.955,.80],e:[.965,.81],f:[1.05,.59],g:[1.05,.5],h:[.96,.68],i:[.96,.62],j:[1.05,.8],k:[1.38,.5],m2:[1.17,.737],mid:[1,.78],m3:[1,.79],m4:[1.05,0],m5:[1,.5]};
(async()=>{try{const names=Object.keys(FR),[a,b,rk,hd,...m]=await Promise.all([o.shell,o.real,B+'rocks.webp'+V,B+'hand.webp'+V,...names.map(n=>B+n+'.webp'+V)].map(load));if(dead)return;
 shell=cut(fit(a));col=match(fit(b),box(shell));const bx=box(shell);if(BRZ)BC=[bx[0]+bx[2]/2,bx[1]+bx[3]/2];{const at=o.at||(BRZ?[.5,.5,.7]:ICE?[.64,.39]:[.56,.36]);P=[IX+bx[0]+bx[2]*at[0],IY+bx[1]+bx[3]*at[1]];FOOT=at[2]?IY+bx[1]+bx[3]*at[2]:P[1]+.1*Z}if(!ICE&&!BRZ){cracks=makeCracks();layers=crackLayers()}
 HAND=clean(hd);{const q=HAND.getContext('2d').getImageData(0,0,HAND.width,HAND.height).data,w=HAND.width;f:for(let y=0;y<HAND.height;y++)for(let x=0;x<w;x++)if(q[(y*w+x)*4+3]>200){let e=x;while(e<w-1&&q[(y*w+e+1)*4+3]>200)e++;TIP=[(x+e)/2,y+14];break f}}
 const sh=clean(rk),c=sh.width/4;for(let i=0;i<16;i++){const o=mk(c);const x=o.getContext('2d');x.drawImage(sh,i%4*c,(i/4|0)*c,c,c,0,0,c,c);if(ICE||BRZ){x.globalCompositeOperation='source-atop';x.fillStyle=ICE?'rgba(176,224,255,.74)':IRN?'rgba(88,78,78,.78)':'rgba(216,160,72,.7)';x.fillRect(0,0,c,c)}rocks.push(o)}
 M={};m.forEach((img,i)=>{const n=names[i],o=mk(img.width,img.height);o.getContext('2d').drawImage(img,0,0);const q=box(o);M[n]={img,ax:FR[n][1]||(q[0]+q[2]/2)/img.width,ay:(q[1]+q[3])/img.height,k:FR[n][0]}});
 ready=true;btn.disabled=false;btn.textContent='اكشف الجزيرة';btn.focus();
}catch(e){console.error(e);close()}})();
requestAnimationFrame(loop);
return ov};
})();
