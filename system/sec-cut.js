/* cut: the edit, going in a layer at a time. Three parts:
   ribbon  the strip: his whole take as one piece of film, 174 pictures with the sound under them, standing in space and running off to both sides
   screen  the phone: the Reel put together live from four real layers that share one film (the raw take, the clean take, the graphics without him, his cut-out), so nothing can slip
   draw    the scroll: which step we're on, and how far each change has travelled out from the phone along the strip
   Pieces fall and pictures turn over in real time once the scroll has reached them, so nothing is left hanging half way when someone stops. seek() works them out from the scroll alone. */
(()=>{const{$,$$,clamp,lerp,seg,E,rng,still}=SY,sec=$('#cut'),C=window.CUT;if(!sec||!C)return;
const stage=$('.cut-stage',sec),cv=$('.cut-strip',sec),ph=$('.cut-phone',sec),pc=$('canvas',ph),caps=$('.cut-caps',sec),[capA,capB]=$$('.cut-cap',sec),labels=$$('.cut-steps li',sec),small=()=>SY.phone(),TAU=Math.PI*2;
const flat=()=>sec.classList.add('flat');if(still)return flat();

/* ---- WebGL, the few lines both canvases need ---- */
const open=(c,alpha)=>c.getContext('webgl2',{alpha,antialias:alpha,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:/[?&]keep/.test(location.search)});
const program=(gl,vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const x=gl.createShader(t);gl.shaderSource(x,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error('cut',gl.getShaderInfoLog(x));gl.attachShader(p,x)}gl.linkProgram(p);gl.useProgram(p);const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}};
const texture=(gl,unit,{mip=false,near=false}={})=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);const set=(k,v)=>gl.texParameteri(gl.TEXTURE_2D,k,v);set(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);set(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);set(gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR);set(gl.TEXTURE_MIN_FILTER,near?gl.NEAREST:mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
 if(mip){const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(a.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}return t};

/* ---- the take, piece by piece ---- */
const T=[];C.tiles.forEach(([n,k],r)=>{for(let j=0;j<n;j++)T.push({i:T.length,r,k,first:!j,last:j===n-1,s:0,q:0,f:0,fin:-1})});C.order.forEach((i,n)=>T[i].fin=n);
const N=T.length,AT=9,A=C.order[AT],keep=T.filter(t=>t.k===2),kept=keep.length;keep.forEach((t,n)=>t.rank=n);                 // A: the frame behind the phone. It never moves, the strip closes up around it
/* what gets thrown away comes off in short bits of film, one to three pictures long */
const R=rng(11),bits=[];{let b=null;T.forEach(t=>{if(t.k===2){b=null;return}if(!b||b.r!==t.r||b.t.length>=b.n){b={r:t.r,n:t.k?2:1+Math.floor(R()*2.4),t:[],q:0,at:0};bits.push(b)}b.t.push(t);t.bit=b})}
bits.forEach(b=>{const m=b.t.reduce((a,t)=>a+t.i,0)/b.t.length,d=m-A;b.side=Math.sign(d);b.when=Math.pow(Math.abs(d)/(d<0?A:N-1-A),.62)*.985+R()*.015;b.rz=(R()<.5?-1:1)*lerp(.35,1.15,R())/Math.sqrt(b.t.length);b.rx=(R()<.5?-1:1)*lerp(.5,2.1,R());b.push=lerp(.6,1.4,R());b.g=lerp(.86,1.3,R());b.dx=lerp(-1,1,R())*clamp(Math.abs(d)/22-.35)*250});

/* ---- ribbon ---- */
const ribbon=cv=>{const gl=open(cv,true);if(!gl)return null;
 const P=program(gl,`layout(location=0)in vec2 aL;layout(location=1)in vec4 a0;layout(location=2)in vec4 a1;layout(location=3)in vec4 a2;layout(location=4)in vec4 a3;layout(location=5)in vec4 a4;layout(location=6)in vec4 a5;
uniform vec4 uV;uniform float uD;out vec2 vP;flat out vec4 v1,v2,v3,v4;flat out float vS;
/* a0 x y z heading · a1 width top bottom tumble · a2 roll, which picture, its raw cell, its finished cell · a3 marked, captioned, sound (each: how much of the tile the change has passed), which side of the phone · a4 fog, alpha, trim left, trim right · a5 shade, height of the sound, how far from the middle of its bit, how much depth a turn is given */
void main(){vec2 q=vec2((aL.x-.5)*a1.x+a5.z,mix(a1.y,a1.z,aL.y));float c=cos(a2.x),s=sin(a2.x);q=vec2(q.x*c-q.y*s,q.x*s+q.y*c);vec3 r=vec3(q.x,q.y*cos(a1.w),q.y*sin(a1.w)*a5.w);c=cos(a0.w);s=sin(a0.w);vec3 p=a0.xyz+vec3(r.x*c+r.z*s,r.y,r.z*c-r.x*s);
 float w=max(.02,(uD-p.z)/uD);vec2 S=uV.zw*w+p.xy;gl_Position=vec4(S.x/uV.x*2.-w,w-S.y/uV.y*2.,0.,w);vP=vec2(aL.x*a1.x,aL.y*(a1.z-a1.y));v1=vec4(a1.x,a1.z-a1.y,a2.yz);v2=a3;v3=a4;v4=vec4(a2.w,a5.y,a5.x,0.);vS=uV.y;}`,
`in vec2 vP;flat in vec4 v1,v2,v3,v4;flat in float vS;uniform sampler2D uRaw,uCap,uFin,uWav;uniform vec4 uK;uniform float uPx;uniform vec2 uFade;uniform vec3 uSand;out vec4 o;
float box(vec2 p,vec2 c,vec2 h,float r){vec2 q=abs(p-c)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 cell(sampler2D t,float n,vec2 grid,vec2 q,vec2 dx,vec2 dy){vec2 c=vec2(mod(n,grid.x),floor(n/grid.x)),z=vec2(textureSize(t,0))/grid,m=1.-8./max(z,16.);return textureGrad(t,(c+4./max(z,16.)+clamp(q,0.,1.)*m)/grid,dx*m/grid,dy*m/grid).rgb;}
void main(){float k=uK.x,W=v1.x;vec2 fw=fwidth(vP);float px=max(fw.x,fw.y),aw=fw.x/W,d=v2.w>0.?vP.x/W:1.-vP.x/W;vec3 at=clamp((mix(vec3(-aw),vec3(1.+aw),v2.xyz)-d)/aw+.5,0.,1.);
 float a=v3.y;vec3 c;
 if(v1.z>8.5){c=vec3(.067,.6,.843);}
 else{if(v3.z>0.)a*=clamp((vP.x-v3.z)/fw.x+.5,0.,1.);if(v3.w>0.)a*=clamp((W-v3.w-vP.x)/fw.x+.5,0.,1.);c=mix(vec3(1.),vec3(.067,.6,.843),at.x);
  vec2 pc=vec2(W*.5,uK.y+uK.w*.5),ps=vec2(uK.z,uK.w),q=(vP-pc)/ps+.5,dx=dFdx(q),dy=dFdy(q);float dp=box(vP,pc,ps*.5,uK.z*.075),ap=max(fwidth(dp),1e-3),cp=clamp(.5-dp/ap,0.,1.);
  if(cp>0.&&v1.z>-.5){vec3 g=v1.z>1.5?cell(uFin,v4.x,vec2(7.,5.),q,dx,dy):cell(uRaw,v1.w,vec2(14.,13.),q,dx,dy);if(v1.z<1.5&&at.y>0.)g=mix(g,cell(uCap,v4.x,vec2(7.,5.),q,dx,dy),at.y);
   float l=dot(g,vec3(.3,.59,.11));g=mix(g,mix(vec3(.01,.24,.42),vec3(.72,.87,.93),l),at.x);g=mix(g,vec3(.03,.027,.043),.14*clamp(1.5+dp/ap,0.,1.)*clamp(1.6-ap*.5,0.,1.));c=mix(c,g,cp);}
  /* the sound: ten readings to a picture, before and after on one scale */
  float y0=uK.y*2.+uK.w,m=y0+v4.y*.5,n=10.,bw=(W-4.*k)/n,x=(vP.x-2.*k)/bw,b=clamp(floor(x),0.,n-1.);float r=texelFetch(uWav,ivec2(int(v1.w*n+b),0),0).r,f=v4.x<0.?0.:texelFetch(uWav,ivec2(int(v4.x*n+b),1),0).r;
  float h=mix(pow(r,2.1)*.5,pow(f,3.),at.z)*v4.y*.5+1.*k,X=abs(vP.x-2.*k-(b+.5)*bw),db=box(vec2(X,vP.y-m),vec2(0.),vec2(bw*.27,h),bw*.27),cb=clamp(.5-db/px,0.,1.),cx=mix(clamp((bw*.27-X)/fw.x+.5,0.,1.),.54,smoothstep(.5*bw,1.1*bw,fw.x));
  cb=mix(cb,cx*clamp((h-abs(vP.y-m))/fw.y+.5,0.,1.),smoothstep(1.4,2.6,fw.x/fw.y))*step(-8.,vP.y-y0);
  c=mix(c,mix(mix(vec3(.616,.796,.867),vec3(.008,.51,.753),at.z),vec3(1.),at.x),cb);}
 c*=v4.z;c=mix(c,uSand,v3.x);a*=clamp((gl_FragCoord.y/uPx-uFade.x)/(uFade.y-uFade.x),0.,1.);o=vec4(c*a,a);}`);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,0,1,1,0,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const F=24,max=N+kept+16,buf=new Float32Array(max*F),vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<6;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,F*4,i*16);gl.vertexAttribDivisor(1+i,1)}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const names=['raw','cap','fin'],tx=names.map((n,i)=>{const t=texture(gl,i,{mip:true});gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(i<2?[168,132,108,255]:[226,232,238,255]));gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(P.u('u'+n[0].toUpperCase()+n.slice(1)),i);return t});
 /* loudness: row 0 the raw take, row 1 the finished mix */
 {texture(gl,3,{near:true});const b62='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',w=N*C.bars,d=new Uint8Array(w*2);[...C.raw].forEach((c,i)=>d[i]=b62.indexOf(c)/61*255);[...C.fin].forEach((c,i)=>d[w+i]=b62.indexOf(c)/61*255);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,2,0,gl.RED,gl.UNSIGNED_BYTE,d);gl.uniform1i(P.u('uWav'),3)}
 const load=i=>fetch(`media/cut-${names[i]}${small()?'-s':''}.webp`).then(r=>r.blob()).then(b=>createImageBitmap(b)).then(b=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);b.close();o.dirty=true}).catch(()=>{});
 let n=0;const Q=[];const o={gl,dirty:true,load,begin:()=>{n=0;Q.length=0},put:(z,v)=>{if(Q.length<max)Q.push([z,v])},
  end:(W,H,d,ex,ey,k,mt,pw,phh)=>{Q.sort((a,b)=>a[0]-b[0]);Q.forEach(([,v],i)=>buf.set(v,i*F));gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4f(P.u('uV'),W,H,ex,ey);gl.uniform1f(P.u('uD'),D);gl.uniform4f(P.u('uK'),k,mt,pw,phh);gl.uniform1f(P.u('uPx'),d);gl.uniform2f(P.u('uFade'),...fade);gl.uniform3f(P.u('uSand'),.937,.922,.906);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf.subarray(0,Q.length*F));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Q.length)}};return o};

