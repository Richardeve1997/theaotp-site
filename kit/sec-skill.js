/* The editing skill. It opens on a chat: a raw take is dropped in with one line of text, and that take unrolls into the timeline.
   The timeline is a real stretch of one of Rich's Reels. It keeps playing under a fixed playhead while the scroll adds each step of the edit.
   Then the timeline folds up like a map, and its last panel closes into the finished Reel, still playing the same second. */
(()=>{
const box=document.getElementById('skill');if(!box)return;
const cv=box.querySelector('.sk-tl canvas'),mg=cv.getContext('2d'),flat=document.createElement('canvas'),fg=flat.getContext('2d'),steps=box.querySelector('.sk-steps'),li=[...steps.querySelectorAll('li')],stage=box.querySelector('.sk-stage'),wrap=box.querySelector('.sk-tl'),fall=box.querySelector('.sk-fall'),outro=box.querySelector('.sk-out');let g=mg;
const still=document.documentElement.classList.contains('still'),mq=matchMedia('(max-width:760px) and (min-height:561px),(max-width:1000px) and (orientation:portrait)');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,mv=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,out=u=>1-Math.pow(1-u,4),back=u=>1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2);
/* the words he says, where each one starts and ends, and his voice as a loudness line */
const W='Number .1 .31|one, .4 .57|think .73 .96|way 1.13 1.4|bigger 1.45 1.66|than 1.69 1.82|emails. 1.9 2.22|He 2.5 2.64|stressed 2.66 2.98|that 3.01 3.13|most 3.26 3.47|people 3.52 3.76|are 3.83 3.9|still 4.01 4.25|using 4.34 4.54|this 4.55 4.69|for 4.71 4.82|email. 4.88 5.1|But 5.29 5.38|what 5.41 5.51|they 5.53 5.65|should 5.74 5.95|be 6 6.09|doing 6.12 6.35|is 6.42 6.49|setting 6.54 6.77|up 6.8 6.88|several 7.1 7.45|parallel 7.52 7.94|agents 8.01 8.27|to 8.32 8.41|run, 8.48 8.67|to 9 9.09|build 9.19 9.51|and 9.56 9.63|automate 9.72 10.03|workflows 10.08 10.55|end 10.57 10.83|to 10.89 10.94|end. 11.02 11.2|And 11.45 11.54|the 11.58 11.66|sky 11.7 12|really 12.09 12.37|is 12.47 12.58|the 12.61 12.7|limit 12.73 12.93|here. 12.98 13.2'.split('|').map(s=>{const a=s.split(' ');return{w:a[0],s:+a[1],e:+a[2]}});
const CH=[];W.forEach((q,i)=>{const c=CH[CH.length-1],p=W[i-1];if(!c||c.i.length>2||/[.,]$/.test(p.w)||q.s-p.e>.3)CH.push({i:[i],s:q.s,e:q.e});else{c.i.push(i);c.e=q.e}});
const VO='cnuswtxztpqogfgpvmkhoptzwuzukxuuwouplrxumjiigggdccqrrrkpzsnlgqknpuwupieqtjsrsowrofrzzxwposqpkkjsloroliigdcqrsqhuonlljxrhurputromolokvpoqlhmoouptvnqywkkksywvqooonilpllighloomzzhedcfpoifuwwzzturkotrrttojryqhfnzxrjednqpmflhpmhhgdccqsqmpsqovrvvtpvuxvtnstmfmnswqjjinmkhdchk';
const L=13.4,G=[[0,.64],[.66,2.41],[2.43,5.2],[5.22,8.91],[8.93,11.36],[11.38,13.38]];
/* the bits that get thrown away: where they sit, and how long each one runs */
const J=[[1.06,1.5],[2.4,2.3],[5.23,1.2],[8.92,1.9],[11.38,1.4]],JT=J.reduce((a,j)=>a+j[1],0);
const HIT=[[0,1],[.66,.8],[1.5,.4],[2.45,.8],[2.9,.45],[3.9,.4],[4.9,.4],[5.27,.8],[6.1,.35],[6.6,.35],[7.1,.5],[7.6,.4],[8.96,.8],[9.5,.45],[10.1,.45],[10.7,.55],[11.42,1],[12.1,.35]];
let im=null,w=0,h=0,more=0,dpr=1,on=false,t0=0,now=0,cur=-1,tw=[],fs=0;
/* the drawing runs on past the timeline, down over the steps, so the finished Reel has somewhere to grow */
const size=()=>{w=wrap.clientWidth;h=wrap.clientHeight;more=still?0:Math.max(0,stage.clientHeight-wrap.offsetTop-h-(mq.matches?146:30));dpr=Math.min(2,devicePixelRatio||1);cv.style.height=h+more+'px';cv.width=Math.round(w*dpr);cv.height=Math.round((h+more)*dpr);flat.width=Math.round(w*dpr);flat.height=Math.round(h*dpr);fs=0};
const rr=(x,y,a,b,r)=>{g.beginPath();g.roundRect(x,y,a,b,Math.min(r,a/2,b/2))};
/* one stretch of film: thumbnails laid end to end, each showing its own moment, cut off at the clip's edges */
const strip=(row,sh,x0,x1,y,hh,ta,pps,r,tb=99)=>{const k0=Math.ceil((ta-.3)/.6-1e-6),k1=Math.max(k0,Math.floor((tb-.34)/.6));if(x1<-10||x0>w+10)return;g.save();rr(x0,y,x1-x0,hh,r);g.clip();const iw=hh*240/sh,n=Math.ceil((x1-x0)/iw);
 for(let i=Math.max(0,Math.floor(-x0/iw));i<n;i++){const x=x0+i*iw;if(x>w)break;const k=clamp(Math.round((ta+(i+.5)*iw/pps-.3)/.6),Math.max(0,k0),Math.min(22,k1));g.drawImage(im,(k%6)*240,row+Math.floor(k/6)*sh,240,sh,x,y,iw+.6,hh)}g.restore()};
const rows=()=>{const gap=clamp(h*.017,5,10),u=(h-gap*4)/10,hM=u*3.7,hC=u*1.15,hY=u*2,hT=u*2,hS=u*1.15,yC=hM+gap,yY=yC+hC+gap,yT=yY+hY+gap;return{hM,hC,hY,hT,hS,yM:0,yC,yY,yT,yS:yT+hT+gap}};
const timeline=p=>{const ph=mq.matches;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h+(g===mg?more:0));if(!im)return;
 const S=i=>clamp((p-i)/.8),{hM,hC,hY,hT,hS,yM,yC,yY,yT,yS}=rows();
 const pps=hM*(ph?1.5:1.55),px=w/2,cut=S(0),rad=ph?7:10;
 /* time to pixels. The thrown-away bits take up room until they're cut, then the film closes over them */
 const cl=J.map((j,i)=>mv(clamp((cut-.34-i*.05)/.42))),pos=t=>{let x=t;J.forEach((j,i)=>{if(t>=j[0]-1e-6)x+=j[1]*.42*(1-cl[i])});return x*pps},full=pos(L+.001);
 const at=((now%L)+L)%L,org=px-pos(at)+(J.reduce((a,j,i)=>a+(Math.abs(at-j[0])<1e-6?j[1]:0),0)),copies=[-1,0,1];
 g.fillStyle='rgba(8,7,11,.045)';[[yM,hM],[yC,hC],[yY,hY],[yT,hT],[yS,hS]].forEach(([y,hh])=>{rr(-20,y,w+40,hh,rad);g.fill()});
 const cs=S(1),ys=S(2),ms=S(3),ss=S(4),ck=S(5);
 for(const c of copies){const o=org+c*full,X=t=>o+pos(t),wave=(x,s,d=.34)=>clamp((s*(1+d)-clamp(x/w,-.1,1.1)*d*1)/1);
  /* the take, cut into its good stretches, with his voice along the bottom */
  const cuts=[0,...J.map(j=>j[0]),L];
  for(let i=0;i<cuts.length-1;i++){const a=X(cuts[i]),b=i<J.length?X(cuts[i+1])-J[i][1]*.42*(1-cl[i])*pps:o+pos(L);strip(0,150,a+1.5,b-1.5,yT,hT,cuts[i],pps,rad);
   if(b<0||a>w)continue;g.fillStyle='rgba(255,255,255,.92)';for(let t=Math.ceil(cuts[i]*20)/20;t<cuts[i+1]-.02;t+=.05){const v=(VO.charCodeAt(clamp(Math.round(t*20),0,267))-97)/25,x=a+(t-cuts[i])*pps;if(x>b-5||x<-5||x>w)continue;const vh=Math.max(1.5,v*hT*.3);g.fillRect(x,yT+hT-3-vh,Math.max(1.4,pps*.022),vh)}}
  J.forEach((j,i)=>{const b=X(j[0]),a=b-j[1]*.42*pps*(1-cl[i]),ww=j[1]*.42*pps,d=clamp((cut-.04-i*.05)/.5);if(d>=1||b<-ww||a>w+ww)return;const f=d*d;g.save();g.translate(a+ww/2,yT+hT/2+f*h*.42);g.rotate((i%2?1:-1)*f*.34);g.globalAlpha=1-clamp((d-.55)/.45);
   g.save();rr(-ww/2+1.5,-hT/2,ww-3,hT,rad);g.clip();const iw=hT*1.6,k=(i*4+2)%23;for(let x=-ww/2;x<ww/2;x+=iw)g.drawImage(im,(k%6)*240,Math.floor(k/6)*150,240,150,x,-hT/2,iw+.6,hT);g.fillStyle='rgba(239,235,231,.74)';g.fillRect(-ww/2,-hT/2,ww,hT);g.restore();
   g.strokeStyle='rgba(8,7,11,.55)';g.lineWidth=1.6;const s=clamp(cut/.12);g.beginPath();g.moveTo(-ww/2+14,0);g.lineTo(-ww/2+14+(ww-28)*s,0);g.stroke();g.restore()});
  /* captions: each word drops onto its own moment */
  if(cs>0){const F=z=>`500 ${z}px "Inter Tight",Inter,sans-serif`;if(!fs){fs=Math.round(clamp(hC*.44,11,20));g.font=F(fs);tw=W.map(q=>g.measureText(q.w).width)}g.font=F(fs);g.textBaseline='middle';g.textAlign='left';const sp=fs*.5;
   CH.forEach((c,ci)=>{const a=X(c.s),lim=X(CH[ci+1]?CH[ci+1].s:L-.02)-4,tot=c.i.reduce((z,i)=>z+tw[i],0)+sp*(c.i.length-1),pw=Math.max(Math.min(X(c.e)-a,lim-a),Math.min(tot+fs*1.2,lim-a)),sc=Math.min(1,(pw-fs*.7)/tot);if(a+pw<-60||a>w+60)return;const v=clamp(cs*1.5-clamp(a/w)*.5),k=out(clamp(v/.7));if(k<=0)return;
    g.save();g.globalAlpha=clamp(v*3);g.translate(a,yC+hC/2-(1-k)*hC*1.6);g.fillStyle='#fff';rr(0,-hC*.41,pw,hC*.82,8);g.fill();g.translate(pw/2,0);g.scale(sc,sc);let x=-tot/2;
    c.i.forEach(i=>{const live=cs>.5&&at>=W[i].s&&at<(W[i+1]?W[i+1].s:L);if(live){g.fillStyle='#08070B';rr(x-fs*.3,-fs*.72,tw[i]+fs*.6,fs*1.44,fs*.3);g.fill()}g.fillStyle=live?'#fff':'#39383D';g.fillText(W[i].w,x,1);x+=tw[i]+sp});g.restore()})}
  /* him, lifted off the room */
  if(ys>0){const k=mv(clamp(ys/.75)),y=lerp(yT,yY,k);G.forEach((q,i)=>{const a=X(q[0]),b=i<G.length-1?X(q[1]):o+pos(L);g.globalAlpha=clamp(ys*5);strip(0,150,a+1.5,b-1.5,y,hY,q[0],pps,rad);const f=clamp((ys*1.5-clamp(a/w)*.3-.35)/.6);if(f>0){g.save();g.beginPath();g.rect(-20,y,(w+40)*mv(f),hY);g.clip();strip(600,150,a+1.5,b-1.5,y,hY,q[0],pps,rad);g.restore()}g.globalAlpha=1})}
  /* the graphics, each landing on its word */
  if(ms>0)G.forEach((q,i)=>{const a=X(q[0]),b=i<G.length-1?X(q[1]):o+pos(L);if(b<-40||a>w+40)return;const v=clamp((ms*1.6-clamp(a/w)*.6)/1),k=v<=0?0:back(clamp(v/.62));if(v<=0)return;const fix=i===3?Math.sin(clamp((ck-.3)/.25)*Math.PI)*6:0;g.save();g.globalAlpha=clamp(v*4);g.translate((a+b)/2,hM/2-(1-k)*hM*1.1+fix);g.rotate((1-k)*(i%2?.05:-.05));g.translate(-(a+b)/2,-hM/2);
   g.shadowColor='rgba(4,55,97,.20)';g.shadowBlur=18*(1-clamp(v))+7;g.shadowOffsetY=20*(1-clamp(v))+3;g.fillStyle='#fff';rr(a+1.5,3,b-a-3,hM-6,rad+3);g.fill();g.shadowColor='transparent';strip(1200,200,a+1.5,b-1.5,3,hM-6,q[0],pps,rad+3,q[1]);g.restore();
   const l=clamp((v-.5)/.4);if(l>0){g.strokeStyle='#1199D7';g.lineWidth=2;g.beginPath();g.moveTo(a+1.5,hM-6);g.lineTo(a+1.5,hM-6+(yC+hC-hM+6)*l);g.stroke()}
   /* checked */
   const z=clamp((ck*1.35-.12-clamp((a+b)/2/w)*.6)/.22);if(z>0){const cx=b-hM*.13-4,cy=hM*.87-6,r=hM*.082*back(z);g.fillStyle='#026AA1';g.beginPath();g.arc(cx,cy,Math.max(0,r),0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=Math.max(1.6,r*.2);g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(cx-r*.42,cy+r*.02);g.lineTo(cx-r*.1,cy+r*.34);g.lineTo(cx+r*.44,cy-r*.32);g.stroke()}});
  /* a sound on each move */
  if(ss>0){const m=yS+hS/2;g.fillStyle='#026AA1';HIT.forEach(([t,a],i)=>{const x0=X(t);if(x0<-90||x0>w+20)return;const v=out(clamp((ss*1.6-clamp(x0/w)*.6)/.8));for(let k=0;k<16;k++){const e=a*Math.exp(-k*.2)*(.62+.38*Math.sin(k*2.3+i*1.7)),hh=Math.max(1.6,e*hS*.84*v);g.fillRect(x0+k*4.4,m-hh/2,2.4,hh)}})}
 }
 /* the check: a frame that runs along the graphics */
 if(ck>0&&ck<.86){const x=lerp(-hM,w+hM*.4,clamp(ck/.82));g.strokeStyle='#026AA1';g.lineWidth=3;rr(x,-1+4,hM*1.16,hM-8,rad+4);g.stroke()}
 /* both ends fade the same way, the left one after the names */
 const x0=ph?70:88,fade=(a,b,to)=>{const q=g.createLinearGradient(a,0,b,0);q.addColorStop(0,'#000');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(Math.min(a,b),-1,Math.abs(b-a),h+2)};g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fillRect(-1,-1,x0+1,h+2);fade(x0,x0+34);fade(w,w-34);g.globalCompositeOperation='source-over'};
/* the line that marks now, and each row's name */
const marks=(p,o,line=1)=>{if(o<=0)return;const ph=mq.matches,{hM,hC,hY,hT,hS,yM,yC,yY,yT,yS}=rows(),px=w/2,S=i=>clamp((p-i)/.8);g.save();g.globalAlpha=o;
 g.fillStyle='#08070B';if(line)g.fillRect(px-1,0,2,h);g.beginPath();g.moveTo(px-6,0);g.lineTo(px+6,0);g.lineTo(px+6,5);g.lineTo(px,12);g.lineTo(px-6,5);g.fill();
 g.font=`400 ${ph?12.5:14.5}px Inter,sans-serif`;g.textAlign='left';g.textBaseline='middle';[['Motion',yM+hM/2,S(3)],[ph?'Words':'Captions',yC+hC/2,S(1)],['You',yY+hY/2,S(2)],['Take',yT+hT/2,1],['Sound',yS+hS/2,S(4)]].forEach(([s,y,a])=>{g.fillStyle=a>.15?'#08070B':'#6E6E73';g.fillText(s,ph?20:0,y)});g.restore()};
/* the finished edit: the same clip, all six steps done. It's the third picture across in the comparison film, so nothing new is downloaded */
const v=newFilm(true);v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='none';let pic=null;
const CUT=[.52,.585];
/* a band of the finished picture, from a to b of its height, filling a box. As the box reaches the band's own shape, nothing is cropped */
const band=(a,b,x,y,W,H,r,at=.5)=>{const s=v.readyState>=2?v:pic;if(!s||H<.5)return;const sh=(b-a)*960,k=Math.max(W/540,H/sh),sw=W/k,vh=H/k;g.save();g.beginPath();g.roundRect(x,y,W,H,r);g.clip();g.drawImage(s,1080+(540-sw)/2,a*960+(sh-vh)*at,sw,vh,x,y,W,H);g.restore()};
const reel=()=>{const ph=mq.matches,H=Math.min(h+more-6,ph?w*.72*16/9:560),W=H*9/16;return{W,H,x:(w-W)/2,y:Math.max(2,(h+more-H)/2*(ph?1:.6))}};
const seat=()=>{const r=reel();outro.style.setProperty('--rw',r.W/2+'px');outro.style.top=mq.matches?'':wrap.offsetTop+r.y+r.H/2+'px'};
const draw=(p,f=0,u=1)=>{
 if(u<=0){g=mg;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h+more);return}
 if(f<=0||!im){g=mg;timeline(p);if(u<1)unroll(u);marks(p,clamp((u-.55)/.35));return}
 if(f<.74){g=fg;timeline(p)}g=mg;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h+more);
 const ph=mq.matches,R=reel(),{hM,hC,hY,hT,hS,yM,yC,yY,yT,yS}=rows(),px=w/2,P=h*9/16*1.1,x0=ph?70:88,rad=ph?7:10;
 /* 1: everything either side of now folds in, panel against panel, like a map */
 const a=clamp(f/.5);if(a<1)for(const sd of[-1,1]){const edge=px+sd*P/2,room=sd<0?edge-x0:w-edge,pw=ph?46:room/Math.max(2,Math.round(room/86)),n=Math.ceil(room/pw-.01);let x=edge,y=0;
  for(let i=0;i<n;i++){const q=mv(clamp(a*1.42-(1-(i+1)/n)*.42)),th=q*Math.PI/2,c=Math.cos(th),s=Math.sin(th),W=Math.min(pw,room-i*pw),dn=i%2?-1:1,nx=x+sd*W*c,ny=y+dn*W*s*.3,sx=sd<0?edge-i*pw-W:edge+i*pw;
   if(c>.006){const xl=sd<0?nx:x,yl=sd<0?ny:y,yr=sd<0?y:ny;g.save();g.transform(c,(yr-yl)/W,0,1,xl,yl);g.drawImage(flat,sx*dpr,0,W*dpr,h*dpr,0,0,W+.4/Math.max(c,.05),h);g.globalCompositeOperation='source-atop';g.fillStyle=dn>0?`rgba(4,40,72,${(.46*s).toFixed(3)})`:`rgba(4,40,72,${(.14*s).toFixed(3)})`;g.fillRect(0,0,W+1,h);g.restore()}
   x=nx;y=ny}}
 /* 2: the line that marks now opens into the finished picture, one band for each row. Then the bands close up into the Reel, and the picture of him comes down over the take and the sound */
 const b=mv(clamp((f-.42)/.42)),W=lerp(P,R.W,b),x=px-W/2,o=mv(clamp((f-.03)/.33))*W/2,ri=lerp(rad,0,clamp((b-.55)/.35)),ro=lerp(rad,R.W*.078,b);
 if(b<1){const low=lerp(yY+hY,R.y+R.H,b),c1=R.y+R.H*CUT[0],c2=R.y+R.H*CUT[1],under=(y,H)=>{const t=Math.max(y,low);if(y+H>t)g.drawImage(flat,x*dpr,t*dpr,W*dpr,(y+H-t)*dpr,x,t,W,y+H-t)};
  const box=(y0,h0,y1,h1)=>[lerp(y0,y1,b),lerp(h0,h1,b)],[mY,mH]=box(yM,hM,R.y,c1-R.y),[cY,cH]=box(yC,hC,c1,c2-c1),[uY,uH]=box(yY,hY,c2,R.y+R.H-c2);
  under(yT,hT);under(yS,hS);
  if(o<W/2-.2)g.drawImage(flat,x*dpr,0,W*dpr,(yY+hY)*dpr,x,0,W,yY+hY);
  g.save();g.beginPath();g.rect(px-o,-2,o*2,h+more+4);g.clip();if(o<W/2-.2)g.clearRect(px-o,0,o*2,low);
  const lap=b>.97?.7:0;band(0,CUT[0],x,mY,W,mH+lap,[ro,ro,ri,ri],.42);band(CUT[0],CUT[1],x,cY,W,cH+lap,ri);band(CUT[1],1,x,uY,W,uH,[ri,ri,ro,ro],.16);g.restore();
  const e=1-clamp((f-.26)/.1);if(e>0){g.globalAlpha=e;g.fillStyle='#08070B';for(const q of[px-o,px+o])g.fillRect(q-1,0,2,lerp(h,yY+hY,clamp(f/.1)));g.globalAlpha=1}}
 /* 3: one picture, playing */
 else{band(0,1,R.x,R.y,R.W,R.H,ro);g.strokeStyle='rgba(8,7,11,.16)';g.lineWidth=1;g.beginPath();g.roundRect(R.x+.5,R.y+.5,R.W-1,R.H-1,ro);g.stroke()}
 marks(p,1-clamp(f/.1),0)};
