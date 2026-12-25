/* ask for a change once. A line of light runs down this Reel with the change behind it, writes it on the page in the middle and runs down the next Reel, which then has it too: one move from start to finish.
   Both Reels are filmed four times over in one sheet film, media/tweak-reels: as they were, then with one, two and three requests in. So every version is a real render, and none of them can drift apart.
   The requests are typed into the page's own chat bar (SY.ask), and the light leaves when one is sent. SY.stages.tweak.seek(s) holds one exact moment of a plain run-through, set(s) plays on from there */
(()=>{const {$,$$,clamp,lerp,seg,clock,sheet,fit,phone,still}=SY,box=$('#tweak');if(!box)return;
const row=$('.tweak-row',box),reel=$$('.tweak-reel',box),fr=$$('.fr',box),cv=fr.map(f=>$('canvas',f)),g=cv.map(c=>c.getContext('2d',{alpha:false})),over=$('.tweak-light',box),k=over.getContext('2d'),mid=$('.tweak-mid',box),page=$('.tweak-page',box),pile=$$('.tweak-page>i',box).map(e=>({e,v:-1})),note=$('[role=status]',box),asks=$$('.tweak-asks button',box);
const line=$$('li',page).map(e=>({e,b:$('b',e),m:$('em',e),c:$('circle',e),p:$('path',e),s:$('em span',e),w:-1,t:-1}));
const film=sheet(phone()?'media/tweak-reels-s':'media/tweak-reels',box,{cols:4,rows:2});
const SAY=['Put it all back.','Make the captions bigger.','Highlight the words in pink.','Bring me a bit closer.'];
/* GO: the whole hand-over, in seconds. BACK: a quick wipe of everything at once. END: the light goes out */
const GO=1.6,BACK=.6,END=.16,ez=u=>(1-Math.cos(Math.PI*clamp(u)))/2,inv=f=>Math.acos(1-2*clamp(f))/Math.PI;
let ph=false,A,B,way=[],od=1,X=[0,0,0,0],last=['',''],lit=true;
const at=e=>{let x=0,y=0,n=e;for(;n&&n!==row;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}return{x,y,w:e.offsetWidth,h:e.offsetHeight}};
/* the light's way for each line of the page: along the foot of this Reel, up to the line, along it, and on to the top of the next Reel. Points are [x, y, distance so far] */
const size=()=>{ph=phone();A=at(fr[0]);B=at(fr[1]);const p=at(page),o=ph?6:14;cv.forEach((c,i)=>fit(c,fr[i]));od=fit(over,over).d;last=['',''];
 const x0=A.x-o,x1=A.x+A.w+o,y0=A.y+A.h+9,z0=B.x-o,z1=B.x+B.w+o,zy=B.y-9,L=x1-x0;X=[x0,x1,z0,z1];
 way=line.map(({e,b,m})=>{const r=at(e),y=r.y+r.h-.5,q=[],add=(x,y)=>{const n=q.length;q.push([x,y,n?q[n-1][2]+Math.hypot(x-q[n-1][0],y-q[n-1][1]):0])},
  bend=(ax,ay,bx,by,c,e)=>{for(let i=1;i<=30;i++){const u=i/30,v=1-u;add(v*v*v*ax+3*v*v*u*(ax+c)+3*v*u*u*(bx-e)+u*u*u*bx,(v+3*u)*v*v*ay+(u+3*v)*u*u*by)}};let s0;
  if(ph){add(x1,y0);add(x0,y0);bend(x0,y0,p.x,y,-18,18);s0=q[q.length-1][2];add(p.x+p.w,y);bend(p.x+p.w,y,z1,zy,18,-18);add(z0,zy)}
  else{const pull=(dx,dy)=>dx*clamp(.62+Math.abs(dy)/900,.62,1),c=pull(p.x-x1,y0-y),e=pull(z0-p.x-p.w,y-zy);add(x0,y0);add(x1,y0);bend(x1,y0,p.x,y,c,c);s0=q[q.length-1][2];add(p.x+p.w,y);bend(p.x+p.w,y,z0,zy,e,e);add(z1,zy)}
  const S=A.h+18,D=q[q.length-1][2]-L,Z=S+D+B.h+18,when=v=>GO*inv((S+s0+at(v).x-p.x-L)/Z);return{q,L,S,D,Z,ts:when(b),tk:when(m),off:GO*inv((S+s0+p.w-L*.3)/Z)}})};
/* the light itself: a straight bar while it runs down a Reel, a ribbon with a fading tail on the way across */
const thin=()=>ph?2.6:3.2,ink=(c,f)=>{k.lineCap=k.lineJoin='round';k.strokeStyle=c('255,255,255');k.lineWidth=thin()+2;f();k.strokeStyle=c('17,153,215');k.lineWidth=thin();f()};
const bar=(a,b,y,l)=>{const c=(a+b)/2,h=(b-a)/2*l-thin()/2;if(h>0)ink(v=>`rgb(${v})`,()=>{k.beginPath();k.moveTo(c-h,y);k.lineTo(c+h,y);k.stroke()})};
const ribbon=(q,s0,s1,fade)=>{const spot=s=>{let j=1;while(j<q.length-1&&q[j][2]<s)j++;const p=q[j-1],m=q[j],u=(s-p[2])/(m[2]-p[2]||1);return[lerp(p[0],m[0],u),lerp(p[1],m[1],u)]},t=thin()/2,a=spot(s0+t),b=spot(s1-t),way=[a,...q.filter(p=>p[2]>s0+t&&p[2]<s1-t),b];
 ink(v=>{const l=k.createLinearGradient(a[0],a[1],b[0],b[1]);l.addColorStop(0,`rgba(${v},${(1-fade).toFixed(3)})`);l.addColorStop(.62,`rgba(${v},1)`);return l},()=>{k.beginPath();way.forEach((p,i)=>i?k.lineTo(p[0],p[1]):k.moveTo(p[0],p[1]));k.stroke()})};
/* one picture of the whole row. n: how many requests are in. m: what's moving, {k} for a hand-over or {to} for a quick wipe. a: seconds into it */
const paint=(n,m,a,fresh)=>{const w=line.map((_,j)=>j<n?1:0),tk=w.slice(),pg=w.slice(),to=m?m.k||m.to:n,down=to>=n,H=A.h;let y=[-99,-99],glow=0,nod=0,light=null;
 if(m&&m.k){const c=way[m.k-1],d=c.Z*ez(a/GO),e=d-c.S,f=e-c.D;glow=seg(a,0,.16,'out')*(1-seg(a,GO-.1,GO+END,'move'));y=[d-9,f>0?f-9:-99];w[m.k-1]=seg(a,c.ts,c.ts+.42,'out');tk[m.k-1]=seg(a,c.tk-.06,c.tk+.5,'lin');nod=Math.sin(Math.PI*seg(a,c.off,c.off+.42,'lin'));pg[m.k-1]=seg(a,c.off+.04,c.off+.5,'back');
  light=()=>e<0?bar(X[0],X[1],A.y-9+d,glow):f>0?bar(X[2],X[3],B.y-9+f,glow):ribbon(c.q,e,e+c.L,clamp(Math.sin(Math.PI*e/c.D)*2.2))}
 else if(m){const u=ez(a/BACK)*(H+18)-9,v=down?u:H-u;glow=seg(a,0,.12,'out')*(1-seg(a,BACK-.08,BACK+END,'move'));y=[v,v];
  line.forEach((_,j)=>{if(j<n!==j<to){const o=.07*(down?j-n:n-1-j);w[j]=tk[j]=pg[j]=down?seg(a,o,o+.4,'out'):1-seg(a,o,o+.34,'move')}});light=()=>{bar(X[0],X[1],A.y+v,glow);bar(X[2],X[3],B.y+v,glow)}}
 cv.forEach((c,i)=>{const id=n+'|'+to+'|'+(to===n?0:Math.round(clamp(y[i],-70,H+70)*4))+'|'+Math.round(glow*20);if(!fresh&&id===last[i])return;last[i]=id;
  const q=g[i],W=fr[i].clientWidth,d=c.width/W,r=i*4,v=clamp(y[i],0,H);q.setTransform(d,0,0,d,0,0);if(!film.ok){q.fillStyle='#fff';q.fillRect(0,0,W,H);return}
  film.cell(q,r+(v>=H?(down?to:n):down?n:to),0,0,W,H);if(v>0&&v<H){q.save();q.beginPath();q.rect(0,0,W,v);q.clip();film.cell(q,r+(down?to:n),0,0,W,H);q.restore()}
  /* the change comes out of the light: a short white wake right behind it */
  if(to!==n&&y[i]>-70&&y[i]<H+70){const z=down?-1:1,l=q.createLinearGradient(0,y[i],0,y[i]+z*70);l.addColorStop(0,`rgba(255,255,255,${(.62*glow).toFixed(3)})`);l.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=l;q.fillRect(0,down?y[i]-70:y[i],W,70)}});
 line.forEach((l,j)=>{if(l.w!==w[j]){l.w=w[j];l.b.style.setProperty('--w',w[j].toFixed(3))}
  if(l.t!==tk[j]){const q=l.t=tk[j];l.c.setAttribute('r',(12*seg(q,0,.5,'back')).toFixed(2));l.p.style.strokeDashoffset=(1-seg(q,.3,.8,'move')).toFixed(3);l.p.style.opacity=q>.3?1:0;l.s.style.opacity=seg(q,.25,.7,'lin').toFixed(3);l.s.style.transform=`translateX(${(-9*(1-seg(q,.2,.9,'out'))).toFixed(1)}px)`}});
 pile.forEach((o,j)=>{if(o.v!==pg[j]){o.v=pg[j];o.e.style.transform=`translateY(${(5*(j+1)*pg[j]).toFixed(2)}px)`}});
 page.style.transform=nod>.004?`translateY(${(nod*3).toFixed(2)}px)`:'';
 if(light||lit){k.setTransform(od,0,0,od,0,0);k.clearRect(0,0,over.clientWidth,over.clientHeight);k.translate(24,26);lit=!!light;if(light)light()}};
/* in from both sides and up from below, then still */
let inn=-1;const arrive=t=>{const v=clamp(t/1.1);if(v===inn)return;inn=v;const a=1-seg(t,0,.95,'out'),b=1-seg(t,.06,1.01,'out'),c=1-seg(t,.12,1.1,'out'),o=ph?26:70;
 reel[0].style.transform=a?`translate(${(-a*o).toFixed(1)}px,${(a*20).toFixed(1)}px) rotate(${(-a*2.4).toFixed(2)}deg)`:'';mid.style.transform=b?`translateY(${(b*46).toFixed(1)}px)`:'';reel[1].style.transform=c?`translate(${(c*o).toFixed(1)}px,${(c*20).toFixed(1)}px) rotate(${(c*2.4).toFixed(2)}deg)`:''};
/* the story. n requests are in, `want` is the one being typed, m is what's moving */
let n=0,m=null,a=0,rush=1,want=null,sent=false,hand=false,turn=0,asked=0,due=0,T=0,away=false,mine=false,view=0,held=null,shown=-1;
const mark=i=>asks.forEach((b,j)=>b.classList.toggle('on',j===i));
const ask=(i,by)=>{const my=++turn;want=i;hand=!!by;sent=false;asked=T;mark(i-1);if(SY.ask)SY.ask.type(SAY[i],()=>{if(my===turn)sent=true});else sent=true};
const drop=()=>{turn++;want=null;mark(-1)};
const step=(t,dt)=>{/* out of sight and back: start again */if(away){away=false;n=0;m=null;drop();due=t}
 if(m){a+=dt*rush;if(a>=(m.k?GO:BACK)+END){n=m.k||m.to;if(want===null){if(m.k)mark(-1);due=t+(!m.k?.4:m.by?4:n===3?2.2:.85)}m=null;rush=1}}
 /* another section has the chat bar, so whatever was being typed is gone */
 if(want!==null&&!hand&&!mine)drop();
 if(m)return;
 if(want!==null){if(want&&n!==want-1){m={to:want-1};a=0}else if(sent||t-asked>2.4){m=want?{k:want,by:hand}:{to:0};a=0;if(hand&&want)note.textContent=line[want-1].b.textContent+'. Saved.';want=null}}
 else if(mine&&view>=(n?.35:.72)&&t>due)ask(n<3?n+1:0)};
/* the same story on fixed times, for photographs */
const PLAN=[[1,1],[4.45,2],[7.9,3],[12.1,0]],moment=s=>{let n=0;for(const [t0,i] of PLAN){const u=s%14-t0;if(u<0)break;if(u<(i?GO:BACK)+END)return[n,i?{k:i}:{to:0},u];n=i}return[n,null,0]};
const draw=(t,dt)=>{T=t;const fresh=film.take();if(held!==null){const v=moment(held),i=v[1]?v[1].k||0:v[0]||(held%14<9?1:0);arrive(held);mark(v[1]&&v[1].k?i-1:-1);if(i!==shown){shown=i;if(SY.ask)SY.ask.type(SAY[i])}return paint(...v,fresh)}arrive(t);step(t,dt);paint(n,m,a,fresh)};
const rest=()=>{film.take();size();paint(n,null,0,true)};
asks.forEach((b,i)=>b.addEventListener('click',()=>{if(still){n=i+1;if(SY.ask)SY.ask.type(SAY[n]);note.textContent=line[i].b.textContent+'. Saved.';return rest()}if(m)rush=2.4;ask(i+1,true)}));
size();if(still)n=3;paint(n,null,0,true);document.fonts.ready.then(size);addEventListener('resize',size);
if(!still){/* the bar belongs to the section that crosses 62% of the window (ask.js) */const has=()=>{const r=box.getBoundingClientRect(),y=innerHeight*.62;return r.top<y&&r.bottom>y};
 new IntersectionObserver(([e])=>{if(!e.isIntersecting)mine=false;else setTimeout(()=>{mine=has()},120)},{rootMargin:'-62% 0px -38% 0px'}).observe(box);
 new IntersectionObserver(([e])=>{view=e.intersectionRatio},{threshold:[0,.2,.35,.5,.72,.9,1]}).observe(fr[0]);
 new IntersectionObserver(([e])=>{if(!e.isIntersecting)away=true},{rootMargin:'40px'}).observe(box)}
const h=clock(box,still?rest:draw,{rest:9});
if(!still){h.seek=s=>{held=s};h.free=()=>{held=null;shown=-1};h.set=s=>{held=null;shown=-1;away=false;drop();[n,m,a]=moment(s);due=T+1}}})();