/* ---- screen: the phone ---- */
const screen=cv=>{const gl=open(cv,false);if(!gl)return null;
 const P=program(gl,`uniform sampler2D uS,uP;uniform vec2 uC;uniform float uG;out vec2 v;flat out vec3 pose;flat out vec4 bx;flat out vec2 mb;
/* the frame's own number is in the picture (see build/sheet.sh), so his place in it is always the right one */
void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(v.x*2.-1.,1.-v.y*2.,0.,1.);int n=0;for(int b=0;b<8;b++)if(textureLod(uS,(uC+vec2(float(b)*16.+8.,8.))/(uC*2.),0.).r>.5)n+=1<<b;
 vec4 q=texelFetch(uP,ivec2(min(n,${C.film.n-1}),0),0);pose=mix(vec3(1.,0.,0.),q.xyz,uG);float m=q.w;bx=m<.5?mix(vec4(0.,0.,1080.,1920.),vec4(90.,1186.,900.,814.),uG):vec4(0.,2010.*uG,1080.,1920.);mb=vec2(m,m<.5?56.*min(1.,uG*3.):0.);}`,
`in vec2 v;flat in vec3 pose;flat in vec4 bx;flat in vec2 mb;uniform sampler2D uS;uniform vec2 uC;uniform float uG,uLit,uLine,uW;uniform vec3 uFall;out vec4 o;
vec3 cell(float c,float r,vec2 t){vec2 e=.8/uC;return texture(uS,(vec2(c,r)+clamp(t,e,1.-e))*.5).rgb;}
float box(vec2 p,vec2 c,vec2 h,float r){vec2 q=abs(p-c)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec2 F=vec2(1080.,1920.),p=v*F,t=(p-pose.yz)/(pose.x*F);float px=1080./uW;vec3 take=cell(1.,0.,t),c=take;
 if(uG>0.){float in1=step(0.,t.x)*step(t.x,1.)*step(0.,t.y)*step(t.y,1.),m=clamp((cell(1.,1.,t).g-.1)/.8,0.,1.)*in1*step(.03,t.y);vec3 g=cell(0.,1.,(p-540.*vec2(1.,1.)-vec2(0.,160.))/(F*mix(1.09,1.,uG))+(540.*vec2(1.,1.)+vec2(0.,160.))/F);
  if(mb.x>1.5){float y=v.y,dk=y<.6?mix(.8,.62,y/.6):mix(.62,.35,(y-.6)/.4);c=mix(take*(1.-dk*uG)+g*uG,take,m);}                                   // the neon shot: his own room, turned down, with the ring behind him
  else{/* a white room shot. Where the take stops short of his window its outer strip is widened to meet the edge, and only his head stands out of the top, both as the edit does it */
   float b=clamp(.5-box(p,bx.xy+bx.zw*.5,bx.zw*.5,mb.y)/px,0.,1.),s=pose.x*1080.,D=pose.x*150.,l=pose.y-bx.x,e=bx.x+bx.z-pose.y-s,u=t.x;const float d=150./1080.;
   if(l>0.&&p.x<pose.y+D)u=(p.x-bx.x)/(l+D)*d;if(e>0.&&p.x>pose.y+s-D)u=1.-(bx.x+bx.z-p.x)/(e+D)*d;c=mix(mix(g,cell(1.,0.,vec2(u,t.y)),b),take,m*step(p.y,bx.y+64.));}}
 /* the raw take lies on top until it's marked, and falls out of the picture */
 if(uFall.x<1.6){vec2 q=(v-.5-vec2(0.,uFall.x))*F;float s=sin(uFall.y),k=cos(uFall.y);q=vec2(q.x*k+q.y*s,q.y*k-q.x*s)/uFall.z;float in2=clamp(.5-box(q,vec2(0.),F*.5,uFall.x>0.?40.:0.)/px,0.,1.);vec2 r=q/F+.5;vec3 w=cell(0.,0.,r);float l=dot(w,vec3(.3,.59,.11)),L=clamp((uLit-abs(r.x-.5))*uW+.5,0.,1.);
  w=mix(w,mix(vec3(.01,.24,.42),vec3(.72,.87,.93),l),L);c=mix(c,w,in2);}
 float ln=uLine>0.&&uLine<.5?clamp(1.6-abs(abs(v.x-.5)-uLine)*uW,0.,1.):0.;c=mix(c,vec3(.067,.6,.843),ln);o=vec4(c,1.);}`);
 gl.bindVertexArray(gl.createVertexArray());const sheet=texture(gl,0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([168,132,108,255]));gl.uniform1i(P.u('uS'),0);
 {texture(gl,1,{near:true});const n=C.film.n,d=new Float32Array(n*4);let sh=0;for(let i=0;i<n;i++){while(sh+1<C.film.shots.length&&C.film.shots[sh+1][0]<=i)sh++;d.set([C.film.pose[i*3],C.film.pose[i*3+1],C.film.pose[i*3+2],C.film.shots[sh][1]],i*4)}gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,n,1,0,gl.RGBA,gl.FLOAT,d);gl.uniform1i(P.u('uP'),1)}
 let cw=1,ch=1,ok=false;return{gl,get ok(){return ok},take:s=>{const w=s.videoWidth||s.width,h=s.videoHeight||s.height;if(!w)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sheet);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s)}catch(e){return}cw=w/2;ch=h/2;ok=true},
  draw:(cssW,g,lit,line,fall)=>{gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(P.u('uC'),cw,ch);gl.uniform1f(P.u('uG'),g);gl.uniform1f(P.u('uLit'),lit);gl.uniform1f(P.u('uLine'),line);gl.uniform1f(P.u('uW'),cssW);gl.uniform3f(P.u('uFall'),...fall);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}};

