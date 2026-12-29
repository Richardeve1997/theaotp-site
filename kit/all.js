/* Made by _build.mjs from page-data.js, sec-layers.js, sec-brand.js, unlocked/buy.js, sec-kinds.js, sec-skill.js, sec-kit.js, sec-close.js, page.js, hover.js. Change those, not this. */
try{
window.KIT={"n":199,"types":[{"f":"show","t":"Stop the scroll","c":29,"show":["globe","domino","orb"]},{"f":"type","t":"Put words on screen","c":22,"show":["flap","fly-through","strike"]},{"f":"numbers","t":"Make a number land","c":26,"show":["price-tag","odometer","dot-map"]},{"f":"diagrams","t":"Explain how it works","c":23,"show":["seed","iceberg","river"]},{"f":"screens","t":"Show a screen","c":20,"show":["laptop","scroll-stop","handset"]},{"f":"lists","t":"Run through a list","c":15,"show":["board","tiles","wheel"]},{"f":"video","t":"Play a clip","c":14,"show":["film-ring","curved-wall","spiral"]},{"f":"proof","t":"Prove it","c":11,"show":["reviews","comments","wall"]},{"f":"changes","t":"Change the scene","c":22,"show":["tiles-turn","vault","page-lift"]},{"f":"space","t":"Move through space","c":9,"show":["tunnel","city","well"]},{"f":"closes","t":"Ask for something","c":8,"show":["booking","comment","profile"]}],"kinds":[{"t":"Explainer","s":[["maze","Most people are doing this the long way round.","The problem"],["fan-out","You give it one job, and it splits it up.","The idea"],["bridge","Here's how you get from here to there.","The steps"],["orb","Give it a second, and there's your answer.","The moment"],["seed","It starts tiny, and it keeps growing.","The point"]]},{"t":"List","s":[["flap-list","Forget last month's list. These are the ones now.","The hook"],["tiles","Email, calendar, docs. You've heard of those.","The set"],["wheel","Number one is the one I use every day.","The countdown"],["race","This one came from nowhere.","The surprise"],["comment","Comment the word and I'll send you the lot.","The ask"]]},{"t":"Product demo","s":[["unbox","Here's what's in it.","The reveal"],["laptop","Open it up, and there it is.","The look"],["click-through","One press, and it takes you there.","The how"],["handset","And it's on your phone too.","The extra"],["button","Go and try it.","The ask"]]},{"t":"Case study","s":[["pile-up","They were drowning in messages.","Before"],["switch","So we switched it on.","The change"],["line-chart","And this is what happened next.","The result"],["reviews","Here's what they said.","The proof"],["booking","Want the same? Book a call.","The ask"]]},{"t":"Tutorial","s":[["typed","Type this in, word for word.","Step one"],["file-drop","Then drop your files in.","Step two"],["screen","Look for this button here.","Step three"],["checklist","It works through the list for you.","Step four"],["seal","And you're done.","Finished"]]},{"t":"Story","s":[["ring-photo","I want to tell you about a mistake.","The person"],["plates","I was spinning far too many plates.","The trouble"],["domino","Then one small thing set off everything else.","The turn"],["year","So I showed up every day for a year.","The work"],["sky-mesh","And then it clicked.","The end"]]},{"t":"Opinion","s":[["shatter","Forget what you've been told about this.","The hook"],["iceberg","That's only the bit you can see.","The argument"],["scale-true","These two numbers aren't even close.","The evidence"],["balance","Weigh it up for yourself.","The other side"],["beam","This is the one that matters.","The line"]]},{"t":"Offer","s":[["bottleneck","Everything's waiting on one person.","The pain"],["lever","This one small thing does the heavy lifting.","The fix"],["price-tag","And I've cut the price.","The price"],["countdown","It's only on until Friday.","The deadline"],["keys","So press this.","The ask"]]}],"prices":[{"n":"The AOTP Motion Kit","d":"once","p":"$49","v":49,"us":1},{"n":"AI Fire video skill pack","d":"11 Claude skills, once","p":"$99","v":99},{"n":"GSAP Vault","d":"website effects and templates, once","p":"£99","v":132},{"n":"Submagic Starter","d":"caption app, a year billed yearly","p":"$144","v":144},{"n":"Envato Elements Core","d":"stock templates, a year","p":"$198","v":198},{"n":"Magic UI Pro","d":"website components, once","p":"$199","v":199},{"n":"Aceternity UI All-Access","d":"website components, once","p":"$199","v":199},{"n":"React Bits Pro","d":"website components, once","p":"$249","v":249}]};
}catch(e){setTimeout(()=>{throw e})}
try{
(()=>{
const sec=document.getElementById('layers2');if(!sec)return;
const pic=sec.querySelector('img'),gone=()=>{sec.hidden=true;document.dispatchEvent(new Event('kit:height'))};if(pic.complete&&!pic.naturalWidth&&pic.currentSrc)gone();else pic.addEventListener('error',gone,{once:true});
const film=document.getElementById('l2-film'),v=document.getElementById('l2-video'),li=[...document.querySelectorAll('#l2-labels li')],btn=document.getElementById('l2-pause');
const calm=matchMedia('(prefers-reduced-motion:reduce)'),tall=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait),(orientation:landscape) and (max-height:560px)');
const LIT=[[1.55,2.02],[1.9,2.37],[2.25,2.72],[2.6,3.07],[2.95,14.1]];
const light=t=>li.forEach((e,i)=>e.classList.toggle('on',t>=LIT[i][0]&&t<LIT[i][1]));
let near=false,seen=false,held=false,raf=0;
const load=()=>{if(!near||calm.matches)return;const s=tall.matches?'media/layers-tall.mp4':'media/layers-wide.mp4';if(v.dataset.s===s)return;const t=v.currentTime||0;v.dataset.s=s;v.classList.remove('on');v.src=s;if(t)v.addEventListener('loadedmetadata',()=>{v.currentTime=t},{once:true})};
const tick=()=>{raf=0;if(v.paused)return;light(v.currentTime);raf=requestAnimationFrame(tick)};
const go=()=>{if(calm.matches){v.pause();light(2.96);return}load();if(seen&&!held&&!document.hidden){const p=v.play();p&&p.catch(()=>{})}else v.pause()};
v.addEventListener('playing',()=>{v.classList.add('on');if(!raf)raf=requestAnimationFrame(tick)});
btn.addEventListener('click',()=>{held=!held;btn.classList.toggle('off',held);btn.setAttribute('aria-label',held?'Play the film':'Pause the film');go()});
new IntersectionObserver(e=>{near=e[e.length-1].isIntersecting;load()},{rootMargin:'120% 0px'}).observe(film);
new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;go()},{threshold:.18}).observe(film);
document.addEventListener('visibilitychange',go);tall.addEventListener('change',()=>{load();go()});calm.addEventListener('change',go);
let q=0;const lift=()=>{q=0;if(calm.matches){film.style.transform='';return}const r=sec.getBoundingClientRect(),h=innerHeight;if(r.top>h||r.bottom<0)return;const u=Math.min(1,Math.max(0,(h-r.top)/(h*.95))),k=1-Math.pow(1-u,3);film.style.transform=`translate3d(0,${((1-k)*70).toFixed(1)}px,0) scale(${(.93+.07*k).toFixed(4)})`};
const ask=()=>{if(!q)q=requestAnimationFrame(lift)};addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);ask();go();
})();
}catch(e){setTimeout(()=>{throw e})}
try{
(()=>{
const root=document.getElementById('brand2');if(!root)return;
const $=(s,e=root)=>e.querySelector(s),$$=(s,e=root)=>[...e.querySelectorAll(s)],mk=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e};
const mq=matchMedia('(prefers-reduced-motion: reduce)'),calm=()=>mq.matches||document.documentElement.classList.contains('still');
const phone=matchMedia('(max-width:760px) and (min-height:561px),(max-width:1000px) and (orientation:portrait)');
const VA=['vault','Rich talking, with a safe that shuts on your keys'],TU=['turn','A dial turned from 0 to 7'];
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
const AT=c=>({globe:34,year:40,switch:26,extrude:12,flap:20,turn:10})[c]??(c.endsWith('F')?8:28);
const N=6,STEP=Math.PI*2/N,src=(b,c,x)=>`brands2/${b}/${c}.${x}`;
const rig=$('.b2-rig'),ring=$('.b2-ring'),page=$('.b2-page'),disc=$('.b2-floor canvas'),tint=$('.b2-tint'),tabs=$$('[role=tab]'),panel=$('.b2-stage');
const clamp=(x,a,b)=>x<a?a:x>b?b:x,outE=u=>1-Math.pow(1-u,4),inE=u=>u*u*u,mod=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a};
let cur=null,sets=[],ang=0,boost=0,goto=null,held=false,wait=0,seen=false,raf=0,last=0,drag=null,cw=300,warmed={};

function build(id){const s={id,t:0,out:0,cards:B[id].v.map(([c,label],i)=>{const e=mk('figure','b2-card'),im=mk('img'),v=newFilm(true),f=face(v,()=>f.classList.add('on'));im.alt=label;im.decoding='async';im.src=src(id,c,'webp');
  v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.preload='none';v.tabIndex=-1;v.disablePictureInPicture=true;
  e.append(im,f);e.style.setProperty('--t2',B[id].t[1]);e.style.setProperty('--p',AT(c)+'%');e.style.opacity=0;rig.append(e);return{e,v,c,i,on:false}})};return s}
const load=(s,k)=>{if(!k.v.src){k.v.src=src(s.id,k.c,'mp4');k.v.preload='auto'}};
const kill=s=>{s.cards.forEach(k=>{k.v.pause();k.v.removeAttribute('src');k.v.load();dropFilm(k.v);k.e.remove()});sets=sets.filter(x=>x!==s)};
const play=(s,k,on)=>{if(k.on===on)return;k.on=on;if(on){load(s,k);const p=k.v.play();p&&p.catch(e=>{if(e.name!=='NotAllowedError')k.on=false})}else k.v.pause()};
function warm(id,films=true){if(warmed[id]||id===cur)return;warmed[id]=1;const a=[new Image()];a[0].src=src(id,'site','webp');B[id].v.forEach(([c],i)=>{const m=new Image();m.src=src(id,c,'webp');a.push(m)});
  if(films&&!calm())[0,1,5].forEach(i=>fetch(src(id,B[id].v[i][0],'mp4'),{priority:'low'}).catch(()=>{}));warmed[id]=a}

function place(s,k,now){let q=1,o=0;const dly=k.i*.045;
  if(s.t)q=outE(clamp((now-s.t)/1000/1.25-dly,0,1));if(s.out)o=inE(clamp((now-s.out)/1000/.46-dly*.5,0,1));
  const a=mod(k.i*STEP-ang-(1-q)*2.7+o*1.1),c=Math.cos(a),n=Math.sin(a),R=cw*(phone.matches?1.3:1.5)*(.12+.88*q)*(1+o*1.5);
  const x=n*R,z=(c-1)*R*1.02+o*120,y=(1-c)*-cw*.2+(1-q)*cw*.5-o*cw*.5,op=Math.min(1,q*2.2)*(1-o);
  k.e.style.transform=`perspective(1300px) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${(n*22).toFixed(2)}deg)`;k.e.style.opacity=op.toFixed(3);k.e.style.zIndex=Math.round(c*50)+60;
  const v=((1-c)*.27).toFixed(2);if(v!==k.veil)k.e.style.setProperty('--v',k.veil=v);
  return c}
function fan(){const s=sets[sets.length-1];if(!s)return;s.cards.forEach(k=>{let p=((k.i-Math.round(ang/STEP))%N+N)%N;if(p>N/2)p-=N;const a=Math.abs(p),sp=phone.matches?.34:.46;
  k.e.style.transform=`translate3d(${p*cw*sp}px,${a*a*cw*.028}px,0) rotate(${p*5}deg) scale(${1-a*.07})`;k.e.style.opacity=1;k.e.style.zIndex=20-a*2+(p>0?1:0);k.e.style.setProperty('--v',a*.1);play(s,k,false)})}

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

function floor(m){const g=disc.getContext('2d');g.clearRect(0,0,1200,1200);g.fillStyle=m;for(let r=120;r<590;r+=36){const n=Math.round(r*Math.PI*2/38),f=1-Math.pow(r/600,3);g.globalAlpha=.15+.6*f;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+r*.01;g.beginPath();g.arc(600+Math.cos(a)*r,600+Math.sin(a)*r,2.2+3.6*f,0,7);g.fill()}}}

