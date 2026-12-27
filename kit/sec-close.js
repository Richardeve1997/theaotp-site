/* The end of the page. Each word of the line gets its plate as he says it, and the sound of it travels out from the microphone through a field of dots. */
(()=>{
const box=document.getElementById('close');if(!box)return;
const cv=box.querySelector('canvas'),g=cv.getContext('2d'),me=box.querySelector('.close-me'),words=[...box.querySelectorAll('h2 span')],still=document.documentElement.classList.contains('still');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),soft=u=>{u=clamp(u);return u*u*(3-2*u)};
/* when each word starts and stops, in seconds. Then the sounds: when, and how loud */
const SAY=[[0,.34],[.36,.6],[.62,1.06],[1.08,1.95]],SOUND=[[0,.85],[.36,.5],[.62,1],[1.08,.9],[1.5,.65]],LOOP=4.4,FAST=470;
let w=0,h=0,dpr=1,dots=[],on=false,t0=0,cur=-2;
/* a dot knows how far it is from the microphone and how much it's allowed to show. The sound only goes forward, and it keeps clear of the words and the pale sky */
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