/* ---- the chat ---- */
const $=s=>box.querySelector(s),cw=$('.ck-wrap'),win=$('.ck'),bar=$('.ck-in'),go_=$('.ck-in>b'),ph_=$('.ck-in>span'),say=$('.ck-say'),slot=$('.ck-slot'),line=$('.ck-say p'),kit=$('.ck-say p b'),re=$('.ck-re'),reImg=$('.ck-re img'),take=$('.ck-take'),tag=$('.ck-take span'),tc=$('.ck-take canvas'),tg=tc.getContext('2d'),cur_=$('.ck-cur'),who=[...box.querySelectorAll('.ck-who button')];
/* seconds: the take is carried in, dropped, the line is typed, the kit's name goes in blue, it's sent, the agent answers */
const IN=1,DROP=1.25,TYPE=[1.35,2.75],KIT=[2.78,3.2],SEND=3.45,SENT=4,END=4.5;
line.setAttribute('role','img');line.setAttribute('aria-label',line.textContent);
const typed=line.querySelector('span'),ch=[...typed.textContent].map(c=>{const e=document.createElement('span');e.textContent=c;return e});typed.replaceChildren(...ch);const caret=document.createElement('u');line.append(caret);
let Q=null,c=0,os=0,at_=0,picked=false,turn=0,seen='';
const pick=i=>{at_=i;const n=who[i].textContent;who.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));ph_.textContent='Message '+n;const s=who[i].querySelector('img').getAttribute('src');if(reImg.getAttribute('src')!==s){reImg.src=s;if(!still&&reImg.animate)reImg.animate([{transform:'scale(.5)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'})}};
who.forEach((b,i)=>b.onclick=()=>{picked=true;pick(i)});
/* where everything rests, once the message is sent. Before that it's worked out from here */
const lay=()=>{stage.style.setProperty('--ct',wrap.offsetTop-Math.round(innerHeight*.012)+'px');const x=cw.offsetLeft+win.offsetLeft+1,y=cw.offsetTop+win.offsetTop+1,l=bar.offsetLeft,p=win.clientWidth-l-bar.offsetWidth,low=parseFloat(getComputedStyle(win).getPropertyValue('--in')),W=who[0].parentNode,top=(W.offsetLeft+W.offsetWidth<l?0:W.offsetTop+W.offsetHeight)+p,H=win.clientHeight;
 Q={x,y,W:win.offsetWidth,sx:x+say.offsetLeft+slot.offsetLeft,sy:y+say.offsetTop+slot.offsetTop,sw:slot.offsetWidth,sh:slot.offsetHeight,dx:l+6-say.offsetLeft,dy:Math.max(0,(H-top-p-low-say.offsetHeight)/2),low,tall:H-top-p,gx:x+win.clientWidth-p-low/2,gy:y+H-p-low/2,
  px:ch.map(e=>[e.offsetLeft+e.offsetWidth,e.offsetTop]),kx:kit.offsetLeft,ky:kit.offsetTop,kw:kit.offsetWidth};/* a small take has no room for its name */tag.style.display='';if(tag.offsetWidth+4>Q.sw)tag.style.display='none';seen=''};