function read(id){const b=B[id],olds=$$('.b2-set:not(.off)'),old=olds[0],s=mk('div','b2-set');s.style.setProperty('--m',b.m);
  s.innerHTML=`<div class="b2-shot"><b>${b.u}</b><img src="${src(id,'site','webp')}" width="1120" height="700" alt="The top of ${b.u}"><div class="b2-scan"></div></div><div class="b2-chips"><div class="b2-chip"><u>${b.c.map(c=>`<i style="background:${c}"></i>`).join('')}</u>Colours</div><div class="b2-chip"><em style="font-family:'b2-${id}',sans-serif;font-weight:${b.w}">Aa</em>Type</div><div class="b2-chip"><s style="border-top-left-radius:${b.r}px"></s>Corners</div></div>`;
  page.append(s);const sm=phone.matches,E='cubic-bezier(.16,1,.3,1)';
  if(calm()||!s.animate){$$('.b2-set').forEach(e=>e!==s&&e.remove());return}
  const T=sm?'':'rotateY(9deg) rotateX(2deg)';
  olds.forEach(e=>{e.classList.add('off');e.animate([{opacity:1,transform:T||'none'},{opacity:0,transform:`translate3d(-46px,0,0) ${T}`}],{duration:260,easing:'ease-in',fill:'forwards'}).finished.then(()=>e.remove(),()=>e.remove())});
  s.animate([{opacity:0,transform:`translate3d(0,44px,0) ${T}`},{opacity:1,transform:T||'none'}],{duration:620,delay:old?130:0,easing:E,fill:'backwards'});
  const t0=old?380:320,img=s.querySelector('img'),scan=s.querySelector('.b2-scan'),im=img.getBoundingClientRect(),W=img.offsetWidth,H=img.offsetHeight;
  scan.animate([{transform:'translate3d(0,-100%,0)',opacity:.55},{transform:'translate3d(0,205%,0)',opacity:.55,offset:.94},{transform:'translate3d(0,220%,0)',opacity:0}],{duration:820,delay:t0,easing:'cubic-bezier(.4,0,.5,1)'});
  const at=e=>{let x=0,y=0,p=e;while(p&&p!==s){x+=p.offsetLeft;y+=p.offsetTop;p=p.offsetParent}return[x+e.offsetWidth/2,y+e.offsetHeight/2]},top=s.offsetHeight-H;
  const lift=(e,p,extra,d)=>{const[a,z]=at(e),dx=(sm?Math.max(p[0]*W,e.offsetWidth*.56):p[0]*W)-a,dy=top+p[1]*H-z;e.animate([{transform:`translate3d(${dx}px,${dy}px,0) scale(.3)`,opacity:0},{transform:`translate3d(${dx}px,${dy-14}px,0) scale(1.12)`,opacity:1,offset:.28},{transform:'none',opacity:1}],{duration:d||760,delay:t0+90+p[1]*560+extra,easing:'cubic-bezier(.3,.7,.2,1)',fill:'backwards'})};
  const ch=$$('.b2-chip',s);ch.forEach((e,i)=>lift(e,i===0?b.at[0]:i===1?b.ty:b.co,i*50));$$('u i',s).forEach((e,i)=>i&&e.animate([{transform:'translate3d(-60%,0,0) scale(.2)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:t0+560+i*110,easing:E,fill:'backwards'}))}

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

const size=()=>{const c=rig.firstElementChild;cw=c?c.offsetWidth:cw;if(calm())fan()};new ResizeObserver(size).observe(ring);
new IntersectionObserver((es,_,e=es[es.length-1])=>{seen=e.isIntersecting;if(seen)wake();else sleep()},{rootMargin:'80px 0px'}).observe(panel);
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){o.disconnect();if(!cur)warm('stripe',false)}},{rootMargin:'1200px 0px'}).observe(panel);
new IntersectionObserver((es,o)=>{if(!es[es.length-1].isIntersecting)return;o.disconnect();pick('stripe');size()},{rootMargin:'0px 0px -18% 0px'}).observe(panel);
document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake());
const mode=()=>{root.classList.toggle('calm',calm());if(!cur)return;const id=cur;sleep();sets.slice().forEach(kill);cur=null;pick(id)};mq.addEventListener('change',mode);root.classList.toggle('calm',calm());
})();
}catch(e){setTimeout(()=>{throw e})}
try{
(() => {
  const LIVE = 'https://theaotp-gate.theaotp.workers.dev';
  let port = '';
  try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) port = localStorage.getItem('aotp_local_api') || ''; } catch (e) {}
  const API = /^\d{2,5}$/.test(port) ? 'http://localhost:' + port : LIVE;

  const KEY = 'aotp_kit_browser';
  const url64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const kept = () => { try { return (localStorage.getItem(KEY) || '').match(/^[A-Za-z0-9_-]{43}$/) ? localStorage.getItem(KEY) : ''; } catch (e) { return ''; } };
  let mine = '';
  function secret() {
    mine = kept() || mine || url64(crypto.getRandomValues(new Uint8Array(32)));
    try { localStorage.setItem(KEY, mine); } catch (e) {}
    return mine;
  }
  // What goes to the checkout: the secret's hash, so the page can open in this browser when Stripe sends the buyer back.
  // Nothing when the browser can't keep a secret. The worker then lets in the first browser that comes back.
  async function seal() {
    try {
      const text = secret();
      return kept() ? url64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))) : undefined;
    } catch (e) { return undefined; }
  }

  // The Reel that sent them, from the link they came in on: /f.js keeps its code. Nothing else that script knows goes along.
  function reel() {
    try {
      const { src } = window.aotpCtx();
      return typeof src === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(src) ? src : undefined;
    } catch (e) { return undefined; }
  }

  const SOON = "The checkout isn't open yet. Please check back soon.";
  const NOTES = {
    503: SOON, 400: SOON, 404: SOON,  // 400 and 404 are what a worker without the kit in it answers
    429: "That's a lot of tries in a row. Wait a minute, then press it again.",
    0: "The checkout didn't open, and you haven't been charged. Please try again in a minute.",
  };
  // An answer that takes too long is given up on. AbortSignal.timeout would say it shorter, but Safari before 16 and Chrome before 103 don't have it.
  const within = (ms) => { const stop = new AbortController(); setTimeout(() => stop.abort(), ms); return stop.signal; };
  // What became of the press, kept beside the press itself in the site's own count (/f.js): the checkout opened, it didn't and why, or they came back
  // without paying. The tab remembers when they left. The unlocked page counts nobody, so for someone who paid it's only forgotten.
  const AWAY = 'aotp_kit_away';
  const count = (what) => { try { window.aotpEvent('click', 'checkout:' + what); } catch (e) {} };
  addEventListener('pageshow', () => {
    let left = 0;
    try { left = Number(sessionStorage.getItem(AWAY)); sessionStorage.removeItem(AWAY); } catch (e) {}
    if (left) count('back after ' + Math.round((Date.now() - left) / 1000) + ' s');
  });
  let busy = false;

  // The checkout is asked for before anybody presses, as soon as a buy button is near the screen, so the press goes straight to Stripe's page. Asked
  // for at the press, it's two to three seconds on a phone before Stripe's own page even starts to load.
  // One that failed, or that has been waiting for most of the day Stripe keeps a checkout open, is asked for again at the press.
  let next = null;
  async function ask() {
    try {
      const body = JSON.stringify({ browser: await seal(), src: reel() });
      const res = await fetch(API + '/kit/checkout', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, signal: within(15000) });
      const { url } = await res.json().catch(() => ({}));
      return res.ok && url ? { url } : { why: String(res.status), note: NOTES[res.status] };
    } catch (e) { return { why: e && e.name === 'AbortError' ? 'too slow' : 'no answer' }; }
  }
  function ready() {
    if (!next || Date.now() - next.at > 20 * 3600 * 1000) next = { at: Date.now(), answer: ask() };
    return next.answer;
  }
  // A browser without IntersectionObserver asks at the press.
  function watch() {
    if (typeof IntersectionObserver !== 'function') return;
    const eye = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      eye.disconnect(); ready();
      const line = document.createElement('link'); line.rel = 'preconnect'; line.href = 'https://checkout.stripe.com'; document.head.append(line);
    }, { rootMargin: '150% 0px' });
    document.querySelectorAll('[data-buy]').forEach((b) => eye.observe(b));
  }

  async function buy(button) {
    if (busy) return;
    busy = true;
    const near = (button && button.closest('[data-buybox]')) || document, note = near.querySelector('[data-buynote]');
    if (note && !('was' in note.dataset)) note.dataset.was = note.textContent;  // the page's own line, put back whenever there's nothing to say
    const say = (text) => { if (note) note.textContent = text || note.dataset.was; };
    const label = button && button.innerHTML, wide = button && button.style.minWidth;
    if (button) {
      button.style.minWidth = button.offsetWidth + 'px';  // the button keeps its size while its words change
      button.setAttribute('aria-busy', 'true');
      button.textContent = 'Opening the checkout';
    }
    say('');
    const back = () => {
      busy = false;
      if (!button) return;
      button.innerHTML = label;
      button.style.minWidth = wide;
      button.removeAttribute('aria-busy');
    };
    // Coming back with the browser's back button shows this page as it was left, so put the button right again.
    let stuck;
    addEventListener('pageshow', (event) => { if (event.persisted) { clearTimeout(stuck); back(); ready(); } }, { once: true });
    const early = next;
    let got = await ready();
    if (!got.url && early === next) { next = null; got = await ready(); }
    next = null;  // the next press gets a checkout of its own: this one may be paid by then
    if (got.url) {
      try { sessionStorage.setItem(AWAY, Date.now()); } catch (e) {}
      count('opened'); location.assign(got.url);
      stuck = setTimeout(back, 12000);  // still here: they stopped Stripe's page from loading, so the button works again
      return;
    }
    count('failed ' + got.why); say(got.note || NOTES[0]);
    back();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();

  window.AOTPKit = { API, buy, secret, been: () => Boolean(kept()) };
})();
}catch(e){setTimeout(()=>{throw e})}
try{
(()=>{
const box=document.getElementById('ki'),K=window.KIT&&KIT.kinds;if(!box||!K)return;
const root=document.documentElement,sec=box.closest('section'),still=root.classList.contains('still'),small=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)'),flat=matchMedia('(orientation:landscape) and (max-height:560px)');
const N=K.length,FW=1280,FH=932,AR=FW/FH,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ramp=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};

const CUT={maze:[.7,1.3],'fan-out':[.6,1],bridge:[.9,1.35],orb:[1.2,1.3],seed:[1,1.45],'flap-list':[1.5,1],tiles:[.75,1],wheel:[.4,1.1],race:[.3,1],comment:[.35,1],unbox:[.45,1.1],laptop:[.25,1.1],'click-through':[1.9,1.2],handset:[.25,1.1],button:[.35,1],
'pile-up':[2.9,1.5],switch:[.2,1],'line-chart':[.35,1],reviews:[.45,1.2],booking:[.5,1.5],typed:[.45,1],'file-drop':[.45,1.6],screen:[.6,1.1],checklist:[.5,1],seal:[.2,1],'ring-photo':[.7,1],plates:[.8,1],domino:[.35,1.25],year:[.6,1.35],'sky-mesh':[.35,1],
shatter:[.4,1.1],iceberg:[.7,1.5],'scale-true':[.7,1.1],balance:[1,1.3],beam:[.3,1],bottleneck:[.8,1.1],lever:[.45,1],'price-tag':[.6,1.1],countdown:[.8,1.3],keys:[.35,1.1]};
const DEEP=new Set(['switch','line-chart','typed','year','scale-true','price-tag','keys']);
const VIEW={Explainer:{n:'seed',x:.64,y:.53,z:1.12,hide:['#fff',64.5,39,32.5,20]},List:{n:'flap-list',x:.1207,wide:.155,z:.98,span:.1084},'Product demo':{n:'unbox',x:.735,wide:.742,z:.96},'Case study':{n:'switch',x:.566,wide:.535,hide:['var(--sign)',78,0,0,0]},
Tutorial:{n:'checklist',x:.122,wide:.094,y:.5725,z:1.36},Story:{n:'year',x:.715,wide:.72},Opinion:{n:'shatter',x:.775,z:1.4},Offer:{n:'keys',x:.747,hide:['var(--sign)',78,0,0,0]}};
const view=k=>({n:k.s[0][0],x:.5,y:.5,z:1,...VIEW[k.t]});

const LINK=new Set("the a about on and that in from to set does far every aren't been you I for".split(' ')),LONG=27;
const pieces=line=>line.match(/[^.?!]+[.?!]*/g).flatMap(q=>{const s=q.trim(),w=s.split(' ');if(s.length<=LONG)return[w];let at=1,best=1e9;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' ').length,b=s.length-a-1,c=Math.abs(a-b)+(Math.max(a,b)>LONG?40:0)-(w[i-1].endsWith(',')?12:LINK.has(w[i])?10:0);if(c<best){best=c;at=i}}return[w.slice(0,at),w.slice(at)]});
const shot=([film,line,what])=>{const p=pieces(line),n=p.flat().length,d=clamp(.5+.2*n,2,2.6),z=p.flat().map(w=>w.length+2.2),sum=z.reduce((a,b)=>a+b);let u=.1;const at=z.map(q=>{const r=u;u+=q/sum*(d-.4);return r});return{film,line,what,p,at,d}};
const E=K.map(k=>k.s.map(shot));