let rib=ribbon(cv),scr=rib&&screen(pc),wait=0;if(!scr)return flat();const lost=new Set;
/* a phone held sideways has no height for this, so it gets the five steps side by side */
const low=matchMedia('(max-height:480px) and (orientation:landscape)'),lay=()=>sec.classList.toggle('flat',low.matches);lay();

/* ---- sizes, read when the window changes ---- */
let W=0,H=0,dpr=1,k=1,pw=94,pic=90,hp=160,mt=7,hw=34,ex=0,cy=0,ey=0,pW=300,pH=533,half=150;
let th=[.7,.7],far=1.04,D=1150,turnAt=[150,190],turnBy=[560,760],fade=[0,64];
const size=()=>{W=stage.clientWidth;H=stage.clientHeight;dpr=Math.min(devicePixelRatio||1,small()?2:1.75);for(const[c,w,h]of[[cv,W,H],[pc,ph.clientWidth,ph.clientHeight]]){const x=Math.round(w*(c===pc?Math.min(devicePixelRatio||1,2):dpr)),y=Math.round(h*(c===pc?Math.min(devicePixelRatio||1,2):dpr));if(c.width!==x||c.height!==y){c.width=x;c.height=y}}
 pW=ph.clientWidth;pH=ph.clientHeight;half=pW/2;k=pH*.3/160;pic=90*k;hp=160*k;pw=94*k;mt=7*k;hw=34*k;ex=ph.offsetLeft+pW/2;cy=ph.offsetTop+pH*.47;ey=cy-48*k;caps.style.transform=`scale(${pW/1080})`;
 /* upright, there's little room each side, so the lens is wider and the strip runs off at once */
 const up=small()&&H>W,foot=H-ph.offsetTop-pH;turnAt=up?[40,70]:[150,190];turnBy=up?[190,300]:[560,760];fade=up?[foot+2,foot+96]:[0,64];D=up?W*1.12:1150*Math.max(.8,k);far=Math.atan(D/(W*(up?.57:.462)));const room=W/2-Math.max(26,W*.045),end=(a,L)=>{const[x,z]=bend(a,190*k,760*k)(L);return x*D/(D-z)};th=[(AT+.5)*pw,(kept-AT-.5)*pw].map(L=>{let a=0;while(a<1.5&&end(a,L)>room)a+=.01;return up?.9:a})};


