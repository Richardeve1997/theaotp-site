/* "Create videos for any purpose". Eight slats, one for each kind of video, all from KIT.kinds.
   The open one plays its five shots the way a finished edit would: a cut every couple of seconds, with the line you'd say lit up word by word. Then the next one opens.
   Two films are ever loaded at once, the one playing and the one after it. Until a film can play, and whenever the browser won't let it, its still is shown and the edit carries on. */
(()=>{
const box=document.getElementById('ki'),K=window.KIT&&KIT.kinds;if(!box||!K)return;
const root=document.documentElement,sec=box.closest('section'),still=root.classList.contains('still'),small=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)'),flat=matchMedia('(orientation:landscape) and (max-height:560px)');
const N=K.length,FW=1280,FH=932,AR=FW/FH,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ramp=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};

/* where each film is picked up, in seconds, and how fast it runs, so the part worth seeing lands inside the shot and the first frame is never empty */
const CUT={maze:[.7,1.3],'fan-out':[.6,1],bridge:[.9,1.35],orb:[1.2,1.3],seed:[1,1.45],'flap-list':[1.5,1],tiles:[.75,1],wheel:[.4,1.1],race:[.3,1],comment:[.35,1],unbox:[.45,1.1],laptop:[.25,1.1],'click-through':[1.9,1.2],handset:[.25,1.1],button:[.35,1],
'pile-up':[2.9,1.5],switch:[.2,1],'line-chart':[.35,1],reviews:[.45,1.2],booking:[.5,1.5],typed:[.45,1],'file-drop':[.45,1.6],screen:[.6,1.1],checklist:[.5,1],seal:[.2,1],'ring-photo':[.7,1],plates:[.8,1],domino:[.35,1.25],year:[.6,1.35],'sky-mesh':[.35,1],
shatter:[.4,1.1],iceberg:[.7,1.5],'scale-true':[.7,1.1],balance:[1,1.3],beam:[.3,1],bottleneck:[.8,1.1],lever:[.45,1],'price-tag':[.6,1.1],countdown:[.8,1.3],keys:[.35,1.1]};
/* the ones on blue. The rest are on white, and get a soft edge so nothing in them stops dead at the side of the film */
const DEEP=new Set(['switch','line-chart','typed','year','scale-true','price-tag','keys']);
/* what a closed slat looks out on, picked by eye so no word is cut in half: a still, the point across it (0 to 1) that sits in the middle of a narrow slat and of the wider ones they all start as,
   the point down it, and its height against the window's. span is the most of it across that may show. hide puts plain ground over a line of words: its colour, then how far in from the top, right, bottom and left */
const VIEW={Explainer:{n:'seed',x:.64,y:.53,z:1.12,hide:['#fff',64.5,39,32.5,20]},List:{n:'flap-list',x:.1207,wide:.155,z:.98,span:.1084},'Product demo':{n:'unbox',x:.735,wide:.742,z:.96},'Case study':{n:'switch',x:.566,wide:.535,hide:['var(--sign)',78,0,0,0]},
Tutorial:{n:'checklist',x:.122,wide:.094,y:.5725,z:1.36},Story:{n:'year',x:.715,wide:.72},Opinion:{n:'shatter',x:.775,z:1.4},Offer:{n:'keys',x:.747,hide:['var(--sign)',78,0,0,0]}};
const view=k=>({n:k.s[0][0],x:.5,y:.5,z:1,...VIEW[k.t]});

