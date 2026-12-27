/* scan: one crowd of covers standing in one 3D place, and one camera that moves through it.
   1 the crowd pours out of five logos and a band of light keeps passing over it. 2 it lies down and the outliers shoot up. 3 the camera flies to the 25 times one, which becomes a card. 4 a page stands up beside it. Each line runs to the page's edge, and that part of the script writes itself.
   Drawn here rather than with SY.tiles, because every cover's place is worked out on the graphics card: thousands of them cost the page nothing. */
(()=>{const {$,$$,clamp,lerp,seg,E,rng,stage,phone,still}=SY,box=$('#scan');if(!box||still)return;
/* anything taller than it's wide gets the phone's composition */
const tall=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait),(max-aspect-ratio:1/1)');
const st=$('.scan-full',box),cv=$('.scan-cv',box),heads=$$('.scan-head',box),logos=$$('.scan-logos li',box),notes=$$('.scan-notes li',box).map(e=>({e,wire:$('i',e),dot:$('u',e),p:$('p',e),tag:$('span',e),txt:$('b',e),end:e.appendChild(document.createElement('s'))})),page=$('.scan-page',box),parts=['.scan-l1','.scan-l2','.scan-l3'].map(s=>$(s,page)),F32=Float32Array;
/* the sheet of covers (media/scan-covers.webp) */
const A={cols:16,rows:12,n:181},ROWS=74,LANES=13,FALL=1500,LAY=14;
/* the outliers: how many times the account's usual (real ones, from data/find.js), then where each stands in the second picture: share of the width, distance */
const TW=[[25,.262,26],[22,.812,29],[20,.108,40],[18,.655,43],[17,.945,46],[15,.445,52],[14,.545,35],[13,.735,60],[12,.355,62],[12,.058,27],[11,.61,22.5],[11,.93,24.5],[10,.882,72],[10,.168,74]],
 TWP=[[25,.27,19.5],[22,.8,23],[18,.53,30],[15,.652,40],[12,.1,34],[12,.86,17],[11,.56,16],[10,.4,45]];
const T={flood:[-.21,-.035],sweep:[.2,.335],dive:[.2,.35],fly:[.43,.565],read:[.55,.665],pan:[.715,.8],page:[.722,.8]},
/* when each line reaches the page, and when the part it points at is written */
 JOIN=[.79,.826,.9],WRITE=[[.804,.846],[.842,.916],[.917,.955]];

/* ---- shaders ---- */
const HEAD='#version 300 es\nprecision highp float;precision highp int;\n',CAM=`uniform vec4 uC,uV;
#define ss smoothstep
/* uC: the camera's x, height, z and lens. uV: the window, and where its middle and the horizon sit on it. It never tips, so everything upright stays upright on the screen */
vec4 put(vec3 P){float D=P.z-uC.z;return vec4((uV.z/uV.x*2.-1.)*D+(P.x-uC.x)*uC.w*2./uV.x,(1.-uV.w/uV.y*2.)*D-(uC.y-P.y)*uC.w*2./uV.y,D-.3,D);}
vec3 rnd(float a,float b,float c){uvec3 v=uvec3(ivec3(int(a)+4096,int(b)+4096,int(c)+4096));v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return vec3(v)*(1./4294967296.);}
vec2 uvOf(int k,vec2 q){return (vec2(k%${A.cols},k/${A.cols})+vec2(10./128.,12./216.)+vec2(q.x+.5,1.-q.y)*vec2(108./128.,192./216.))/vec2(${A.cols}.,${A.rows}.);}
/* a shuffle of all of them, a different one for every pass of the light, so covers that were different stay different */
int pick(float g){int x=int(mod(g,${A.n}.)+.5),a=x*x%${A.n},b=a*a%${A.n};return b*b%${A.n}*a%${A.n}*x%${A.n};}
`,COVER='out vec2 vP,vU;flat out vec2 vS;flat out vec4 vE;';
/* the crowd. aG: lane, row, which cover. uN: lane width, row depth, nearest row, rows. uS: the scan (pass, edge room, slant, strength). uL: the last sweep (place, width, how much colour the light brings back, how pale). uR: mist from, to; the flood's edge, its width. uB: bowl on, its height, far and near size */
const CROWD=HEAD+CAM+`layout(location=0)in vec2 aQ;layout(location=1)in vec3 aG;uniform vec4 uN,uS,uL,uR,uB;uniform float uO,uT;uniform vec4 uQ[14];${COVER}
void main(){float k=mod(aG.y-uO,uN.w),z=uN.z+uN.y*k,x=(aG.x+rnd(aG.y,9.,2.).x)*uN.x,d=z-uC.z;gl_Position=vec4(9.,9.,9.,1.);if(d<.4)return;
 float q=uC.w/d;vec2 b=vec2(uV.z+(x-uC.x)*q,uV.w+uC.y*q);if(b.x<-2.*q||b.x>uV.x+2.*q||b.y>uV.y+3.*q+uB.x*uB.y)return;
 float bx=b.x+uS.z*(b.y-uV.y*.6),e=mix(-uS.y,uV.x+uS.y,fract(uS.x))-bx,n=floor(uS.x),f=clamp(e/(uV.x*.1)+.5,0.,1.),lit=e>0.?exp(-e/(uV.x*.12)):exp(-e*e/(uV.x*uV.x*.0012));
 float lay=clamp((uL.x-bx)/uL.y,0.,1.);lay=lay*lay*(3.-2.*lay);float seen=clamp((z-uR.z)/uR.w,0.,1.);if(seen<=0.)return;
 /* as the light passes, each cover jumps and turns over to another video */
 float after=step(.5,f),th=(f*f*(3.-2.*f)-after)*3.14159*(1.-lay),up=lit*uS.w*(1.-lay),s=mix(.6,1.,seen)*(1.+.16*up)*mix(1.,.97,lay),fi=mix(.1,1.5707,lay),sx=(b.x/uV.x-.5)*2.;
 float lift=up*1.05-(1.-seen)*1.4+(1.-lay)*(.12*sin(x*.33+z*.21-uT*1.2)+uB.x*uB.y*sx*sx*mix(1.,.42,clamp((q-uB.z)/(uB.w-uB.z),0.,1.))/q);
 /* each outlier that shoots up sends a ring out through the floor */
 if(lay>.3){float ring=0.,calm=1.;for(int i=0;i<14;i++){vec4 w=uQ[i];if(w.z<=0.)continue;vec2 g=vec2(x,z)-w.xy;calm*=ss(1.6,4.6,length(g*vec2(1.,.55)));float r=length(g)-w.z*15.;ring+=w.w*(1.-w.z)*exp(-r*r*.35);}lift+=ring*calm*lay;}
 vec2 pad=vec2(1.3/q),sz=vec2(1.,1.77778)*s,l=vec2(aQ.x*(sz.x+2.*pad.x),(aQ.y-.5)*(sz.y+2.*pad.y));vP=l;vS=sz;
 vec3 p=vec3(l.x*cos(th),l.y+sz.y*.5,l.x*sin(th));gl_Position=put(vec3(x,lift,z)+vec3(p.x,p.y*cos(fi),p.z+p.y*sin(fi)));
 vU=uvOf(pick(aG.z+97.*(lay>.5?77.:n+after)),vec2(l.x/sz.x,l.y/sz.y+.5));vE=vec4(up,lay*uL.w*(1.-uL.z*lit),ss(uR.x,uR.y,z),ss(0.,.3,seen));}`;
const COVER_F=HEAD+`in vec2 vP,vU;flat in vec2 vS;flat in vec4 vE;uniform sampler2D uX;uniform vec3 uSand,uPale;out vec4 o;
void main(){float R=vS.x*.075;vec2 q=abs(vP)-vS*.5+R;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-R,w=max(fwidth(d),1e-5),a=(1.-smoothstep(-w*.6,w*.6,d))*vE.w;if(a<.004)discard;
 vec3 c=mix(texture(uX,vU).rgb,vec3(.93,.98,1.),vE.x*.5)*(1.+.16*vE.x);c=mix(mix(c,uPale,vE.y),uSand,vE.z*.92);a*=1.-vE.z*vE.z;o=vec4(c*a,a);}`;
/* the five falls. aG: which logo, lane from -1 to 1, when, luck. uF: the logos' depth, the landing's depth, how high, how much of it has run dry. uP: the logos across the window */
const FALLS=HEAD+CAM+`layout(location=0)in vec2 aQ;layout(location=1)in vec4 aG;uniform float uP[5],uT;uniform vec4 uF;uniform vec2 uW;${COVER}
void main(){gl_Position=vec4(9.,9.,9.,1.);bool far=aG.w<.95;float T=mix(1.35,1.85,fract(aG.w*37.)),ph=uT/T+aG.z,u=fract(ph),n=floor(ph);if(u<uF.w)return;vec3 r=rnd(aG.z*4000.,n,aG.w*4000.),r2=rnd(aG.z*4000.,n+71.,aG.w*4000.);
 float X=uP[int(aG.x+.5)],z1=far?mix(uF.y,uC.z,.11-.22*r.x):mix(uF.y,uW.y,.2+.8*r.x*r.x),z=mix(uF.x,z1,u*(.35+.65*u)),fan=mix(uW.x,1.12,pow(u,.8))*${((LANES-1)/2).toFixed(1)},
 x=uC.x+X*((far?z:mix(uF.x,z,.75))-uC.z)/uC.w+(aG.y+(r.y-.5)*.16)*fan*(far?1.:1.+u),y=uF.z*(1.-u*(.55+.45*u));
 float d=z-uC.z;if(d<.5)return;float q=uC.w/d,s=ss(0.,.1,u)*mix(.72,1.,u)*(1.-.5*ss(.93,1.,u));
 vec2 pad=vec2(1.3/q),sz=vec2(1.,1.77778)*s,l=vec2(aQ.x*(sz.x+2.*pad.x),(aQ.y-.5)*(sz.y+2.*pad.y));vP=l;vS=sz;float ro=(r2.x-.5)*(far?.5:1.6)*(1.-u),ya=(r2.y-.5)*(far?1.5:3.)*(1.-u)*cos(uT*1.6+aG.w*40.);
 vec2 p=vec2(l.x*cos(ro)-l.y*sin(ro),l.x*sin(ro)+l.y*cos(ro));gl_Position=put(vec3(x,y,z)+vec3(p.x*cos(ya),p.y+sz.y*.5,p.x*sin(ya)));
 vU=uvOf(int(r2.z*${A.n-.01}),vec2(l.x/sz.x,l.y/sz.y+.5));vE=vec4(.12*(1.-u),0.,0.,1.);}`;
/* a slab: the same rounded rectangle, stacked from back to front. uB: x, z, width, height. uD: depth, foot, how far it leans back, 1 for paper. uK: which number (-1 the card), its top margin, alpha, how clear. uE, on the card: the reading line, its strength, the drawings, "their usual views" */
const SLAB=HEAD+CAM+`layout(location=0)in vec2 aQ;layout(location=1)in float aG;uniform vec4 uB,uD;out vec2 vP;flat out float vF;
void main(){float j=aG/${LAY-1}.,zo=uD.x*(1.-j);vec2 pad=vec2(1.5*max(uB.y-uC.z,.5)/uC.w),l=vec2(aQ.x*(uB.z+2.*pad.x),(aQ.y-.5)*(uB.w+2.*pad.y));vP=l;vF=j;float y=l.y+uB.w*.5;gl_Position=put(vec3(uB.x+l.x,uD.y+y*cos(uD.z)-zo*sin(uD.z),uB.y+y*sin(uD.z)+zo*cos(uD.z)));}`;
const SLAB_F=HEAD+`in vec2 vP;flat in float vF;uniform vec4 uB,uD,uK,uE;uniform sampler2D uX,uX2;uniform vec3 uEdge,uTop;out vec4 o;
vec3 sky(float t){vec3 s[9]=vec3[9](vec3(5.,65.,110.),vec3(1.,74.,120.),vec3(2.,82.,131.),vec3(2.,88.,140.),vec3(2.,96.,150.),vec3(2.,103.,158.),vec3(2.,112.,168.),vec3(2.,120.,177.),vec3(2.,126.,186.));t=clamp(t,0.,1.)*7.999;int i=int(t);return mix(s[i],s[i+1],t-float(i))/255.;}
void main(){vec2 S=uB.zw,n=vec2(vP.x/S.x+.5,(S.y*.5-vP.y)/S.x),m=vec2(n.x,(n.y-uK.y)*2.),g1=dFdx(n)*.75,g2=dFdy(n)*.75;float R=min(S.x,S.y)*.075;vec2 q=abs(vP)-S*.5+R;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-R,w=max(fwidth(d),1e-5),px=fwidth(vP.y),a=1.-smoothstep(-w*.6,w*.6,d);if(a<.004)discard;
 vec3 c;if(vF<.999){vec2 g=q.x>0.&&q.y>0.?normalize(q)*sign(vP):q.x>q.y?vec2(sign(vP.x),0.):vec2(0.,sign(vP.y));c=mix(uEdge,uTop,clamp(g.y,0.,1.));}
 else if(uD.w>.5)c=vec3(1.);
 else{float v=.5-vP.y/S.y,t;c=sky(v);if(uK.x<0.){vec3 k=textureGrad(uX2,clamp(vec2(n.x,n.y*.5625),0.,1.),g1*vec2(1.,.5625),g2*vec2(1.,.5625)).rgb;float y=(uE.x-v)*S.y,near=uE.y*exp(-max(y,0.)/(S.y*.13))*step(0.,y);t=max(max(k.r,k.b*uE.w),k.g*uE.z*clamp(y/(S.y*.02),0.,1.));c=mix(c,vec3(1.),near*.2);c=mix(c,vec3(1.),uE.y*(1.-smoothstep(px*.7,px*1.7,abs(y))));}
  else t=textureGrad(uX,(vec2(mod(uK.x,4.),floor(uK.x/4.))+clamp(m,.01,.99))/4.,g1*vec2(.25,.5),g2*vec2(.25,.5)).r;c=mix(c,vec3(1.),t*uK.w);}
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;a*=uK.z;o=vec4(c*a,a);}`;
const SHADE=HEAD+CAM+`layout(location=0)in vec2 aQ;uniform vec4 uB;out vec2 vP;void main(){vP=vec2(aQ.x*2.,aQ.y*2.-1.);gl_Position=put(vec3(uB.x+vP.x*uB.z,.015,uB.y+vP.y*uB.w));}`,
 SHADE_F=HEAD+`in vec2 vP;uniform float uA;uniform vec4 uB;out vec4 o;void main(){vec2 q=abs(vP)*uB.zw-vec2(uB.z-1.9,.2);float a=uA*pow(clamp(1.-length(max(q,0.))/min(1.9,uB.w-.2),0.,1.),2.2);o=vec4(vec3(.016,.13,.24)*a,a);}`;

/* ---- the graphics card's side: made once, while the opening is still on the screen, in steps small enough that nothing there stutters ---- */
let gl=null,on=false,lost=false,dead=false,turn=0,fresh=true,P={},B={},V={},X={},NUM={},font=false,W=0,H=0,dp=1,ph=false,L={},off=0;
/* no graphics card to draw with, or a phone held sideways, where there's no room for the card and the page: the section turns into the version that doesn't move */
const flat=()=>{dead=true;on=false;gl=null;box.classList.add('flat');$$('[style]',box).forEach(e=>e.removeAttribute('style'));$$('.scan-l2 p',box).forEach(e=>e.hidden=false)};
const tex=(u,wrap)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(wrap));gl.generateMipmap(gl.TEXTURE_2D);return t};
if(SY.side.matches)flat();else SY.side.addEventListener('change',()=>{if(SY.side.matches&&!dead)flat()});
const boot=()=>{if(gl||dead)return;gl=cv.getContext('webgl2',{alpha:true,antialias:false,depth:true,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:/[?&]keep/.test(location.search)});if(!gl)return flat();
 /* the four programs are built side by side in the background, and asked for only once they're done */
 const me=++turn,bg=gl.getExtension('KHR_parallel_shader_compile'),made=Object.entries({crowd:[CROWD,COVER_F],falls:[FALLS,COVER_F],slab:[SLAB,SLAB_F],shade:[SHADE,SHADE_F]}).map(([n,src])=>{const p=gl.createProgram();src.forEach((s,i)=>{const x=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(p,x)});gl.linkProgram(p);return[n,p]});
 const step=()=>{if(me!==turn||lost||dead)return;if(made.length){const [n,p]=made[0];if(bg&&!gl.getProgramParameter(p,bg.COMPLETION_STATUS_KHR))return setTimeout(step,30);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){if(gl.isContextLost())return;console.warn('scan',n,gl.getProgramInfoLog(p));return flat()}
   const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}P[n]={p,u};made.shift();return setTimeout(step,0)}
  on=true;/* and drawn twice where nobody can see it, so the first real frame costs what the rest do */[.1,.42].forEach((p,i)=>setTimeout(()=>{if(on&&!SY.stages.scan.on)draw(p,0,0)},40+i*60))};setTimeout(step,0);
 const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new F32([-.5,0,.5,0,-.5,1,.5,1]),gl.STATIC_DRAW);
 const vao=(b,n)=>{const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);if(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,n,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(1,1)}return a},buf=a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);if(a)gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return b};
 const r=rng(5),fa=new F32(FALL*4);for(let i=0;i<FALL;i++)fa.set([i%5,(Math.floor(i/5)%LANES)/(LANES-1)*2-1,r(),r()],i*4);
 B={crowd:buf(),falls:buf(fa),slab:buf(new F32([...Array(LAY).keys()]))};V={crowd:vao(B.crowd,3),falls:vao(B.falls,4),slab:vao(B.slab,1),shade:vao()};
 X={covers:tex(0,[203,210,220,255]),nums:tex(1,[0,0,0,255]),card:tex(2,[0,0,0,255])};const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an){gl.activeTexture(gl.TEXTURE0);gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4)}
 /* a small sheet of the same covers comes with the page, so the crowd is never grey, and the sharp one follows once somebody scrolls */let sharp=false;const covers=(u,last)=>fetch(u).then(r=>r.blob()).then(b=>createImageBitmap(b)).then(b=>{if(!gl||sharp)return;sharp=last;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,X.covers);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,3);gl.generateMipmap(gl.TEXTURE_2D);b.close()}).catch(()=>{});covers('media/scan-covers-0.webp',false);SY.moved.then(()=>covers(innerWidth<=760?'media/scan-covers-s.webp':'media/scan-covers.webp',true));
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);fresh=true;W=0;
 document.fonts.load('400 200px "Inter Tight"','25× their usual views').then(()=>{font=true;if(me===turn&&W)paint()},()=>{})};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;on=false});cv.addEventListener('webglcontextrestored',()=>{lost=false;gl=null;boot()});
