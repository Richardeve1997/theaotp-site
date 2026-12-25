/* version two's close: each card is thrown in from the side, hangs over the folder, drops in, and the folder shuts on all six */
(()=>{const {$,$$,clamp,lerp,seg,E,stage,phone}=SY,run=$('.shut-run');if(!run)return;
const st=$('.shut-stage',run),fb=$('.fold-b',run),ff=$('.fold-f',run),nm=$('.shut-name',run),NW=252,NH=NW*1.62,list=$('.shut-cards',run),cards=$$('.open-cards .fcard').map(c=>{const k=c.cloneNode(true);k.removeAttribute('style');$$('video',k).forEach(v=>{const i=new Image();i.loading='lazy';i.src=v.getAttribute('poster');i.alt='';v.replaceWith(i)});list.append(k);return k});
let L={};const size=()=>{const W=st.clientWidth,H=st.clientHeight,ph=phone(),fw=ph?Math.min(W*.86,H*.44):Math.min(W*.44,H*.84),cw=fw*.31,ch=cw*1.62,fh=fw*.64;L={W,H,ph,fw,fh,cw,ch,cx:ph?W/2:W*.725,lip:ph?H*.6:H*.4};const s=st.style;s.setProperty('--fw',fw+'px');s.setProperty('--fh',fh+'px')};size();addEventListener('resize',size);
const S0=.02,ST=.088,DU=.27;
stage(run,(p,t)=>{const {W,H,ph,fw,fh,cw,ch,cx,lip}=L,shut=seg(p,.7,.86,'move'),snap=clamp((p-.85)/.07);let dip=0;
 for(let i=0;i<6;i++){const w=clamp((p-(S0+ST*i+DU*.93))/.07);dip+=Math.sin(w*Math.PI)*(1-w)*fw*.02}
 dip+=Math.sin(snap*Math.PI)*(1-snap)*fw*.018;const y=lip+dip+Math.sin(t*1.1)*fw*.005-shut*fw*.02,x=cx-fw/2,tip=lerp(20,0,shut);
 fb.style.transform=`translate(${x.toFixed(1)}px,${(y-fw*.036).toFixed(1)}px)`;ff.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) perspective(1700px) rotateX(${(-tip).toFixed(2)}deg)`;
 nm.style.transform=`translate(${x.toFixed(1)}px,${(y+fh+fw*.012).toFixed(1)}px)`;nm.classList.toggle('on',p>.86);
 cards.forEach((c,i)=>{const k=i-2.5,u=clamp((p-S0-ST*i)/DU),a=E.out(clamp(u/.62)),d=E.in(clamp((u-.55)/.45)),sx=cx+k*fw*.122,side=ph?(i%2?1:-1):1;
  const x0=ph?cx+side*(W*.5+cw*1.2):W+cw*1.2,y0=ph?lip-ch*1.1:-ch*.5-i*H*.03,hang=lip-ch*1.12,rest=y-lerp(fw*.17,fw*.052,shut)-(i%2)*fw*.012;
  const cxn=lerp(x0,sx,a),cyn=lerp(lerp(y0,hang,a),rest,d),r=lerp(lerp(side*34,k*5,a),k*1.500,d);
  c.style.visibility=u>0?'':'hidden';c.style.zIndex=u>=1?i:10+i;c.style.transform=`translate(${(cxn-NW/2).toFixed(2)}px,${(cyn+ch/2-NH/2).toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${(cw/NW).toFixed(4)})`})
},{rest:1,smooth:12})})();
