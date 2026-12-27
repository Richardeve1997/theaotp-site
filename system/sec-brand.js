/* Copied from the motion kit's page by products/content-system/tools/lift.py. Change it there, or change the words in lift.py, then run it again */
/* "Customise to your brand": pick a company, its real page gets read, and a ring of finished videos in its brand spins in.
   Self-contained. One frame loop, transforms and opacity only, asleep off screen. Only the chosen brand is loaded, plus the one being pointed at. */
(()=>{
const root=document.getElementById('brand2');if(!root)return;
const $=(s,e=root)=>e.querySelector(s),$$=(s,e=root)=>[...e.querySelectorAll(s)],mk=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e};
const mq=matchMedia('(prefers-reduced-motion: reduce)'),calm=()=>mq.matches||document.documentElement.classList.contains('still');
const phone=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)');
const VA=['vault','Rich talking, with a safe that shuts on your keys'],TU=['turn','A dial turned from 0 to 7'];
/* c: colours read off the page, at: where on the page each one is, ty and co: where the type and a corner are, r: the corner, t: the ground */
const B={
 stripe:{n:'Stripe',u:'stripe.com',m:'#533AFD',c:['#533AFD','#FE83DE','#FFA511'],at:[[.12,.6],[.9,.62],[.85,.3]],ty:[.2,.32],co:[.145,.575],w:500,r:4,t:['#F3F0FF','#D9D1FF'],
  v:[['clickF','Rich talking, with a switch'],['auto','Rich talking, with a row of dominoes'],['globe','A globe with flights between cities'],['dial','Rich talking, with a dial'],TU,VA]},
 duolingo:{n:'Duolingo',u:'duolingo.com',m:'#40A500',c:['#58CC02','#58A700','#98DB3B'],at:[[.66,.53],[.7,.556],[.4,.45]],ty:[.66,.4],co:[.56,.51],w:700,r:13,t:['#F0FBE3','#CDF0A4'],
  v:[['machineF','Rich talking, with a wall of icons'],['ahead','Rich talking, with a race in lanes'],['year','A ring of days with a streak'],['interview','Rich talking, with a chat between AI and him'],TU,VA]},
 zapier:{n:'Zapier',u:'zapier.com',m:'#FF4F00',c:['#FF4F00','#201515','#FFFEFB'],at:[[.62,.6],[.2,.3],[.9,.3]],ty:[.2,.42],co:[.6,.79],w:600,r:5,t:['#FFF4E8','#FFD6AE'],
  v:[['splitF','Rich talking, with one job split four ways'],['machine','Rich talking, with a wall of icons'],['switch','A switch turned on'],['holes','Rich talking, with a scan of an app'],TU,VA]},
 canva:{n:'Canva',u:'canva.com',m:'#7D2AE8',c:['#7D2AE8','#6A4BFF','#00C4CC'],at:[[.08,.08],[.08,.22],[.08,.45]],ty:[.4,.22],co:[.44,.36],w:400,r:16,t:['#F1ECFF','#BDEBF2'],
  v:[['motionF','Rich talking, with a ribbon of light'],['skill','Rich talking, with a flock of arrows'],['extrude','The word Yours turning solid'],['taste','Rich talking, with a glass ball over a word'],TU,VA]},
 gumroad:{n:'Gumroad',u:'gumroad.com',m:'#E346C4',c:['#FF90E8','#000000','#F4F4F0'],at:[[.74,.74],[.33,.61],[.5,.18]],ty:[.35,.39],co:[.31,.58],w:500,r:14,t:['#FFF0FC','#FFC9F4'],
  v:[['tasteF','Rich talking, with a ribbon of light behind him'],['agents','Rich talking, with a timeline of jobs'],['flap','A letter board changing its words'],['tests','Rich talking, with a plan that builds an app'],TU,VA]}};