/* the numbers, drawn once: a sheet of them for the slabs, and the card's own face at its real size */
const paint=()=>{if(!gl||!font)return;const up=(u,t,c)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D)},
 sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{alpha:false});g.fillStyle='#000';g.fillRect(0,0,w,h);g.textAlign='center';g.globalCompositeOperation='lighter';return[c,g]},
 word=(g,s,x,y,size,wide,snug=.058)=>{g.save();g.translate(x,y);g.font=`400 ${size}px "Inter Tight"`;g.letterSpacing=(-size*snug).toFixed(1)+'px';const w=g.measureText(s).width+size*snug,z=Math.min(1,wide/w);g.scale(z,z);g.fillText(s,-size*snug/2,0);g.restore()};
 if(NUM.gl!==gl||NUM.ph!==ph){const z=ph?.5:1,[c,g]=sheet(2048*z,1024*z);g.scale(z,z);g.fillStyle='#f00';NUM={gl,ph};[...new Set([...TW,...TWP].map(t=>t[0]))].forEach((n,i)=>{NUM[n]=i;word(g,n+'×',(i%4)*512+256,Math.floor(i/4)*256+212,236,392)});up(1,X.nums,c)}
 const w=Math.round(L.cw*dp),h=Math.round(L.ch*dp),[c,g]=sheet(w,h),k=w/512,rt=Math.min(.87,1-33/L.cw);/* nothing on the card runs into the dots its three lines start from */g.fillStyle='#f00';word(g,'25×',256*k,(.06*512+212)*k,236*k,Math.min(392,(2*rt-1)*512+18)*k);
 g.fillStyle='#00f';word(g,'their usual views',256*k,L.usual*h,(ph?48:46)*k,400*k,.03);
 /* what the video is made of, drawn on it: a ranked list of seven, and a box to comment in */
 g.fillStyle=g.strokeStyle='#0f0';const bar=(x,y,W,H,r)=>{g.beginPath();g.roundRect(x,y,W,H,r);g.fill()},x0=.13*w,x1=rt*w,ly=L.y[1]*h,st=.0415*h,bh=.0125*h;for(let i=0;i<7;i++){const y=ly+(i-3)*st;bar(x0,y-bh/2,bh,bh,bh/2);bar(x0+.075*w,y-bh/2,(x1-x0-.075*w)*(1-i*.115),bh,bh/2)}
 const ey=L.y[2]*h,eh=.058*h;g.lineWidth=Math.max(1.5*dp,.005*w);g.beginPath();g.roundRect(x0,ey-eh/2,x1-x0,eh,eh/2);g.stroke();bar(x0+.055*w,ey-bh/2,.2*w,bh,bh/2);g.beginPath();g.arc(x1-eh/2,ey,eh*.27,0,7);g.fill();up(2,X.card,c)};

