/* What hovers over the page. /kit/ and /system/ both use this file.
   The button in the corner is there whenever the page's own isn't on screen. "Keep scrolling" comes up when someone has been still for a second and a half, and a press takes them on to the next part.
   A part is a section, or a screen of a long one. A scene that holds the screen names its own: data-stops="0 .9" on the element that sticks, counted in screens since it locked, and data-stops-tall for a phone. */
(()=>{
const box=document.getElementById('hover');if(!box)return;
const WAIT=1500,go=box.querySelector('a'),more=box.querySelector('button'),root=document.documentElement,H=()=>innerHeight;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,tall=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)');
const buy=[...document.querySelectorAll('[data-buy]')],own=[...document.querySelectorAll(`a[href="${go.getAttribute('href')}"]`)].filter(e=>!e.closest('#hover,header')).concat(buy),foot=document.querySelector('body>footer');
/* on the screen, and not faded out */
const seen=e=>{const r=e.getBoundingClientRect();if(!r.width||r.bottom<8||r.top>H()-8||getComputedStyle(e).visibility!=='visible')return false;let o=1;for(let n=e;n&&n!==root;n=n.parentElement)o*=+getComputedStyle(n).opacity;return o>.4};
const corner=()=>{const on=!own.some(seen);go.classList.toggle('on',on);root.classList.toggle('hovering',on)};

const stops=()=>{const y=scrollY,h=H(),S=[];document.querySelectorAll('main>section,body>footer').forEach(s=>{const top=s.getBoundingClientRect().top+y,end=top+s.offsetHeight,hold=!still&&s.querySelector('[data-stops]');
  if(hold){let a=hold.parentElement.getBoundingClientRect().top+y;for(let e=hold.previousElementSibling;e;e=e.previousElementSibling)a+=e.offsetHeight;(tall.matches&&hold.dataset.stopsTall||hold.dataset.stops).split(' ').forEach(z=>S.push(a+z*h));return}
  let c=top;S.push(c);while(c+h<end-h*.2)S.push(c=Math.min(c+h*.85,end-h))});
 return S.sort((a,b)=>a-b)};
const next=()=>{const y=scrollY,max=root.scrollHeight-H(),t=stops().find(v=>v>y+H()*.06);return t===undefined||Math.min(t,max)<y+12?null:Math.min(t,max)};

/* the words and buttons, and anything marked data-keep, in the lower half of the screen that can really be seen: not faded out, not in a closed answer, and not cut off by the box they sit in. The top .17 of a line is empty space above its letters */
const things=()=>{const h=H(),out=[],g=document.createRange(),got=new Map([[root,{o:1,b:[-1e6,-1e6,1e6,1e6]}]]);
 const box=e=>{let v=got.get(e);if(v)return v;const p=box(e.parentElement),c=getComputedStyle(e);v={o:p.o*c.opacity,b:p.b,on:c.visibility==='visible'&&(!e.checkVisibility||e.checkVisibility())};if(c.overflowX!=='visible'){const r=e.getBoundingClientRect();v.b=[Math.max(p.b[0],r.left),Math.max(p.b[1],r.top),Math.min(p.b[2],r.right),Math.min(p.b[3],r.bottom)]}got.set(e,v);return v};
 const add=(r,e,word)=>{if(r.bottom<h*.45||r.top>h||r.width<2)return;const v=box(e),q=[Math.max(r.left,v.b[0]),Math.max(r.top+(word?r.height*.17:0),v.b[1]),Math.min(r.right,v.b[2]),Math.min(r.bottom,v.b[3]),word];if(v.on&&v.o>.3&&q[2]-q[0]>1&&q[3]-q[1]>1)out.push(q)};
 document.querySelectorAll('main>section,body>footer').forEach(s=>{const r=s.getBoundingClientRect();if(r.top>h||r.bottom<h*.45)return;const w=document.createTreeWalker(s,5);let n;while(n=w.nextNode()){
  if(n.nodeType===3){if(n.textContent.trim()&&!/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName)){g.selectNodeContents(n);for(const q of g.getClientRects())add(q,n.parentElement,1)}}
  else if(/^(A|BUTTON|INPUT|TEXTAREA|SELECT|SUMMARY)$/.test(n.tagName)||'keep'in(n.dataset||{}))add(n.getBoundingClientRect(),n)}});
 return out};
/* where it goes: the foot of the screen, in the middle, or to one side when the corner button, some words or a fixed bar marked data-keep are in the way, or up to the nearest clear spot.
   With nowhere clear it takes the spot that covers least, but never one on top of words, the corner button or the bar. When that's all there is it stays away. Once it's up it stays put, unless more arrives under it */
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

/* a press glides there, slower the further it is. A wheel, a touch, a key or a click of their own takes over at once */
const EV=['wheel','touchstart','keydown','mousedown'],off=()=>{run++;moving=false;EV.forEach(t=>removeEventListener(t,off));last=performance.now()};
more.addEventListener('click',()=>{const to=next();hide();if(to===null)return;if(still){scrollTo({top:to,behavior:'instant'});return}
 off();moving=true;const id=run,a=scrollY,t0=performance.now(),T=1000*Math.min(3.6,Math.max(1.1,.9+1.25*Math.abs(to-a)/H()));EV.forEach(t=>addEventListener(t,off,{passive:true}));
 requestAnimationFrame(function f(t){if(id!==run)return;const u=Math.min(1,Math.max(0,(t-t0)/T));scrollTo({top:a+(to-a)*(u<.5?2*u*u:1-2*(1-u)*(1-u)),behavior:'instant'});u<1?requestAnimationFrame(f):off()})});
corner();
})();