/* how far down each film its card's window sits: him full frame, him in his box, or a graphic on its own */
const AT=c=>({globe:34,year:40,switch:26,extrude:12,flap:20,turn:10})[c]??(c.endsWith('F')?8:28);
const N=6,STEP=Math.PI*2/N,src=(b,c,x)=>`media/brands/${b}/${c}.${x}`;
const rig=$('.b2-rig'),ring=$('.b2-ring'),page=$('.b2-page'),disc=$('.b2-floor canvas'),tint=$('.b2-tint'),tabs=$$('[role=tab]'),panel=$('.b2-stage');
const clamp=(x,a,b)=>x<a?a:x>b?b:x,outE=u=>1-Math.pow(1-u,4),inE=u=>u*u*u,mod=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a};
let cur=null,sets=[],ang=0,boost=0,goto=null,held=false,wait=0,seen=false,raf=0,last=0,drag=null,cw=300,warmed={};

/* ---- the sets of cards ---- */
function build(id){const s={id,t:0,out:0,cards:B[id].v.map(([c,label],i)=>{const e=mk('figure','b2-card'),im=mk('img'),v=newFilm(true),f=face(v,()=>f.classList.add('on'));im.alt=label;im.decoding='async';im.src=src(id,c,'webp');
  v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.preload='none';v.tabIndex=-1;v.disablePictureInPicture=true;
  e.append(im,f);e.style.setProperty('--t2',B[id].t[1]);e.style.setProperty('--p',AT(c)+'%');e.style.opacity=0;rig.append(e);return{e,v,c,i,on:false}})};return s}
const load=(s,k)=>{if(!k.v.src){k.v.src=src(s.id,k.c,'mp4');k.v.preload='auto'}};
const kill=s=>{s.cards.forEach(k=>{k.v.pause();k.v.removeAttribute('src');k.v.load();dropFilm(k.v);k.e.remove()});sets=sets.filter(x=>x!==s)};
const play=(s,k,on)=>{if(k.on===on)return;k.on=on;if(on){load(s,k);const p=k.v.play();p&&p.catch(e=>{if(e.name!=='NotAllowedError')k.on=false})}else k.v.pause()};
function warm(id,films=true){if(warmed[id]||id===cur)return;warmed[id]=1;const a=[new Image()];a[0].src=src(id,'site','webp');B[id].v.forEach(([c],i)=>{const m=new Image();m.src=src(id,c,'webp');a.push(m)});
  if(films&&!calm())[0,1,5].forEach(i=>fetch(src(id,B[id].v[i][0],'mp4'),{priority:'low'}).catch(()=>{}));warmed[id]=a}

/* ---- where a card stands ---- */
function place(s,k,now){let q=1,o=0;const dly=k.i*.045;
  if(s.t)q=outE(clamp((now-s.t)/1000/1.25-dly,0,1));if(s.out)o=inE(clamp((now-s.out)/1000/.46-dly*.5,0,1));
  const a=mod(k.i*STEP-ang-(1-q)*2.7+o*1.1),c=Math.cos(a),n=Math.sin(a),R=cw*(phone.matches?1.3:1.5)*(.12+.88*q)*(1+o*1.5);
  const x=n*R,z=(c-1)*R*1.02+o*120,y=(1-c)*-cw*.2+(1-q)*cw*.5-o*cw*.5,op=Math.min(1,q*2.2)*(1-o);
  k.e.style.transform=`perspective(1300px) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${(n*22).toFixed(2)}deg)`;k.e.style.opacity=op.toFixed(3);k.e.style.zIndex=Math.round(c*50)+60;
  const v=((1-c)*.27).toFixed(2);if(v!==k.veil)k.e.style.setProperty('--v',k.veil=v);
  return c}