/* which cover stands where: by chance, but never one that's already within thirteen covers' width of the place. Only the middle needs it, that's where they're big enough to read */
let seats=null;const MID=30,who=(l,k)=>{const w=2*MID+1;if(!seats){const R=rng(9),near=new Int32Array(A.n).fill(-1);seats=new Uint8Array(w*ROWS);for(let r=0;r<ROWS;r++)for(let i=0;i<w;i++){const me=r*w+i;for(let dr=-6;dr<=6;dr++){const q=(r+dr+ROWS)%ROWS;if(q>r)continue;for(let d=-11;d<=11;d++){const c=i+d;if(c<0||c>=w||(q===r&&d>=0)||d*d*1.25+dr*dr*3.7>169)continue;near[seats[q*w+c]]=me}}let v,n=0;do v=Math.floor(R()*A.n);while(near[v]===me&&++n<400);seats[me]=v}}
 return Math.abs(l)<=MID?seats[k*w+l+MID]:Math.abs(l*7919+k*104729)%A.n};

/* ---- every size, worked out once for each window ---- */
const words=[];parts.forEach((part,i)=>{const w=document.createTreeWalker(part,NodeFilter.SHOW_TEXT),list=[];while(w.nextNode())list.push(w.currentNode);list.forEach(n=>{const f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(s=>{if(!s.trim()){if(s)f.append(' ');return}const e=document.createElement('span');e.textContent=s;f.append(e);words.push({e,i,a:-1})});n.replaceWith(f)})});
const caret=document.createElement('i');caret.className='scan-caret';caret.setAttribute('aria-hidden','true');page.append(caret);
const lay=()=>{W=st.clientWidth;H=st.clientHeight;if(!W||!H)return;ph=tall.matches;dp=Math.min(devicePixelRatio||1,phone()?2:1.75);cv.width=Math.round(W*dp);cv.height=Math.round(H*dp);const snap=v=>Math.round(v*dp)/dp;
 const F=Math.min((ph?2.4:1.4)*W/2,H*1.35),foot=e=>e.offsetTop+e.offsetHeight,bar=phone()?82:94,lg=foot(heads[0])+(W<=760?40:52),yf=lg+(ph?96:lerp(100,146,clamp((H-680)/200))),k0=ph?Math.max(1,Math.sqrt(W*H)/552):Math.sqrt(W*H)/1140,qn=k0*(ph?22.5:42),qf=k0*(ph?4.4:7.6),zf=F/qf,
 /* two places for the first picture: close in, then up and back. The far edge stays where it is on the screen, so what changes is how many there are */
 from=(n,f)=>{const h=(H*1.02-yf)/(n-f);return{h,hy:yf-h*f,z:zf-F/f,qn:n,qf:f}};L={F,lg,zf,zn:F/qn-13,dz:1.92,dx:1.12,near:from(qn*1.5,qf*1.5),wide:from(qn,qf)};
 const n=Math.ceil(W/(F/(L.zn+ROWS*L.dz))/L.dx*1.05)+4,a=new F32(n*ROWS*3);let j=0;for(let k=ROWS-1;k>=0;k--)for(let i=0;i<n;i++){const l=i-Math.floor(n/2);a.set([l,k,who(l,k)],3*j++)}L.n=n;gl.bindBuffer(gl.ARRAY_BUFFER,B.crowd);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
 L.sp=ph?W*.17:Math.min(W*.155,F*.23);logos.forEach((e,i)=>{e._x=W/2+(i-2)*L.sp;e._y=lg});
 /* the falls leave the logos small and land as wide as the gap between two of them */
 L.fall=[k0*(ph?6:8.6),L.sp/(LANES*L.dx)*(ph?1.5:1.04),ph?17*k0:36,ph?.5:.3];L.bowl=ph?34*k0:Math.min(96,H*.11);
 /* the second picture: its camera, and the outliers stood where it wants them */
 const c2={h:8,hy:H*(ph?.42:.385),z:14},tw=(ph?TWP:TW).map(([m,x,d])=>({m,x:(x*W-W/2)*d/F,z:c2.z+d}));L.tw=tw;const T0=tw[0];
 /* the card, and the page beside it: 9 by 16, between the heading and the bar */
 const edge=Math.max(16,W*.035);notes.forEach(o=>{o.txt.style.maxWidth=ph?W-2*edge-W*.49-14+'px':''});const wide=ph?0:Math.max(...notes.map(o=>o.txt.offsetWidth)),gap=ph?14:38,max=Math.min(W-(ph?32:112),1160*Math.max(1,H/860)),top=foot(heads[2])+(ph?22:30),bot=H-bar-(ph?14:20),cw=snap(ph?Math.min(W*.49,(bot-top-50)*9/16):Math.min((bot-top)*9/16,(max-wide-2*gap)/2)),ch=snap(cw*16/9),cy=snap(ph?Math.max(top+40,top+(bot-top-ch)*.45):bot-ch-Math.max(0,(bot-top-ch)*.35)),len=ph?W-2*edge-cw:Math.max(wide+gap+26,max*.36),
 x3=snap(ph?edge:W/2-(cw+len)/2)+cw/2,x4=ph?0:snap(W/2-max/2)+cw/2,pw=snap(ph?Math.min((bot-top)*9/16,W-120):cw),pH=pw*16/9,px=ph?W-edge-pw/2:snap(W/2+max/2-cw)+cw/2,py=ph?bot-pH:cy,b=cy+ch;
 page.style.width=pw+'px';page.style.height=pH+'px';page.style.setProperty('--k',pw/304+'px');
 /* on a small page the list is as long as it can be without being cut */
 const li=[...parts[1].children].filter(e=>e.tagName==='P');li.forEach(e=>e.hidden=false);const end=page.clientHeight-parseFloat(getComputedStyle(page).paddingBottom);for(let i=li.length-2;i>0&&foot(parts[2])>end+3;i--)li[i].hidden=true;/* the last one is the top of the ranking, so it stays */
 L.y=parts.map(e=>(e.offsetTop+e.offsetHeight/2)/pH);words.forEach(o=>{o.x=o.e.offsetLeft+o.e.offsetWidth;o.y=o.e.offsetTop;o.h=o.e.offsetHeight;o.on=o.h>0;let q=o.e.offsetParent;while(q&&q!==page){o.x+=q.offsetLeft;o.y+=q.offsetTop;q=q.offsetParent}});L.words=[0,1,2].map(i=>words.filter(o=>o.i===i&&o.on));
 notes.forEach(o=>{o.drop=o.p.offsetHeight-o.tag.offsetHeight});Object.assign(L,{cw,ch,cy,pw,pH,px,py,x3,x4,gap,len,usual:ph?.335:.325});
 /* the camera is described by where the 25 times one is on the screen: its middle, its foot, the size of one unit there, and the horizon. Between two places those four move, so nothing swings on the way */
 const at=c=>{const q=F/(T0.z-c.z);return{X:W/2+T0.x*q,Y:c.hy+c.h*q,q,hy:c.hy}},low=b-(ph?H*.13:H*.2),
  /* on a phone it comes closer as it moves across, until the card is as tall as the page, so every line runs level from one to the other */
  b4=ph?py+pH:b,low4=ph?b4-H*.13:low,q3=(ph?pw:cw)/3,X4=ph?edge+2-pw/2:x4;L.k=[at(L.wide),at(c2),{X:x3,Y:b,q:cw/3,hy:low},{X:X4,Y:b4,q:q3,hy:low4}];
 /* the page stands on the same floor as the card: nearer, if its foot is lower on the screen */
 const hh=(b4-low4)/q3,qp=(py+pH-low4)/hh,z4=T0.z-F/q3,x0=T0.x-(X4-W/2)/q3;L.page={x:x0+(px-W/2)/qp,z:z4+F/qp,w:pw/qp,h:pH/qp};paint()};

