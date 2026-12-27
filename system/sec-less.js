/* `less`: five whole Reels on a curved bank of screens. They glide in along the curve from both sides, then each one plays its Reel from start to finish and round again, starting at a different point (data-t, which is its poster too).
   Press one and it grows into a big view of the whole Reel, from the beginning, with a bar to drag and a button for the sound: his voice, or the speaker's, and the effects. It's off until somebody presses it, and stays the way they left it for the next one. SY.stages.less.seek(s) draws one moment. */
(()=>{const {$,$$,clamp,lerp,seg,still,phone,clock}=SY,sec=$('#less');if(!sec)return;
const row=$('.less-row',sec),head=$('.head',sec),D=Math.PI/180,STEP=9,can=matchMedia('(hover:hover)').matches;
let W=0,ph=phone(),w=250,hh=444,R=1759,P=1400,cy=236,lean=0,to=0,over=-1,cur=null;
const C=$$('.less-c',sec).map((b,i)=>{const cv=$('canvas',b),c={b,i,k:i-2,n:b.dataset.f,t0:+b.dataset.t,len:+b.dataset.l,s:$('.less-s',b),nm:$('.less-n',b),bar:$('.less-p b',b),img:$('img',b),cv,g:cv.getContext('2d',{alpha:false}),f:0,v:0,x0:0,at:0,lost:false,ready:false};
 /* on a phone only the ones in view load and play */
 c.film=SY.film(`media/less-${c.n}.mp4`,b,{near:ph?'900px 140':1200});const v=c.film.v;v.addEventListener('loadedmetadata',()=>{c.len=v.duration;v.currentTime=cur===c?0:c.t0},{once:true});v.addEventListener('seeked',()=>{c.ready=true;c.at=v.currentTime;landed(v)});return c});
/* the posters come as the section gets near: a browser won't fetch a lazy picture further along a row you swipe until it's already in view */
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){o.disconnect();C.forEach(c=>c.img.loading='eager')}},{rootMargin:'1400px'}).observe(sec);
/* sizes, on resize only. The bank is the inside of a cylinder, R across and P from the eye, both in proportion to one screen */
const place=a=>{const x=R*Math.sin(a),z=R*(1-Math.cos(a));return[x,z,P/(P-z)]},side=(a,u)=>(R*Math.sin(a)+u*w/2*Math.cos(a))*P/(P-R*(1-Math.cos(a))-u*w/2*Math.sin(a));let gut=20;
const size=()=>{W=row.clientWidth;ph=phone();const H=innerHeight;
 if(ph){gut=parseFloat(getComputedStyle(row).paddingLeft)||20;C.forEach(c=>{c.b.style.width='';c.b.style.height=c.b.style.transform=c.s.style.cssText=c.nm.style.cssText=''});row.style.removeProperty('--less-h');w=C[0].b.offsetWidth}
 else{const free=H-94-66-(row.getBoundingClientRect().top-head.getBoundingClientRect().top)-86;w=Math.min((W-140)/5.66,Math.max(free/1.893,150),310);/* the window's width always wins, so nothing is ever cut off */hh=w*16/9;R=w*7.036;P=w*5.6;const far=place(2*STEP*D)[2],half=hh/2*far;cy=half+4;
  C.forEach(c=>{const A=c.k*STEP*D,[x,,s]=place(A),bw=side(A,1)-side(A,-1),l=W/2+side(A,-1);c.x0=x*s;c.b.style.cssText=`--p0:${(c.t0/c.len).toFixed(3)};width:${bw.toFixed(1)}px;height:${(cy+half+84).toFixed(1)}px;transform:translate(${l.toFixed(1)}px,0)`;c.s.style.cssText=`width:${w.toFixed(1)}px;height:${hh.toFixed(1)}px;left:${(W/2-w/2-l).toFixed(1)}px;top:${(cy-hh/2).toFixed(1)}px`;c.nm.style.cssText=`left:0;top:${(cy+half+15).toFixed(1)}px;width:100%`});
  row.style.setProperty('--less-h',(cy+half+84).toFixed(0)+'px')}
 /* the header turns white where the sky is deep enough behind it, and back again on the way out */
 const out=$('.less-out',sec);sec.dataset.blue=((out.offsetTop+out.offsetHeight*.26)/sec.offsetHeight).toFixed(3)};
