/* `more`: two filmed Reels stand together with their variations tucked behind them. When the chat bar sends "Please make variations of these I can post as trial Reels.", each hand deals two cards out, one to each side.
   All six play from one sheet film, so they stay in step. t is seconds on screen, D the moment the cards go out. SY.stages.more.seek(s) draws one moment, with the cards going out at 1.35. */
(()=>{const {$,$$,clamp,lerp,seg,still,phone,sheet,clock}=SY,sec=$('#more');if(!sec)return;
const SAY="Please make variations of these I can post as trial Reels.",row=$('.more-row',sec),film=sheet('media/more-films'+(phone()?'-s':''),sec,{cols:3,rows:2,near:1400});
const C=$$('.more-c',sec).map((b,i)=>({b,i,k:i%3-1,hand:i/3|0,m:$('.more-m',b),cv:$('canvas',b),g:$('canvas',b).getContext('2d',{alpha:false}),sh:$('.more-s',b),tag:$('.more-t',b),lab:$('.more-l',b),f:0,v:0,ph:i*2.1+.6,z:-1}));
/* a push that swings past its place and settles, worked out from the time alone: w is how fast, z how much it's held back */
const swing=(u,w,z)=>{if(u<=0)return 0;const d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*u)*(Math.cos(d*u)+z*w/d*Math.sin(d*u))};
let D=still?[-9,-9]:[1e9,1e9],one=false,W=0,ph=false,S=1,F=236,V=190,at=[],pick=-1,over=-1,sent=false,asked=0,wait=0,seen=[true,false];
/* where everything ends up. Read on resize only */
const size=()=>{W=row.clientWidth;ph=phone();const H=innerHeight,TILT=ph?3:4,a=TILT*Math.PI/180;
 if(ph){F=Math.min((W-22)/2.725,H*.34,230);S=F/236}
 else{const top=row.offsetTop;S=Math.min((W-84)/1420,Math.max((H-94-top-74)/420,.56),1.22);F=236*S}
 V=F*.805;const fh=F*16/9,vh=V*16/9,half=V/2*Math.cos(a)+vh/2*Math.sin(a),off=F/2+half+(ph?3:3*S),gap=ph?0:32*S+off+half,base=fh+(ph?14:20*S),each=base+(ph?26:30),y1=ph?each+34:0;
 at=C.map(c=>{const film=c.k===0,w=film?F:V,h=film?fh:vh,cx=W/2+(ph?0:(c.hand?gap:-gap))+c.k*off,top=(ph&&c.hand?y1:0),cy=film?top+fh/2:top+base-(ph?3:4)-h/2-Math.sin(a)*w/2;return{w,h,cx,cy,top,film,lift:cy-top-fh/2,off:c.k*off,r:film?0:c.k*TILT,base:top+base,foot:base-(ph?3:2),together:ph?0:(c.hand?-1:1)*(gap-F/2-24*S)}});
 row.style.setProperty('--more-h',(ph?y1+each:each)+'px');
 C.forEach((c,i)=>{const p=at[i],d=Math.min(devicePixelRatio||1,ph?2:1.75),cw=Math.min(ph?288:432,Math.round(p.w*d*(p.film?1.08:1.2)));c.b.style.cssText=`width:${p.w.toFixed(1)}px;height:${(p.h+44).toFixed(1)}px;transform:translate(${(p.cx-p.w/2).toFixed(1)}px,${(p.cy-p.h/2).toFixed(1)}px)`;c.m.style.width=p.w.toFixed(1)+'px';c.m.style.height=p.h.toFixed(1)+'px';if(c.cv.width!==cw){c.cv.width=cw;c.cv.height=Math.round(cw*16/9);c.g.imageSmoothingQuality='high'}c.lw=c.lab.offsetWidth;c.z=-1});film.f.fresh=true;if(film.ok)paint()};
const paint=()=>{C.forEach(c=>film.cell(c.g,c.i,0,0,c.cv.width,c.cv.height));row.classList.add('in')};/* until then the canvases are black, so the pale card behind them shows instead */
/* the first of a hand's cards goes a moment before the second, and the left hand a moment before the right */
const LATE=[0,0,.13,.09,.07,.22];
/* Safari can lose a film's "there's a new frame" signal, and then none ever come. So this goes by the film's own clock too */
let seenAt=0,lost=false;const watch=f=>{const n=f.v.currentTime;if(f.fresh)lost=false;else if(f.v.readyState>1&&Math.abs(n-seenAt)>(lost?.03:.15))lost=f.fresh=f.ready=true;else return;seenAt=n};
const draw=(t,dt)=>{if(!W)return;const ff=film.f;watch(ff);if(ff.ready&&ff.img&&ff.v.paused&&ff.v.currentTime<.05){ff.ready=false;ff.fresh=true}/* a phone saving power won't start it until a tap: the still is the better picture */if(film.take())paint();if(!still&&!one)deal(t,dt);
 C.forEach((c,i)=>{const p=at[i],d=D[c.hand],u=t-d,o=C[c.hand*3+1],hp=at[c.hand*3+1];
  /* the filmed one: from the middle to its place, with weight */
  const go=swing(u,6.2,.86),hx=hp.cx+hp.together*(1-go),wake=still?0:clamp((u-.6)/1.2),A=wake*Math.sin(t*.52+c.ph),B=wake*Math.sin(t*.66+c.ph*1.7);
  let x,y,r,s,shade=0;
  if(p.film){x=hx;y=p.cy-(u>0?7*S*Math.exp(-u*5)*Math.sin(Math.min(1,u/.5)*Math.PI):0);r=0;s=1;y+=B*2}
  else{const q=u-LATE[i],loose=seg(t,.1,1.25),k=c.k,X=swing(q,8.8,.74),Y=swing(q-.03,7.4,.7),R=swing(q-.02,7,.5),Z=swing(q,8,.85),back=q>-.16&&q<0?Math.sin((q+.16)/.16*Math.PI)*5:0;
   const dx=k*(lerp(5,15,loose)*S-back),dy=lerp(3,7,loose)*S,dr=k*lerp(1.4,4.2,loose);
   x=hx+lerp(dx,p.off,X);y=hp.cy+lerp(dy,p.lift,Y)-Math.sin(clamp(q/.62)*Math.PI)*30*S;r=lerp(dr,p.r,R);s=lerp(1.165,1,Z);
   shade=.34*(1-clamp((Math.abs(x-hx)-F*.12)/(F*.62)));x+=A*2.4;y+=B*3;r+=A*.45}
  /* the one you point at comes forward, stands up straight, and the ones beside it make room */
  const hot=pick>=0?pick:over,want=hot===i&&u>.5?1:0;if(dt){c.v+=((want-c.f)*190-c.v*22)*dt;c.f+=c.v*dt}const f=c.f;
  let push=0;for(const n of C)if(n!==c&&n.hand===c.hand&&n.f>.001)push+=Math.sign(c.i-n.i)*n.f*(ph?5:(at[n.i].film?12:18)*S);
  if(!p.film)push+=c.k*f*11*S;x+=push;r*=1-f;s*=1+f*(p.film?.07:ph?.42:F/V-1+.04);y=lerp(y,p.film?p.cy-F*.03:p.top+p.foot-p.h*s/2,f);if(ph&&!p.film)x=lerp(x,clamp(x,V*.71+9,W-V*.71-9),f);
  const ox=p.cx-p.w/2,oy=p.cy-p.h/2;
  c.m.style.transform=`translate(${(x-p.w/2-ox).toFixed(2)}px,${(y-p.h/2-oy).toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;c.sh.style.opacity=shade.toFixed(3);
  const z=f>.04?5+Math.round(f*3):p.film?3:1;if(z!==c.z)c.b.style.zIndex=c.z=z;
  if(c.tag){const g=u-LATE[i]-.56,e=seg(g,0,.34,'back'),k=c.k;c.tag.style.opacity=clamp(g/.1).toFixed(2);c.tag.style.transform=`translate(${(k*(ph?-9:lerp(-9,32,clamp((S-.5)/.35)))).toFixed(1)}%,-42%) rotate(${(-r-k*lerp(16,-2,e)).toFixed(2)}deg) scale(${(lerp(1.9,1,e)/s).toFixed(3)})`}
  /* names sit on one line and never turn */
  const la=p.film?1:seg(u-LATE[i],.42,.82,'out'),lx=(p.film?hx:p.cx)+push;c.lab.style.opacity=la.toFixed(3);c.lab.style.transform=`translate(${(lx-c.lw/2-ox).toFixed(2)}px,${(p.base-oy+6+(1-la)*8).toFixed(2)}px)`;
  const on=u-LATE[i]>.55||(p.film);if(on!==c.on)c.b.classList.toggle('on',c.on=on)})};
/* the cards wait for the request to be sent. The page types it as the section arrives; ask to be told when it's gone, once, a moment after that. If the bar is busy elsewhere they go anyway */
const deal=(t,dt)=>{if(D[0]<1e8&&D[1]<1e8)return;wait+=dt;
 if(!sent){const r=sec.getBoundingClientRect(),H=innerHeight*.62;asked=r.top<H&&r.bottom>H?asked+dt:asked>1e3?asked:0;if(asked>.08&&asked<1e3&&SY.ask){asked=1e4;SY.ask.type(SAY,()=>{sent=true})}if(wait>2.6)sent=true;if(!sent)return}
 for(const h of [0,1])if(D[h]>1e8&&(!ph||seen[h])&&t>.4){D[h]=t+.02;if(!h&&film.f.v.readyState>1)film.f.v.currentTime=0}};   /* the film starts over as they go, on its best moment */
const h=clock(sec,draw,{rest:9});for(const k of ['seek','set']){const f=h[k];h[k]=s=>{one=true;D=[1.35,1.35];f(s)}}
/* on a phone the second hand is further down, and waits until it's on screen */
new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))seen[1]=true},{threshold:.5}).observe(C[4].b);
/* pointing, tabbing or tapping brings one forward */
const can=matchMedia('(hover:hover)').matches;C.forEach((c,i)=>{if(can){c.b.addEventListener('pointerenter',()=>{over=i});c.b.addEventListener('pointerleave',()=>{if(over===i)over=-1})}
 c.b.addEventListener('focus',()=>{if(c.b.matches(':focus-visible'))pick=i});c.b.addEventListener('blur',()=>{if(pick===i)set(-1)});c.b.addEventListener('click',()=>set(pick===i?-1:i))});
const set=i=>{pick=i;C.forEach((c,j)=>c.b.setAttribute('aria-pressed',String(j===i)));if(still){C.forEach((c,j)=>c.f=+(j===i));draw(9,0)}};
document.addEventListener('pointerdown',e=>{if(pick>=0&&!e.target.closest('.more-c'))set(-1)});
size();document.fonts.ready.then(()=>{size();if(still)draw(9,0)});let q=0;addEventListener('resize',()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>{if(ph&&phone()&&row.clientWidth===W)return;/* only a phone's toolbar */size();if(still)draw(9,0)})});
/* for photographs: bring one forward at once */
h.point=i=>{C.forEach((c,j)=>{c.f=+(j===i);c.v=0})}})();