/* ---- the film on the phone ---- */
const tail=small()?'-s':'',film=SY.film(`media/cut-sheet${tail}.mp4`,ph,{near:1500}),FL=C.film,loop=FL.n/FL.fps,now=()=>film.ready?film.v.currentTime%loop:(FL.still||0)/FL.fps;
film.v.addEventListener('seeked',()=>film.fresh=true);
/* a phone short of memory can take a drawing away. It's drawn again when the phone gives it back, and if that doesn't happen the five steps stand in for it */
for(const c of[cv,pc]){c.addEventListener('webglcontextlost',e=>{e.preventDefault();lost.add(c);clearTimeout(wait);wait=setTimeout(flat,2500)});
 c.addEventListener('webglcontextrestored',()=>{if(c===cv){rib=ribbon(cv);[0,1,2].forEach(i=>rib.load(i))}else scr=screen(pc);film.fresh=true;taken=false;lost.delete(c);if(!lost.size){clearTimeout(wait);lay();size()}})}
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();[0,1,2].forEach(i=>rib.load(i));
 /* the still that stands in until the film runs. Decoded away from the page's own thread, so nothing above it stutters */
 fetch(`media/cut-sheet${tail}.webp`,{priority:'high'}).then(r=>r.blob()).then(b=>createImageBitmap(b)).then(b=>{film.img=b;film.fresh=true}).catch(()=>{})},{rootMargin:'1800px'}).observe(sec);