/* reduced motion: a still fan, no videos */
function fan(){const s=sets[sets.length-1];if(!s)return;s.cards.forEach(k=>{let p=((k.i-Math.round(ang/STEP))%N+N)%N;if(p>N/2)p-=N;const a=Math.abs(p),sp=phone.matches?.34:.46;
  k.e.style.transform=`translate3d(${p*cw*sp}px,${a*a*cw*.028}px,0) rotate(${p*5}deg) scale(${1-a*.07})`;k.e.style.opacity=1;k.e.style.zIndex=20-a*2+(p>0?1:0);k.e.style.setProperty('--v',a*.1);play(s,k,false)})}

/* ---- the one loop ---- */
function frame(now){raf=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  if(drag&&drag.on){ang+=(drag.want-ang)*Math.min(1,dt*26)}
  else if(goto!==null){const d=goto-ang;ang+=d*(1-Math.exp(-dt*6.5));if(Math.abs(d)<.002){ang=goto;goto=null}}
  else{const go=held||now<wait?0:.5*(1-.88*Math.cos(ang*N));ang+=(go+boost)*dt}
  boost*=Math.exp(-dt*2.4);if(Math.abs(boost)<.004)boost=0;
  for(const s of sets.slice()){const f=s.cards.map(k=>[place(s,k,now),k]);
    if(s.out){if(now-s.out>640)kill(s);else s.cards.forEach(k=>play(s,k,false));continue}
    if(s.t&&now-s.t>1700)s.t=0;
    f.sort((a,b)=>b[0]-a[0]).forEach(([c,k],i)=>play(s,k,!held&&i<3&&c>.18));
    if(!s.t&&!s.all){s.all=1;s.cards.forEach(k=>load(s,k))}}
  disc.style.transform=`rotate(${(ang*57.2958).toFixed(2)}deg)`;
  if(!(held&&!boost&&goto===null&&!(drag&&drag.on)&&sets.length<2&&!(cur&&sets[0]&&sets[0].t)))wake()}
const wake=()=>{if(!raf&&seen&&!document.hidden&&!calm()){raf=requestAnimationFrame(frame)}};
const sleep=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=0;sets.forEach(s=>s.cards.forEach(k=>play(s,k,false)))};

/* ---- the floor the ring turns on ---- */
function floor(m){const g=disc.getContext('2d');g.clearRect(0,0,1200,1200);g.fillStyle=m;for(let r=120;r<590;r+=36){const n=Math.round(r*Math.PI*2/38),f=1-Math.pow(r/600,3);g.globalAlpha=.15+.6*f;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+r*.01;g.beginPath();g.arc(600+Math.cos(a)*r,600+Math.sin(a)*r,2.2+3.6*f,0,7);g.fill()}}}