/* ---------- a line the way a caption shows it: one short piece at a time ---------- */
const LINK=new Set("the a about on and that in from to set does far every aren't been you I for".split(' ')),LONG=27;
const pieces=line=>line.match(/[^.?!]+[.?!]*/g).flatMap(q=>{const s=q.trim(),w=s.split(' ');if(s.length<=LONG)return[w];let at=1,best=1e9;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' ').length,b=s.length-a-1,c=Math.abs(a-b)+(Math.max(a,b)>LONG?40:0)-(w[i-1].endsWith(',')?12:LINK.has(w[i])?10:0);if(c<best){best=c;at=i}}return[w.slice(0,at),w.slice(at)]});
const shot=([film,line,what])=>{const p=pieces(line),n=p.flat().length,d=clamp(.5+.2*n,2,2.6),z=p.flat().map(w=>w.length+2.2),sum=z.reduce((a,b)=>a+b);let u=.1;const at=z.map(q=>{const r=u;u+=q/sum*(d-.4);return r});return{film,line,what,p,at,d}};
const E=K.map(k=>k.s.map(shot));

/* ---------- the slats ---------- */
box.classList.toggle('calm',still);
box.innerHTML=`<div class="ki-row" role="tablist" aria-labelledby="h-kinds">${K.map((k,i)=>`<button class="ks" type="button" role="tab" id="ki-${i}" aria-controls="ki-said" aria-selected="${!i}" tabindex="${i?-1:0}"><span class="ks-w" aria-hidden="true"><span><img alt="" decoding="async">${view(k).hide?'<i></i>':''}</span></span><span class="ks-s" aria-hidden="true"><span class="ks-f"><canvas></canvas></span><span class="ks-c"><span class="ln"></span></span></span><span class="ks-n"><span>${k.t}</span></span><span class="ks-b" aria-hidden="true"><span class="ks-g">${'<i><b></b></i>'.repeat(k.s.length)}</span><em></em></span></button>`).join('')}</div>
<button class="ki-hold" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pa" d="M9 6.500v11M15 6.500v11"/><path class="pl" d="M9 6v12l9-6z"/><path class="nx" d="M9.500 6 15.500 12l-6 6"/></svg></button><div class="ki-said" id="ki-said" role="tabpanel"></div>`;
const row=box.firstElementChild,hold=box.querySelector('.ki-hold'),said=box.querySelector('.ki-said');
const S=[...row.children].map((el,i)=>{const q=s=>el.querySelector(s);return{i,el,w:q('.ks-w'),pan:q('.ks-w>span'),img:q('img'),over:q('.ks-w i'),s:q('.ks-s'),f:q('.ks-f'),cv:q('canvas'),c:q('.ks-c'),ln:q('.ln'),n:q('.ks-n'),b:q('.ks-b'),seg:[...el.querySelectorAll('.ks-g b')],em:q('em'),o:still?+!i:1/N,v:0,y:0,vy:0,pic:0,key:''}});

