/* The whole kit: four boxes lock into one, a band rolls round them, and then one short story goes round and round. A take gets edited, a part changes brand,
   and an agent is asked to set it all up. Everything is drawn from (which round, how far through it), so it can stop and start anywhere. */
(()=>{
const box=document.getElementById('pk');if(!box)return;
const sec=box.closest('.kit'),root=document.documentElement,$=(s,r=sec)=>r.querySelector(s),$$=(s,r=sec)=>[...r.querySelectorAll(s)],still=root.classList.contains('still');
const mk=(h,to)=>{const t=document.createElement('template');t.innerHTML=h;const e=t.content.firstElementChild;if(to)to.append(e);return e};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),io=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,out=u=>1-Math.pow(1-u,4),lin=u=>u,seg=(x,a,b,e=io)=>e(clamp((x-a)/(b-a)));
const TICK='<svg class="pk-tick" viewBox="0 0 24 24"><path d="M7 12.500l3.500 3.500L17 9"/></svg>',DIR='media/pack/';

/* ---------- the pictures that aren't words ---------- */
const A=$('.pk-a .pk-f'),B=$('.pk-b .pk-f'),C=$('.pk-c .pk-f'),D=$('.pk-d .pk-f'),canv=e=>{const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');e.prepend(c);return{c,g:c.getContext('2d')}};
const ca=canv(A),cb=canv(B),cc=canv(C);
const SITES=[['stripe','svg','#533AFD',15],['duolingo','svg','#58CC02',19],['zapier','svg','#FFF',30],['gumroad','svg','#FF90E8',20],['canva','webp','linear-gradient(115deg,#8B2CF5 8%,#6A4BFF 45%,#00C4CC 108%)',23]];
const url=mk('<div class="pk-u" aria-hidden="true"></div>',C),urls=SITES.map(([n,x,bg,w])=>mk(`<span><i style="background:${bg}"><img src="brands2/${n}/logo.${x}" alt="" width="${w}"></i>${n}.com</span>`,url));
const LOGO=['claude.svg','codex.svg','grok-build.svg','antigravity.webp'].map(n=>'agents/'+n),win=mk(`<div class="pk-w" aria-hidden="true"><div class="pk-tabs"><i></i>${LOGO.map(s=>`<img src="${s}" alt="">`).join('')}</div><p class="pk-say"></p><b></b><b></b><div class="pk-got"><s data-p="wall" style="--z:697% auto;--o:93.8% 39.6%"></s><s data-p="take" style="--z:230% auto;--o:93% 94%"></s><s data-p="brand" style="--z:535% auto;--o:.74% 27%"></s></div></div>`,D);
$$('.pk-got s',win).forEach(e=>e.append(mk(TICK)));
const say=$('.pk-say',win);for(const[t,b]of[['Set up the ',0],['Art of the Possible kit',1]]){const e=document.createElement(b?'em':'span');e.innerHTML=[...t].map(c=>c===' '?' ':`<u>${c}</u>`).join('');say.append(e)}
const chars=$$('u',say),bars=$$('.pk-w>b'),got=$$('.pk-got s',win),tab=$('.pk-tabs i',win),tabs=$$('.pk-tabs img',win);
const lid=mk('<svg class="pk-lid" aria-hidden="true"><linearGradient id="pk-l" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#DFE5EB"/><stop offset="1" stop-color="#CCD4DE"/></linearGradient><path fill="url(#pk-l)"/><path fill="none" stroke="#C4CBD7"/></svg>',box),lids=$$('path',lid);
const roll=mk('<div class="pk-roll" aria-hidden="true"><i></i></div>',box);

/* ---------- three films. Each is one sheet of pictures, so nothing on it can drift apart. Its still stays until the film is really playing: in Low Power Mode Safari
   loads the first picture and stops there. Safari also adds a green line along the bottom of a film whose height isn't a multiple of 16, so the edges aren't used ---------- */
const sheet=(n,w,h,trim)=>{const v=newFilm(true),c=document.createElement('canvas'),s={v,c,ok:false,film:false,fresh:false};c.width=w;c.height=h;const g=c.getContext('2d');v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.preload='none';
 const tick=()=>{s.fresh=true;v.requestVideoFrameCallback(tick)};v.requestVideoFrameCallback?v.requestVideoFrameCallback(tick):v.ontimeupdate=()=>s.fresh=true;
 s.load=()=>{pic('pack/'+n).then(im=>{if(im&&!s.film){g.drawImage(im,0,0,w,h);s.ok=true;kick()}});if(!still){v.src=DIR+n+'.mp4';v.load()}};
 s.take=()=>{if(s.fresh&&!v.paused&&v.currentTime>.02&&v.readyState>=2){g.drawImage(v,0,0,w,h);if(trim){g.fillStyle=trim;g.fillRect(0,h-4,w,4)}s.ok=s.film=true;s.fresh=false}};return s};
const wall=sheet('wall',976,1092,'#DCEBF3'),take=sheet('take',648,576),brand=sheet('brand',2400,498),films=[wall,take,brand];

/* ---------- drawing ---------- */
let dpr=1;const GR='#DCEBF3',rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h)};
/* the parts: a tilted wall, each column drifting its own way, fading out under the words */
const drawWall=t=>{const{g,W,H}=ca;g.setTransform(1,0,0,1,0,0);g.fillStyle=GR;g.fillRect(0,0,W*dpr,H*dpr);if(!wall.ok)return;
 const s=clamp(W*.335,84,122)/244,u=[.955*s,-.296*s],v=[.375*s,.84*s],o=[-40,H*.16],k=u[0]*v[1]-u[1]*v[0],q=[[0,0],[W,0],[0,H],[W,H]].map(([x,y])=>{x-=o[0];y-=o[1];return[(x*v[1]-y*v[0])/k,(y*u[0]-x*u[1])/k]}),lo=i=>Math.min(...q.map(p=>p[i])),hi=i=>Math.max(...q.map(p=>p[i])),y0=lo(1),y1=hi(1);
 g.setTransform(u[0]*dpr,u[1]*dpr,v[0]*dpr,v[1]*dpr,o[0]*dpr,o[1]*dpr);
 for(let i=Math.floor(lo(0)/244);i<hi(0)/244;i++){const c=((i%4)+4)%4,off=(((i%2?1:-1)*t*24+c*131)%1092+1092)%1092;for(let y=Math.floor((y0+off)/1092)*1092-off;y<y1;y+=1092)g.drawImage(wall.c,c*244,0,244,1092,i*244,y,244,1092)}
 g.setTransform(dpr,0,0,dpr,0,0);const a=ca.mid-2,f=g.createLinearGradient(0,a,0,a+88);[1,.93,.72,.42,.15,0].forEach((o,i)=>f.addColorStop(i/5,`rgba(220,235,243,${o})`));g.fillStyle=GR;g.fillRect(0,0,W,a+1);g.fillStyle=f;g.fillRect(0,a,W,88)};