/* the take itself: the same film the rest of the section runs on, before any editing. a goes from the whole portrait frame to the part a timeline shows */
const roll=a=>{const s=v.readyState>=2?v:pic;if(s)tg.drawImage(s,0,lerp(0,165,a),540,lerp(960,337.5,a),0,0,240,427)};
const chat=(c,o)=>{if(!Q)return;const q=(a,b)=>clamp((c-a)/(b-a)),sent=mv(q(SEND+.08,SENT)),dx=lerp(Q.dx,0,sent),dy=lerp(Q.dy,0,sent),key=c.toFixed(3)+o.toFixed(4);
 const m=mv(clamp(o/.46));if(o<.56)roll(m);if(key===seen&&(c>=END||c<=0)&&c>0)return;seen=key;
 const a=clamp(o/.3);cw.style.visibility=a<1?'visible':'hidden';win.style.opacity=1-a;win.style.transform=`translate3d(0,${(-26*a).toFixed(1)}px,0)`;
 say.style.transform=`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`;say.style.setProperty('--b',sent.toFixed(3));bar.style.height=lerp(Q.tall,Q.low,sent).toFixed(1)+'px';
 bar.classList.toggle('over',c>.62&&c<DROP);slot.style.borderColor=c>IN?'transparent':c>.62?'#026AA1':'';
 /* the line, one letter at a time, then the kit's name on its blue plate */
 const n=Math.round(q(...TYPE)*ch.length),k=q(...KIT);ch.forEach((e,i)=>e.style.opacity=i<n?1:0);kit.style.clipPath=`inset(0 ${(100-100*k).toFixed(1)}% 0 0)`;
 const[cx,cy]=k>0?[Q.kx+Q.kw*k+3,Q.ky]:n?Q.px[n-1]:[0,Q.px[0][1]];caret.style.transform=`translate(${cx}px,${cy+2}px)`;caret.style.opacity=c<SEND&&(c>TYPE[0]-.05&&c<KIT[1]||(performance.now()/530|0)%2)?1:0;
 go_.classList.toggle('ready',k>=1&&c<SEND+.2);const hit=Math.sin(clamp((c-SEND+.1)/.24)*Math.PI);go_.style.transform=`scale(${(1-.14*hit).toFixed(3)})`;ph_.style.opacity=q(SENT-.1,SENT+.15);
 const r=q(SENT,END-.1);re.style.opacity=clamp(r*2);re.style.transform=`translate3d(0,${((1-out(r))*16).toFixed(1)}px,0)`;
 /* the take: carried in from the right, dropped, sent, then on to its row in the timeline */
 const e=out(q(0,IN)),carry=1-mv(q(IN-.02,DROP)),S=[Math.min(stage.clientWidth+30,Q.x+Q.W+190),Q.sy-70],ax=Q.sx+dx,ay=Q.sy+dy,R=rows(),hh=R.hT,ww=hh*1.6,W=lerp(Q.sw,ww,m),H=W*lerp(960,337.5,m)/540;
 const x=lerp(lerp(S[0],ax,e),wrap.offsetLeft+w/2-ww/2,m),y=lerp(lerp(S[1],ay,e)-Math.sin(Math.PI*e)*18*carry,wrap.offsetTop+R.yT,m)-Math.sin(Math.PI*m)*34,sc=1+.07*carry;
 take.style.visibility=o<.56&&c>0?'visible':'hidden';take.style.opacity=1-clamp((o-.46)/.1);take.style.width=W.toFixed(1)+'px';take.style.height=H.toFixed(1)+'px';take.style.borderRadius=lerp(14,mq.matches?7:10,m).toFixed(1)+'px';take.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(-6*carry).toFixed(2)}deg) scale(${sc.toFixed(3)})`;tag.style.opacity=1-clamp(o/.1);
 /* the pointer holds the take, lets go, then presses send */
 const g_=mv(q(DROP+.35,SEND-.12)),hx=x+W*.7*sc,hy=y+H*.6;cur_.style.visibility=c>0&&c<SENT-.05?'visible':'hidden';cur_.style.opacity=1-q(SENT-.35,SENT-.05);cur_.style.transform=`translate3d(${lerp(hx,Q.gx-2,g_).toFixed(1)}px,${(lerp(hy,Q.gy-2,g_)+Math.sin(Math.PI*g_)*26).toFixed(1)}px,0) scale(${(1-.12*hit).toFixed(3)})`};
/* the timeline opens out from that one picture, its own row first */
const unroll=u=>{if(u<.045){g.clearRect(0,0,w,h+more);return}const{hM,hC,hY,hT,hS,yM,yC,yY,yT,yS}=rows();g.globalCompositeOperation='destination-in';g.fillStyle='#000';g.beginPath();[[yT,hT,.32,hT*.8],[yY,hY,.16,0],[yS,hS,.16,0],[yC,hC,.1,0],[yM,hM,.04,0]].forEach(([y,hh,d,a])=>{const q=clamp((u-d)/.6);if(!q&&!a||a&&u<.32)return;const z=lerp(a,w/2+30,mv(q));g.roundRect(w/2-z,y-3,z*2,hh+6,10)});g.fill();g.globalCompositeOperation='source-over'};
/* the scroll, in screens since the section locked: .95 for the chat and the way out of it, 1.3 for the six steps, .66 for the fold, then the Reel just plays */
const CHAT=.95,SIX=1.3,FOLD=[1.36,2.02];let ps=0,fz=0;
const prog=()=>{const z=(-box.getBoundingClientRect().top-fall.offsetHeight)/innerHeight,s=z-CHAT;return[clamp((s+.04)/SIX*6,0,6),clamp((s-FOLD[0])/(FOLD[1]-FOLD[0])),clamp((z-.42)/.52),z]};
const step=p=>{const i=Math.min(5,Math.floor(p+1e-4));li.forEach((e,k)=>e.style.setProperty('--u',clamp(p-k).toFixed(3)));if(i!==cur){cur=i;li.forEach((e,k)=>{e.classList.toggle('on',k===i);e.classList.toggle('done',k<i)})}};
const show=(f,u)=>{const a=(1-clamp((f-.34)/.16))*clamp((u-.5)/.4),b=clamp((f-.86)/.14);steps.style.opacity=a;steps.style.visibility=a>0?'visible':'hidden';if(outro){outro.style.opacity=b;outro.style.visibility=b>0?'visible':'hidden';outro.style.transform=mq.matches?'none':`translate3d(${((1-out(b))*-16).toFixed(1)}px,-50%,0)`}};
const loop=t=>{if(!on||document.hidden)return;const d=Math.min(.05,(t-t0)/1000||0);t0=t;now+=d;
 /* the finished film keeps the time, so the timeline and the Reel it folds into are always on the same word */
 if(v.readyState>=2&&!v.paused){let e=v.currentTime-(((now%L)+L)%L);if(e>L/2)e-=L;if(e<-L/2)e+=L;now+=Math.abs(e)>.4?e:e*Math.min(1,d*4)}
 const[p,f,o,z]=prog(),m=1-Math.exp(-d*13);ps+=(p-ps)*m;fz+=(f-fz)*m;os+=(o-os)*m;if(Math.abs(f-fz)<.0006)fz=f;if(Math.abs(p-ps)<.002)ps=p;if(Math.abs(o-os)<.0006)os=o;
 /* a clock runs the chat, from when most of it is on screen. Scrolling on hurries it along, and going right back above it starts it again */
 if(z<-.95)c=0;else if(z>-.42)c=Math.min(END,c+d);const least=Math.max(clamp(z/.3),clamp(os*9))*END;if(c<least)c=Math.min(END,c+(least-c)*(1-Math.exp(-d*11))+d);
 if(c>=END&&os<.02&&!picked&&(turn+=d)>1.7){turn=0;pick((at_+1)%4)}
 const u=clamp((os-.2)/.8);chat(c,os);draw(ps,fz,u);step(ps);show(fz,u);requestAnimationFrame(loop)};
const go=()=>{t0=performance.now();[ps,fz,os]=prog();if(os>0)c=END;v.play().catch(()=>{});requestAnimationFrame(loop)};
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();window.pic('skill').then(i=>{if(i){im=i;if(still){now=6.4;draw(6)}}});window.pic('three').then(q=>{if(q){pic=q;if(still)chat(END,0)}});if(!still){seat();v.preload='auto';v.src='media/three.mp4';if(on)v.play().catch(()=>{})}},{rootMargin:'1200px'}).observe(box);
const fit=()=>{size();seat();lay();if(still){draw(6);chat(END,0)}};fit();addEventListener('resize',fit);document.fonts.ready.then(fit);
if(still)li.forEach(e=>e.classList.add('done'));else{new IntersectionObserver((es,_,e=es[es.length-1])=>{const was=on;on=e.isIntersecting;if(on&&!was)go();if(!on)v.pause()},{rootMargin:'60px'}).observe(stage);document.addEventListener('visibilitychange',()=>{if(on)go()})}
})();