/* ---------- sizes ---------- */
let G={},was=false;
const widest=(()=>{let w=0;return()=>{if(w)return w;const g=document.createElement('canvas').getContext('2d');g.font='400 100px "Inter Tight",Inter,sans-serif';for(const e of E.flat())for(const p of e.p)w=Math.max(w,p.reduce((a,q)=>a+g.measureText(q).width-3.5*q.length,0)+36*(p.length-1)+30);const r=w/100;if(!document.fonts.check('400 20px "Inter Tight"'))w=0;else w=r;return r}})();
const measure=()=>{const W=box.clientWidth,ph=small.matches,st=box.style;if(!W)return;
 /* held sideways, the line stands beside the film instead of under it, so both are on the screen at once */const side=ph&&flat.matches;box.classList.toggle('side',side);
 if(ph){const pad=6,bar=48,g=6,fw=side?Math.round(Math.min(W*.5,(innerHeight-96)*AR)):W-2*pad,fh=Math.round(fw/AR),fs=clamp(((side?W-2*pad-fw:fw)-20)/widest(),18,38),cap=side?0:Math.round(fs*2.3),open=pad+fh+cap+bar;G={ph,W,pad,bar,g,fw,fh,fs,shut:bar,open,H:open+(N-1)*(bar+g),nm:17}}
 else{const pad=W>1080?8:6,g=W>1080?8:6,bar=W>1080?54:48,fs0=clamp(W*.0286,25,44),cap=Math.round(fs0*1.95),cs=getComputedStyle(sec),head=box.getBoundingClientRect().top-sec.getBoundingClientRect().top,room=clamp(innerHeight-head-parseFloat(cs.paddingBottom),flat.matches?300:400,700);
  const fw0=Math.min((room-pad-cap-bar)*AR,W*.47-2*pad),shut=Math.floor((W-(fw0+2*pad)-(N-1)*g)/(N-1)),open=W-(N-1)*(shut+g),fw=open-2*pad,fh=Math.round(fw/AR);G={ph,W,pad,bar,g,fw,fh,fs:Math.min(fs0,(fw-24)/widest()),shut,open,H:pad+fh+cap+bar,nm:clamp(shut*.156,13,17.5)}}
 for(const[k,v]of Object.entries({'--kh':G.H,'--fw':G.fw,'--fh':G.fh,'--pad':G.pad,'--bar':G.bar,'--cap':G.fs,'--nm':G.nm}))st.setProperty(k,v.toFixed(2)+'px');if(box.classList.toggle('stack',ph)!==was){was=ph;for(const s of S)for(const e of[s.el,s.w,s.f,s.n,s.pan])e.style.cssText=''}
 for(const s of S){const{x,wide,y,z,hide,span}=view(K[s.i]),h=G.H-G.pad-G.bar,iw=Math.max(h*z*AR,span?(G.shut-2*G.pad)/span:0),ih=iw/AR,nw=s.n.firstElementChild.offsetWidth,l=G.pad+(ph?8:4)+nw+(ph?14:18);
  if(!ph){const top=ih>h?clamp(h/2-y*ih,h-ih,0):(h-ih)/2;s.pan.style.width=iw.toFixed(1)+'px';s.pan.style.height=ih.toFixed(1)+'px';if(hide)s.over.style.cssText=`background:${hide[0]};clip-path:inset(${hide.slice(1).join('% ')}%)`;Object.assign(s,{iw,top,x,wide:wide||x})}
  s.b.style.left=l+'px';s.b.style.width=(ph?W:G.open)-l-G.pad-4-36-12+'px';s.key=''}
 draw()};

/* ---------- putting them where they go ---------- */
const FAST=10.5,spring=(x,v,to,w,dt)=>{const d=x-to,c=v+w*d,e=Math.exp(-w*dt);return[to+(d+c*dt)*e,(v-w*c*dt)*e]};
let open=0,punch=0;
const draw=()=>{if(!G.W)return;let p=0,vp=0;const D=G.open-G.shut;
 for(const s of S){const o=s.o,size=G.shut+D*o,key=[o.toFixed(4),p.toFixed(1),s.y.toFixed(1),s.pic.toFixed(2),s.i===open?punch.toFixed(3):0].join();
  if(key!==s.key){s.key=key;const a=ramp(o,.15,.46)*s.pic,q=ramp(o,.86,.995);
   if(G.ph){s.el.style.height=size.toFixed(2)+'px';s.el.style.transform=`translate3d(0,${(p+s.y).toFixed(2)}px,0)`;const k0=(G.bar-2*G.pad)/G.fh,k=lerp(k0,1,o),t=`translate3d(${G.pad}px,${G.pad}px,0) scale(${k.toFixed(4)})`,r=(lerp(7,11,o)/k).toFixed(1)+'px';s.w.style.transform=s.f.style.transform=t;s.w.style.borderRadius=s.f.style.borderRadius=r;
    s.n.style.transform=`translate3d(${lerp(G.fw*k0+8,0,ramp(o,.1,.7)).toFixed(1)}px,0,0)`;s.n.style.opacity=(1-ramp(o,.02,.14)+ramp(o,.5,.8)).toFixed(3)}
   else{s.el.style.width=size.toFixed(2)+'px';s.el.style.transform=`translate3d(${p.toFixed(2)}px,${s.y.toFixed(2)}px,0)`;
    /* the picture pulls back to the whole of itself as the slat opens, and lags a little behind when it's only being pushed along */const u=clamp((o-1/N)/(1-1/N)),fx=lerp(s.x,s.wide,clamp(o*N));s.pan.style.transform=`translate3d(${(lerp(-fx*s.iw,-G.fw/2,u)+clamp(-vp*.006,-12,12)*(1-u)).toFixed(2)}px,${lerp(s.top,0,u).toFixed(2)}px,0) scale(${lerp(1,G.fw/s.iw,u).toFixed(4)})`;if(s.over)s.over.style.opacity=(1-ramp(u,.6,.95)).toFixed(3)}
   s.s.style.opacity=a.toFixed(3);s.s.style.visibility=a>.003?'visible':'hidden';s.c.style.opacity=(G.ph?ramp(o,.8,.97):ramp(o,.5,.86)).toFixed(3);s.b.style.opacity=q.toFixed(3);s.b.style.visibility=q>.003?'visible':'hidden';
   s.cv.style.transform=`scale(${(1+.05*(1-clamp(o))+(s.i===open?punch:0)).toFixed(4)})`}
  if(s.i===open){const x=G.ph?G.W:p+G.open,y=G.ph?p+s.y+size:G.H+s.y,q=ramp(o,.86,.995);hold.style.transform=`translate3d(${(x-G.pad-4-36).toFixed(2)}px,${(y-G.bar/2-18).toFixed(2)}px,0)`;hold.style.opacity=q.toFixed(3);hold.style.visibility=q>.3?'visible':'hidden'}
  p+=size+G.g;vp+=D*s.v}};

