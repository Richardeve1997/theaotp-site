/* theaotp.com/kit. Everything that moves is worked out from how far the page is scrolled, or plays while it's on screen. Scroll is read, never intercepted. */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],D=window.KIT;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,E={lin:u=>u,move:u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,out:u=>1-Math.pow(1-u,4)},seg=(x,a,b,e='move')=>E[e](clamp((x-a)/(b-a)));
const still=document.documentElement.classList.contains('still'),small=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)'),phone=()=>small.matches,H=()=>innerHeight,V=()=>document.documentElement.clientWidth;
$$('[data-n]').forEach(e=>e.textContent=D.n);

/* ---------- nav ---------- */
const nav=$('#nav'),blue=['#hero','#kinds','#close'].map(s=>$(s)).filter(Boolean),hero=$('#hero');let ly=0;const navs=()=>{const y=scrollY,over=e=>{const r=e.getBoundingClientRect();return r.top<=34&&r.bottom>34},b=blue.find(over);nav.classList.toggle('up',!!b);nav.classList.toggle('bare',!!b);
 if(over(hero))nav.classList.toggle('away',-hero.getBoundingClientRect().top>H()*.34);else if(y>ly+4)nav.classList.add('away');else if(y<ly-4)nav.classList.remove('away');ly=y};addEventListener('scroll',navs,{passive:true});navs();
$$('a[href^="#"]:not([data-buy])').forEach(a=>a.addEventListener('click',e=>{const t=$(a.getAttribute('href'));if(!t)return;e.preventDefault();t.scrollIntoView({behavior:still||Math.abs(t.getBoundingClientRect().top)>H()*4?'auto':'smooth'});history.replaceState(null,'',a.getAttribute('href'))}));

/* ---------- small films: load near the screen, play on it ---------- */
const near=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting&&!v.src&&v.dataset.src)v.src=v.dataset.src}),{rootMargin:'500px'}),seenV=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(still)return;e.isIntersecting?v.play().catch(()=>{}):v.pause()}),{threshold:phone()?.6:.25});
const film1=v=>{near.observe(v);seenV.observe(v)},vid=(n,c='',dir='loops')=>`<video class="${c}" data-src="${dir}/${n}.mp4" poster="${dir}/${n}.webp" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>`;

