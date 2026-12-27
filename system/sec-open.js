/* version two's opening: six cards fan out of the folder. Whatever the chat bar asks for comes forward and does its job. Scroll, and the folder sinks while all six rise to the middle of the screen; they stay there until the page carries them off.
   Point at a card, or tap one on a phone, and it comes to the front with its request in the chat bar. The one in front is a link to its part of the page. The tour waits while someone's on the cards */
(()=>{const {$,$$,clamp,lerp,seg,E,stage,phone,still}=SY,box=$('#open');if(!box||still)return;
const st=$('.open-stage',box),say=$('.open-say',box),fb=$('.fold-b',box),ff=$('.fold-f',box),cards=$$('.fcard',box),N=6,f=Array(N).fill(0),born=Array(N).fill(-9);
const ASK=["What's working in my niche?","Write my version of it.","Please edit this end to end.","Make one without me in it.","Schedule it everywhere this week.","How did last week go?"],FILE=['','',"IMG_9389.MOV"];
const A=12*Math.PI/180;let L={},act=-1,turn=0,focus=2,t0=0,T=0,P=0,over=-1,pull=0,grab=null;
const size=()=>{const W=st.clientWidth,H=st.clientHeight,ph=phone(),foot=say.offsetTop+say.offsetHeight,top=foot+(ph?H*.034:Math.max(30,H*.044)),cw=ph?Math.min(H*.285,W*.62):clamp(H*.285,190,370),ch=cw*1.62,fw=ph?W*1.02:Math.min(W*.87,cw*5.05),fh=fw*.6,
 /* the front leans towards you, so its top edge draws higher than it sits: `see` is where the edge shows, `lip` where to put it so that it does */
 h=fh-fw*.03,see=H-(ph?114:Math.max(122,H*.148)),lip=see+h*(Math.cos(A)/(1-h*Math.sin(A)/1700)-1);L={W,H,ph,ch,cw,fw,fh,top,lip,pitch:Math.min(W*.142,cw*.83)};const s=st.style;/* the folder's name sits level with the chat bar */if(!ph){const R=lip+h-(H-50),r=R/(Math.cos(A)+R*Math.sin(A)/1700);s.setProperty('--lp',(h-r-fw*.0155)+'px')}else s.removeProperty('--lp');s.setProperty('--cw',cw+'px');s.setProperty('--ch',ch+'px');s.setProperty('--e',cw/34+'px');s.setProperty('--fw',fw+'px');s.setProperty('--fh',fh+'px')};size();addEventListener('resize',size);document.fonts.ready.then(size);
/* where card i lies on a laptop: the middle of its top edge, its turn and its size. u is how far forward it is, push how far its neighbours have moved it, inn how far it has come out of the folder */
const lie=(i,u,push,p,inn=1)=>{const {W,H,ch,top,pitch}=L,k=i-(N-1)/2,j=(i*5)%N,go=seg(p,.04+.03*j,.66+.03*j,'move'),mid=(H-ch)/2-H*.03;return[W/2+k*pitch+push+k*W*.01*go-(1-inn)*k*pitch*.4,top+Math.pow(Math.abs(k),1.7)*H*.0145-u*12+(1-inn)*ch*.5+(mid-top)*go-seg(p,.95,1.5,'in')*H*.022*j,k*4.3*(1-u)*(1-.35*go)*inn,(1+.13*u)*(1+.1*go)]};
const draw=(p,t,dt)=>{const {W,H,ph,ch,cw,fw,fh,top,lip}=L;if(!t0)t0=t;if(!T)box.classList.add('go');T=t;P=p;const a=t-t0,k0=1-Math.exp(-dt*(over<0?8:14));
 const gone=seg(p,.02,.34,'in');say.style.opacity=1-gone;say.style.transform=`translateY(${(-p*H*.2).toFixed(1)}px)`;say.style.visibility=gone>=1?'hidden':'';
 const sink=seg(p,.1,.7,'move')*H*.36,rise=(1-seg(a,0,.9,'out'))*H*.12,y=lip+sink+rise+Math.sin(t*1.1)*2.5,tip=12+Math.sin(t*.8)*.6;
 fb.style.transform=`translate(${((W-fw)/2).toFixed(1)}px,${(y-fw*.036).toFixed(1)}px)`;ff.style.transform=`translate(${((W-fw)/2).toFixed(1)}px,${y.toFixed(1)}px) perspective(1700px) rotateX(${(-tip).toFixed(2)}deg)`;
 focus+=(turn+pull-focus)*(1-Math.exp(-dt*(grab&&grab.slid?30:over<0?6.5:11)));if(p>1.2&&over>=0&&!grab)mean(-1);
 cards.forEach((c,i)=>{f[i]+=((i===act?1:0)-f[i])*k0;const u=f[i],inn=seg(a,.1+.055*Math.abs(i-2.5),.85+.055*Math.abs(i-2.5),'back');let x,yy,r,s=1,z;
  if(ph){let o=((i-focus)%N+N)%N;if(o>N/2)o-=N;const m=Math.abs(o),j=(i*5)%N,go=seg(p,.04+.03*j,.66+.03*j,'move');x=W/2+o*W*.45;yy=top+Math.pow(m,1.5)*20+(1-inn)*ch*.5+((H-ch)/2-H*.045-top)*go;r=o*8.5*(1-.35*go)*inn;s=(1-.13*Math.min(1,m))*(1+.2*go);z=20-Math.round(m*4);c.style.visibility=m>1.9?'hidden':''}
  else{/* neighbours lean out of the way of the one that's up, and it's over them at once */let push=0;for(let j=0;j<N;j++)if(j!==i)push+=f[j]*cw*(i>j?.27:-.05)*Math.pow(.62,Math.abs(i-j)-1);[x,yy,r,s]=lie(i,u,push,p,inn);yy+=Math.sin(t*.9+i)*3;z=i===act?30:u>.06?20:i}
  c.style.transform=`translate(${(x-cw/2).toFixed(2)}px,${yy.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;c.style.zIndex=z;const q=clamp((t-born[i])/1.15);if(c._q!==q){c._q=q;c.style.setProperty('--u',(born[i]<0?1:lerp(.12,1,q)).toFixed(3))}});
 if(SY.ask)SY.ask.home(p<1.2)};
cards.forEach(c=>c.style.transformOrigin='50% 40%');
const S=stage(box,draw,{smooth:13});
/* bring card i forward, the shorter way round on a phone. The chat bar calls this as it sends each request */
const show=i=>{act=i;born[i]=T;let o=((i-turn)%N+N)%N;if(o>N/2)o-=N;turn+=o};
/* someone means card i, or none of them any more (-1): the chat bar shows its request and the tour waits */
let left=0;const mean=(i,ms)=>{clearTimeout(left);if(i<0){if(over<0)return;over=-1;SY.ask.free(ms);return}if(i!==over||i!==act){over=i;if(i!==act)show(i);SY.ask.hold(i)}};
/* which card the pointer means: the one that's up for as long as it's on it, then the one it can see. It's always one that will still be under the pointer once it's up, so two cards never take turns */
const on=(q,x,y)=>{const a=-q[2]*Math.PI/180,dx=x-q[0],dy=y-q[1]-L.ch*.4,u=(dx*Math.cos(a)-dy*Math.sin(a))/q[3],v=(dx*Math.sin(a)+dy*Math.cos(a))/q[3];return Math.abs(u)<=L.cw/2&&v>=-L.ch*.4&&v<=L.ch*.6},up=(i,x,y)=>i>=0&&on(lie(i,1,0,P),x,y);
const under=(x,y,seen)=>{if(up(over,x,y))return over;if(up(seen,x,y))return seen;for(let i=N-1;i>=0;i--)if(on(lie(i,0,0,P),x,y))return i;return -1};
let at='';st.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||L.ph)return;const k=e.clientX+','+e.clientY;if(k===at)return;/* the page moved, not the pointer */at=k;const r=st.getBoundingClientRect();mean(e.target.closest('.fold-f')?-1:under(e.clientX-r.left,e.clientY-r.top,cards.indexOf(e.target.closest('.fcard'))))});
st.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'&&!L.ph)mean(-1)});
/* on a phone the cards are a ring: swipe it sideways, or tap the one you want. Up and down is still the page's */
const list=$('.open-cards',box),rest=()=>{clearTimeout(left);left=setTimeout(()=>mean(-1),4200)};
list.addEventListener('pointerdown',e=>{if(!L.ph||e.button)return;grab={x:e.clientX,id:e.pointerId,slid:false}});
addEventListener('pointermove',e=>{if(!grab||e.pointerId!==grab.id)return;const d=e.clientX-grab.x;if(!grab.slid&&Math.abs(d)<9)return;grab.slid=true;pull=clamp(-d/(L.W*.45),-1.4,1.4)},{passive:true});
let slid=false;const drop=e=>{if(!grab||e.pointerId!==grab.id)return;slid=grab.slid;const d=pull;grab=null;pull=0;if(slid){mean(((turn+(Math.abs(d)>.16?Math.sign(d):0))%N+N)%N);rest();setTimeout(()=>{slid=false},60)}};addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
/* the one in front goes to its part of the page. A tap on any other brings it round first */
cards.forEach((c,i)=>{const a=$('a',c);a.addEventListener('click',e=>{if(slid){e.preventDefault();return}if(i!==act){e.preventDefault();mean(i);rest()}});a.addEventListener('focus',()=>{if(a.matches(':focus-visible'))mean(i)});a.addEventListener('blur',()=>{if(over===i)mean(-1)})});
SY.open={ASK,FILE,show,set:i=>{act=i;f.fill(0);f[i]=1;born.fill(-9);turn=focus=i;t0=-9}};act=2;turn=focus=2})();