/* ---- one frame ---- */
const camAt=(p,t)=>{if(p<T.dive[0]){const u=clamp((p+.14)/(T.dive[0]+.14)),v=u*u*(3-2*u),a=L.near,b=L.wide,h=lerp(a.h,b.h,v);return{x:0,h,z:lerp(a.z,b.z,v),F:L.F,ox:W/2,hy:lerp(a.hy,b.hy,v),q:1,X:W/2,Y:0,v}}const k=L.k,a=seg(p,...T.dive),b=seg(p,...T.fly),c=seg(p,...T.pan);let i=0,u=a;if(b>0){i=1;u=b}if(c>0){i=2;u=c}const m=k[i],n=k[i+1],q=Math.exp(lerp(Math.log(m.q),Math.log(n.q),u)),X=lerp(m.X,n.X,u),Y=lerp(m.Y,n.Y,u),hy=lerp(m.hy,n.hy,u),o=L.tw[0],
 /* it leans slowly from side to side round the 25 times one, so that stays put while everything in front of it and behind it slides */
 sway=(ph?.5:1)*Math.sin(t*.34)*seg(p,.24,.36)*(1-.6*b);return{x:o.x-(X-W/2)/q+sway,h:(Y-hy)/q,z:o.z-L.F/q,F:L.F,ox:W/2+sway*q,hy,q,X,Y,v:1}};