/* Safari can lose a film's first "there's a new frame" signal, and then none ever come and the screen would sit on its poster. So this goes by the film's own clock too: moved on with no signal, it's a new frame */
const fresh=(c,v)=>{const d=Math.abs(v.currentTime-c.at);if(c.film.fresh)c.lost=false;else if(d>(c.lost?.03:.15))c.lost=true;else return false;c.at=v.currentTime;c.film.fresh=false;return true};
const draw=(t,dt)=>{if(!W)return;
 for(const c of C){const v=c.film.v;if(c.ready&&v.readyState>1&&fresh(c,v)){c.g.drawImage(v,0,0,432,768);if(!c.go){c.go=true;c.b.classList.add('go')}if(cur===c&&!bv.ok)hold.drawImage(c.cv,0,0)}if(c.ready)c.bar.style.transform=`scaleX(${(v.currentTime/c.len).toFixed(4)})`}
 if(cur)return;
 if(ph){const st=w+16,x=row.scrollLeft,mx=Math.max(1,5*st-16+2*gut-W),on=lerp(gut+w/2,W-gut-w/2,clamp(x/mx));for(const c of C){const e=seg(t,.07*c.i,.9+.07*c.i,'out'),d=clamp((gut+w/2+c.i*st-x-on)/st,-1.3,1.3)+(1-e)*1.4;c.a=-d*11;c.b.style.transform=e<1?`translate3d(${((1-e)*(90+50*c.i)).toFixed(1)}px,0,0)`:'';c.s.style.transform=`perspective(1100px) rotateY(${c.a.toFixed(2)}deg)`}return}
 lean+=(to-lean)*(dt?1-Math.exp(-dt*3.4):0);/* it slides along its curve a little, never so far that an end screen could leave the window */
 const sway=still?0:Math.sin(t*.5)*.45*clamp((t-1)/2)+lean,hot=over<0?0:C[over].f;
 for(const c of C){const k=c.k,far=Math.abs(k),e=seg(t,far?.07*(far-1):0,1.02+(far?.07*(far-1):0),'out');
  if(dt){c.v+=(((over===c.i&&t>1?1:0)-c.f)*150-c.v*20)*dt;c.f+=c.v*dt}
  const a=(k*STEP+Math.sign(k)*(27+8*far)*(1-e)+sway+(hot&&over!==c.i&&far<2?Math.sign(c.i-over)*hot*.35:0))*D,[x,z0]=place(a),z1=z0-(k?0:(1-e)*w*.5),z=z1+c.f*w*.3,s=P/(P-z);
  c.s.style.transform=`perspective(${P.toFixed(0)}px) translate3d(${(x*(P-z)/(P-z1)).toFixed(2)}px,${((k?0:(1-e)*20)-hh/2*(s-P/(P-z1))/s).toFixed(2)}px,${z.toFixed(2)}px) rotateY(${(-a/D*(1-c.f*.8)).toFixed(3)}deg)`;c.a=-a/D;
  const q=c.f>.05?2:1;if(q!==c.q)c.b.style.zIndex=c.q=q;
  const l=seg(t,.3+.07*far,.85+.07*far,'out');c.nm.style.opacity=l.toFixed(3);c.nm.style.transform=`translate(${(x*P/(P-z0)-c.x0).toFixed(2)}px,${((1-l)*10).toFixed(2)}px)`}};
/* ---- the big view. The pressed screen grows into it with its own small film, playing from the beginning at once. The big film joins on the same frame as soon as it has loaded, so there's never a wait.
   on() is whichever of the two you're watching, and that's the one the bar and the buttons move. `going` is whether it should be playing, `want` is where you've asked it to go. */