/* ---- the page being read ---- */
function read(id){const b=B[id],olds=$$('.b2-set:not(.off)'),old=olds[0],s=mk('div','b2-set');s.style.setProperty('--m',b.m);
  s.innerHTML=`<div class="b2-shot"><b>${b.u}</b><img src="${src(id,'site','webp')}" width="1120" height="700" alt="The top of ${b.u}"><div class="b2-scan"></div></div><div class="b2-chips"><div class="b2-chip"><u>${b.c.map(c=>`<i style="background:${c}"></i>`).join('')}</u>Colours</div><div class="b2-chip"><em style="font-family:'b2-${id}',sans-serif;font-weight:${b.w}">Aa</em>Type</div><div class="b2-chip"><s style="border-top-left-radius:${b.r}px"></s>Corners</div></div>`;
  page.append(s);const sm=phone.matches,E='cubic-bezier(.16,1,.3,1)';
  if(calm()||!s.animate){$$('.b2-set').forEach(e=>e!==s&&e.remove());return}
  const T=sm?'':'rotateY(9deg) rotateX(2deg)';
  olds.forEach(e=>{e.classList.add('off');e.animate([{opacity:1,transform:T||'none'},{opacity:0,transform:`translate3d(-46px,0,0) ${T}`}],{duration:260,easing:'ease-in',fill:'forwards'}).finished.then(()=>e.remove(),()=>e.remove())});
  s.animate([{opacity:0,transform:`translate3d(0,44px,0) ${T}`},{opacity:1,transform:T||'none'}],{duration:620,delay:old?130:0,easing:E,fill:'backwards'});
  const t0=old?380:320,img=s.querySelector('img'),scan=s.querySelector('.b2-scan'),im=img.getBoundingClientRect(),W=img.offsetWidth,H=img.offsetHeight;
  scan.animate([{transform:'translate3d(0,-100%,0)',opacity:.55},{transform:'translate3d(0,205%,0)',opacity:.55,offset:.94},{transform:'translate3d(0,220%,0)',opacity:0}],{duration:820,delay:t0,easing:'cubic-bezier(.4,0,.5,1)'});
  /* each chip starts on the thing it was read from, as the line passes it */
  const at=e=>{let x=0,y=0,p=e;while(p&&p!==s){x+=p.offsetLeft;y+=p.offsetTop;p=p.offsetParent}return[x+e.offsetWidth/2,y+e.offsetHeight/2]},top=s.offsetHeight-H;
  const lift=(e,p,extra,d)=>{const[a,z]=at(e),dx=(sm?Math.max(p[0]*W,e.offsetWidth*.56):p[0]*W)-a,dy=top+p[1]*H-z;e.animate([{transform:`translate3d(${dx}px,${dy}px,0) scale(.3)`,opacity:0},{transform:`translate3d(${dx}px,${dy-14}px,0) scale(1.12)`,opacity:1,offset:.28},{transform:'none',opacity:1}],{duration:d||760,delay:t0+90+p[1]*560+extra,easing:'cubic-bezier(.3,.7,.2,1)',fill:'backwards'})};
  const ch=$$('.b2-chip',s);ch.forEach((e,i)=>lift(e,i===0?b.at[0]:i===1?b.ty:b.co,i*50));$$('u i',s).forEach((e,i)=>i&&e.animate([{transform:'translate3d(-60%,0,0) scale(.2)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:t0+560+i*110,easing:E,fill:'backwards'}))}

/* ---- pick a website ---- */
function pick(id,focus){if(id===cur)return;const first=!cur;cur=id;const b=B[id];
  tabs.forEach(t=>{const on=t.dataset.b===id;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;if(on&&focus)t.focus()});
  panel.setAttribute('aria-labelledby','b2-t-'+id);ring.setAttribute('aria-label',`Finished videos in ${b.n}'s brand. Use the left and right arrow keys to turn it.`);
  let g=$(`[data-g=${id}]`,tint);if(!g){g=mk('i');g.dataset.g=id;g.style.setProperty('--t1',b.t[0]);g.style.setProperty('--t2',b.t[1]);tint.append(g);g.offsetWidth}
  $$('i',tint).forEach(e=>e.classList.toggle('on',e===g));
  const now=performance.now();goto=null;boost=0;wait=0;
  if(calm()){sets.slice().forEach(kill);ang=0;sets.push(build(id));fan();floor(b.m);read(id);return}
  sets.forEach(s=>{if(!s.out)s.out=now});ang=Math.round(ang/(Math.PI*2))*Math.PI*2;const s=build(id);s.t=now+(first?0:170);sets.push(s);
  if(first)floor(b.m);else{disc.style.opacity=0;setTimeout(()=>{if(cur===id){floor(b.m);disc.style.opacity=1}},380)}
  read(id);wake()}

/* ---- hands on ---- */
tabs.forEach((t,i)=>{t.addEventListener('click',()=>pick(t.dataset.b));['pointerenter','focus'].forEach(e=>t.addEventListener(e,()=>warm(t.dataset.b)));
  t.addEventListener('keydown',e=>{const j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:4}[e.key];if(j===undefined)return;e.preventDefault();pick(tabs[(j+5)%5].dataset.b,true)})});
function step(d){if(calm()){ang+=d*STEP;fan();return}goto=(Math.round((goto===null?ang:goto)/STEP)+d)*STEP;boost=0;wait=performance.now()+4200;wake()}
ring.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();step(d)}});
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>step(+b.dataset.go)));
$('[data-hold]').addEventListener('click',e=>{held=!held;root.classList.toggle('held',held);e.currentTarget.setAttribute('aria-label',held?'Play the videos':'Pause the videos');if(held)sets.forEach(s=>s.cards.forEach(k=>play(s,k,false)));wake()});
ring.addEventListener('pointerdown',e=>{if(e.button)return;drag={x:e.clientX,y:e.clientY,a:ang,want:ang,on:false,id:e.pointerId,vx:0,px:e.clientX,pt:e.timeStamp}});
ring.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x;if(!drag.on){if(Math.abs(dx)<6)return;drag.on=true;drag.x=e.clientX;drag.a=ang;goto=null;boost=0;ring.setPointerCapture(e.pointerId);return}
  drag.want=drag.a-(e.clientX-drag.x)/(cw*1.25);const dt=e.timeStamp-drag.pt;if(dt>0){drag.vx=drag.vx*.6+.4*(e.clientX-drag.px)/dt;drag.px=e.clientX;drag.pt=e.timeStamp}wake()});