let shown=[-1,-1,-1];
const draw=(p,t,dt)=>{if(!gl&&!lost)boot();if(dead)return;if(fresh){fresh=false;if(!W||st.clientWidth!==W||st.clientHeight!==H)lay()}if(!W)return;
 const flow=1.05*(1-seg(p,.19,.27,'lin'));off=dt>0?off+flow*dt/L.dz:t*1.05/L.dz;const C=camAt(p,t),sw=seg(p,...T.sweep,'lin'),fl=seg(p,...T.fly),dive=seg(p,...T.dive),pg=seg(p,...T.page);
 /* where each outlier is: the sweep sets it off, and on the way in to the big one the rest go down again */
 const xs=lerp(-W*.25,W*1.4,sw),list=L.tw.map((o,i)=>{const q=C.F/(o.z-C.z),X=C.ox+(o.x-C.x)*q,Y=C.hy+C.h*q,s0=L.k[1],g=sw>=1?1:clamp((xs-(C.ox+(o.x-C.x)*q)-.28*(Y-H*.6)-W*.08)/(W*.42)),d=i?1-seg(p,T.fly[0]+.01*(i%4),T.fly[0]+.06+.01*(i%4),'in'):1,u=g<=0||d<=0?0:E.back(g)*d,h0=o.m*.5;return{...o,i,q,X,Y,g,u,w:3*E.out(clamp(g*2.2))*(i?lerp(.5,1,clamp(u*2)):1),h:!i&&fl>0?lerp(h0*L.k[1].q,L.ch*(p>T.pan[0]?C.q*3/L.cw:1),fl)/C.q:h0*u}}),
  a=list[0],R=a.u>.002&&{x:a.X-a.w*a.q/2,y:a.Y-a.h*a.q,w:a.w*a.q,h:a.h*a.q,side:Math.max(0,C.ox+(a.x+a.w/2-C.x)*C.F/(a.z+.26-C.z)-(a.X+a.w*a.q/2))};
 if(on){gl.viewport(0,0,cv.width,cv.height);gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const use=n=>{const {p,u}=P[n];gl.useProgram(p);gl.uniform4f(u.uC,C.x,C.h,C.z,C.F);gl.uniform4f(u.uV,W,H,C.ox,C.hy);gl.bindVertexArray(V[n]);if(u.uSand){gl.uniform1i(u.uX,0);gl.uniform3f(u.uSand,.937,.922,.906);gl.uniform3f(u.uPale,.968,.962,.953);gl.uniform1f(u.uT,t)}return u};
 {const u=use('crowd');gl.uniform4f(u.uN,L.dx,L.dz,L.zn,ROWS);gl.uniform1f(u.uO,off);gl.uniform4f(u.uS,t/3.6+.35,W*.35,.28,1-seg(p,.17,.21,'lin'));gl.uniform4f(u.uL,sw>=1?1e7:xs,W*.22,lerp(.45,.12,fl),lerp(.84,.92,fl));gl.uniform4f(u.uB,1-dive,L.bowl,lerp(L.near.qf,L.wide.qf,C.v),lerp(L.near.qn,L.wide.qn,C.v));
  const dn=L.F/C.q;gl.uniform4f(u.uR,lerp(lerp(L.zf*.7,72,dive),C.z+dn*.9,fl),lerp(lerp(L.zf*1.04,150,dive),C.z+dn*3.4,fl),p>T.flood[1]?-99:lerp(L.zf*1.05,0,seg(p,...T.flood,'lin')),14);
  const Q=new F32(56);list.forEach((o,i)=>Q.set([o.x,o.z,i&&p>T.fly[0]?0:o.g,.05*o.m],i*4));gl.uniform4fv(u.uQ,Q);
  /* rows are stored far to near; the ones that have gone round are the farthest, so they're drawn first */
  const wrap=((off%ROWS)+ROWS)%ROWS,w=Math.ceil(wrap),row=L.n*12;gl.bindBuffer(gl.ARRAY_BUFFER,B.crowd);[[ROWS-w,w],[0,ROWS-w]].forEach(([a,c])=>{if(c>0){gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,a*row);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,c*L.n)}})}
 /* it slides in from the right as it gets up, so it never leans over the words beside it */const slip=(1-pg)*L.page.w*.36;const dry=seg(p,.185,.24,'lin');if(dry<1){const u=use('falls');gl.uniform1fv(u.uP,logos.map(e=>e._x-W/2));gl.uniform4f(u.uF,C.z+C.F/L.fall[0],C.z+C.F/L.fall[1],C.h-(L.lg-C.hy)/L.fall[0],dry);gl.uniform2f(u.uW,L.fall[3],C.z+C.F/L.fall[2]);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,FALL)}
 const up=list.filter(o=>o.u>.002&&o.z-C.z>1).sort((a,b)=>b.z-a.z);
 if(up.length){const u=use('shade');gl.depthMask(false);const shade=(x,z,w,d,a)=>{gl.uniform4f(u.uB,x,z,w,d);gl.uniform1f(u.uA,a);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};up.forEach(o=>shade(o.x,o.z+.1,3.4,1.9,.32*clamp(o.u*3)));if(pg>0)shade(L.page.x+slip,L.page.z+.1,L.page.w/2+1.9,1.9,.2*pg);gl.depthMask(true);
  const v=use('slab');gl.uniform1i(v.uX,1);gl.uniform1i(v.uX2,2);gl.uniform3f(v.uEdge,.012,.19,.33);gl.uniform3f(v.uTop,.24,.66,.855);const read=seg(p,...T.read,'lin'),lit=seg(p,T.read[0],T.read[0]+.007,'lin')*(1-seg(p,T.read[1]-.012,T.read[1],'lin'));
  up.forEach(o=>{gl.uniform4f(v.uB,o.x,o.z,o.w,o.h);gl.uniform4f(v.uD,lerp(.55,.26,o.i?0:fl),0,0,0);gl.uniform4f(v.uK,o.i?NUM[o.m]||0:-1,.06,1,seg(o.h,1.8,2.6,'lin'));gl.uniform4f(v.uE,read*1.02,o.i?0:lit,seg(p,.54,.56,'lin')*.88,seg(p,.525,.56,'lin'));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,LAY)});
  /* a blank tile gets up off the floor and becomes the page */
  if(pg>0){const s=lerp(1/L.page.w,1,E.out(clamp(pg*1.3)));gl.uniform3f(v.uEdge,.80,.82,.855);gl.uniform3f(v.uTop,1,1,1);gl.uniform4f(v.uB,L.page.x+slip,L.page.z,L.page.w*s,L.page.h*s);gl.uniform4f(v.uD,.2,0,(1-pg)*1.5707,1);gl.uniform4f(v.uK,0,0,1,0);gl.uniform4f(v.uE,0,0,0,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,LAY)}}}
 /* ---- the words over it ---- */
 const hd=(i,a,b)=>{const e=heads[i],v=a*(1-b);e.style.opacity=v.toFixed(3);e.style.transform=`translateY(${((1-a)*26-b*22).toFixed(1)}px)`;e.style.visibility=v>.004?'visible':'hidden'};
 hd(0,1,seg(p,.205,.232,'in'));hd(1,seg(p,.238,.275,'out'),seg(p,.44,.468,'in'));hd(2,seg(p,.482,.52,'out'),seg(p,.705,.73,'in'));hd(3,seg(p,.745,.785,'out'),0);
 const lo=seg(p,.195,.24,'in');logos.forEach((e,i)=>{const a=1-clamp(lo*1.6-i*.1);e.style.opacity=a.toFixed(3);e.style.transform=`translate(${e._x.toFixed(1)}px,${(e._y-(1-a)*30).toFixed(1)}px) scale(${lerp(.8,1,a).toFixed(3)})`});
 const read=seg(p,...T.read,'lin')*1.13,pl=C.ox+(L.page.x-C.x)*C.F/(L.page.z-C.z)-L.pw/2,pan=seg(p,...T.pan,'lin');
 notes.forEach((o,i)=>{if(!R){o.e.style.opacity=0;return}const a=clamp((read-L.y[i])/.11),v=E.out(a),x0=R.x+R.w+R.side,y0=R.y+L.y[i]*R.h,run=E.move(clamp((pan-.1*i)/.8)),
  /* a line stops at the page's edge, on a dot, and only once the page is standing. Nothing of it is ever on the page */
  x1=lerp(lerp(x0+L.len,Math.min(x0+L.len,pl-(ph?9:24)),clamp(pan*4)),pl,seg(p,JOIN[i],JOIN[i]+.022)),n=x1-x0,hit=seg(p,JOIN[i]+.015,JOIN[i]+.032,'back');o.end.style.transform=`translateX(${n.toFixed(1)}px) scale(${hit.toFixed(3)})`;o.e.style.opacity=a>0?1:0;if(a<=0)return;
  o.e.style.transform=`translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px)`;o.wire.style.transform=`scaleX(${(n*v).toFixed(1)})`;const sd=Math.round(R.side);if(o.sd!==sd)o.e.style.setProperty('--s',(o.sd=sd)+'px');o.p.style.opacity=clamp(a*2-.6).toFixed(3);o.p.style.transform=`translate(${L.gap}px,${((1-v)*14).toFixed(1)}px)`;
  if(ph){const r=E.move(clamp((run-.25)/.75));o.txt.style.opacity=(1-clamp(pan*3.4)).toFixed(3);o.tag.style.transform=`translate(${(-6*r).toFixed(1)}px,${(r*o.drop).toFixed(1)}px)`}
  /* something keeps running along each line, from the video to the script */
  const f=(t/2.8+i*.31)%1;o.dot.style.opacity=(v>=1?clamp(Math.min(f,1-f)*9):0).toFixed(3);o.dot.style.transform=`translateX(${(n*E.move(f)).toFixed(1)}px)`});
 const wr=WRITE.map(w=>seg(p,...w,'lin'));page.style.visibility=wr[0]>0?'visible':'hidden';page.style.transform=`translate(${pl.toFixed(1)}px,${L.py.toFixed(1)}px)`;let last=null;
 wr.forEach((u,i)=>{const l=L.words[i],n=u*(l.length+2);if(u>0){const w=l[Math.min(l.length-1,Math.floor(n)-1)];if(w)last=w}if(shown[i]===n)return;shown[i]=n;l.forEach((o,j)=>{const a=clamp((n-j)/2);if(o.a!==a){o.a=a;o.e.style.opacity=a.toFixed(2)}})});
 caret.classList.toggle('done',wr[2]>=1);if(last)caret.style.cssText=`transform:translate(${(last.x+2).toFixed(1)}px,${(last.y+last.h*.12).toFixed(1)}px);height:${(last.h*.78).toFixed(1)}px;opacity:1`;else caret.style.opacity=0};
stage(box,draw,{rest:1,smooth:12});
/* get ready while the opening is still playing, so nothing hitches when this arrives */
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();(self.requestIdleCallback||setTimeout)(boot,{timeout:1500})},{rootMargin:'220%'}).observe(box);
addEventListener('resize',()=>{fresh=true});document.fonts.ready.then(()=>{fresh=true;W=0});
})();