const pop=$('#less-pop'),big=$('.less-big',pop),bv=$('video',big),hold=$('canvas',big).getContext('2d',{alpha:false}),bar=$('.less-seek',pop),time=$('.less-time',pop),play=$('.less-play',pop),snd=$('.less-snd',pop),sndT=$('span',snd),root=document.documentElement;
let raf=0,want=null,drag=false,going=false,shutting=false,top=false,off=null,sound=false,moved=false,wait=0;const on=()=>bv.ok||!cur||!cur.film.v.readyState?bv:cur.film.v,len=()=>cur?cur.len:1,mmss=s=>`${s/60|0}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const show=s=>{const n=len(),f=(clamp(s/n)*100).toFixed(2);if(!drag)bar.value=f;bar.style.setProperty('--f',f+'%');const m=`${mmss(Math.min(s,n))} / ${mmss(n)}`;if(time.textContent!==m)time.textContent=m},say=s=>bar.setAttribute('aria-valuetext',`${Math.round(s)} of ${Math.round(len())} seconds`);
const mark=()=>{play.classList.toggle('held',!going);play.setAttribute('aria-label',going?'Pause':'Play')};
const run=()=>{going=true;mark();const v=on();if(top){top=false;go(0)}if(v!==bv)bv.play().catch(()=>{});v.play().catch(()=>{if(cur&&v===on()&&v.paused&&!wait)rest()})},rest=()=>{going=false;bv.pause();if(cur&&cur.film.v.src)cur.film.v.pause();mark();say(on().currentTime)},flip=()=>going?rest():run();
const go=s=>{top=false;want=clamp(s,0,len()-.06);const v=on();if(v.readyState&&!v.seeking)v.currentTime=want;show(want);say(want)};
/* only the big film has sound, so it's heard once that one has joined. A phone lets it be, because the press that opened it also started this film */
const hear=()=>{bv.muted=!(sound&&bv.ok);snd.classList.toggle('on',sound);const m=!sound?'Turn on sound':bv.ok?'Mute':'Loading sound';if(sndT.textContent!==m)sndT.textContent=m};
/* while the big film is still loading, the small one waits on its first picture, so the first word isn't lost. Never for longer than two and a half seconds */
const waitFor=c=>{clearTimeout(wait);c.film.v.pause();wait=setTimeout(()=>{wait=0;if(cur===c&&going&&!bv.ok)c.film.v.play().catch(()=>{})},2500)};
/* near the start it goes back to the beginning, so nobody comes in halfway through a sentence. Not if they've picked their own place on the bar */
const early=()=>!moved&&on().currentTime<10,flipSound=()=>{sound=!sound;hear();if(!sound)return;const e=early();if(e)go(0);if(!going)run();if(e&&!bv.ok&&!still)waitFor(cur)};
/* a film can only chase one place at a time, so it goes on to the newest one when it lands */
const landed=v=>{if(!cur||want===null||v!==on())return;if(Math.abs(want-v.currentTime)>.03)v.currentTime=want;else if(!drag)want=null};bv.addEventListener('seeked',()=>landed(bv));
const join=c=>{const v=c.film.v,o={once:true,signal:off.signal};let k=0;const seen=()=>{if(cur!==c||shutting||bv.ok)return;if(going&&bv.paused){bv.play().then(seen).catch(()=>{});return}/* a phone saving power can refuse it: then the small one stays */bv.ok=true;bv.classList.add('on');v.pause();if(want!==null)go(want);else if(wait||sound&&early())go(0);clearTimeout(wait);wait=0;hear()};
 const meet=()=>{if(cur!==c||shutting)return;const s=want!==null?want:still?c.t0:v.readyState?v.currentTime+(going?.08:0):0;if(Math.abs(bv.currentTime-s)>.2&&k++<6){bv.addEventListener('seeked',meet,o);bv.currentTime=s;return}if(bv.requestVideoFrameCallback)bv.requestVideoFrameCallback(seen);setTimeout(seen,bv.requestVideoFrameCallback?300:80)};
 bv.addEventListener('loadeddata',meet,o)};
const lay=()=>{const VW=innerWidth,VH=innerHeight,p=phone(),h=Math.min(p?(VW-28)*16/9:1000,VH-(p?64:28)-(p?66:70)),t=p?Math.max(62,(VH-h-60)/2):Math.max(28,(VH-h-52)/2);pop.style.setProperty('--bh',h.toFixed(1)+'px');pop.style.setProperty('--bt',t.toFixed(1)+'px');return{h,x:VW/2,y:t+h/2}};
const small=c=>{const r=c.s.getBoundingClientRect(),m=lay();return`translate(${(r.left+r.width/2-m.x).toFixed(1)}px,${(r.top+r.height/2-m.y).toFixed(1)}px) perspective(1400px) rotateY(${(c.a||0).toFixed(2)}deg) scale(${(r.height/m.h).toFixed(4)})`};
const open=c=>{if(pop.open||!pop.showModal)return;const from=small(c),v=c.film.v;cur=c;off=new AbortController();shutting=drag=moved=false;want=null;hold.drawImage(c.go?c.cv:c.img,0,0,432,768);C.forEach(o=>o!==c&&o.film.v.pause());
 bv.preload='auto';bv.src=`media/less-${c.n}-l.mp4`;join(c);if(still){top=true;going=false;mark();show(c.t0);say(c.t0)}else{if(v.readyState){c.ready=false;v.currentTime=0}run();show(0);say(0);if(sound)waitFor(c)}hear();
 pop.setAttribute('aria-label',$('.less-w b',c.b).textContent);root.style.setProperty('--less-sb',innerWidth-root.clientWidth+'px');pop.classList.remove('off');pop.showModal();bar.focus({preventScroll:true});c.s.style.visibility='hidden';
 if(!still)big.animate([{transform:from},{transform:'none'}],{duration:620,easing:'cubic-bezier(.16,1,.3,1)'});
 const tick=()=>{if(!pop.open)return;raf=requestAnimationFrame(tick);if(!drag&&want===null&&(bv.ok||!still))show(on().currentTime)};raf=requestAnimationFrame(tick)};
/* it goes back into its place at the moment you'd got to, and carries on from there */
const shut=()=>{if(!pop.open||shutting)return;shutting=true;bv.muted=true;if(still)return pop.close();const c=cur,v=c.film.v;pop.classList.add('off');if(bv.ok){c.t0=(bv.currentTime+(going?.42:0))%len();if(v.readyState){c.ready=false;v.currentTime=c.t0}}
 const a=big.animate([{transform:'none'},{transform:small(c)}],{duration:420,easing:'cubic-bezier(.45,0,.15,1)',fill:'forwards'});a.onfinish=()=>{if(bv.ok&&cur===c){c.g.drawImage(bv,0,0,432,768);c.go=true;c.b.classList.add('go')}pop.close();a.cancel()}};
/* whatever closes it, this puts everything back */
pop.addEventListener('close',()=>{const c=cur;cancelAnimationFrame(raf);clearTimeout(wait);wait=0;off.abort();cur=null;drag=shutting=going=bv.ok=false;bv.muted=true;bv.classList.remove('on');bv.pause();bv.removeAttribute('src');bv.load();if(c){c.s.style.visibility='';c.b.focus({preventScroll:true})}if(!still)C.forEach(o=>{if(o.film.want&&o.film.v.src)o.film.v.play().catch(()=>{})})});
pop.addEventListener('cancel',e=>{e.preventDefault();shut()});pop.addEventListener('click',e=>{if(e.target===pop)shut()});$('.less-x',pop).addEventListener('click',shut);play.addEventListener('click',flip);big.addEventListener('click',flip);snd.addEventListener('click',flipSound);
pop.addEventListener('touchmove',e=>{if(e.target!==bar&&e.touches.length<2)e.preventDefault()},{passive:false});document.addEventListener('visibilitychange',()=>{if(!cur||!going||drag)return;if(!document.hidden)run();else if(sound)bv.pause()});
/* the bar: press or drag anywhere on it (an iPhone's own slider only takes hold of the knob), or use the keys */
const seek=e=>{const r=bar.getBoundingClientRect(),u=clamp((e.clientX-r.left-9)/(r.width-18));bar.value=u*100;moved=true;go(u*len())},drop=()=>{if(!drag)return;drag=false;bar.focus({preventScroll:true});if(!on().seeking)want=null;if(going)run()};
bar.addEventListener('pointerdown',e=>{if(e.button)return;drag=true;on().pause();seek(e)});addEventListener('pointermove',e=>{if(drag)seek(e)});addEventListener('pointerup',drop);addEventListener('pointercancel',drop);bar.addEventListener('input',()=>{if(!drag){moved=true;go(bar.value/100*len())}});
bar.addEventListener('keydown',e=>{const s=want===null?on().currentTime:want,m={ArrowRight:s+2,ArrowUp:s+2,ArrowLeft:s-2,ArrowDown:s-2,PageUp:s+10,PageDown:s-10,Home:0,End:len()}[e.key];if(m!==undefined){e.preventDefault();moved=true;go(m)}else if(e.key===' '){e.preventDefault();flip()}});
C.forEach((c,i)=>{c.b.addEventListener('click',()=>open(c));if(can){c.b.addEventListener('pointerenter',()=>{over=i});c.b.addEventListener('pointerleave',()=>{if(over===i)over=-1})}});
if(can&&!still)sec.addEventListener('pointermove',e=>{to=-(e.clientX/innerWidth-.5)*.9},{passive:true});sec.addEventListener('pointerleave',()=>{to=0});
size();const h=clock(sec,draw,{rest:9,at:.42});h.point=i=>{over=i;C.forEach((c,j)=>{c.f=+(j===i);c.v=0})};
document.fonts.ready.then(()=>{size();if(still)draw(9,0)});let q=0;addEventListener('resize',()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>{if(cur)lay();if(ph&&phone()&&row.clientWidth===W)return;/* only a phone's toolbar */size();if(still)draw(9,0)})})})();