/* ---------- stills and films ---------- */
const pics={},pic=n=>{if(!pics[n]){const i=new Image();i.src=`loops/${n}.webp`;pics[n]=i;i.decode().then(()=>{i.ok=true;if(still)paint()},()=>{})}return pics[n]};
const P=still?[]:[0,1].map(()=>{const v=window.newFilm?newFilm(true):document.createElement('video'),p={v,n:'',ready:false,fresh:false,used:false,calls:false,at:0};v.muted=v.defaultMuted=v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
 v.addEventListener('loadedmetadata',()=>{v.currentTime=(CUT[p.n]||[0])[0]});v.addEventListener('seeked',()=>{p.ready=p.fresh=true});
 if(v.requestVideoFrameCallback){const f=()=>{p.fresh=p.calls=true;v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f)}return p});
const load=(p,n)=>{if(p.n===n&&!p.v.error){if(p.used){p.used=p.ready=false;p.v.currentTime=(CUT[n]||[0])[0]}return}p.n=n;p.ready=p.fresh=p.used=false;p.v.src=`loops/${n}.mp4`;p.v.load()};
let k=0,t=0,wait=0,cur=null,going=false,shown=false,ci=-1,wi=-1;
const E1=()=>E[open][k],after=()=>k+1<E[open].length?E[open][k+1]:E[(open+1)%N][0];
const put=im=>{const s=S[open],c=s.cv;if(c.width!==FW){c.width=FW;c.height=FH}const g=c.getContext('2d');g.drawImage(im,0,0,FW,FH);
 /* the films' white comes out a hair under pure white, which shows as a faint edge against the slat. This lifts it */
 g.globalCompositeOperation='lighter';g.fillStyle='rgb(2,1,1)';g.fillRect(0,0,FW,FH);g.globalCompositeOperation='source-over';if(!shown){shown=true;s.f.classList.toggle('deep',DEEP.has(E1().film));if(!still)dress()}};

/* the words */
const words=()=>{const s=S[open],e=E1();if(still){if(ci!==0){ci=0;s.ln.innerHTML=e.p.map(p=>`<span>${p.join(' ')}</span>`).join(' ')}return}
 let w=0;while(w+1<e.at.length&&t>=e.at[w+1])w++;if(w===wi&&ci>=0)return;let c=0,a=0;while(w>=a+e.p[c].length)a+=e.p[c++].length;
 if(c!==ci){ci=c;s.ln.innerHTML=e.p[c].map(q=>`<u>${q}</u>`).join('')}wi=w;[...s.ln.children].forEach((u,j)=>u.className=j+a<w?'said':j+a===w?'now':'')};