box.classList.toggle('calm',still);
box.innerHTML=`<div class="ki-row" role="tablist" aria-labelledby="h-kinds">${K.map((k,i)=>`<button class="ks" type="button" role="tab" id="ki-${i}" aria-controls="ki-said" aria-selected="${!i}" tabindex="${i?-1:0}"><span class="ks-w" aria-hidden="true"><span><img alt="" decoding="async">${view(k).hide?'<i></i>':''}</span></span><span class="ks-s" aria-hidden="true"><span class="ks-f"><canvas></canvas></span><span class="ks-c"><span class="ln"></span></span></span><span class="ks-n"><span>${k.t}</span></span><span class="ks-b" aria-hidden="true"><span class="ks-g">${'<i><b></b></i>'.repeat(k.s.length)}</span><em></em></span></button>`).join('')}</div>
<button class="ki-hold" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pa" d="M9 6.500v11M15 6.500v11"/><path class="pl" d="M9 6v12l9-6z"/><path class="nx" d="M9.500 6 15.500 12l-6 6"/></svg></button><div class="ki-said" id="ki-said" role="tabpanel"></div>`;
const row=box.firstElementChild,hold=box.querySelector('.ki-hold'),said=box.querySelector('.ki-said');
const S=[...row.children].map((el,i)=>{const q=s=>el.querySelector(s);return{i,el,w:q('.ks-w'),pan:q('.ks-w>span'),img:q('img'),over:q('.ks-w i'),s:q('.ks-s'),f:q('.ks-f'),cv:q('canvas'),c:q('.ks-c'),ln:q('.ln'),n:q('.ks-n'),b:q('.ks-b'),seg:[...el.querySelectorAll('.ks-g b')],em:q('em'),o:still?+!i:1/N,v:0,y:0,vy:0,pic:0,key:''}});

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

const pics={},pic=n=>{if(!pics[n]){const i=new Image();i.src=`loops/${n}.webp`;pics[n]=i;i.decode().then(()=>{i.ok=true;if(still)paint()},()=>{})}return pics[n]};
const P=still?[]:[0,1].map(()=>{const v=window.newFilm?newFilm(true):document.createElement('video'),p={v,n:'',ready:false,fresh:false,used:false,calls:false,at:0};v.muted=v.defaultMuted=v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
 v.addEventListener('loadedmetadata',()=>{v.currentTime=(CUT[p.n]||[0])[0]});v.addEventListener('seeked',()=>{p.ready=p.fresh=true});
 if(v.requestVideoFrameCallback){const f=()=>{p.fresh=p.calls=true;v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f)}return p});
const load=(p,n)=>{if(p.n===n&&!p.v.error){if(p.used){p.used=p.ready=false;p.v.currentTime=(CUT[n]||[0])[0]}return}p.n=n;p.ready=p.fresh=p.used=false;p.v.src=`loops/${n}.mp4`;p.v.load()};
let k=0,t=0,wait=0,cur=null,going=false,shown=false,ci=-1,wi=-1;
const E1=()=>E[open][k],after=()=>k+1<E[open].length?E[open][k+1]:E[(open+1)%N][0];
const put=im=>{const s=S[open],c=s.cv;if(c.width!==FW){c.width=FW;c.height=FH}const g=c.getContext('2d');g.drawImage(im,0,0,FW,FH);
 g.globalCompositeOperation='lighter';g.fillStyle='rgb(2,1,1)';g.fillRect(0,0,FW,FH);g.globalCompositeOperation='source-over';if(!shown){shown=true;s.f.classList.toggle('deep',DEEP.has(E1().film));if(!still)dress()}};

const words=()=>{const s=S[open],e=E1();if(still){if(ci!==0){ci=0;s.ln.innerHTML=e.p.map(p=>`<span>${p.join(' ')}</span>`).join(' ')}return}
 let w=0;while(w+1<e.at.length&&t>=e.at[w+1])w++;if(w===wi&&ci>=0)return;let c=0,a=0;while(w>=a+e.p[c].length)a+=e.p[c++].length;
 if(c!==ci){ci=c;s.ln.innerHTML=e.p[c].map(q=>`<u>${q}</u>`).join('')}wi=w;[...s.ln.children].forEach((u,j)=>u.className=j+a<w?'said':j+a===w?'now':'')};

const dress=()=>{const s=S[open];ci=wi=-1;s.em.textContent=E1().what;s.seg.forEach((b,j)=>b.style.transform=`scaleX(${still?+(j<=k):+(j<k)})`);words()};
const cut=()=>{const e=E1();t=wait=0;going=shown=false;pic(e.film);if(still){dress();paint();return}if(!S[open].pic)dress();
 const p=P.find(q=>q.n===e.film)||P.find(q=>q!==cur);if(cur&&cur!==p)cur.v.pause();load(p,e.film);cur=p};
const paint=()=>{const i=pic(E1().film);if(i.ok){put(i);S[open].pic=1;draw()}};
const film=()=>{const e=E1();if(cur.ready&&!going){going=true;cur.used=true;cur.v.playbackRate=(CUT[e.film]||[0,1])[1];cur.v.play().catch(()=>{if(cur.n===e.film&&going){cur.fresh=false;cur.calls=true;if(pic(e.film).ok)put(pic(e.film))}});const o=P.find(q=>q!==cur),n=after().film;if(o.n!==n)setTimeout(()=>{if(going&&after().film===n&&o!==cur)load(o,n)},200);else load(o,n);pic(n)}
 if(going&&(cur.fresh||!cur.calls&&Math.abs(cur.v.currentTime-cur.at)>.03)&&cur.v.readyState>=2&&!cur.v.seeking){cur.fresh=false;cur.at=cur.v.currentTime;put(cur.v)}};

let on=false,held=false,born=0,raf=0,last=0;
const tell=()=>{said.innerHTML=`<ol>${E[open].map(e=>`<li>${e.what}: ${e.line}</li>`).join('')}</ol>`;said.setAttribute('aria-labelledby','ki-'+open)};
const label=()=>{hold.setAttribute('aria-label',still?'Next shot':held?'Play the video':'Pause the video');box.classList.toggle('held',held)};
const go=(i,by)=>{i=(i+N)%N;if(by&&held){held=false;label()}if(i===open){if(by)run();return}
 S[open].el.setAttribute('aria-selected','false');S[open].el.tabIndex=-1;open=i;k=0;S[i].el.setAttribute('aria-selected','true');S[i].el.tabIndex=0;tell();
 if(still)S.forEach(s=>{s.o=+(s.i===open);s.pic=0});S[i].pic=0;cut();if(still)draw();else run()};
const next=()=>{if(k+1<E[open].length){k++;cut()}/* someone using the keyboard keeps the one they're on */else if(row.querySelector(':focus-visible')){k=0;cut()}else{under=-1;go(open+1)}};

const tick=now=>{raf=0;const dt=clamp((now-last)/1000,0,.1);last=now;let busy=false;
 if(born){const age=(now-born)/1000,wide=age>.5;
  for(const s of S){const to=wide||G.ph?+(s.i===open):1/N;if(s.o!==to||s.v){[s.o,s.v]=spring(s.o,s.v,to,FAST,dt);if(Math.abs(s.o-to)<4e-4&&Math.abs(s.v)<4e-3){s.o=to;s.v=0}else busy=true}
   if(s.y||s.vy){if(age>s.i*.045){[s.y,s.vy]=spring(s.y,s.vy,0,7.5,dt);if(Math.abs(s.y)<.2&&Math.abs(s.vy)<2)s.y=s.vy=0}if(s.y)busy=true}
   if(s.i!==open&&s.pic&&s.o<.1){s.pic=0;s.cv.width=s.cv.height=0}}
  if(!wide)busy=true;
  if(wide&&!held&&cur){const e=E1();film();wait+=dt;
   if(!shown&&(cur.v.error||wait>(S[open].pic?.35:.7))&&pic(e.film).ok)put(pic(e.film));
   if(shown){t+=dt;S[open].pic=Math.min(1,S[open].pic+dt/.16);words();S[open].seg[k].style.transform=`scaleX(${clamp(t/e.d).toFixed(4)})`;punch=.03*Math.pow(1-clamp(t/.55),3);if(t>=e.d)next()}}}
 draw();if(on&&!document.hidden&&(busy||!held))raf=requestAnimationFrame(tick)};
const run=()=>{if(still||raf||!on||document.hidden)return;last=performance.now();if(going&&!held)cur.v.play().catch(()=>{});raf=requestAnimationFrame(tick)};
const rest=()=>{if(raf)cancelAnimationFrame(raf);raf=0;if(cur)cur.v.pause()};

let under=-1,hx=0,hy=0,ht=0,far=0,hz=0;
row.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||G.ph||!born)return;const d=hz?Math.hypot(e.clientX-hx,e.clientY-hy):0;if(e.timeStamp-hz>400)far=0;far+=d;hx=e.clientX;hy=e.clientY;hz=e.timeStamp;
 if(far<10)return;let x=e.clientX-row.getBoundingClientRect().left,i=-1;for(const s of S){const w=G.shut+(G.open-G.shut)*s.o;if(x>=0&&x<=w){i=s.i;break}x-=w+G.g}
 if(i!==under){clearTimeout(ht);under=i;if(i>=0&&i!==open)ht=setTimeout(()=>{if(under===i)go(i,'mouse')},110)}});
row.addEventListener('pointerleave',()=>{clearTimeout(ht);under=-1;hz=0});
row.addEventListener('click',e=>{const s=S.find(q=>q.el.contains(e.target));if(!s||s.i===open)return;clearTimeout(ht);go(s.i,'click');
 if(G.ph){const top=row.getBoundingClientRect().top+s.i*(G.shut+G.g);if(top<8)scrollBy({top:top-76,behavior:still?'auto':'smooth'})}});
row.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key],i=e.key==='Home'?0:e.key==='End'?N-1:d?(open+d+N)%N:-1;if(i<0||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();go(i,'keys');S[i].el.focus({preventScroll:true})});
hold.addEventListener('click',()=>{if(still){k=(k+1)%E[open].length;cut();return}held=!held;label();if(held){if(cur)cur.v.pause()}else run()});