/* the skill: a take on a timeline, and the playhead that edits it */
const CLIP=[52,86,38,70,60,44];
const drawTake=(t,x)=>{const{g,W,H,mid,low}=cb;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#fff';g.fillRect(0,0,W,H);const top=mid+26,h=Math.min(low-top,(W-40)*16/9),w=h*9/16,x0=(W-w)/2,y0=low-h,px=x0+w*x;
 for(let r=0;y0+12+r*46<H;r++){const y=y0+12+r*46;let bx=-((t*(8+r%3*3)+r*57)%(CLIP.reduce((a,b)=>a+b+7,0)));for(let k=0;bx<W;k++){const bw=CLIP[(k+r)%6];g.fillStyle='#E4E8EE';rr(g,bx,y,bw,24,6);g.fill();if(bx<px){g.save();g.beginPath();g.rect(0,y,px,24);g.clip();g.fillStyle=r%2?'#9DCBDD':'#0282C0';rr(g,bx,y,bw,24,6);g.fill();g.restore()}bx+=bw+7}}
 rr(g,x0-5,y0-5,w+10,h+10,17);g.fillStyle='#fff';g.fill();if(take.ok){g.save();rr(g,x0,y0,w,h,13);g.clip();g.drawImage(take.c,0,0,324,576,x0,y0,w,h);if(x>0)g.drawImage(take.c,324,0,321*x,576,x0,y0,w*x,h);g.restore()}
 g.strokeStyle='rgba(8,7,11,.12)';g.lineWidth=1;rr(g,x0+.5,y0+.5,w-1,h-1,12.5);g.stroke();
 g.fillStyle='#026AA1';g.fillRect(px-1.25,y0-9,2.5,H);rr(g,px-6.5,y0-18,13,15,4);g.fill()};