/* one shot. Its words and its place in the row change with the picture, never before it */
const dress=()=>{const s=S[open];ci=wi=-1;s.em.textContent=E1().what;s.seg.forEach((b,j)=>b.style.transform=`scaleX(${still?+(j<=k):+(j<k)})`);words()};
const cut=()=>{const e=E1();t=wait=0;going=shown=false;pic(e.film);if(still){dress();paint();return}if(!S[open].pic)dress();
 const p=P.find(q=>q.n===e.film)||P.find(q=>q!==cur);if(cur&&cur!==p)cur.v.pause();load(p,e.film);cur=p};
const paint=()=>{const i=pic(E1().film);if(i.ok){put(i);S[open].pic=1;draw()}};
const film=()=>{const e=E1();if(cur.ready&&!going){going=true;cur.used=true;cur.v.playbackRate=(CUT[e.film]||[0,1])[1];cur.v.play().catch(()=>{if(cur.n===e.film&&going){cur.fresh=false;cur.calls=true;if(pic(e.film).ok)put(pic(e.film))}});const o=P.find(q=>q!==cur),n=after().film;if(o.n!==n)setTimeout(()=>{if(going&&after().film===n&&o!==cur)load(o,n)},200);else load(o,n);pic(n)}
 /* a browser that doesn't say when a new frame is up gets asked how far along it is */
 if(going&&(cur.fresh||!cur.calls&&Math.abs(cur.v.currentTime-cur.at)>.03)&&cur.v.readyState>=2&&!cur.v.seeking){cur.fresh=false;cur.at=cur.v.currentTime;put(cur.v)}};

/* ---------- opening one ---------- */
let on=false,held=false,born=0,raf=0,last=0;
const tell=()=>{said.innerHTML=`<ol>${E[open].map(e=>`<li>${e.what}: ${e.line}</li>`).join('')}</ol>`;said.setAttribute('aria-labelledby','ki-'+open)};
const label=()=>{hold.setAttribute('aria-label',still?'Next shot':held?'Play the video':'Pause the video');box.classList.toggle('held',held)};
const go=(i,by)=>{i=(i+N)%N;if(by&&held){held=false;label()}if(i===open){if(by)run();return}
 S[open].el.setAttribute('aria-selected','false');S[open].el.tabIndex=-1;open=i;k=0;S[i].el.setAttribute('aria-selected','true');S[i].el.tabIndex=0;tell();
 if(still)S.forEach(s=>{s.o=+(s.i===open);s.pic=0});S[i].pic=0;cut();if(still)draw();else run()};
const next=()=>{if(k+1<E[open].length){k++;cut()}/* someone using the keyboard keeps the one they're on */else if(row.querySelector(':focus-visible')){k=0;cut()}else{under=-1;go(open+1)}};

/* ---------- the clock ---------- */
const tick=now=>{raf=0;const dt=clamp((now-last)/1000,0,.1);last=now;let busy=false;
 if(born){const age=(now-born)/1000,wide=age>.5;
  for(const s of S){const to=wide||G.ph?+(s.i===open):1/N;if(s.o!==to||s.v){[s.o,s.v]=spring(s.o,s.v,to,FAST,dt);if(Math.abs(s.o-to)<4e-4&&Math.abs(s.v)<4e-3){s.o=to;s.v=0}else busy=true}
   if(s.y||s.vy){if(age>s.i*.045){[s.y,s.vy]=spring(s.y,s.vy,0,7.5,dt);if(Math.abs(s.y)<.2&&Math.abs(s.vy)<2)s.y=s.vy=0}if(s.y)busy=true}
   if(s.i!==open&&s.pic&&s.o<.1){s.pic=0;s.cv.width=s.cv.height=0}}
  if(!wide)busy=true;
  if(wide&&!held&&cur){const e=E1();film();wait+=dt;
   /* a film that's late gets a moment, then its still stands in */
   if(!shown&&(cur.v.error||wait>(S[open].pic?.35:.7))&&pic(e.film).ok)put(pic(e.film));
   if(shown){t+=dt;S[open].pic=Math.min(1,S[open].pic+dt/.16);words();S[open].seg[k].style.transform=`scaleX(${clamp(t/e.d).toFixed(4)})`;punch=.03*Math.pow(1-clamp(t/.55),3);if(t>=e.d)next()}}}
 draw();if(on&&!document.hidden&&(busy||!held))raf=requestAnimationFrame(tick)};
