/* the weekly review. It runs by itself: up by views, across to leads, then the verdicts. The switch does the same by hand */
(()=>{const {$,$$,clamp,lerp,seg,clock,sheet,fit,phone,still}=SY,box=$('.weekly');if(!box)return;
const row=$('.weekly-row',box),cv=$('.weekly-pic',box),g=cv.getContext('2d'),note=$('.weekly-note',box),by=$('.weekly-by',box),bt=$$('button',by),li=$$('li',box).map(e=>({e,a:$$('b span',e),tag:$('em',e),d:$('em',e).dataset.do}));
/* views, then the people who asked for the link, 8 to 18 December */
const V=[[111527,74415,63228,46395,2381],[36,325,156,329,4]],n=5,rank=V.map(a=>{const r=[];a.map((_,i)=>i).sort((x,y)=>a[y]-a[x]).forEach((i,k)=>r[i]=k);return r});
const film=sheet(phone()?'media/weekly-s':'media/weekly',box,{cols:5});
let L=[[],[]],W=0,H=0,d=1,ph=false,mode=0,tf=-9,T=0,next=2.7,from=null,cur=[],tag=Array(n).fill(0),mv=Array(n).fill(0),nt=0,mm=0;
const size=()=>{ph=phone();if(ph)row.style.setProperty('--rows',5*108+'px');({W,H,d}=fit(cv,cv,1.75));
 L=V.map((a,m)=>{const mx=Math.max(...a),r=rank[m],o=[];if(ph){a.forEach((v,i)=>{const y=r[i]*108;o[i]={x:29,b:y+100,h:92,w:51.75,bar:Math.max(.02,v/mx),lead:r[i]?0:1}});return o}
  const base=H-86,top=10,full=base-top,gap=clamp(W*.055,22,64),wd=a.map(v=>Math.max(full*v/mx,52)*9/16),col=wd.map(w=>Math.max(w,98)),all=col.reduce((s,c)=>s+c,0)+gap*(n-1),k=Math.min(1,W/all);let x=(W-all*k)/2;
  a.map((_,i)=>i).sort((p,q)=>r[p]-r[q]).forEach(i=>{const w=Math.min(wd[i],wd[i]*k<30?wd[i]:wd[i]*k),c=col[i]*k;o[i]={x:x+c/2,b:base,h:w*16/9,w,bar:0,lead:0};x+=c+gap*k});return o});
 if(!ph){const q=L[1][0],y=Math.max(4,H*.02);note.style.left=q.x+'px';note.style.top=y+'px';note.style.width=Math.min(320,W-q.x)+'px';note.style.setProperty('--l',q.b-q.h-y-16+'px')}else note.removeAttribute('style');
 cur=L[mode].map(o=>({...o}));from=null};
/* one soft shadow, stretched under each Reel */
const sh=document.createElement('canvas');sh.width=128;sh.height=32;{const q=sh.getContext('2d'),r=q.createRadialGradient(0,0,0,0,0,1);q.setTransform(64,0,0,16,64,16);r.addColorStop(0,'rgba(8,7,11,.34)');r.addColorStop(.55,'rgba(8,7,11,.13)');r.addColorStop(1,'rgba(8,7,11,0)');q.fillStyle=r;q.fillRect(-1,-1,2,2)}
const flip=(m,hand)=>{if(m===mode&&from===null&&!hand)return;if(m!==mode){from=cur.map(o=>({...o}));tf=T;mode=m}by.dataset.m=m;bt.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===m)));next=T+(hand?16:m?10.5:4)};
bt.forEach((b,i)=>b.addEventListener('click',()=>{flip(i,true);if(still)rest()}));
const paint=t=>{g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
 /* whatever is on its way to the front goes over the rest */
 const o=cur.map((q,i)=>({q,i,z:from?from[i].x-L[mode][i].x+(ph?from[i].b-L[mode][i].b:0):0})).sort((a,b)=>a.z-b.z);
 for(const {q,i} of o){const up=still?1:seg(t,.05+rank[0][i]*.07,.8+rank[0][i]*.07,'out'),w=q.w*(ph?1:lerp(.3,1,up)),h=q.h*(ph?1:lerp(.3,1,up)),x=q.x-w/2-(ph?(1-up)*90:0),y=q.b-h+(ph?0:(1-up)*60),s=li[i].d,v=tag[i];g.globalAlpha=clamp(up*1.6);
  if(ph){const x0=74,bw=W-x0,len=Math.max(10,bw*q.bar*up);g.fillStyle='#BEC4D2';g.beginPath();g.roundRect(x0,q.b-34,len,16,8);g.fill();if(q.lead>0){const l=g.createLinearGradient(x0,0,x0+len,0);l.addColorStop(0,'#034A7A');l.addColorStop(1,'#027DBA');g.globalAlpha*=q.lead;g.fillStyle=l;g.beginPath();g.roundRect(x0,q.b-34,len,16,8);g.fill();g.globalAlpha=clamp(up*1.6)}}
  else g.drawImage(sh,q.x-w*.62,q.b-9,w*1.24,20);
  /* a winner has the next version ready behind it */
  if(s==='again'&&v>.01){g.save();g.translate(x+w/2,y+h);g.rotate(v*(ph?.05:.055));g.translate(v*w*(ph?.07:.085),0);g.beginPath();g.roundRect(-w/2,-h,w,h,w*.075);g.clip();film.cell(g,i,-w/2,-h,w,h);g.fillStyle='rgba(2,105,160,.42)';g.fillRect(-w/2,-h,w,h);g.restore()}
  g.save();g.beginPath();g.roundRect(x,y,w,h,w*.075);g.clip();if(film.ok)film.cell(g,i,x,y,w,h);else{g.fillStyle='#E2E4EC';g.fillRect(x,y,w,h)}if(s==='stop'&&v>.01){g.fillStyle=`rgba(239,235,231,${(.62*v).toFixed(3)})`;g.fillRect(x,y,w,h)}g.restore();
  g.lineWidth=1;g.strokeStyle='rgba(8,7,11,.12)';g.beginPath();g.roundRect(x+.5,y+.5,w-1,h-1,w*.075);g.stroke();g.globalAlpha=1;
  const {e,a,tag:tg}=li[i];e.style.transform=ph?`translateY(${(q.b-82).toFixed(1)}px)`:`translate(${q.x.toFixed(1)}px,${(q.b+16).toFixed(1)}px)`;e.style.opacity=up*(1-mv[i]);a[0].style.opacity=1-clamp(mm*2);a[1].style.opacity=clamp(mm*2-1);tg.style.opacity=clamp(v*1.4);tg.style.transform=`translateY(${((1-v)*12).toFixed(1)}px)`}
 note.style.opacity=ph?nt:clamp(nt*1.8-.6);note.style.setProperty('--u',clamp(nt*1.5).toFixed(3))};