/* the brand reader: one part, one company after another */
const drawBrand=(a,b,x)=>{const{g,W,H,x:X,y,w}=cc,h=w*492/480;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#fff';g.fillRect(0,0,W,H);if(!brand.ok)return;g.drawImage(brand.c,a*480,0,480,492,X,y,w,h);if(x>0&&x<=1)g.drawImage(brand.c,b*480,0,480*x,492,X,y,w*x,h);
 if(X>1)for(const[p,q]of[[X-1,X+16],[X+w+1,X+w-16]]){const f=g.createLinearGradient(p,0,q,0);f.addColorStop(0,'#fff');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(Math.min(p,q),y,17,h)}
 if(x>0&&x<1){g.fillStyle=['#533AFD','#40A500','#FF4F00','#E346C4','#7D2AE8'][b];g.fillRect(X+w*x-1.25,y+w*.02,2.5,h)}};

/* ---------- one round of the story ---------- */
const Y=7;let was={};const once=(k,v,f)=>{if(was[k]!==v){was[k]=v;f(v)}};
const story=(t,now)=>{const c=Math.floor(t/Y),p=t-c*Y,who=(c+1)%4;
 drawWall(now);
 drawTake(now,p<.6?(c?1-seg(p,0,.5):0):seg(p,.8,2.5));
 const a=c%5,b=(c+1)%5,x=seg(p,2.95,3.6);drawBrand(a,b,x);once('url',p>2.7?b:a,n=>urls.forEach((e,i)=>e.className=i===n?'on':i===(n+4)%5?'was':''));
 const sent=p>3.7;once('tab',sent?who:c%4,n=>{tab.style.transform=`translate3d(${n*100}%,0,0)`;tabs.forEach((e,i)=>e.style.opacity=i===n?1:.42)});
 const n=sent?Math.round(seg(p,3.95,5.1,lin)*chars.length):chars.length;once('say',n,n=>{chars.forEach((e,i)=>e.className=(i<n?'on':'')+(i===n-1&&n<chars.length?' now':''))});
 const f=sent?seg(p,4.9,5.3,out):1;once('bars',f.toFixed(2),()=>{bars[0].style.transform=`scaleX(${f})`;bars[1].style.transform=`scaleX(${seg(f,.3,1,lin)})`});
 once('got',sent?(p>5.35)+(p>5.55)+(p>5.75):3,n=>got.forEach((e,i)=>e.classList.toggle('on',i<n)))};
let ready=false,flat=false,geo=null;

