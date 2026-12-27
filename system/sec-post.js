/* posting: one Reel, a yes, six platforms, then the week they went out in. Pictures are one canvas, words are HTML */
(()=>{const {$,$$,clamp,lerp,seg,E,stage,film,fit,phone,side,still}=SY,box=$('#post');if(!box)return;
const st=$('.post-stage',box),cal=$('.post-cal',box),cv=$('.post-pic',box),g=cv.getContext('2d'),ol=$('.post-days',box),days=$$('li',ol),caps=$$('.post-caps li',box),[s1,s2]=$$('.post-say',box),yes=$('.post-yes',box),cnt=$('.post-n',box),D=window.POST_WEEK,N=D.length,big=D.map((d,k)=>d[4]?k:-1).filter(k=>k>=0);
caps.forEach(e=>e.style.setProperty('--l',`url(media/logos/${e.dataset.l}.svg)`));
const logo=caps.map(e=>{const i=new Image();i.src=`media/logos/${e.dataset.l}.svg`;i.onload=()=>dirty=true;return i});let at=null,dirty=true;const f=film('media/post-reel.mp4',box,{poster:'media/post-reel.webp'});
/* its covers are unpacked off the main thread, so drawing the first of them never holds the scroll up */
const covers=u=>{const got=i=>{at=i;dirty=true},plain=()=>{const i=new Image();i.onload=()=>got(i);i.src=u};self.createImageBitmap?fetch(u).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b)).then(got,plain):plain()};
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){o.disconnect();covers(phone()?'media/post-covers-s.webp':'media/post-covers.webp')}},{rootMargin:'1800px'}).observe(box);
let L={},sp=null;const size=()=>{const so=side.matches;if(!still){ol.style.top='';const low=s2.offsetTop+s2.offsetHeight+(so?8:phone()?14:Math.max(18,innerHeight*.022));if(ol.offsetTop<low)ol.style.top=low+'px'}const {W,H,d}=fit(cv,cal),ph=phone()&&!so,sm=ph||so,n=so?4:ph?2:3,pad=so?6:ph?4:14,gap=sm?3:7,head=so?27:ph?31:50,rows=Math.ceil(20/n),ox=ol.offsetLeft,oy=ol.offsetTop,sw=days[0].offsetWidth,sh=days[0].offsetHeight,tw=Math.max(3,Math.min((sw-2*pad-(n-1)*gap)/n,((sh-head-pad+gap)/rows-gap)*9/16)),th=tw*16/9,ins=(sw-n*tw-(n-1)*gap)/2;
 const cell=D.map(([dd,,,c])=>[ox+days[dd].offsetLeft+ins+tw/2+(c%n)*(tw+gap),oy+head+th/2+Math.floor(c/n)*(th+gap)]);
 /* the six places */
 const gut=ph?16:Math.max(20,Math.min(64,W*.042)),cols=ph?3:6,cw=(W-2*gut)/cols,rows6=ph?2:1,lab=ph?48:0,say=s1.offsetTop+s1.offsetHeight,topY=ph?say+20:so?say+12:Math.max(say+22,H*.292),rh=ph?Math.min((H-topY-14)/2-lab-16,cw*.86*16/9):Math.min(so?H-topY-58:H*.44,cw*.86*16/9),rw=rh*9/16;
 const six=caps.map((c,i)=>{const x=gut+cw*(i%cols+.5),y=topY+Math.floor(i/cols)*(rh+lab+16)+rh/2,w=ph?Math.max(rw,cw-12):cw-14;c.style.width=w+'px';c.dataset.x=ph?x-w/2:x-rw/2;c.dataset.y=y+rh/2+(sm?8:18);return[x,y]});
 const top0=say+(so?12:24),h0=ph?Math.min(H*.5,W*1.18):so?H-top0-8:Math.min(H*.6,580,H-top0-20),y0=ph?H*.66-6:Math.max(H*.625,top0+h0/2);/* the first Reel never climbs over the words above it */L={W,H,d,ph,sm,tw,th,cell,six,ox,oy,sw,head,pad,gap,n,dx:days.map(e=>e.offsetLeft),rw,rh,w0:h0*9/16,h0,y0,c6:caps.map(c=>[+c.dataset.x,+c.dataset.y])};dirty=true};
/* each post as a small rounded picture with its platform on the corner, drawn once */
const make=()=>{if(!at||!L.tw)return;dirty=false;const {tw,th,d,sm}=L,k=Math.max(d,1.5),m=sm?1:6,bw=Math.ceil((tw+2*m)*k),bh=Math.ceil((th+2*m)*k),c=document.createElement('canvas'),q=c.getContext('2d'),n=13;c.width=bw*n;c.height=bh*Math.ceil(N/n);/* the sheet has only the covers this week needs, eight across and six down (tools/covers.py) */const cw=at.width/8,ch=at.height/6;
 D.forEach(([,pl,ix],i)=>{const x=i%n*bw+m*k,y=(i/n|0)*bh+m*k,w=tw*k,h=th*k;q.save();q.beginPath();q.roundRect(x,y,w,h,w*.1);q.clip();q.drawImage(at,ix%8*cw+.6,(ix/8|0)*ch+.6,cw-1.2,ch-1.2,x,y,w,h);q.restore();
  if(!sm){const r=tw*.2*k,cx=x+w-r*.62,cy=y+h-r*.62;q.fillStyle='#fff';q.beginPath();q.arc(cx,cy,r,0,7);q.fill();const im=logo[pl];if(im.naturalWidth)q.drawImage(im,cx-r*.6,cy-r*.6,r*1.2,r*1.2)}});sp={c,bw,bh,n,m,k}};