const run=()=>{if(still||raf||!on||document.hidden)return;last=performance.now();if(going&&!held)cur.v.play().catch(()=>{});raf=requestAnimationFrame(tick)};
const rest=()=>{if(raf)cancelAnimationFrame(raf);raf=0;if(cur)cur.v.pause()};

/* ---------- mouse, touch and keys ---------- */
let under=-1,hx=0,hy=0,ht=0,far=0,hz=0;
row.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||G.ph||!born)return;const d=hz?Math.hypot(e.clientX-hx,e.clientY-hy):0;if(e.timeStamp-hz>400)far=0;far+=d;hx=e.clientX;hy=e.clientY;hz=e.timeStamp;
 /* a slat sliding under a resting mouse isn't a choice, and neither is a nudge */
 if(far<10)return;let x=e.clientX-row.getBoundingClientRect().left,i=-1;for(const s of S){const w=G.shut+(G.open-G.shut)*s.o;if(x>=0&&x<=w){i=s.i;break}x-=w+G.g}
 if(i!==under){clearTimeout(ht);under=i;if(i>=0&&i!==open)ht=setTimeout(()=>{if(under===i)go(i,'mouse')},110)}});
row.addEventListener('pointerleave',()=>{clearTimeout(ht);under=-1;hz=0});
row.addEventListener('click',e=>{const s=S.find(q=>q.el.contains(e.target));if(!s||s.i===open)return;clearTimeout(ht);go(s.i,'click');
 /* on a phone the ones above fold away, so what you tapped can slide up off the screen. Scrolling back brings the menu down, so leave room for it */
 if(G.ph){const top=row.getBoundingClientRect().top+s.i*(G.shut+G.g);if(top<8)scrollBy({top:top-76,behavior:still?'auto':'smooth'})}});
row.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key],i=e.key==='Home'?0:e.key==='End'?N-1:d?(open+d+N)%N:-1;if(i<0||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();go(i,'keys');S[i].el.focus({preventScroll:true})});
hold.addEventListener('click',()=>{if(still){k=(k+1)%E[open].length;cut();return}held=!held;label();if(held){if(cur)cur.v.pause()}else run()});

/* ---------- arriving ---------- */
measure();/* side by side they arrive all the same width, stepping down like stairs, then the first one opens. On a phone it's open from the start */
if(!still){S.forEach(s=>{s.y=G.ph?20+8*s.i:G.H*(.12+.05*s.i);if(G.ph)s.o=+!s.i});draw()}
label();tell();document.fonts.ready.then(measure);let rw=0;addEventListener('resize',()=>{cancelAnimationFrame(rw);rw=requestAnimationFrame(measure)});
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();for(const s of S){const n=view(K[s.i]).n,i=s.img;i.onload=()=>{const f=()=>s.w.classList.add('in');i.decode?i.decode().then(f,f):f()};i.src=`loops/${n}.webp`}cut();if(!still)load(P.find(q=>q!==cur),after().film)},{rootMargin:'1100px'}).observe(box);
if(!still){new IntersectionObserver((es,_,e=es[es.length-1])=>{on=e.isIntersecting;if(on){if(!born)born=performance.now();run()}else rest()},{rootMargin:'-10% 0px -16% 0px'}).observe(box);document.addEventListener('visibilitychange',()=>document.hidden?rest():run())}
})();