/* the captions, as the signature edit sets them: three words at most, the one he's saying on a plate */
const shotAt=t=>{let s=0;const f=Math.floor(t*FL.fps+1e-3);for(let i=0;i<FL.shots.length;i++)if(FL.shots[i][0]<=f)s=i;return FL.shots[s]};let was='';
const say=(t,g)=>{const[f0,mode]=shotAt(t);let n=-1;C.words.forEach((w,i)=>{if(w[0]<=t+1e-4)n=i});const w=C.words[n],off=!w||t>w[1]||(t>=f0/FL.fps&&w[1]-.35<=f0/FL.fps+.02),on=off?-1:w[2].reduce((a,q,i)=>q[1]<=t+1e-4?i:a,0),key=n+'/'+on+'/'+mode;
 if(key!==was){was=key;const h=off?'':w[2].map((q,i)=>`<span${i===on?' class="on"':''}>${q[0]}</span>`).join(' ');capA.innerHTML=capB.innerHTML=h;capB.className='cut-cap'+(mode?' face':'');capA.style.top='1387px';capB.style.top=(mode===1?846:mode===2?1430:1056)-24+'px'}
 capA.style.opacity=mode===2?1:1-seg(g,.08,.4,'lin');capA.style.transform=mode===2?`scale(${lerp(1,62/92,g).toFixed(4)})`:'none';capB.style.opacity=mode===2?0:seg(g,mode?.7:.86,1,'lin')};