const draw=(t,dt)=>{T=t;film.take();if(t>next)flip(1-mode);const a=t-tf;
 if(from){let end=true;const to=L[mode];cur.forEach((q,i)=>{const s=rank[mode][i]*.055,u=seg(a,s,s+.95,'move');if(u<1)end=false;/* its number steps out while it's on the move */mv[i]=rank[0][i]===rank[1][i]?0:clamp(Math.sin(Math.PI*u)*2.2);for(const k in q)q[k]=lerp(from[i][k],to[i][k],u);if(!ph)q.b-=Math.sin(Math.PI*u)*Math.min(26,Math.abs(from[i].x-to[i].x)*.05)});if(end)from=null}
 mm+=(clamp((a-.25)/.4)*(mode?1:-1)+(mode?0:1)-mm)*(1-Math.exp(-dt*16));const near=(v,to,k)=>v+(to-v)*(1-Math.exp(-dt*k));
 tag=tag.map((v,i)=>near(v,mode&&a>1.7+rank[1][i]*.16?1:0,mode?9:16));nt=near(nt,mode&&a>1?1:0,mode?5:16);paint(t)};
const rest=()=>{mm=mode;mv.fill(0);tag.fill(mode);nt=mode;cur=L[mode].map(o=>({...o}));from=null;film.take();paint(9)};
size();if(still){mode=1;by.dataset.m=1;bt.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===1)));rest()}
addEventListener('resize',()=>{size();if(still)rest()});document.fonts.ready.then(()=>{size();if(still)rest()});clock(box,still?()=>rest():draw,{rest:9})})();
