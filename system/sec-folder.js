/* the folder: it stands there, opens, eight cards fan out of it, then each thing you type brings up the cards that answer it */
(()=>{const {$,$$,clamp,lerp,seg,E,stage,phone,still}=SY,box=$('#folder');
/* the pictures on the cards, wherever they are on the page */
$$('.fp-bars').forEach(b=>{/* fifteen posts in a row from one of the accounts, as multiples of its usual */const v=[.95,7.61,5.7,2.24,.25,.17,.58,12.63,6.23,.46,25.04,1.01,.12,1.26,.35].map(x=>x/25.04);b.innerHTML=v.map((x,i,a)=>`<s ${x>.9?'class="on" ':''}style="--h:${x.toFixed(4)};--d:${(i/a.length).toFixed(3)}"></s>`).join('')});
$$('.fp-check i').forEach((e,k)=>{const i=k%9;e.style.cssText=`--x:${i%3};--y:${Math.floor(i/3)};--i:${i+1}`});
$$('.fp-post li').forEach((e,k)=>{e.style.setProperty('--i',k%6);e.style.setProperty('--l',`url("${window.LOGOS?.[e.dataset.l]||`media/logos/${e.dataset.l}.svg`}")`)});
$$('.fp-measure').forEach(u=>[...u.children].forEach((e,i)=>{e.style.setProperty('--i',i);e.style.setProperty('--v',[1,.5008,.3675,.1855,.152][i])}));
if(!box||still)return;
const st=$('.folder-stage',box),cards=$$('.fcard',box),fb=$('.fold-b',box),ff=$('.fold-f',box),fs=$('.fold-s',box),ask=$('.folder-ask',box),say=$('.folder-say',box),end=$('.folder-end',box),txt=$('.folder-ask span',box),car=$('.folder-ask i',box),take=$('.fp-film video',box),fin=$('.fp-edit video',box);
const ASK=[["What should I make this week?",[0,1]],["Here's my take. Edit it.",[2,3,4]],["Book it for Saturday at six.",[5,6]],["How did last week go?",[7]]],NEXT={0:-1,1:1};
const A0=.305,A1=.945,wt=[2,2.7,2,1.5],sum=wt.reduce((a,b)=>a+b),win=[];wt.reduce((a,w)=>{win.push([A0+(A1-A0)*a/sum,A0+(A1-A0)*(a+w)/sum]);return a+w},0);const grp=[];ASK.forEach(([,c],g)=>c.forEach((i,k)=>grp[i]={g,k,n:c.length}));
let L={};const size=()=>{const W=st.clientWidth,H=st.clientHeight,ph=phone();const ch=ph?Math.min(H*.6,W*1.28):Math.min(620,H*.675),cw=ch*(ph?.6:.567),fw=ph?W*.92:Math.min(W*.76,H*1.24,1200),fh=fw*(ph?.8:.54);L={W,H,ph,ch,cw,fw,fh,top:H*(ph?.735:.735)};const s=st.style;s.setProperty('--cw',cw+'px');s.setProperty('--ch',ch+'px');s.setProperty('--e',cw/34+'px');s.setProperty('--fw',fw+'px');s.setProperty('--fh',fh+'px')};size();addEventListener('resize',size);
const mix=(a,b,u)=>u<=0?a:u>=1?b:a.map((v,i)=>v+(b[i]-v)*u),set=(e,x,y,rx,ry,rz,s,w,h)=>{e.style.transform=`translate(${(x-w/2).toFixed(2)}px,${(y-h/2).toFixed(2)}px) perspective(1700px) rotateY(${ry.toFixed(3)}deg) rotateX(${rx.toFixed(3)}deg) rotateZ(${rz.toFixed(3)}deg) scale(${s.toFixed(4)})`};
let said='';
const draw=(p,t)=>{const {W,H,ph,ch,cw,fw,fh,top}=L;
 /* the folder: stands whole, then drops to the foot of the screen as it opens */
 const down=seg(p,.12,.24,'move'),open=seg(p,.1,.22,'move'),sc=lerp(ph?.94:.8,1,down),turn=-32*(1-seg(p,-.12,.135,'move'))+Math.sin(t*.7)*1.6*(1-down),fy=lerp(H*(ph?.6:.645),top+fh/2,down)+Math.sin(t*1.1)*3*(1-down),phi=open*lerp(20,14,seg(p,.28,.34))+open*Math.sin(t*.8)*.6;
 set(fb,W/2,fy,0,turn,0,sc,fw,fh);const hf=fh-fw*.03;ff.style.transform=`translate(${(W/2-fw/2).toFixed(2)}px,${(fy-fh/2+(fh-hf)*sc-(hf-hf)*.5).toFixed(2)}px) perspective(1700px) rotateY(${turn.toFixed(3)}deg) translateZ(${(16*(1-down)).toFixed(1)}px) rotateX(${(-phi).toFixed(3)}deg) scale(${sc.toFixed(4)})`;
 fs.style.transform=`translate(${(W/2-fw/2).toFixed(1)}px,${(fy+fh*sc/2-fw*.06).toFixed(1)}px) scale(${(sc*1.04).toFixed(3)},${(sc*.6).toFixed(3)})`;fs.style.opacity=1-down;
 /* words */
 const out=seg(p,.255,.3,'in');say.style.opacity=1-out;say.style.transform=`translateY(${-out*50}px)`;say.style.visibility=out>=1?'hidden':'';const bye=seg(p,.972,.996,'out');end.style.opacity=bye;end.style.transform=`translateY(${(1-bye)*26}px)`;
 /* the cards */
 const fan=i=>{const k=i-3.5,th=k*(ph?7.6:8.3)*Math.PI/180,R=ph?W*.66:Math.min(W*.44,H*.74),py=top+R*(ph?.7:.68);return[W/2+R*Math.sin(th),py-R*Math.cos(th)+Math.sin(t*.9+i)*4,0,k*-1.5,th*180/Math.PI*.92,ph?.41:.6,1]};
 const inn=i=>[W/2+(i-3.5)*fw*(ph?.07:.083)*sc,fy-fh*sc*.5+ch*.25+fw*.012*(i%3),0,turn,(i-3.5)*.35,.5*(ph?.9:1)*sc,1],sink=i=>[W/2+(i-3.5)*fw*.098,top+ch*.32-fw*(.012+.013*((i*5)%4)),0,0,(i-3.5)*1.3,.66,1];
 cards.forEach((c,i)=>{const {g,k,n}=grp[i],[a,b]=win[g],len=b-a;let s=mix(inn(i),fan(i),E.back(clamp((p-.125-i*.006)/.115)));s=mix(s,sink(i),seg(p,.268+Math.abs(i-3.5)*.004,.318+Math.abs(i-3.5)*.004,'move'));
  let up,uu,dn,nl;if(ph&&n>1){/* one at a time on a phone, the neighbours at the edges */const q=clamp(clamp((p-a-len*.2)/(len*.72))*n-.5,-.3,n-.7),o=k-q,m=clamp(Math.abs(o)-.3,0,1)*Math.sign(o)*1.42;up=[W/2+m*W*.8,H*.09+ch/2+Math.abs(m)*18,0,m*-14,m*5,1-.12*Math.min(1,Math.abs(m)),1]}
  else{const gap=Math.min(46,W*.026),m=k-(n-1)/2;up=[W/2+m*(cw+gap),H*(ph?.09:.068)+ch/2+Math.sin(t*.8+i*2)*4,0,m*-5,0,n===1&&!ph?1.06:1,1];if(n===1&&!ph)up[1]+=ch*.03}
  uu=seg(p,a+len*(.13+.05*(ph?0:k)),a+len*(.36+.05*(ph?0:k)),'out');nl=g<3?win[g+1][1]-win[g+1][0]:0;/* the old cards stay up while the next request is typed, and go down as the new ones come up */dn=g===3?0:seg(p,b+nl*.08+k*.004,b+nl*.3+k*.004,'move');s=mix(s,up,uu*(1-dn));const again=seg(p,.945+Math.abs(i-3.5)*.002,.99,'move'),nx=!ph&&NEXT[i]?seg(p,win[3][0]+.05,win[3][0]+.085,'out'):0;if(nx)s=mix(s,[W/2+NEXT[i]*(cw*1.02+W*.03),H*.068+ch*.6,0,NEXT[i]*-10,NEXT[i]*2,.86,1],nx);s=mix(s,fan(i),again);
  set(c,s[0],s[1],s[2],s[3],s[4],s[5],cw,ch);c.style.zIndex=again>.5?i:nx>.02?18:uu*(1-dn)>.02?(dn>0?10:20)+(ph?9-Math.round(Math.abs(s[0]-W/2)/40):k):i;c.style.setProperty('--u',(p<.31||again>0?1:(ph?seg(p,a+len*(.2+k*.72/n-(k?.14:0)),a+len*(.48+k*.72/n-(k?.14:0)),'lin'):seg(p,a+len*(.26+.06*k),a+len*(.62+.06*k),'lin'))).toFixed(3))});
 if(take&&fin&&take.readyState>2&&fin.readyState>2&&!fin.seeking&&Math.abs(take.currentTime-fin.currentTime)>.14)fin.currentTime=take.currentTime;
 /* what you type */
 const on=seg(p,.275,.315,'out');ask.style.opacity=on;ask.style.transform=`translateY(${(1-on)*60}px)`;let s='';for(let g=0;g<4;g++){const [a,b]=win[g],len=b-a;if(p>=a-len*.02){const w=ASK[g][0],del=g<3?seg(p,b-len*.05,b-len*.005,'lin'):0;s=w.slice(0,Math.round(w.length*clamp((p-a)/(len*.2))*(1-del)))}}
 if(s!==said){said=s;txt.textContent=s}car.style.opacity=t%1.1<.62?1:0};
stage(box,draw,{rest:.2})})();