/* ---------- the same take three ways: one film holds all three side by side, so they can never drift apart ---------- */
{const box=$('#compare'),st=$('#cstage'),ph=$$('.ph',box),cx=$$('canvas',box).map(c=>c.getContext('2d')),lab=$$('.clab',box),top=$('.ctop',box),v=newFilm(true);v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='none';v.poster='';
 const paint=s=>cx.forEach((c,i)=>c.drawImage(s,i*540,0,540,960,0,0,540,960));let fresh=false,on=false;const tick=()=>{fresh=true;v.requestVideoFrameCallback&&v.requestVideoFrameCallback(tick)};
 /* the film is 3 MB and a screen further down, so it waits until someone starts to scroll */
 const moved=new Promise(r=>{const f=()=>{if(scrollY>40){removeEventListener('scroll',f);r()}};addEventListener('scroll',f,{passive:true});f()});
 const load=()=>{pic('three').then(im=>{if(im&&!v.currentTime)paint(im)});if(!still)Promise.all([stillsUp,moved]).then(()=>{v.src='media/three.mp4';v.load();v.requestVideoFrameCallback?v.requestVideoFrameCallback(tick):v.ontimeupdate=()=>fresh=true;if(on)v.play().catch(()=>{})})};
 new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){restGo.then(load);o.disconnect()}},{rootMargin:'1200px'}).observe(box);
 const put=(e,x,y,s,ry=0,o=1)=>{e.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) perspective(1500px) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(4)}) translate(-180px,-320px)`;e.style.opacity=o;e.style.visibility=o>.004?'visible':'hidden'};
 const tag=(e,x,y,o)=>{e.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;e.style.opacity=o;e.style.visibility=o>.004?'visible':'hidden'};
 /* a phone held sideways has no height to spare, and the corner button is at the foot of it, so the words go beside each take. The takes come in one after the other from the right, the way they do on a laptop */
 const flat=matchMedia('(orientation:landscape) and (max-height:560px)'),tall=st.dataset.stopsTall,turned=()=>st.dataset.stopsTall=flat.matches?st.dataset.stops:tall;turned();flat.addEventListener('change',turned);
 const sideways=(x,w,h,c)=>{const y0=top.offsetTop+top.offsetHeight+14,room=h-y0-14,tw=lab[0].offsetWidth,S=Math.max(.1,Math.min(room/640,(tw/.45-tw-12)/360)),pw=360*S,col=pw+12+tw,y=y0+(room-640*S)*.4+320*S,A=seg(x,-.62,-.12),B=seg(x,.22,.8),
   left=[lerp(lerp(c-col/2,c-col-8,A),c-col*1.5-16,B),lerp(lerp(w+20,c+8,A),c-col/2,B),lerp(w+20,c+col/2+16,B)],come=[1,A,B];
  ph.forEach((p,i)=>{const u=come[i];p.style.clipPath='none';p.style.zIndex=i+1;put(p,left[i]+pw/2,y,S*lerp(1.1,1,u),lerp(-34,0,u),u>0?1:0);tag(lab[i],left[i]+pw+12,y-lab[i].offsetHeight/2,i?seg(u,.6,.95,'lin'):1)})};
 /* x is how many screens the page has moved since this section locked in place. Two takes are up by the time it does, the third comes in after half a screen */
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

/* ---------- the library: one tile for each type, playing three of what's in it ---------- */
{const grid=$('#tgrid');grid.innerHTML=D.types.map((t,i)=>`<figure class="ty" style="--d:${i%4}"><span class=v>${t.show.map((n,j)=>`<video data-src="loops/${n}.mp4" ${j?'':`data-poster="loops/${n}.webp"`} muted playsinline preload="none" tabindex="-1" aria-hidden="true"${j?'':' class=on'}></video>`).join('')}</span><figcaption><span>${t.t}</span><span class=num>${t.c}</span></figcaption></figure>`).join('')+`<div class="ty all"><p>You get all ${D.n}, with a page to search and watch every one.</p><a class="btn ringed" href="#price">Get the kit</a></div>`;$('#nf').textContent=D.types.length;
 $$('figure.ty',grid).forEach(f=>{const vs=$$('video',f),fs=vs.map(v=>{const c=face(v);if(c!==v){c.className=v.className;v.replaceWith(c)}return c});let k=0,on=false;const load=v=>{if(v&&!v.src){v.src=v.dataset.src;v.load()}},go=()=>{const n=(k+1)%vs.length,a=fs[k],b=vs[n],c=fs[n];load(b);const show=()=>{c.classList.add('on');a.classList.remove('on');k=n;load(vs[(k+1)%vs.length])},sw=()=>{if(!on)return;b.currentTime=0;b.play().then(()=>c===b?show():b.requestVideoFrameCallback(()=>requestAnimationFrame(show))).catch(()=>{})};b.readyState>=2?sw():b.addEventListener('loadeddata',sw,{once:true})};
  vs.forEach((v,i)=>v.onended=()=>{if(i===k)vs.length>1?go():(v.currentTime=0,v.play())});
  new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){const s=vs[0].dataset.poster;fs[0].still?fs[0].still(s):vs[0].poster=s;o.disconnect()}},{rootMargin:'1500px'}).observe(f);new IntersectionObserver((es,_,e=es[es.length-1])=>{if(e.isIntersecting)load(vs[0])},{rootMargin:'500px'}).observe(f);new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){f.classList.add('in');o.disconnect()}}).observe(f);new IntersectionObserver((es,_,e=es[es.length-1])=>{on=e.isIntersecting;if(still)return;on?vs[k].play().catch(()=>{}):vs[k].pause()},{threshold:.2}).observe(f)})}

/* ---------- what people usually pay, kept to one line ---------- */
{const e=$('#pay'),pick=['AI Fire video skill pack','GSAP Vault','Submagic Starter','Envato Elements Core','React Bits Pro'],yr=['Submagic Starter','Envato Elements Core'];e.innerHTML=`<b>What people usually pay for motion kits and video editing skills</b>${pick.map(n=>D.prices.find(q=>q.n===n)).map(q=>`<span>${q.n}<strong>${q.p}${yr.includes(q.n)?' a year':''}</strong></span>`).join('')}<small>From each company's own page on 22 December 2026. They're different products for overlapping jobs: skills, templates, captions and website parts.</small>`}

/* ---------- how far down people get, for the sales report: each section once, when it reaches the middle of the screen. The home page counts the same way ---------- */
{const Q=[],tell=id=>window.aotpEvent?window.aotpEvent('scroll','#'+id):Q.push(id),o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){o.unobserve(e.target);tell(e.target.id)}}),{rootMargin:'-40% 0px'});
 $$('main>section[id]:not(#hero),body>footer').forEach(s=>o.observe(s));addEventListener('load',()=>setTimeout(()=>{if(window.aotpEvent)Q.splice(0).forEach(tell)},500))}

/* ---------- buying ---------- */
$$('[data-buy]').forEach(b=>b.addEventListener('click',()=>window.AOTPKit.buy(b)));
})();
