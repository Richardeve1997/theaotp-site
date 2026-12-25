/* version two's opening: six cards fan out of the folder. Whatever the chat bar asks for comes forward and does its job. Scroll, and the folder sinks while all six rise to the middle of the screen; they stay there until the page carries them off */
(()=>{const {$,$$,clamp,lerp,seg,E,stage,phone,still}=SY,box=$('#open');if(!box||still)return;
const st=$('.open-stage',box),say=$('.open-say',box),fb=$('.fold-b',box),ff=$('.fold-f',box),cards=$$('.fcard',box),N=6,f=Array(N).fill(0),born=Array(N).fill(-9);
const ASK=["What's working in my niche?","Write my version of it.","Please edit this end to end.","Make one without me in it.","Schedule it everywhere this week.","How did last week go?"],FILE=['','',"IMG_9389.MOV"];
const A=12*Math.PI/180;let L={},act=-1,turn=0,focus=2,t0=0,T=0,P=0;
const size=()=>{const W=st.clientWidth,H=st.clientHeight,ph=phone(),foot=say.offsetTop+say.offsetHeight,top=foot+(ph?H*.034:Math.max(30,H*.044)),cw=ph?Math.min(H*.285,W*.62):clamp(H*.285,190,370),ch=cw*1.62,fw=ph?W*1.02:Math.min(W*.87,cw*5.05),fh=fw*.6,
 /* the front leans towards you, so its top edge draws higher than it sits: `see` is where the edge shows, `lip` where to put it so that it does */
 h=fh-fw*.03,see=H-(ph?114:Math.max(122,H*.148)),lip=see+h*(Math.cos(A)/(1-h*Math.sin(A)/1700)-1);L={W,H,ph,ch,cw,fw,fh,top,lip,pitch:Math.min(W*.142,cw*.83)};const s=st.style;/* the folder's name sits level with the chat bar */if(!ph){const R=lip+h-(H-50),r=R/(Math.cos(A)+R*Math.sin(A)/1700);s.setProperty('--lp',(h-r-fw*.0155)+'px')}else s.removeProperty('--lp');s.setProperty('--cw',cw+'px');s.setProperty('--ch',ch+'px');s.setProperty('--e',cw/34+'px');s.setProperty('--fw',fw+'px');s.setProperty('--fh',fh+'px')};size();addEventListener('resize',size);document.fonts.ready.then(size);
const draw=(p,t,dt)=>{const {W,H,ph,ch,cw,fw,fh,top,lip,pitch}=L;if(!t0)t0=t;if(!T)box.classList.add('go');T=t;P=p;const a=t-t0,k0=1-Math.exp(-dt*8);
 const gone=seg(p,.02,.34,'in');say.style.opacity=1-gone;say.style.transform=`translateY(${(-p*H*.2).toFixed(1)}px)`;say.style.visibility=gone>=1?'hidden':'';
 const sink=seg(p,.1,.7,'move')*H*.36,rise=(1-seg(a,0,.9,'out'))*H*.12,y=lip+sink+rise+Math.sin(t*1.1)*2.5,tip=12+Math.sin(t*.8)*.6;
 fb.style.transform=`translate(${((W-fw)/2).toFixed(1)}px,${(y-fw*.036).toFixed(1)}px)`;ff.style.transform=`translate(${((W-fw)/2).toFixed(1)}px,${y.toFixed(1)}px) perspective(1700px) rotateX(${(-tip).toFixed(2)}deg)`;
 focus+=(turn-focus)*(1-Math.exp(-dt*6.5));
 cards.forEach((c,i)=>{f[i]+=((i===act?1:0)-f[i])*k0;const u=f[i],inn=seg(a,.1+.055*Math.abs(i-2.5),.85+.055*Math.abs(i-2.5),'back');let x,yy,r,s=1,z;
  if(ph){let o=((i-focus)%N+N)%N;if(o>N/2)o-=N;const m=Math.abs(o);x=W/2+o*W*.45;yy=top+Math.pow(m,1.5)*20;r=o*8.5;s=1-.13*Math.min(1,m);z=20-Math.round(m*4);c.style.visibility=m>1.9?'hidden':''}
  else{const k=i-(N-1)/2;/* neighbours lean out of the way of the one that's up */let push=0;for(let j=0;j<N;j++)if(j!==i)push+=f[j]*cw*(i>j?.27:-.05)*Math.pow(.62,Math.abs(i-j)-1);x=W/2+k*pitch+push;yy=top+Math.pow(Math.abs(k),1.7)*H*.0145+Math.sin(t*.9+i)*3-u*12;r=k*4.3*(1-u);s=1+.13*u;z=u>.06?20:i}
  const j=(i*5)%N,go=seg(p,.04+.03*j,.66+.03*j,'move'),k=i-(N-1)/2,mid=(H-ch)/2-H*(ph?.045:.03);yy+=(1-inn)*ch*.5+(mid-top)*go-(ph?0:seg(p,.95,1.5,'in')*H*.022*j);x+=(ph?0:k*W*.01*go)-(ph?0:(1-inn)*k*pitch*.4);r*=(1-.35*go)*inn;s*=1+(ph?.2:.1)*go;
  c.style.transform=`translate(${(x-cw/2).toFixed(2)}px,${yy.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;c.style.zIndex=z;const q=clamp((t-born[i])/1.15);if(c._q!==q){c._q=q;c.style.setProperty('--u',(born[i]<0?1:lerp(.12,1,q)).toFixed(3))}});
 if(SY.ask)SY.ask.home(p<1.2)};
cards.forEach(c=>c.style.transformOrigin='50% 40%');
const S=stage(box,draw,{smooth:13});
/* bring card i forward. The chat bar calls this as it sends each request */
const show=i=>{act=i;born[i]=T;turn=turn+((i-turn)%N+N)%N};
SY.open={ASK,FILE,show,set:i=>{act=i;f.fill(0);f[i]=1;born.fill(-9);turn=focus=i;t0=-9}};act=2;turn=focus=2})();