/* the whole Reel, for the last step. It loads once someone is on their way there, and takes over on the same frame */
let whole=null,wv=null,on5=false,tries=0,tried=0,off5=0;const fetchWhole=()=>{if(whole)return;whole=SY.film(`media/cut-whole${tail}.mp4`,ph,{near:400});wv=whole.v;wv.className='cut-whole';wv.setAttribute('aria-hidden','true');ph.append(wv)};
const hand=(want,t)=>{if(!whole)return;
 if(want){if(on5){if(!film.v.paused&&t-off5>.5)film.v.pause();return}if(!whole.ready||wv.seeking)return;const target=FL.t0+now(),d=wv.currentTime-target;
  if(!wv.paused&&(Math.abs(d)<.07||(tries>5&&Math.abs(d)<.4))){on5=true;off5=t;tries=0;wv.classList.add('on')}else if(t-tried>(tries>9?2.5:.3)){tried=t;tries++;wv.currentTime=target+.08;wv.play().catch(()=>{})}}
 else if(on5){on5=false;off5=t;wv.classList.remove('on');const b=wv.currentTime-FL.t0;if(b>0&&b<loop-.2)film.v.currentTime=b;film.v.play().catch(()=>{})}
 else if(whole.ready&&!wv.paused&&t-off5>.5)wv.pause()};

/* ---- the shape the strip stands in: flat behind the phone, then away on both sides ---- */
const smooth=u=>u*u*(3-2*u),bend=(th,a,b)=>{const n=24,ds=b/n,X=[a],Z=[0];for(let i=0;i<n;i++){const h=th*smooth((i+.5)/n);X.push(X[i]+Math.cos(h)*ds);Z.push(Z[i]-Math.sin(h)*ds)}const c=Math.cos(th),s=Math.sin(th);
 return x=>{const q=Math.abs(x),g=x<0?-1:1;if(q<=a)return[x,0,0];const v=(q-a)/ds;if(v>=n){const r=q-a-b;return[g*(X[n]+c*r),Z[n]-s*r,g*th]}const i=v|0,f=v-i;return[g*lerp(X[i],X[i+1],f),lerp(Z[i],Z[i+1],f),g*th*smooth((q-a)/b)]}};
size();new ResizeObserver(size).observe(stage);low.addEventListener('change',()=>{lay();size();if(low.matches){film.v.pause();wv&&wv.pause()}else if(film.want)film.v.play().catch(()=>{})});document.fonts.ready.then(size);
/* a change starts in the middle of the phone and runs out along the strip. far: how much strip there is on that side */
const front=(w,far)=>w<=0?-1e5:half*clamp(w/.2)+far*Math.pow(clamp((w-.17)/.83),1.75),pass=(F,s)=>clamp((F-(Math.abs(s)-pw/2))/pw);
const FALL=.95,TURN=.62;let glide=0,qp=0,step=-1,idle=0,taken=false,shown=false;