measure();/* side by side they arrive all the same width, stepping down like stairs, then the first one opens. On a phone it's open from the start */
if(!still){S.forEach(s=>{s.y=G.ph?20+8*s.i:G.H*(.12+.05*s.i);if(G.ph)s.o=+!s.i});draw()}
label();tell();document.fonts.ready.then(measure);let rw=0;addEventListener('resize',()=>{cancelAnimationFrame(rw);rw=requestAnimationFrame(measure)});
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();for(const s of S){const n=view(K[s.i]).n,i=s.img;i.onload=()=>{const f=()=>s.w.classList.add('in');i.decode?i.decode().then(f,f):f()};i.src=`loops/${n}.webp`}cut();if(!still)load(P.find(q=>q!==cur),after().film)},{rootMargin:'1100px'}).observe(box);
if(!still){new IntersectionObserver((es,_,e=es[es.length-1])=>{on=e.isIntersecting;if(on){if(!born)born=performance.now();run()}else rest()},{rootMargin:'-10% 0px -16% 0px'}).observe(box);document.addEventListener('visibilitychange',()=>document.hidden?rest():run())}
})();
}catch(e){setTimeout(()=>{throw e})}
try{
(()=>{
const box=document.getElementById('skill');if(!box)return;
const cv=box.querySelector('.sk-tl canvas'),mg=cv.getContext('2d'),flat=document.createElement('canvas'),fg=flat.getContext('2d'),steps=box.querySelector('.sk-steps'),li=[...steps.querySelectorAll('li')],stage=box.querySelector('.sk-stage'),wrap=box.querySelector('.sk-tl'),fall=box.querySelector('.sk-fall'),outro=box.querySelector('.sk-out');let g=mg;
const still=document.documentElement.classList.contains('still'),mq=matchMedia('(max-width:760px) and (min-height:561px),(max-width:1000px) and (orientation:portrait)');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,mv=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,out=u=>1-Math.pow(1-u,4),back=u=>1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2);
const W='Number .1 .31|one, .4 .57|think .73 .96|way 1.13 1.4|bigger 1.45 1.66|than 1.69 1.82|emails. 1.9 2.22|He 2.5 2.64|stressed 2.66 2.98|that 3.01 3.13|most 3.26 3.47|people 3.52 3.76|are 3.83 3.9|still 4.01 4.25|using 4.34 4.54|this 4.55 4.69|for 4.71 4.82|email. 4.88 5.1|But 5.29 5.38|what 5.41 5.51|they 5.53 5.65|should 5.74 5.95|be 6 6.09|doing 6.12 6.35|is 6.42 6.49|setting 6.54 6.77|up 6.8 6.88|several 7.1 7.45|parallel 7.52 7.94|agents 8.01 8.27|to 8.32 8.41|run, 8.48 8.67|to 9 9.09|build 9.19 9.51|and 9.56 9.63|automate 9.72 10.03|workflows 10.08 10.55|end 10.57 10.83|to 10.89 10.94|end. 11.02 11.2|And 11.45 11.54|the 11.58 11.66|sky 11.7 12|really 12.09 12.37|is 12.47 12.58|the 12.61 12.7|limit 12.73 12.93|here. 12.98 13.2'.split('|').map(s=>{const a=s.split(' ');return{w:a[0],s:+a[1],e:+a[2]}});
const CH=[];W.forEach((q,i)=>{const c=CH[CH.length-1],p=W[i-1];if(!c||c.i.length>2||/[.,]$/.test(p.w)||q.s-p.e>.3)CH.push({i:[i],s:q.s,e:q.e});else{c.i.push(i);c.e=q.e}});
const VO='cnuswtxztpqogfgpvmkhoptzwuzukxuuwouplrxumjiigggdccqrrrkpzsnlgqknpuwupieqtjsrsowrofrzzxwposqpkkjsloroliigdcqrsqhuonlljxrhurputromolokvpoqlhmoouptvnqywkkksywvqooonilpllighloomzzhedcfpoifuwwzzturkotrrttojryqhfnzxrjednqpmflhpmhhgdccqsqmpsqovrvvtpvuxvtnstmfmnswqjjinmkhdchk';
const L=13.4,G=[[0,.64],[.66,2.41],[2.43,5.2],[5.22,8.91],[8.93,11.36],[11.38,13.38]];
const J=[[1.06,1.5],[2.4,2.3],[5.23,1.2],[8.92,1.9],[11.38,1.4]],JT=J.reduce((a,j)=>a+j[1],0);
const HIT=[[0,1],[.66,.8],[1.5,.4],[2.45,.8],[2.9,.45],[3.9,.4],[4.9,.4],[5.27,.8],[6.1,.35],[6.6,.35],[7.1,.5],[7.6,.4],[8.96,.8],[9.5,.45],[10.1,.45],[10.7,.55],[11.42,1],[12.1,.35]];
let im=null,w=0,h=0,more=0,dpr=1,on=false,t0=0,now=0,cur=-1,tw=[],fs=0;
const size=()=>{w=wrap.clientWidth;h=wrap.clientHeight;more=still?0:Math.max(0,stage.clientHeight-wrap.offsetTop-h-(mq.matches?146:30));dpr=Math.min(2,devicePixelRatio||1);cv.style.height=h+more+'px';cv.width=Math.round(w*dpr);cv.height=Math.round((h+more)*dpr);flat.width=Math.round(w*dpr);flat.height=Math.round(h*dpr);fs=0};
const rr=(x,y,a,b,r)=>{g.beginPath();g.roundRect(x,y,a,b,Math.min(r,a/2,b/2))};
const strip=(row,sh,x0,x1,y,hh,ta,pps,r,tb=99)=>{const k0=Math.ceil((ta-.3)/.6-1e-6),k1=Math.max(k0,Math.floor((tb-.34)/.6));if(x1<-10||x0>w+10)return;g.save();rr(x0,y,x1-x0,hh,r);g.clip();const iw=hh*240/sh,n=Math.ceil((x1-x0)/iw);
 for(let i=Math.max(0,Math.floor(-x0/iw));i<n;i++){const x=x0+i*iw;if(x>w)break;const k=clamp(Math.round((ta+(i+.5)*iw/pps-.3)/.6),Math.max(0,k0),Math.min(22,k1));g.drawImage(im,(k%6)*240,row+Math.floor(k/6)*sh,240,sh,x,y,iw+.6,hh)}g.restore()};
const rows=()=>{const gap=clamp(h*.017,5,10),u=(h-gap*4)/10,hM=u*3.7,hC=u*1.15,hY=u*2,hT=u*2,hS=u*1.15,yC=hM+gap,yY=yC+hC+gap,yT=yY+hY+gap;return{hM,hC,hY,hT,hS,yM:0,yC,yY,yT,yS:yT+hT+gap}};
const timeline=p=>{const ph=mq.matches;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h+(g===mg?more:0));if(!im)return;
 const S=i=>clamp((p-i)/.8),{hM,hC,hY,hT,hS,yM,yC,yY,yT,yS}=rows();
 const pps=hM*(ph?1.5:1.55),px=w/2,cut=S(0),rad=ph?7:10;
 const cl=J.map((j,i)=>mv(clamp((cut-.34-i*.05)/.42))),pos=t=>{let x=t;J.forEach((j,i)=>{if(t>=j[0]-1e-6)x+=j[1]*.42*(1-cl[i])});return x*pps},full=pos(L+.001);
 const at=((now%L)+L)%L,org=px-pos(at)+(J.reduce((a,j,i)=>a+(Math.abs(at-j[0])<1e-6?j[1]:0),0)),copies=[-1,0,1];
 g.fillStyle='rgba(8,7,11,.045)';[[yM,hM],[yC,hC],[yY,hY],[yT,hT],[yS,hS]].forEach(([y,hh])=>{rr(-20,y,w+40,hh,rad);g.fill()});
 const cs=S(1),ys=S(2),ms=S(3),ss=S(4),ck=S(5);
 for(const c of copies){const o=org+c*full,X=t=>o+pos(t),wave=(x,s,d=.34)=>clamp((s*(1+d)-clamp(x/w,-.1,1.1)*d*1)/1);
  const cuts=[0,...J.map(j=>j[0]),L];
  for(let i=0;i<cuts.length-1;i++){const a=X(cuts[i]),b=i<J.length?X(cuts[i+1])-J[i][1]*.42*(1-cl[i])*pps:o+pos(L);strip(0,150,a+1.5,b-1.5,yT,hT,cuts[i],pps,rad);
   if(b<0||a>w)continue;g.fillStyle='rgba(255,255,255,.92)';for(let t=Math.ceil(cuts[i]*20)/20;t<cuts[i+1]-.02;t+=.05){const v=(VO.charCodeAt(clamp(Math.round(t*20),0,267))-97)/25,x=a+(t-cuts[i])*pps;if(x>b-5||x<-5||x>w)continue;const vh=Math.max(1.5,v*hT*.3);g.fillRect(x,yT+hT-3-vh,Math.max(1.4,pps*.022),vh)}}
  J.forEach((j,i)=>{const b=X(j[0]),a=b-j[1]*.42*pps*(1-cl[i]),ww=j[1]*.42*pps,d=clamp((cut-.04-i*.05)/.5);if(d>=1||b<-ww||a>w+ww)return;const f=d*d;g.save();g.translate(a+ww/2,yT+hT/2+f*h*.42);g.rotate((i%2?1:-1)*f*.34);g.globalAlpha=1-clamp((d-.55)/.45);
   g.save();rr(-ww/2+1.5,-hT/2,ww-3,hT,rad);g.clip();const iw=hT*1.6,k=(i*4+2)%23;for(let x=-ww/2;x<ww/2;x+=iw)g.drawImage(im,(k%6)*240,Math.floor(k/6)*150,240,150,x,-hT/2,iw+.6,hT);g.fillStyle='rgba(239,235,231,.74)';g.fillRect(-ww/2,-hT/2,ww,hT);g.restore();
   g.strokeStyle='rgba(8,7,11,.55)';g.lineWidth=1.6;const s=clamp(cut/.12);g.beginPath();g.moveTo(-ww/2+14,0);g.lineTo(-ww/2+14+(ww-28)*s,0);g.stroke();g.restore()});
  if(cs>0){const F=z=>`500 ${z}px "Inter Tight",Inter,sans-serif`;if(!fs){fs=Math.round(clamp(hC*.44,11,20));g.font=F(fs);tw=W.map(q=>g.measureText(q.w).width)}g.font=F(fs);g.textBaseline='middle';g.textAlign='left';const sp=fs*.5;
   CH.forEach((c,ci)=>{const a=X(c.s),lim=X(CH[ci+1]?CH[ci+1].s:L-.02)-4,tot=c.i.reduce((z,i)=>z+tw[i],0)+sp*(c.i.length-1),pw=Math.max(Math.min(X(c.e)-a,lim-a),Math.min(tot+fs*1.2,lim-a)),sc=Math.min(1,(pw-fs*.7)/tot);if(a+pw<-60||a>w+60)return;const v=clamp(cs*1.5-clamp(a/w)*.5),k=out(clamp(v/.7));if(k<=0)return;
    g.save();g.globalAlpha=clamp(v*3);g.translate(a,yC+hC/2-(1-k)*hC*1.6);g.fillStyle='#fff';rr(0,-hC*.41,pw,hC*.82,8);g.fill();g.translate(pw/2,0);g.scale(sc,sc);let x=-tot/2;
    c.i.forEach(i=>{const live=cs>.5&&at>=W[i].s&&at<(W[i+1]?W[i+1].s:L);if(live){g.fillStyle='#08070B';rr(x-fs*.3,-fs*.72,tw[i]+fs*.6,fs*1.44,fs*.3);g.fill()}g.fillStyle=live?'#fff':'#39383D';g.fillText(W[i].w,x,1);x+=tw[i]+sp});g.restore()})}
  if(ys>0){const k=mv(clamp(ys/.75)),y=lerp(yT,yY,k);G.forEach((q,i)=>{const a=X(q[0]),b=i<G.length-1?X(q[1]):o+pos(L);g.globalAlpha=clamp(ys*5);strip(0,150,a+1.5,b-1.5,y,hY,q[0],pps,rad);const f=clamp((ys*1.5-clamp(a/w)*.3-.35)/.6);if(f>0){g.save();g.beginPath();g.rect(-20,y,(w+40)*mv(f),hY);g.clip();strip(600,150,a+1.5,b-1.5,y,hY,q[0],pps,rad);g.restore()}g.globalAlpha=1})}
  if(ms>0)G.forEach((q,i)=>{const a=X(q[0]),b=i<G.length-1?X(q[1]):o+pos(L);if(b<-40||a>w+40)return;const v=clamp((ms*1.6-clamp(a/w)*.6)/1),k=v<=0?0:back(clamp(v/.62));if(v<=0)return;const fix=i===3?Math.sin(clamp((ck-.3)/.25)*Math.PI)*6:0;g.save();g.globalAlpha=clamp(v*4);g.translate((a+b)/2,hM/2-(1-k)*hM*1.1+fix);g.rotate((1-k)*(i%2?.05:-.05));g.translate(-(a+b)/2,-hM/2);
   g.shadowColor='rgba(4,55,97,.20)';g.shadowBlur=18*(1-clamp(v))+7;g.shadowOffsetY=20*(1-clamp(v))+3;g.fillStyle='#fff';rr(a+1.5,3,b-a-3,hM-6,rad+3);g.fill();g.shadowColor='transparent';strip(1200,200,a+1.5,b-1.5,3,hM-6,q[0],pps,rad+3,q[1]);g.restore();
   const l=clamp((v-.5)/.4);if(l>0){g.strokeStyle='#1199D7';g.lineWidth=2;g.beginPath();g.moveTo(a+1.5,hM-6);g.lineTo(a+1.5,hM-6+(yC+hC-hM+6)*l);g.stroke()}
   const z=clamp((ck*1.35-.12-clamp((a+b)/2/w)*.6)/.22);if(z>0){const cx=b-hM*.13-4,cy=hM*.87-6,r=hM*.082*back(z);g.fillStyle='#026AA1';g.beginPath();g.arc(cx,cy,Math.max(0,r),0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=Math.max(1.6,r*.2);g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(cx-r*.42,cy+r*.02);g.lineTo(cx-r*.1,cy+r*.34);g.lineTo(cx+r*.44,cy-r*.32);g.stroke()}});
  if(ss>0){const m=yS+hS/2;g.fillStyle='#026AA1';HIT.forEach(([t,a],i)=>{const x0=X(t);if(x0<-90||x0>w+20)return;const v=out(clamp((ss*1.6-clamp(x0/w)*.6)/.8));for(let k=0;k<16;k++){const e=a*Math.exp(-k*.2)*(.62+.38*Math.sin(k*2.3+i*1.7)),hh=Math.max(1.6,e*hS*.84*v);g.fillRect(x0+k*4.4,m-hh/2,2.4,hh)}})}
 }
 if(ck>0&&ck<.86){const x=lerp(-hM,w+hM*.4,clamp(ck/.82));g.strokeStyle='#026AA1';g.lineWidth=3;rr(x,-1+4,hM*1.16,hM-8,rad+4);g.stroke()}
 const x0=ph?70:88,fade=(a,b,to)=>{const q=g.createLinearGradient(a,0,b,0);q.addColorStop(0,'#000');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(Math.min(a,b),-1,Math.abs(b-a),h+2)};g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fillRect(-1,-1,x0+1,h+2);fade(x0,x0+34);fade(w,w-34);g.globalCompositeOperation='source-over'};
const marks=(p,o,line=1)=>{if(o<=0)return;const ph=mq.matches,{hM,hC,hY,hT,hS,yM,yC,yY,yT,yS}=rows(),px=w/2,S=i=>clamp((p-i)/.8);g.save();g.globalAlpha=o;
 g.fillStyle='#08070B';if(line)g.fillRect(px-1,0,2,h);g.beginPath();g.moveTo(px-6,0);g.lineTo(px+6,0);g.lineTo(px+6,5);g.lineTo(px,12);g.lineTo(px-6,5);g.fill();
 g.font=`400 ${ph?12.5:14.5}px Inter,sans-serif`;g.textAlign='left';g.textBaseline='middle';[['Motion',yM+hM/2,S(3)],[ph?'Words':'Captions',yC+hC/2,S(1)],['You',yY+hY/2,S(2)],['Take',yT+hT/2,1],['Sound',yS+hS/2,S(4)]].forEach(([s,y,a])=>{g.fillStyle=a>.15?'#08070B':'#6E6E73';g.fillText(s,ph?20:0,y)});g.restore()};
const v=newFilm(true);v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='none';let pic=null;
const CUT=[.52,.585];
const band=(a,b,x,y,W,H,r,at=.5)=>{const s=v.readyState>=2?v:pic;if(!s||H<.5)return;const sh=(b-a)*960,k=Math.max(W/540,H/sh),sw=W/k,vh=H/k;g.save();g.beginPath();g.roundRect(x,y,W,H,r);g.clip();g.drawImage(s,1080+(540-sw)/2,a*960+(sh-vh)*at,sw,vh,x,y,W,H);g.restore()};
const reel=()=>{const ph=mq.matches,H=Math.min(h+more-6,ph?w*.72*16/9:560),W=H*9/16;return{W,H,x:(w-W)/2,y:Math.max(2,(h+more-H)/2*(ph?1:.6))}};
const seat=()=>{const r=reel();outro.style.setProperty('--rw',r.W/2+'px');outro.style.top=mq.matches?'':wrap.offsetTop+r.y+r.H/2+'px'};
const draw=(p,f=0,u=1)=>{
 if(u<=0){g=mg;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h+more);return}
 if(f<=0||!im){g=mg;timeline(p);if(u<1)unroll(u);marks(p,clamp((u-.55)/.35));return}
 if(f<.74){g=fg;timeline(p)}g=mg;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h+more);
 const ph=mq.matches,R=reel(),{hM,hC,hY,hT,hS,yM,yC,yY,yT,yS}=rows(),px=w/2,P=h*9/16*1.1,x0=ph?70:88,rad=ph?7:10;
 const a=clamp(f/.5);if(a<1)for(const sd of[-1,1]){const edge=px+sd*P/2,room=sd<0?edge-x0:w-edge,pw=ph?46:room/Math.max(2,Math.round(room/86)),n=Math.ceil(room/pw-.01);let x=edge,y=0;
  for(let i=0;i<n;i++){const q=mv(clamp(a*1.42-(1-(i+1)/n)*.42)),th=q*Math.PI/2,c=Math.cos(th),s=Math.sin(th),W=Math.min(pw,room-i*pw),dn=i%2?-1:1,nx=x+sd*W*c,ny=y+dn*W*s*.3,sx=sd<0?edge-i*pw-W:edge+i*pw;
   if(c>.006){const xl=sd<0?nx:x,yl=sd<0?ny:y,yr=sd<0?y:ny;g.save();g.transform(c,(yr-yl)/W,0,1,xl,yl);g.drawImage(flat,sx*dpr,0,W*dpr,h*dpr,0,0,W+.4/Math.max(c,.05),h);g.globalCompositeOperation='source-atop';g.fillStyle=dn>0?`rgba(4,40,72,${(.46*s).toFixed(3)})`:`rgba(4,40,72,${(.14*s).toFixed(3)})`;g.fillRect(0,0,W+1,h);g.restore()}
   x=nx;y=ny}}
 const b=mv(clamp((f-.42)/.42)),W=lerp(P,R.W,b),x=px-W/2,o=mv(clamp((f-.03)/.33))*W/2,ri=lerp(rad,0,clamp((b-.55)/.35)),ro=lerp(rad,R.W*.078,b);
 if(b<1){const low=lerp(yY+hY,R.y+R.H,b),c1=R.y+R.H*CUT[0],c2=R.y+R.H*CUT[1],under=(y,H)=>{const t=Math.max(y,low);if(y+H>t)g.drawImage(flat,x*dpr,t*dpr,W*dpr,(y+H-t)*dpr,x,t,W,y+H-t)};
  const box=(y0,h0,y1,h1)=>[lerp(y0,y1,b),lerp(h0,h1,b)],[mY,mH]=box(yM,hM,R.y,c1-R.y),[cY,cH]=box(yC,hC,c1,c2-c1),[uY,uH]=box(yY,hY,c2,R.y+R.H-c2);
  under(yT,hT);under(yS,hS);
  if(o<W/2-.2)g.drawImage(flat,x*dpr,0,W*dpr,(yY+hY)*dpr,x,0,W,yY+hY);
  g.save();g.beginPath();g.rect(px-o,-2,o*2,h+more+4);g.clip();if(o<W/2-.2)g.clearRect(px-o,0,o*2,low);
  const lap=b>.97?.7:0;band(0,CUT[0],x,mY,W,mH+lap,[ro,ro,ri,ri],.42);band(CUT[0],CUT[1],x,cY,W,cH+lap,ri);band(CUT[1],1,x,uY,W,uH,[ri,ri,ro,ro],.16);g.restore();
  const e=1-clamp((f-.26)/.1);if(e>0){g.globalAlpha=e;g.fillStyle='#08070B';for(const q of[px-o,px+o])g.fillRect(q-1,0,2,lerp(h,yY+hY,clamp(f/.1)));g.globalAlpha=1}}
 else{band(0,1,R.x,R.y,R.W,R.H,ro);g.strokeStyle='rgba(8,7,11,.16)';g.lineWidth=1;g.beginPath();g.roundRect(R.x+.5,R.y+.5,R.W-1,R.H-1,ro);g.stroke()}
 marks(p,1-clamp(f/.1),0)};