const sprite=(i,x,y,s,a)=>{if(!sp||a<=0)return;const w=sp.bw/sp.k*s,h=sp.bh/sp.k*s;g.globalAlpha=a;g.drawImage(sp.c,i%sp.n*sp.bw,(i/sp.n|0)*sp.bh,sp.bw,sp.bh,x-w/2,y-h/2,w,h);g.globalAlpha=1};
const rise=i=>[.505+i*.011,.6+i*.011],T0=.625,T1=.9;/* when each day's sheet has to be long enough for its next row */const ROW=days.map((_,i)=>{const o=[];D.forEach(([dd,,,c,b],k)=>{if(dd!==i)return;const s=b?.53:T0+(T1-T0)*k/N;o.push([c,s])});return o});let said='';
const draw=(p,t)=>{const {W,H,d,ph,tw,th,cell,six,rw,rh,w0,h0,y0,c6,ox,oy,sw,head,pad,gap,n:nc,dx}=L;if(!W)return;if(dirty)make();g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
 /* words */
 if(!still){const o=seg(p,.47,.52,'in'),n=seg(p,.53,.585,'out');s1.style.opacity=1-o;s1.style.transform=`translateY(${-o*50}px)`;s1.style.visibility=o>=1?'hidden':'';s2.style.opacity=n;s2.style.transform=`translateY(${(1-n)*34}px)`;s2.style.visibility=n<=0?'hidden':'';
  const y=E.back(clamp((p-.012)/.05)),z=seg(p,.1,.14,'in');yes.style.transform=`translate(${(ph?W/2-yes.offsetWidth*.5:W/2+w0/2+Math.min(34,W*.022)).toFixed(1)}px,${(ph?y0+h0*.5-yes.offsetHeight*.62:y0+h0*.12).toFixed(1)}px) scale(${Math.max(0,y*(1-z)).toFixed(3)})`;
  caps.forEach((c,i)=>{const a=seg(p,.2+i*.013,.275+i*.013,'out')*(1-seg(p,.47+i*.004,.505+i*.004,'in'));c.style.opacity=a;c.style.visibility=a<=0?'hidden':'';c.style.transform=`translate(${c6[i][0].toFixed(1)}px,${(c6[i][1]+(1-a)*22).toFixed(1)}px)`})}
 /* the seven days */
 const lift=i=>still?0:(1-seg(p,...rise(i),'out'))*H*.42;days.forEach((e,i)=>{if(still)return;const q=seg(p,...rise(i),'out');e.style.transform=`translateY(${lift(i).toFixed(1)}px)`;e.style.opacity=q});
 g.fillStyle='#fff';if(p>.5||still)dx.forEach((x,i)=>{const q=still?1:seg(p,...rise(i),'out');let r=0;ROW[i].forEach(([c,s])=>r=Math.max(r,(Math.floor(c/nc)+1)*E.out(clamp((p-s+.02)/.05))));if(q<=0)return;g.globalAlpha=q;g.beginPath();g.roundRect(ox+x,oy+lift(i),sw,head+(r>0?r*(th+gap)+pad-gap:0),L.sm?8:14);g.fill();g.globalAlpha=1});
 /* everyone else's posts drop in, in the order they went out */
 let landed=0;const wave=p>.9&&!still?(t*15)%(N+40):-99;
 D.forEach(([dd,,,,b],k)=>{if(b)return;const s=T0+(T1-T0)*k/N,u=clamp((p-s)/.05);if(u<=0)return;if(u>.45)landed++;const e=E.out(u),w=Math.max(0,1-Math.abs(wave-k)/6),[x,y]=cell[k];sprite(k,x,y+lift(dd)-(1-e)*64-w*3,lerp(ph?2.4:2,1,E.back(u))*(1+w*.09),Math.min(1,u*3.2))});
 /* the one Reel, then six of it, then six of the hundred and three */
 const src=f.src;[2,3,1,4,0,5].reverse().forEach(i=>{const k=big[i],c=Math.abs(i-2.5),a=seg(p,.095+c*.006,.225+c*.006,'move'),b=seg(p,.5+i*.009,.625+i*.009,'move'),arc=Math.sin(Math.PI*a);let x=lerp(W/2,six[i][0],a),y=lerp(y0,six[i][1],a)-arc*(ph?0:c*10),w=lerp(w0,rw,a),h=lerp(h0,rh,a),r=arc*(i-2.5)*2.6*Math.PI/180;
  if(b>0){const [cx,cy]=cell[k];x=lerp(x,cx,b);y=lerp(y,cy+lift(D[k][0]),b)-Math.sin(Math.PI*b)*H*.05;w=lerp(w,tw,b);h=lerp(h,th,b)}if(b>.9)landed++;
  const sw=Math.max(0,1-Math.abs(wave-k)/6);if(b>=1){sprite(k,x,y-sw*3,1+sw*.09,1);return}
  if(a<=0&&i!==0&&p<.09)return;g.save();g.translate(x,y+Math.sin(t*1.1+i*.9)*(1-b)*(2+2*a));g.rotate(r);g.beginPath();g.roundRect(-w/2,-h/2,w,h,w*.075);g.save();g.clip();if(src)g.drawImage(src,-w/2,-h/2,w,h);else{g.fillStyle='#E2E4EC';g.fill()}g.restore();g.restore();if(b>.72)sprite(k,x,y,w/tw,seg(b,.72,1,'lin'))});
 const s=String(still?N:Math.min(N,Math.max(6,landed)));if(s!==said&&p>.5){said=s;cnt.textContent=s}};
size();addEventListener('resize',size);document.fonts.ready.then(size);stage(box,draw,{rest:1})})();