const draw=(p,t,dt)=>{const seek=!dt;if(!W||lost.size||low.matches)return;
 const mark=seg(p,.075,.19,'lin'),drop=seg(p,.215,.385,'lin'),cap=seg(p,.455,.545,'lin'),turn=seg(p,.615,.745,'lin'),sound=seg(p,.815,.905,'lin'),morph=seg(p,.615,.72,'move');
 /* what falls */
 for(const b of bits){const w=drop>0?(drop-b.when*.86)/.14:0;if(seek)b.q=clamp(w);else b.q=clamp(b.q+(w>0?dt/FALL:-dt/.6))}
 const wp=drop>0?drop/.12:0;qp=seek?clamp(wp):clamp(qp+(wp>0?dt/.7:-dt/.5));
 /* the strip closes up around the frame behind the phone */
 const close=q=>seg(q,.26,.82,'move'),wid=t=>t.k===2?pw:pw*(1-close(t.bit.q));let gone=0;for(const b of bits)gone+=close(b.q)*b.t.length;gone/=N-kept;
 let s=0,w0=pw;T[A].s=0;for(let i=A+1;i<N;i++){const w=wid(T[i]);s+=(w0+w)/2;T[i].s=s;w0=w}const endR=s;s=0;w0=pw;for(let i=A-1;i>=0;i--){const w=wid(T[i]);s-=(w0+w)/2;T[i].s=s;w0=w}const endL=-s;
 /* two of the lines were filmed out of order: they change places */
 const swap=seg(drop,.66,.98);
 /* it runs in fast as the section arrives, then only breathes. In the last step it runs with the Reel, the phone is the playhead */
 let target=0;if(on5){const f=wv.currentTime,a=C.at;let n=0;while(n<kept-1&&a[n+1]<=f)n++;target=(AT+.5-n-clamp((f-a[n])/(a[n+1]-a[n])))*pw}glide=seek?target:glide+(target-glide)*(1-Math.exp(-dt*3));
 const off=glide+Math.sin(t*.42)*9*k+(p<0?5200*k*Math.pow(clamp(-p/.26),1.6):0),shut=smooth(gone),arm=[0,1].map(i=>bend(lerp(far,th[i],shut),lerp(...turnAt,shut)*k,lerp(...turnBy,shut)*k)),shape=x=>arm[x<0?0:1](x),hang=(x,w)=>{const[a,b]=shape(x-w/2),[c,d]=shape(x+w/2);return[(a+c)/2,(b+d)/2,Math.atan2(b-d,c-a),Math.hypot(c-a,d-b)]};
 const FM=[front(mark,endL+pw),front(mark,endR+pw)],lenL=(AT+.6)*pw,lenR=(kept-AT)*pw,FC=[front(cap,lenL),front(cap,lenR)],FT=[front(turn,lenL),front(turn,lenR)],FS=[front(sound,lenL),front(sound,lenR)];
 rib.begin();const top=-(hp/2+mt),fogAt=z=>clamp(1-Math.exp((z+260*k)/(2300*k)))*lerp(.96,.3,shut);
 for(const q of T){const b=q.bit,x=q.s+(q.k===2?(q.fin-q.rank)*pw*swap:0),side=x+off<0?0:1,sg=side?1:-1;if(b&&b.q>=1)continue;
  const hgt=hw*lerp(1,1.9,smooth(clamp((FS[side]-Math.abs(x)+pw*.5)/(pw*3.4)))),bot=hp/2+mt*2+hgt,[X,Z,h,wd]=hang(x+off,pw),fog=Math.max(fogAt(Z),(1-shut)*seg(Math.abs(x+off)/(side?endR:endL),.35,.97,'lin'));
  if(b&&b.q>0){/* one of the bits that goes */
   const mid=b.t.reduce((a,c)=>a+c.s,0)/b.t.length;const L=shape(mid+off);if(!seek&&!b.held)b.held=L;const g=seek||!b.held?0:smooth(clamp(b.q/.16)),[bX,bZ,bh]=g?L.map((v,i)=>lerp(v,b.held[i],g)):L,v=b.q,up=E.out(clamp(v/.24)),f=clamp((v-.2)/.8)*FALL*.8;
   const y=(-9*up+1150*b.g*f*f)*k,z=(34*up+190*f*b.push)*k,rz=b.rz*Math.pow(f,1.25)*1.5,rx=b.rx*Math.pow(f,1.2)*1.4,lo=(q.i-b.t[0].i-(b.t.length-1)/2)*pw,sh=1-.16*Math.abs(Math.sin(rx)),fh=bh*(1-.7*smooth(clamp(f*2.2)));
   rib.put(bZ+z,[bX+Math.sin(bh)*z+b.dx*f*k,y+cy-ey,bZ+Math.cos(bh)*z,fh, pw+.8,top,bot,rx, rz,0,q.i,-1, 1,0,0,sg, fogAt(bZ),1-clamp((v-.86)/.14),q===b.t[0]?1.4*k:0,q===b.t[b.t.length-1]?1.4*k:0, sh,hgt,lo,1-.6*Math.abs(Math.sin(fh))]);continue}
  if(b)b.held=null;
  const cutL=q.k===2&&q.first?1.6*k*clamp(gone*3):0,cutR=q.k===2&&q.last?1.6*k*clamp(gone*3):0,moves=q.k===2&&q.fin!==q.rank?Math.sin(Math.PI*swap)*70*k:0;
  /* a picture turns over once the change has passed it */
  if(q.k===2){const w=clamp((FT[side]-Math.abs(x)+pw*.5)/(pw*2.4));q.f=seek?w:clamp(q.f+(w>0?dt/TURN:-dt/.45))}
  const u=q.k===2?E.move(q.f):0,mid=u>0&&u<1,which=u>=1?2:mid?-1:0;
  rib.put(Z+moves,[X+Math.sin(h)*moves,cy-ey,Z+Math.cos(h)*moves,h, wd+.6,top,bot,0, 0,which,q.i,q.fin, q.k===2?0:pass(FM[side],x+off),q.k===2?pass(FC[side],x+off):0,pass(FS[side],x),sg, fog,1,cutL,cutR, 1,hgt,0,0]);
  if(mid){const a=u*Math.PI,back=a>Math.PI/2,r=back?a-Math.PI:a,lift=Math.sin(a)*26*k;rib.put(Z+moves+lift+1,[X+Math.sin(h)*lift,cy-ey,Z+Math.cos(h)*lift,h, pic,-hp/2-mt,hp/2-mt+mt,r, 0,back?2:0,q.i,q.fin, 0,back?0:1,0,sg, fog,1,0,0, 1-.3*Math.abs(Math.sin(a)),0,0,Math.pow(Math.cos(h),2.5)])}}
 /* the thin blue line at the edge of each change */
 const line=(F,far)=>{for(const g of[0,1]){const f=F[g];if(f<half*.96||f>far[g]+pw*.2)continue;const[X,Z,h]=shape((g?1:-1)*f);rib.put(Z+3,[X,cy-ey,Z,h, 2.6*k,top-9*k,hp/2+mt*2+hw+9*k,0, 0,9,0,-1, 0,0,0,1, fogAt(Z)*.8,1,0,0, 1,0,0,0])}};
 if(mark<1)line(FM,[endL,endR]);if(cap<1)line(FC,[lenL,lenR]);
 rib.end(W,H,dpr,ex,ey,k,mt,pic,hp);

 /* the phone. A film that isn't allowed to start (Low Power Mode, before the first tap) waits on its best frame, not its first */
 if(film.ready&&film.v.paused&&!on5&&film.v.currentTime<.05){if((idle+=dt)>.4){idle=0;film.v.currentTime=(FL.still+.4)/FL.fps}}else idle=0;
 {const s=film.fresh&&film.src;if(s){film.fresh=false;if(s===film.v||!taken){taken=true;scr.take(s)}}}
 const gate=w=>front(w,1e4)/pW,tm=now(),fy=qp<=0?0:Math.pow(clamp((qp-.1)/.9),2)*1.25-.016*Math.sin(Math.PI*clamp(qp/.2)),ln=mark>0&&mark<1?gate(mark):cap>0&&cap<1?gate(cap):-1;
 if(scr.ok&&!shown){shown=true;ph.classList.add('in')}if(scr.ok)scr.draw(pW*Math.min(devicePixelRatio||1,2),morph,mark<=0?-1:gate(mark),ln,qp>=1?[2,0,1]:[fy,qp*qp*.16,1-.05*seg(qp,0,.2)]);
 const cg=cap<=0?0:Math.min(1,gate(cap)*2);caps.style.clipPath=cg<1?`inset(0 ${(50-cg*50).toFixed(2)}%)`:'none';caps.style.visibility=cg>0&&!on5?'visible':'hidden';if(cg>0)say(tm,morph);
 if(p>.5)fetchWhole();hand(p>.80,t);
 const n=p<.085?0:p<.45?1:p<.61?2:p<.81?3:4;if(n!==step){step=n;labels.forEach((l,i)=>{l.className=i===n?'on':i<n?'was':''})}};
const h=SY.stage(sec,draw,{rest:1,smooth:10});h.film=film;h.draw=draw})();