const $=s=>box.querySelector(s),cw=$('.ck-wrap'),win=$('.ck'),bar=$('.ck-in'),go_=$('.ck-in>b'),ph_=$('.ck-in>span'),say=$('.ck-say'),slot=$('.ck-slot'),line=$('.ck-say p'),kit=$('.ck-say p b'),re=$('.ck-re'),reImg=$('.ck-re img'),take=$('.ck-take'),tag=$('.ck-take span'),tc=$('.ck-take canvas'),tg=tc.getContext('2d'),cur_=$('.ck-cur'),who=[...box.querySelectorAll('.ck-who button')];
const IN=1,DROP=1.25,TYPE=[1.35,2.75],KIT=[2.78,3.2],SEND=3.45,SENT=4,END=4.5;
line.setAttribute('role','img');line.setAttribute('aria-label',line.textContent);
const typed=line.querySelector('span'),ch=[...typed.textContent].map(c=>{const e=document.createElement('span');e.textContent=c;return e});typed.replaceChildren(...ch);const caret=document.createElement('u');line.append(caret);
let Q=null,c=0,os=0,at_=0,picked=false,turn=0,seen='';
const pick=i=>{at_=i;const n=who[i].textContent;who.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));ph_.textContent='Message '+n;const s=who[i].querySelector('img').getAttribute('src');if(reImg.getAttribute('src')!==s){reImg.src=s;if(!still&&reImg.animate)reImg.animate([{transform:'scale(.5)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'})}};
who.forEach((b,i)=>b.onclick=()=>{picked=true;pick(i)});
const lay=()=>{stage.style.setProperty('--ct',wrap.offsetTop-Math.round(innerHeight*.012)+'px');const x=cw.offsetLeft+win.offsetLeft+1,y=cw.offsetTop+win.offsetTop+1,l=bar.offsetLeft,p=win.clientWidth-l-bar.offsetWidth,low=parseFloat(getComputedStyle(win).getPropertyValue('--in')),W=who[0].parentNode,top=(W.offsetLeft+W.offsetWidth<l?0:W.offsetTop+W.offsetHeight)+p,H=win.clientHeight;
 Q={x,y,W:win.offsetWidth,sx:x+say.offsetLeft+slot.offsetLeft,sy:y+say.offsetTop+slot.offsetTop,sw:slot.offsetWidth,sh:slot.offsetHeight,dx:l+6-say.offsetLeft,dy:Math.max(0,(H-top-p-low-say.offsetHeight)/2),low,tall:H-top-p,gx:x+win.clientWidth-p-low/2,gy:y+H-p-low/2,
  px:ch.map(e=>[e.offsetLeft+e.offsetWidth,e.offsetTop]),kx:kit.offsetLeft,ky:kit.offsetTop,kw:kit.offsetWidth};/* a small take has no room for its name */tag.style.display='';if(tag.offsetWidth+4>Q.sw)tag.style.display='none';seen=''};