const drop=e=>{if(!drag||drag.id!==e.pointerId)return;if(drag.on){if(calm()){ang=Math.round(drag.want/STEP)*STEP;fan()}else{const v=e.timeStamp-drag.pt>90?0:-drag.vx*1000/(cw*1.25);if(Math.abs(v)>.5)boost=clamp(v,-7,7);else{goto=Math.round(ang/STEP)*STEP}wait=performance.now()+2600}}
  drag=null;wake()};ring.addEventListener('pointerup',drop);ring.addEventListener('pointercancel',drop);ring.addEventListener('dragstart',e=>e.preventDefault());
let sy=scrollY;addEventListener('scroll',()=>{const d=scrollY-sy;sy=scrollY;if(seen&&!held&&goto===null&&!drag)boost=clamp(boost+d*.0042,-2.6,2.6)},{passive:true});

/* ---- size, sight, start ---- */
const size=()=>{const c=rig.firstElementChild;cw=c?c.offsetWidth:cw;if(calm())fan()};new ResizeObserver(size).observe(ring);
new IntersectionObserver((es,_,e=es[es.length-1])=>{seen=e.isIntersecting;if(seen)wake();else sleep()},{rootMargin:'80px 0px'}).observe(panel);
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){o.disconnect();if(!cur)warm('stripe',false)}},{rootMargin:'1200px 0px'}).observe(panel);
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();pick('stripe');size()},{rootMargin:'0px 0px -18% 0px'}).observe(panel);
/* this page's own: once it's left behind, a film that hasn't all arrived stops, so on a poor signal what's on screen gets the connection. It's fetched again when the section is back (base.js does the same for the other films) */
new IntersectionObserver((es,_,e=es[es.length-1])=>{if(!e.isIntersecting)sets.forEach(s=>s.cards.forEach(k=>{const v=k.v,b=v.buffered;if(!v.src||b.length===1&&b.end(0)>v.duration-.2)return;v.pause();k.on=false;v.removeAttribute('src');v.load()}))},{rootMargin:'1800px 0px'}).observe(panel);
document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake());
const mode=()=>{root.classList.toggle('calm',calm());if(!cur)return;const id=cur;sleep();sets.slice().forEach(kill);cur=null;pick(id)};mq.addEventListener('change',mode);root.classList.toggle('calm',calm());
})();

/* ---- this page's own: the chat bar names the website that was picked ---- */
document.querySelectorAll('#brand2 [role=tab]').forEach(t=>t.addEventListener('click',()=>{if(window.SY&&SY.ask)SY.ask.type(`Make it look like ${t.dataset.b}.com.`)}));