/* ---------- size ---------- */
const size=()=>{dpr=Math.min(devicePixelRatio||1,2);const band=$('.pk-band').offsetTop,wide=B.parentNode.offsetTop===C.parentNode.offsetTop,P=[[A,ca],[B,cb],[C,cc],[D,{}]].map(([e,o])=>{const top=e.parentNode.offsetTop,t=$('.pk-t',e),under=band>top+t.offsetHeight;o.mid=t.offsetTop+t.offsetHeight;o.low=under?band-top+14:e.offsetHeight;return o});
 if(wide)P[1].mid=P[2].mid=Math.max(P[1].mid,P[2].mid);url.style.top=P[2].mid+14+'px';win.style.top=P[3].mid+18+'px';
 /* the part goes under the address, as big as it fits */
 {const top=P[2].mid+22+url.offsetHeight,end=P[2].low-(P[2].low<C.offsetHeight?22:10),W=C.clientWidth;cc.w=Math.min(W,(end-top)/.746);cc.x=(W-cc.w)/2;cc.y=top-cc.w*.054+Math.min(22,(end-top-cc.w*.746)/2)}
 win.style.bottom=D.offsetHeight-P[3].low+'px';
 [ca,cb,cc].forEach(o=>{const w=o.c.clientWidth,h=o.c.clientHeight;o.W=w;o.H=h;const x=Math.round(w*dpr),y=Math.round(h*dpr);if(o.c.width!==x||o.c.height!==y){o.c.width=x;o.c.height=y}});
 ready=true;was={};
 const css=getComputedStyle(box),px=k=>parseFloat(css.getPropertyValue(k));geo={W:box.offsetWidth,k:px('--far')/(px('--far')+px('--deep')),x:[...new Set($$('.pk-in>li').map(e=>e.offsetLeft))].filter(x=>x>0)};cam();kick()};

/* ---------- the clock: stopped off screen, in a hidden tab, and for anyone who's asked for less motion ---------- */
let on=false,raf=0,last=0,t=.6,go=still;
const draw=now=>{raf=0;const dt=Math.min(.05,(now-last)/1000);last=now;films.forEach(s=>s.take());if(go&&!still)t+=dt;if(ready)still?rest():story(t,now/1000);if(!still)run()};
/* less motion: the finished pack, with the take half edited so you can still see what happens to it */
const rest=()=>{story(0,0);drawTake(0,.5)};
const run=()=>{if(!raf&&on&&!document.hidden)raf=requestAnimationFrame(draw)},kick=()=>{if(!raf)raf=requestAnimationFrame(draw)};
/* the camera stays where it is while the page moves, so you see more of the lid as the box comes up from below */
const cam=()=>{const c=still?-330:Math.round(-box.getBoundingClientRect().top-130);if(!flat){box.style.perspectiveOrigin=`50% ${c}px`;return}if(!geo)return;
 const m=geo.W/2,y=(Math.min(0,c)*(1-geo.k)).toFixed(1),at=x=>(m+(x-m)*geo.k).toFixed(1);lids[0].setAttribute('d',`M0 0L${at(0)} ${y}H${at(geo.W)}L${geo.W} 0Z`);lids[1].setAttribute('d',geo.x.map(x=>`M${x} 0L${at(x)} ${y}`).join(''))};
const settle=()=>{flat=true;cam();box.classList.add('flat')};if(still)settle();else addEventListener('scroll',()=>{if(on)cam()},{passive:true});cam();
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){films.forEach(s=>s.load());win.querySelectorAll('[data-p]').forEach(s=>pic('pack/'+s.dataset.p).then(im=>im&&s.style.setProperty('--p',`url(${im.src})`)));o.disconnect()}},{rootMargin:'1100px'}).observe(sec);
new IntersectionObserver((es,_,e=es[es.length-1])=>{on=e.isIntersecting;if(on)cam();if(still)return;films.forEach(s=>on?s.v.play().catch(()=>{}):s.v.pause());run()},{rootMargin:'80px'}).observe(sec);
/* the boxes lock together as the top of them comes up, and the band goes round once it's on screen */
let locked=0;new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){box.classList.add('in');locked=performance.now();o.disconnect()}},{rootMargin:'0px 0px -18% 0px'}).observe(box);
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){setTimeout(()=>{box.classList.add('shut');setTimeout(()=>{go=true;settle()},640)},locked?Math.max(0,540-performance.now()+locked):540);o.disconnect()}},{rootMargin:'0px 0px -5% 0px'}).observe(roll);
document.addEventListener('visibilitychange',()=>{if(on&&!still){films.forEach(s=>document.hidden?s.v.pause():s.v.play().catch(()=>{}));run()}});
new ResizeObserver(size).observe(box);document.fonts.ready.then(size);
})();