const roll=a=>{const s=v.readyState>=2?v:pic;if(s)tg.drawImage(s,0,lerp(0,165,a),540,lerp(960,337.5,a),0,0,240,427)};
const chat=(c,o)=>{if(!Q)return;const q=(a,b)=>clamp((c-a)/(b-a)),sent=mv(q(SEND+.08,SENT)),dx=lerp(Q.dx,0,sent),dy=lerp(Q.dy,0,sent),key=c.toFixed(3)+o.toFixed(4);
 const m=mv(clamp(o/.46));if(o<.56)roll(m);if(key===seen&&(c>=END||c<=0)&&c>0)return;seen=key;
 const a=clamp(o/.3);cw.style.visibility=a<1?'visible':'hidden';win.style.opacity=1-a;win.style.transform=`translate3d(0,${(-26*a).toFixed(1)}px,0)`;
 say.style.transform=`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`;say.style.setProperty('--b',sent.toFixed(3));bar.style.height=lerp(Q.tall,Q.low,sent).toFixed(1)+'px';
 bar.classList.toggle('over',c>.62&&c<DROP);slot.style.borderColor=c>IN?'transparent':c>.62?'#026AA1':'';
 const n=Math.round(q(...TYPE)*ch.length),k=q(...KIT);ch.forEach((e,i)=>e.style.opacity=i<n?1:0);kit.style.clipPath=`inset(0 ${(100-100*k).toFixed(1)}% 0 0)`;
 const[cx,cy]=k>0?[Q.kx+Q.kw*k+3,Q.ky]:n?Q.px[n-1]:[0,Q.px[0][1]];caret.style.transform=`translate(${cx}px,${cy+2}px)`;caret.style.opacity=c<SEND&&(c>TYPE[0]-.05&&c<KIT[1]||(performance.now()/530|0)%2)?1:0;
 go_.classList.toggle('ready',k>=1&&c<SEND+.2);const hit=Math.sin(clamp((c-SEND+.1)/.24)*Math.PI);go_.style.transform=`scale(${(1-.14*hit).toFixed(3)})`;ph_.style.opacity=q(SENT-.1,SENT+.15);
 const r=q(SENT,END-.1);re.style.opacity=clamp(r*2);re.style.transform=`translate3d(0,${((1-out(r))*16).toFixed(1)}px,0)`;
 const e=out(q(0,IN)),carry=1-mv(q(IN-.02,DROP)),S=[Math.min(stage.clientWidth+30,Q.x+Q.W+190),Q.sy-70],ax=Q.sx+dx,ay=Q.sy+dy,R=rows(),hh=R.hT,ww=hh*1.6,W=lerp(Q.sw,ww,m),H=W*lerp(960,337.5,m)/540;
 const x=lerp(lerp(S[0],ax,e),wrap.offsetLeft+w/2-ww/2,m),y=lerp(lerp(S[1],ay,e)-Math.sin(Math.PI*e)*18*carry,wrap.offsetTop+R.yT,m)-Math.sin(Math.PI*m)*34,sc=1+.07*carry;
 take.style.visibility=o<.56&&c>0?'visible':'hidden';take.style.opacity=1-clamp((o-.46)/.1);take.style.width=W.toFixed(1)+'px';take.style.height=H.toFixed(1)+'px';take.style.borderRadius=lerp(14,mq.matches?7:10,m).toFixed(1)+'px';take.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(-6*carry).toFixed(2)}deg) scale(${sc.toFixed(3)})`;tag.style.opacity=1-clamp(o/.1);
 const g_=mv(q(DROP+.35,SEND-.12)),hx=x+W*.7*sc,hy=y+H*.6;cur_.style.visibility=c>0&&c<SENT-.05?'visible':'hidden';cur_.style.opacity=1-q(SENT-.35,SENT-.05);cur_.style.transform=`translate3d(${lerp(hx,Q.gx-2,g_).toFixed(1)}px,${(lerp(hy,Q.gy-2,g_)+Math.sin(Math.PI*g_)*26).toFixed(1)}px,0) scale(${(1-.12*hit).toFixed(3)})`};
const unroll=u=>{if(u<.045){g.clearRect(0,0,w,h+more);return}const{hM,hC,hY,hT,hS,yM,yC,yY,yT,yS}=rows();g.globalCompositeOperation='destination-in';g.fillStyle='#000';g.beginPath();[[yT,hT,.32,hT*.8],[yY,hY,.16,0],[yS,hS,.16,0],[yC,hC,.1,0],[yM,hM,.04,0]].forEach(([y,hh,d,a])=>{const q=clamp((u-d)/.6);if(!q&&!a||a&&u<.32)return;const z=lerp(a,w/2+30,mv(q));g.roundRect(w/2-z,y-3,z*2,hh+6,10)});g.fill();g.globalCompositeOperation='source-over'};
const CHAT=.95,SIX=1.3,FOLD=[1.36,2.02];let ps=0,fz=0;
const prog=()=>{const z=(-box.getBoundingClientRect().top-fall.offsetHeight)/innerHeight,s=z-CHAT;return[clamp((s+.04)/SIX*6,0,6),clamp((s-FOLD[0])/(FOLD[1]-FOLD[0])),clamp((z-.42)/.52),z]};
const step=p=>{const i=Math.min(5,Math.floor(p+1e-4));li.forEach((e,k)=>e.style.setProperty('--u',clamp(p-k).toFixed(3)));if(i!==cur){cur=i;li.forEach((e,k)=>{e.classList.toggle('on',k===i);e.classList.toggle('done',k<i)})}};
const show=(f,u)=>{const a=(1-clamp((f-.34)/.16))*clamp((u-.5)/.4),b=clamp((f-.86)/.14);steps.style.opacity=a;steps.style.visibility=a>0?'visible':'hidden';if(outro){outro.style.opacity=b;outro.style.visibility=b>0?'visible':'hidden';outro.style.transform=mq.matches?'none':`translate3d(${((1-out(b))*-16).toFixed(1)}px,-50%,0)`}};
const loop=t=>{if(!on||document.hidden)return;const d=Math.min(.05,(t-t0)/1000||0);t0=t;now+=d;
 if(v.readyState>=2&&!v.paused){let e=v.currentTime-(((now%L)+L)%L);if(e>L/2)e-=L;if(e<-L/2)e+=L;now+=Math.abs(e)>.4?e:e*Math.min(1,d*4)}
 const[p,f,o,z]=prog(),m=1-Math.exp(-d*13);ps+=(p-ps)*m;fz+=(f-fz)*m;os+=(o-os)*m;if(Math.abs(f-fz)<.0006)fz=f;if(Math.abs(p-ps)<.002)ps=p;if(Math.abs(o-os)<.0006)os=o;
 if(z<-.95)c=0;else if(z>-.42)c=Math.min(END,c+d);const least=Math.max(clamp(z/.3),clamp(os*9))*END;if(c<least)c=Math.min(END,c+(least-c)*(1-Math.exp(-d*11))+d);
 if(c>=END&&os<.02&&!picked&&(turn+=d)>1.7){turn=0;pick((at_+1)%4)}
 const u=clamp((os-.2)/.8);chat(c,os);draw(ps,fz,u);step(ps);show(fz,u);requestAnimationFrame(loop)};
const go=()=>{t0=performance.now();[ps,fz,os]=prog();if(os>0)c=END;v.play().catch(()=>{});requestAnimationFrame(loop)};
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();window.pic('skill').then(i=>{if(i){im=i;if(still){now=6.4;draw(6)}}});window.pic('three').then(q=>{if(q){pic=q;if(still)chat(END,0)}});if(!still){seat();v.preload='auto';v.src='media/three.mp4';if(on)v.play().catch(()=>{})}},{rootMargin:'1200px'}).observe(box);
const fit=()=>{size();seat();lay();if(still){draw(6);chat(END,0)}};fit();addEventListener('resize',fit);document.fonts.ready.then(fit);
if(still)li.forEach(e=>e.classList.add('done'));else{new IntersectionObserver((es,_,e=es[es.length-1])=>{const was=on;on=e.isIntersecting;if(on&&!was)go();if(!on)v.pause()},{rootMargin:'60px'}).observe(stage);document.addEventListener('visibilitychange',()=>{if(on)go()})}
})();
}catch(e){setTimeout(()=>{throw e})}
try{
(()=>{
const box=document.getElementById('pk');if(!box)return;
const sec=box.closest('.kit'),root=document.documentElement,$=(s,r=sec)=>r.querySelector(s),$$=(s,r=sec)=>[...r.querySelectorAll(s)],still=root.classList.contains('still');
const mk=(h,to)=>{const t=document.createElement('template');t.innerHTML=h;const e=t.content.firstElementChild;if(to)to.append(e);return e};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),io=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,out=u=>1-Math.pow(1-u,4),lin=u=>u,seg=(x,a,b,e=io)=>e(clamp((x-a)/(b-a)));
const TICK='<svg class="pk-tick" viewBox="0 0 24 24"><path d="M7 12.500l3.500 3.500L17 9"/></svg>',DIR='media/pack/';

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

const sheet=(n,w,h,trim)=>{const v=newFilm(true),c=document.createElement('canvas'),s={v,c,ok:false,film:false,fresh:false};c.width=w;c.height=h;const g=c.getContext('2d');v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.preload='none';
 const tick=()=>{s.fresh=true;v.requestVideoFrameCallback(tick)};v.requestVideoFrameCallback?v.requestVideoFrameCallback(tick):v.ontimeupdate=()=>s.fresh=true;
 s.load=()=>{pic('pack/'+n).then(im=>{if(im&&!s.film){g.drawImage(im,0,0,w,h);s.ok=true;kick()}});if(!still){v.src=DIR+n+'.mp4';v.load()}};
 s.take=()=>{if(s.fresh&&!v.paused&&v.currentTime>.02&&v.readyState>=2){g.drawImage(v,0,0,w,h);if(trim){g.fillStyle=trim;g.fillRect(0,h-4,w,4)}s.ok=s.film=true;s.fresh=false}};return s};
const wall=sheet('wall',976,1092,'#DCEBF3'),take=sheet('take',648,576),brand=sheet('brand',2400,498),films=[wall,take,brand];

let dpr=1;const GR='#DCEBF3',rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h)};
const drawWall=t=>{const{g,W,H}=ca;g.setTransform(1,0,0,1,0,0);g.fillStyle=GR;g.fillRect(0,0,W*dpr,H*dpr);if(!wall.ok)return;
 const s=clamp(W*.335,84,122)/244,u=[.955*s,-.296*s],v=[.375*s,.84*s],o=[-40,H*.16],k=u[0]*v[1]-u[1]*v[0],q=[[0,0],[W,0],[0,H],[W,H]].map(([x,y])=>{x-=o[0];y-=o[1];return[(x*v[1]-y*v[0])/k,(y*u[0]-x*u[1])/k]}),lo=i=>Math.min(...q.map(p=>p[i])),hi=i=>Math.max(...q.map(p=>p[i])),y0=lo(1),y1=hi(1);
 g.setTransform(u[0]*dpr,u[1]*dpr,v[0]*dpr,v[1]*dpr,o[0]*dpr,o[1]*dpr);
 for(let i=Math.floor(lo(0)/244);i<hi(0)/244;i++){const c=((i%4)+4)%4,off=(((i%2?1:-1)*t*24+c*131)%1092+1092)%1092;for(let y=Math.floor((y0+off)/1092)*1092-off;y<y1;y+=1092)g.drawImage(wall.c,c*244,0,244,1092,i*244,y,244,1092)}
 g.setTransform(dpr,0,0,dpr,0,0);const a=ca.mid-2,f=g.createLinearGradient(0,a,0,a+88);[1,.93,.72,.42,.15,0].forEach((o,i)=>f.addColorStop(i/5,`rgba(220,235,243,${o})`));g.fillStyle=GR;g.fillRect(0,0,W,a+1);g.fillStyle=f;g.fillRect(0,a,W,88)};
const CLIP=[52,86,38,70,60,44];
const drawTake=(t,x)=>{const{g,W,H,mid,low}=cb;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#fff';g.fillRect(0,0,W,H);const top=mid+26,h=Math.min(low-top,(W-40)*16/9),w=h*9/16,x0=(W-w)/2,y0=low-h,px=x0+w*x;
 for(let r=0;y0+12+r*46<H;r++){const y=y0+12+r*46;let bx=-((t*(8+r%3*3)+r*57)%(CLIP.reduce((a,b)=>a+b+7,0)));for(let k=0;bx<W;k++){const bw=CLIP[(k+r)%6];g.fillStyle='#E4E8EE';rr(g,bx,y,bw,24,6);g.fill();if(bx<px){g.save();g.beginPath();g.rect(0,y,px,24);g.clip();g.fillStyle=r%2?'#9DCBDD':'#0282C0';rr(g,bx,y,bw,24,6);g.fill();g.restore()}bx+=bw+7}}
 rr(g,x0-5,y0-5,w+10,h+10,17);g.fillStyle='#fff';g.fill();if(take.ok){g.save();rr(g,x0,y0,w,h,13);g.clip();g.drawImage(take.c,0,0,324,576,x0,y0,w,h);if(x>0)g.drawImage(take.c,324,0,321*x,576,x0,y0,w*x,h);g.restore()}
 g.strokeStyle='rgba(8,7,11,.12)';g.lineWidth=1;rr(g,x0+.5,y0+.5,w-1,h-1,12.5);g.stroke();
 g.fillStyle='#026AA1';g.fillRect(px-1.25,y0-9,2.5,H);rr(g,px-6.5,y0-18,13,15,4);g.fill()};
const drawBrand=(a,b,x)=>{const{g,W,H,x:X,y,w}=cc,h=w*492/480;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#fff';g.fillRect(0,0,W,H);if(!brand.ok)return;g.drawImage(brand.c,a*480,0,480,492,X,y,w,h);if(x>0&&x<=1)g.drawImage(brand.c,b*480,0,480*x,492,X,y,w*x,h);
 if(X>1)for(const[p,q]of[[X-1,X+16],[X+w+1,X+w-16]]){const f=g.createLinearGradient(p,0,q,0);f.addColorStop(0,'#fff');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(Math.min(p,q),y,17,h)}
 if(x>0&&x<1){g.fillStyle=['#533AFD','#40A500','#FF4F00','#E346C4','#7D2AE8'][b];g.fillRect(X+w*x-1.25,y+w*.02,2.5,h)}};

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

const size=()=>{dpr=Math.min(devicePixelRatio||1,2);const band=$('.pk-band').offsetTop,wide=B.parentNode.offsetTop===C.parentNode.offsetTop,P=[[A,ca],[B,cb],[C,cc],[D,{}]].map(([e,o])=>{const top=e.parentNode.offsetTop,t=$('.pk-t',e),under=band>top+t.offsetHeight;o.mid=t.offsetTop+t.offsetHeight;o.low=under?band-top+14:e.offsetHeight;return o});
 if(wide)P[1].mid=P[2].mid=Math.max(P[1].mid,P[2].mid);url.style.top=P[2].mid+14+'px';win.style.top=P[3].mid+18+'px';
 {const top=P[2].mid+22+url.offsetHeight,end=P[2].low-(P[2].low<C.offsetHeight?22:10),W=C.clientWidth;cc.w=Math.min(W,(end-top)/.746);cc.x=(W-cc.w)/2;cc.y=top-cc.w*.054+Math.min(22,(end-top-cc.w*.746)/2)}
 win.style.bottom=D.offsetHeight-P[3].low+'px';
 [ca,cb,cc].forEach(o=>{const w=o.c.clientWidth,h=o.c.clientHeight;o.W=w;o.H=h;const x=Math.round(w*dpr),y=Math.round(h*dpr);if(o.c.width!==x||o.c.height!==y){o.c.width=x;o.c.height=y}});
 ready=true;was={};
 const css=getComputedStyle(box),px=k=>parseFloat(css.getPropertyValue(k));geo={W:box.offsetWidth,k:px('--far')/(px('--far')+px('--deep')),x:[...new Set($$('.pk-in>li').map(e=>e.offsetLeft))].filter(x=>x>0)};cam();kick()};

let on=false,raf=0,last=0,t=.6,go=still;
const draw=now=>{raf=0;const dt=Math.min(.05,(now-last)/1000);last=now;films.forEach(s=>s.take());if(go&&!still)t+=dt;if(ready)still?rest():story(t,now/1000);if(!still)run()};
const rest=()=>{story(0,0);drawTake(0,.5)};
const run=()=>{if(!raf&&on&&!document.hidden)raf=requestAnimationFrame(draw)},kick=()=>{if(!raf)raf=requestAnimationFrame(draw)};
const cam=()=>{const c=still?-330:Math.round(-box.getBoundingClientRect().top-130);if(!flat){box.style.perspectiveOrigin=`50% ${c}px`;return}if(!geo)return;
 const m=geo.W/2,y=(Math.min(0,c)*(1-geo.k)).toFixed(1),at=x=>(m+(x-m)*geo.k).toFixed(1);lids[0].setAttribute('d',`M0 0L${at(0)} ${y}H${at(geo.W)}L${geo.W} 0Z`);lids[1].setAttribute('d',geo.x.map(x=>`M${x} 0L${at(x)} ${y}`).join(''))};
const settle=()=>{flat=true;cam();box.classList.add('flat')};if(still)settle();else addEventListener('scroll',()=>{if(on)cam()},{passive:true});cam();
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){films.forEach(s=>s.load());win.querySelectorAll('[data-p]').forEach(s=>pic('pack/'+s.dataset.p).then(im=>im&&s.style.setProperty('--p',`url(${im.src})`)));o.disconnect()}},{rootMargin:'1100px'}).observe(sec);
new IntersectionObserver((es,_,e=es[es.length-1])=>{on=e.isIntersecting;if(on)cam();if(still)return;films.forEach(s=>on?s.v.play().catch(()=>{}):s.v.pause());run()},{rootMargin:'80px'}).observe(sec);
let locked=0;new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){box.classList.add('in');locked=performance.now();o.disconnect()}},{rootMargin:'0px 0px -18% 0px'}).observe(box);
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){setTimeout(()=>{box.classList.add('shut');setTimeout(()=>{go=true;settle()},640)},locked?Math.max(0,540-performance.now()+locked):540);o.disconnect()}},{rootMargin:'0px 0px -5% 0px'}).observe(roll);
document.addEventListener('visibilitychange',()=>{if(on&&!still){films.forEach(s=>document.hidden?s.v.pause():s.v.play().catch(()=>{}));run()}});
new ResizeObserver(size).observe(box);document.fonts.ready.then(size);
})();
}catch(e){setTimeout(()=>{throw e})}
try{
(()=>{
const box=document.getElementById('close');if(!box)return;
const cv=box.querySelector('canvas'),g=cv.getContext('2d'),me=box.querySelector('.close-me'),words=[...box.querySelectorAll('h2 span')],still=document.documentElement.classList.contains('still');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),soft=u=>{u=clamp(u);return u*u*(3-2*u)};
const SAY=[[0,.34],[.36,.6],[.62,1.06],[1.08,1.95]],SOUND=[[0,.85],[.36,.5],[.62,1],[1.08,.9],[1.5,.65]],LOOP=4.4,FAST=470;
let w=0,h=0,dpr=1,dots=[],on=false,t0=0,cur=-2;
const size=()=>{w=box.clientWidth;h=box.querySelector('.close-in').offsetHeight;dpr=Math.min(2,devicePixelRatio||1);cv.style.height=h+'px';cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
 const b=box.getBoundingClientRect(),phone=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)').matches,mx=me.offsetLeft+me.offsetParent.offsetLeft+me.offsetWidth*.155,my=h-me.offsetHeight*.56,S=phone?21:28,keep=[...words,box.querySelector('.close-say .btn')].map(e=>{const r=e.getBoundingClientRect();return[r.left-b.left,r.top-b.top,r.right-b.left,r.bottom-b.top]});
 dots=[];const face=phone?-2.45:-2.95;                      /* the way he's facing, in radians: left, and up a little */
 for(let y=S/2;y<h+S;y+=S)for(let x=(w/2)%S-S;x<w+S;x+=S){const dx=x-mx,dy=y-my,d=Math.hypot(dx,dy);let a=Math.abs(Math.atan2(dy,dx)-face);if(a>Math.PI)a=2*Math.PI-a;
  let k=soft((y/h-(phone?.1:.2))/.2);for(const r of keep){const q=Math.hypot(Math.max(r[0]-x,0,x-r[2]),Math.max(r[1]-y,0,y-r[3]));k*=soft((q-6)/46)}
  if(k>.02)dots.push([x,y,d,k,soft((1.45-a)/.8)/(1+d/900)])}};
const draw=t=>{g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);g.fillStyle='#fff';
 for(const[x,y,d,k,f]of dots){let v=0;if(f>.02)for(const[s,a]of SOUND)for(const back of[0,LOOP]){const z=(d-(t+back-s)*FAST)/31;if(z>-3&&z<3)v+=a*Math.exp(-z*z)}
  v=Math.min(1,v*f);g.globalAlpha=k*(.2+.8*v);g.beginPath();g.arc(x,y,1.15+3.5*v,0,7);g.fill()}g.globalAlpha=1};
const word=i=>{if(i===cur)return;cur=i;words.forEach((e,k)=>e.classList.toggle('on',k===i))};
const loop=n=>{if(!on)return;requestAnimationFrame(loop);if(document.hidden)return;const t=((n-t0)/1000)%LOOP;word(t<0?-1:SAY.findIndex(([a,b])=>t>=a&&t<b));draw(Math.max(0,t))};
const fit=()=>{size();if(still)draw(1.55)};
if(!still)me.classList.add('low');
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();fit();if(!me.complete)me.addEventListener('load',fit)},{rootMargin:'600px'}).observe(box);
addEventListener('resize',fit);document.fonts.ready.then(fit);
if(!still)new IntersectionObserver((es,_,e=es[es.length-1])=>{const was=on;on=e.isIntersecting;if(on&&!was){me.classList.remove('low');t0=performance.now()+450;requestAnimationFrame(loop)}},{threshold:.28}).observe(box);
})();
}catch(e){setTimeout(()=>{throw e})}
try{
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],D=window.KIT;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,E={lin:u=>u,move:u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,out:u=>1-Math.pow(1-u,4)},seg=(x,a,b,e='move')=>E[e](clamp((x-a)/(b-a)));
const still=document.documentElement.classList.contains('still'),small=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)'),phone=()=>small.matches,H=()=>innerHeight,V=()=>document.documentElement.clientWidth;
$$('[data-n]').forEach(e=>e.textContent=D.n);

const nav=$('#nav'),blue=['#hero','#kinds','#close'].map(s=>$(s)).filter(Boolean),hero=$('#hero');let ly=0;const navs=()=>{const y=scrollY,over=e=>{const r=e.getBoundingClientRect();return r.top<=34&&r.bottom>34},b=blue.find(over);nav.classList.toggle('up',!!b);nav.classList.toggle('bare',!!b);
 if(over(hero))nav.classList.toggle('away',-hero.getBoundingClientRect().top>H()*.34);else if(y>ly+4)nav.classList.add('away');else if(y<ly-4)nav.classList.remove('away');ly=y};addEventListener('scroll',navs,{passive:true});navs();
$$('a[href^="#"]:not([data-buy])').forEach(a=>a.addEventListener('click',e=>{const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();t.scrollIntoView({behavior:still||Math.abs(t.getBoundingClientRect().top)>H()*4?'auto':'smooth'});history.replaceState(null,'',a.getAttribute('href'))}));

const near=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting&&!v.src&&v.dataset.src)v.src=v.dataset.src}),{rootMargin:'500px'}),seenV=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(still)return;e.isIntersecting?v.play().catch(()=>{}):v.pause()}),{threshold:phone()?.6:.25});
const film1=v=>{near.observe(v);seenV.observe(v)},vid=(n,c='',dir='loops')=>`<video class="${c}" data-src="${dir}/${n}.mp4" poster="${dir}/${n}.webp" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>`;

{const box=$('#compare'),st=$('#cstage'),ph=$$('.ph',box),cx=$$('canvas',box).map(c=>c.getContext('2d')),lab=$$('.clab',box),top=$('.ctop',box),v=newFilm(true);v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='none';v.poster='';
 const paint=s=>cx.forEach((c,i)=>c.drawImage(s,i*540,0,540,960,0,0,540,960));let fresh=false,on=false;const tick=()=>{fresh=true;v.requestVideoFrameCallback&&v.requestVideoFrameCallback(tick)};
 const moved=new Promise(r=>{const f=()=>{if(scrollY>40){removeEventListener('scroll',f);r()}};addEventListener('scroll',f,{passive:true});f()});
 const load=()=>{pic('three').then(im=>{if(im&&!v.currentTime)paint(im)});if(!still)Promise.all([stillsUp,moved]).then(()=>{v.src='media/three.mp4';v.load();v.requestVideoFrameCallback?v.requestVideoFrameCallback(tick):v.ontimeupdate=()=>fresh=true;if(on)v.play().catch(()=>{})})};
 new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){restGo.then(load);o.disconnect()}},{rootMargin:'1200px'}).observe(box);
 const put=(e,x,y,s,ry=0,o=1)=>{e.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) perspective(1500px) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(4)}) translate(-180px,-320px)`;e.style.opacity=o;e.style.visibility=o>.004?'visible':'hidden'};
 const tag=(e,x,y,o)=>{e.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;e.style.opacity=o;e.style.visibility=o>.004?'visible':'hidden'};
 const flat=matchMedia('(orientation:landscape) and (max-height:560px)'),tall=st.dataset.stopsTall,turned=()=>st.dataset.stopsTall=flat.matches?st.dataset.stops:tall;turned();flat.addEventListener('change',turned);
 const sideways=(x,w,h,c)=>{const y0=top.offsetTop+top.offsetHeight+14,room=h-y0-14,tw=lab[0].offsetWidth,S=Math.max(.1,Math.min(room/640,(tw/.45-tw-12)/360)),pw=360*S,col=pw+12+tw,y=y0+(room-640*S)*.4+320*S,A=seg(x,-.62,-.12),B=seg(x,.22,.8),
   left=[lerp(lerp(c-col/2,c-col-8,A),c-col*1.5-16,B),lerp(lerp(w+20,c+8,A),c-col/2,B),lerp(w+20,c+col/2+16,B)],come=[1,A,B];
  ph.forEach((p,i)=>{const u=come[i];p.style.clipPath='none';p.style.zIndex=i+1;put(p,left[i]+pw/2,y,S*lerp(1.1,1,u),lerp(-34,0,u),u>0?1:0);tag(lab[i],left[i]+pw+12,y-lab[i].offsetHeight/2,i?seg(u,.6,.95,'lin'):1)})};
 const lay=()=>{const x=still?3:clamp(-box.getBoundingClientRect().top/H(),-1,3),w=V(),h=H(),c=w/2,t0=top.offsetTop+top.offsetHeight+(phone()?18:30),lh=phone()?78:84,room=h-t0-lh-(phone()?70:26);if(flat.matches)return sideways(x,w,h,c);
  if(phone()){const s=Math.min(room/640,(w-92)/360),y=t0+320*s,A=seg(x,.12,.5),B=seg(x,.68,1.06),yl=y+320*s+16;ph.forEach((p,i)=>put(p,c,y,s));ph[1].style.clipPath=`inset(-9px -9px -9px ${lerp(103,-3,A).toFixed(2)}%)`;ph[2].style.clipPath=`inset(-9px -9px -9px ${lerp(103,-3,B).toFixed(2)}%)`;
   tag(lab[0],c,yl,1-seg(A,.35,.6,'lin'));tag(lab[1],c,yl,seg(A,.5,.8,'lin')*(1-seg(B,.35,.6,'lin')));tag(lab[2],c,yl,seg(B,.5,.8,'lin'));return}
  const S=Math.min(room/640,w*(w<1000?.262:.225)/360,.84),sm=S*.84,g=Math.min(w*.042,58),W=(360*S+2*360*sm+2*g),x3=c+W/2-180*S,x2=x3-180*S-g-180*sm,x1=x2-360*sm-g,y=t0+room/2,foot=y+320*S,A=seg(x,-.62,-.12),B=seg(x,.22,.8),mid=360*S*.92+g;
  const p1=lerp(lerp(c,c-mid/2,A),x1,B),s1=lerp(lerp(S,S*.92,A),sm,B),p2=lerp(lerp(c,c+mid/2,A),x2,B),s2=lerp(lerp(S*.86,S*.92,A),sm,B),yy=k=>foot-320*k;
  ph.forEach(p=>p.style.clipPath='none');ph[0].style.zIndex=2;ph[1].style.zIndex=1;ph[2].style.zIndex=3;
  put(ph[0],p1,yy(s1),s1,0);put(ph[1],p2,yy(s2),s2,lerp(-14,0,A),seg(A,0,.12,'lin'));put(ph[2],lerp(w+260*S,x3,B),y,S*lerp(1.1,1,B),lerp(-34,0,B),B>0?1:0);
  const yb=foot+20;tag(lab[0],p1,yb,1);tag(lab[1],p2,yb,seg(A,.55,.95,'lin'));tag(lab[2],lerp(x3+120,x3,B),yb,seg(B,.6,.95,'lin'))};
 const loop=()=>{if(!on||document.hidden)return;if(fresh&&v.readyState>=2){paint(v);fresh=false}lay();requestAnimationFrame(loop)};
 if(still){lay();addEventListener('resize',lay)}else{new IntersectionObserver((es,_,e=es[es.length-1])=>{const was=on;on=e.isIntersecting;on?v.play().catch(()=>{}):v.pause();if(on&&!was)requestAnimationFrame(loop)},{rootMargin:'100px'}).observe(box);document.addEventListener('visibilitychange',()=>{if(on)requestAnimationFrame(loop)});document.fonts.ready.then(lay);addEventListener('resize',lay)}}

{const grid=$('#tgrid');grid.innerHTML=D.types.map((t,i)=>`<figure class="ty" style="--d:${i%4}"><span class=v>${t.show.map((n,j)=>`<video data-src="loops/${n}.mp4" ${j?'':`data-poster="loops/${n}.webp"`} muted playsinline preload="none" tabindex="-1" aria-hidden="true"${j?'':' class=on'}></video>`).join('')}</span><figcaption><span>${t.t}</span><span class=num>${t.c}</span></figcaption></figure>`).join('')+`<div class="ty all"><p>You get all ${D.n}, with a page to search and watch every one.</p><a class="btn ringed" href="#price">Get the kit</a></div>`;$('#nf').textContent=D.types.length;
 $$('figure.ty',grid).forEach(f=>{const vs=$$('video',f),fs=vs.map(v=>{const c=face(v);if(c!==v){c.className=v.className;v.replaceWith(c)}return c});let k=0,on=false;const load=v=>{if(v&&!v.src){v.src=v.dataset.src;v.load()}},go=()=>{const n=(k+1)%vs.length,a=fs[k],b=vs[n],c=fs[n];load(b);const show=()=>{c.classList.add('on');a.classList.remove('on');k=n;load(vs[(k+1)%vs.length])},sw=()=>{if(!on)return;b.currentTime=0;b.play().then(()=>c===b?show():b.requestVideoFrameCallback(()=>requestAnimationFrame(show))).catch(()=>{})};b.readyState>=2?sw():b.addEventListener('loadeddata',sw,{once:true})};
  vs.forEach((v,i)=>v.onended=()=>{if(i===k)vs.length>1?go():(v.currentTime=0,v.play())});
  new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){const s=vs[0].dataset.poster;fs[0].still?fs[0].still(s):vs[0].poster=s;o.disconnect()}},{rootMargin:'1500px'}).observe(f);new IntersectionObserver((es,_,e=es[es.length-1])=>{if(e.isIntersecting)load(vs[0])},{rootMargin:'500px'}).observe(f);new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){f.classList.add('in');o.disconnect()}}).observe(f);new IntersectionObserver((es,_,e=es[es.length-1])=>{on=e.isIntersecting;if(still)return;on?vs[k].play().catch(()=>{}):vs[k].pause()},{threshold:.2}).observe(f)})}

{const e=$('#pay'),pick=['AI Fire video skill pack','GSAP Vault','Submagic Starter','Envato Elements Core','React Bits Pro'],yr=['Submagic Starter','Envato Elements Core'];e.innerHTML=`<b>What people usually pay for motion kits and video editing skills</b>${pick.map(n=>D.prices.find(q=>q.n===n)).map(q=>`<span>${q.n}<strong>${q.p}${yr.includes(q.n)?' a year':''}</strong></span>`).join('')}<small>From each company's own page on 22 December 2026. They're different products for overlapping jobs: skills, templates, captions and website parts.</small>`}

{const Q=[],tell=id=>window.aotpEvent?window.aotpEvent('scroll','#'+id):Q.push(id),o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){o.unobserve(e.target);tell(e.target.id)}}),{rootMargin:'-40% 0px'});
 $$('main>section[id]:not(#hero),body>footer').forEach(s=>o.observe(s));addEventListener('load',()=>setTimeout(()=>{if(window.aotpEvent)Q.splice(0).forEach(tell)},500))}

$$('[data-buy]').forEach(b=>b.addEventListener('click',()=>window.AOTPKit.buy(b)));
})();
}catch(e){setTimeout(()=>{throw e})}
try{
(()=>{
const box=document.getElementById('hover');if(!box)return;
const WAIT=1500,go=box.querySelector('a'),more=box.querySelector('button'),root=document.documentElement,H=()=>innerHeight;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,tall=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)');
const buy=[...document.querySelectorAll('[data-buy]')],own=[...document.querySelectorAll(`a[href="${go.getAttribute('href')}"]`)].filter(e=>!e.closest('#hover,header')).concat(buy),foot=document.querySelector('body>footer');
const seen=e=>{const r=e.getBoundingClientRect();if(!r.width||r.bottom<8||r.top>H()-8||getComputedStyle(e).visibility!=='visible')return false;let o=1;for(let n=e;n&&n!==root;n=n.parentElement)o*=+getComputedStyle(n).opacity;return o>.4};
const corner=()=>{const on=!own.some(seen);go.classList.toggle('on',on);root.classList.toggle('hovering',on)};

const stops=()=>{const y=scrollY,h=H(),S=[];document.querySelectorAll('main>section,body>footer').forEach(s=>{const top=s.getBoundingClientRect().top+y,end=top+s.offsetHeight,hold=!still&&s.querySelector('[data-stops]');
  if(hold){let a=hold.parentElement.getBoundingClientRect().top+y;for(let e=hold.previousElementSibling;e;e=e.previousElementSibling)a+=e.offsetHeight;(tall.matches&&hold.dataset.stopsTall||hold.dataset.stops).split(' ').forEach(z=>S.push(a+z*h));return}
  let c=top;S.push(c);while(c+h<end-h*.2)S.push(c=Math.min(c+h*.85,end-h))});
 return S.sort((a,b)=>a-b)};
const next=()=>{const y=scrollY,max=root.scrollHeight-H(),t=stops().find(v=>v>y+H()*.06);return t===undefined||Math.min(t,max)<y+12?null:Math.min(t,max)};

const things=()=>{const h=H(),out=[],g=document.createRange(),got=new Map([[root,{o:1,b:[-1e6,-1e6,1e6,1e6]}]]);
 const box=e=>{let v=got.get(e);if(v)return v;const p=box(e.parentElement),c=getComputedStyle(e);v={o:p.o*c.opacity,b:p.b,on:c.visibility==='visible'&&(!e.checkVisibility||e.checkVisibility())};if(c.overflowX!=='visible'){const r=e.getBoundingClientRect();v.b=[Math.max(p.b[0],r.left),Math.max(p.b[1],r.top),Math.min(p.b[2],r.right),Math.min(p.b[3],r.bottom)]}got.set(e,v);return v};
 const add=(r,e,word)=>{if(r.bottom<h*.45||r.top>h||r.width<2)return;const v=box(e),q=[Math.max(r.left,v.b[0]),Math.max(r.top+(word?r.height*.17:0),v.b[1]),Math.min(r.right,v.b[2]),Math.min(r.bottom,v.b[3]),word];if(v.on&&v.o>.3&&q[2]-q[0]>1&&q[3]-q[1]>1)out.push(q)};
 document.querySelectorAll('main>section,body>footer').forEach(s=>{const r=s.getBoundingClientRect();if(r.top>h||r.bottom<h*.45)return;const w=document.createTreeWalker(s,5);let n;while(n=w.nextNode()){
  if(n.nodeType===3){if(n.textContent.trim()&&!/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName)){g.selectNodeContents(n);for(const q of g.getClientRects())add(q,n.parentElement,1)}}
  else if(/^(A|BUTTON|INPUT|TEXTAREA|SELECT|SUMMARY)$/.test(n.tagName)||'keep'in(n.dataset||{}))add(n.getBoundingClientRect(),n)}});
 return out};
const place=kept=>{const w=more.offsetWidth,h=more.offsetHeight,W=root.clientWidth,m=parseFloat(getComputedStyle(go).right)||16,all=things();document.querySelectorAll('body>[data-keep]').forEach(e=>{if(seen(e)){const r=e.getBoundingClientRect();all.push([r.left,r.top,r.right,r.bottom,1])}});if(go.classList.contains('on'))all.push([go.offsetLeft-6,go.offsetTop,W,H(),1]);
 const cost=(x,y)=>{let t=0;for(const r of all){const a=Math.min(r[2],x+w)-Math.max(r[0],x),b=Math.min(r[3],y+h)-Math.max(r[1],y);if(r[4]&&a>0&&b>0)return 1/0;t+=Math.max(0,Math.min(r[2],x+w+6)-Math.max(r[0],x-6))*Math.max(0,Math.min(r[3],y+h+6)-Math.max(r[1],y-6))}return t};
 if(kept&&cost(...kept)<=kept[2])return kept;let at=null,least=1/0;
 find:for(let y=H()-m-h;y>H()*.5;y-=4)for(const x of[W/2-w/2,m,W-m-w]){const c=cost(x,y);if(c<least){least=c;at=[x,y,c]}if(!c)break find}
 if(at){more.style.left=at[0]+'px';more.style.bottom=H()-at[1]-h+'px'}return at};

let last=performance.now(),tried=0,gone=false,run=0,moving=false,q=0,n=0,spot;
const hide=()=>{more.classList.remove('on')},busy=()=>buy.some(seen)||!!foot&&foot.getBoundingClientRect().top<H()||!!document.querySelector('dialog[open]')||!!document.activeElement&&!!document.activeElement.closest('form,input,textarea')||!!String(getSelection());
setInterval(()=>{if(document.hidden)return;if(!(n++%3))corner();if(more.classList.contains('on')){if(busy())hide();else if(!(n%4)&&!(spot=place(spot))){hide();gone=true}return} // gone: it had to make way, so it doesn't come back until they move
 const t=performance.now();if(moving||gone||t-last<WAIT||t-tried<400||busy()||next()===null)return;tried=t;if(spot=place())more.classList.add('on')},100);
addEventListener('scroll',()=>{last=performance.now();gone=false;if(!moving)hide();if(!q)q=requestAnimationFrame(()=>{q=0;corner()})},{passive:true});
for(const t of['pointerdown','keydown'])addEventListener(t,e=>{if(!more.contains(e.target)){last=performance.now();gone=false}},{passive:true});

const EV=['wheel','touchstart','keydown','mousedown'],off=()=>{run++;moving=false;EV.forEach(t=>removeEventListener(t,off));last=performance.now()};
more.addEventListener('click',()=>{const to=next();hide();if(to===null)return;if(still){scrollTo({top:to,behavior:'instant'});return}
 off();moving=true;const id=run,a=scrollY,t0=performance.now(),T=1000*Math.min(3.6,Math.max(1.1,.9+1.25*Math.abs(to-a)/H()));EV.forEach(t=>addEventListener(t,off,{passive:true}));
 requestAnimationFrame(function f(t){if(id!==run)return;const u=Math.min(1,Math.max(0,(t-t0)/T));scrollTo({top:a+(to-a)*(u<.5?2*u*u:1-2*(1-u)*(1-u)),behavior:'instant'});u<1?requestAnimationFrame(f):off()})});
corner();
})();
}catch(e){setTimeout(()=>{throw e})}
