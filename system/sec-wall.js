/* wall: all 199 motion graphics, each one playing, on a curved wall. One canvas, one draw call.
   Two films hold them. media/wall-all has the small ones, side by side. media/wall-big has the seven it opens on and, on a laptop, the 22 round them, which are seen larger on the way out.
   Seven tiles are 2 by 2 and the other 192 are 1 by 1, so they fill a 20 by 11 wall exactly (11 by 20 on a phone).
   Everything is a function of q (how far through the scroll) and w (how many colours have crossed). */
(()=>{const {$,clamp,lerp,still,phone,mq}=SY,sec=$('#wall');if(!sec)return;
const run=$('.wall-run',sec),st=$('.wall-stage',sec),cv=$('.wall-c',sec),hd=$('.wall-h',sec),KEEP=/[?&]keep/.test(location.search);
/* sizes are in tiles: a small tile and its gap is 1 wide. half is how far round the wall reaches in degrees, back is how far behind its middle you stand, near is how big a tile is at the start, in windows, from is where it starts looking.
   all, big and ring are the films: [their size, one cell's size] in pixels */
const GAP=.07,ROW=(1-GAP)*.75+GAP,RAD=.082,LAY={
 lap:{c:20,r:11,open:[[7,0],[9,0],[11,0],[6,2],[8,2],[10,2],[12,2]],half:55,back:.7,near:.1765,from:0,films:['media/wall-all','media/wall-big'],all:[2720,1200,160,120],big:[3584,1536,896,672],ring:[3584,1536,256,192],mid:(x,y)=>y<2&&(x==5||x==6||x==13||x==14)||(y==2||y==3)&&(x==5||x==14)||y==4&&x>4&&x<15},
 ph:{c:11,r:20,open:[[2,0],[4,0],[6,0],[2,2],[4,2],[6,2],[4,4]],half:33,back:.8,near:.395,from:-.5,films:['media/wall-all-s','media/wall-big-s'],all:[2048,1152,128,96],big:[2048,768,512,384],mid:()=>false}};
/* the kit's nine blues, dark to light, then the same nine steps in four other brands' colours */
const RAMP=[['#043761','#024F80','#026AA1','#0282C0','#1199D7','#3EA9DA','#6DB9DC','#9DCBDD','#CBDBDF'],
 ['#2A169B','#3B25C6','#533AFD','#6B4EFF','#8568FF','#A088FF','#BBA8FF','#D3C7FF','#E6E0F6'],
 ['#2E8200','#399500','#40A500','#58B90C','#7ACB2C','#98DB3B','#B4E57A','#CDEFAD','#E0EDD3'],
 ['#D63A00','#EA4400','#FF4F00','#FF6A00','#FF8416','#FF9C4C','#FFB47C','#FFCDA6','#F5E1D2'],
 ['#CB2DAE','#DA40BF','#EC5ACF','#F776DC','#FF90E8','#FFA6ED','#FFBBF1','#FFD2F6','#F6E3F1']];
/* each tile has its own moment (aK.z). As w passes it, the tile turns over and comes back in the next colour, so the change crosses the wall as a wave. uB is how long one turn takes */
const VS=`#version 300 es
precision highp float;layout(location=0)in vec2 aL;layout(location=1)in vec4 aP;layout(location=2)in vec4 aU;layout(location=3)in vec3 aK;
uniform mat4 uM;uniform float uR,uA,uW,uB,uT;out vec2 vL;flat out vec2 vS;out vec2 vU;flat out vec2 vC;out float vD;
void main(){float ph=uW-aK.z,n=max(0.,floor(ph+.5)),f=clamp((ph-n)/uB,-1.,1.),g=1.-abs(f);g=g*g*(3.-2.*g);float a=(f<0.?1.:-1.)*g*1.5708;
 vec2 q=aL*aP.zw;float z=q.x*sin(a)+g*uT,s=(aP.x+q.x*cos(a))/uR+uA,r=uR-z;vL=q;vS=aP.zw;vU=aU.xy+vec2(aL.x+.5,.5-aL.y)*aU.zw;vC=vec2(mod(max(0.,floor(ph)+1.),5.),aK.x);vD=cos(a);
 gl_Position=uM*vec4(r*sin(s),aP.y+q.y,-r*cos(s),1.);}`;
/* a pixel is recoloured by how blue it is: its lightness picks the step on the brand's ramp, so white, grey, black, skin and anything that isn't the kit's blue stay exactly as they are */
const FS=`#version 300 es
precision highp float;in vec2 vL;flat in vec2 vS;in vec2 vU;flat in vec2 vC;in float vD;uniform sampler2D uS,uG,uP;out vec4 o;
void main(){vec2 q=abs(vL)-vS*.5+${RAD};float d=length(max(q,0.))+min(max(q.x,q.y),0.)-${RAD},e=max(fwidth(d),1e-5),al=1.-smoothstep(-e,e*.35,d);if(al<=0.)discard;
 vec3 a=texture(uS,vU).rgb,b=texture(uG,vU).rgb,c=vC.y>.5?b:a;
 if(vC.x>.5){float y=dot(c,vec3(.2126,.7152,.0722)),h=c.b-c.r,t=(c.g-c.r)/max(h,.001),u=clamp(y,.004,.996);vec4 k=texture(uP,vec2(u,(vC.x+.5)/5.));
  float m=smoothstep(.02,.07,h)*smoothstep(.3,.48,t)*(1.-smoothstep(.9,1.08,t))*mix(smoothstep(.07,.17,h),1.,smoothstep(.05,.13,y)),r=h/max(k.a,.03),l=smoothstep(.68,.84,y);
  float w=mix(min(1.,r*mix(1.7,1.15,smoothstep(.2,.5,y))),min(r,2.4)*mix(.3,1.,smoothstep(.045,.12,h)),l);c=mix(c,clamp(vec3(y)+(k.rgb-y)*w,0.,1.),m);}
 c*=mix(.7,1.,vD);o=vec4(c*al,al);}`;
let L=null,gl=null,vb=null,tex=[],count=0,W=0,H=0,top=0,u0=0,u1=0,R=1,C=0,lens=1,mx=0,my=0,lx=0,ly=0,w=0,pv=0,held=false,turn=0;const U={},films={};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/* the ramps as one small picture: across is lightness, down is the brand, and alpha is how blue the kit's own blue is at that lightness */
const ramps=()=>{const N=256,o=new Uint8Array(N*5*4),Y=c=>(c[0]*.2126+c[1]*.7152+c[2]*.0722)/255,base=RAMP[0].map(hex),ys=[0,...base.map(Y),1],bl=[[2,8,14],...base,[255,255,255]];
 RAMP.forEach((r,j)=>{const cs=r.map(hex),k=[cs[0].map(v=>v*.55),...cs,[255,255,255]];for(let i=0;i<N;i++){const y=i/(N-1);let n=0;while(n<ys.length-2&&y>ys[n+1])n++;const u=clamp((y-ys[n])/(ys[n+1]-ys[n])),a=(j*N+i)*4;for(let c=0;c<3;c++)o[a+c]=lerp(k[n][c],k[n+1][c],u);o[a+3]=clamp(lerp(bl[n][2]-bl[n][0],bl[n+1][2]-bl[n+1][0],u),0,255)}});return[N,5,o]};
const start=()=>{gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:KEEP});if(!gl)return false;
 const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error('wall',gl.getShaderInfoLog(x));return x},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return false;gl.useProgram(pr);['uM','uR','uA','uW','uB','uT','uS','uG','uP'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
 /* each screen is a strip of eight, so it bends with the wall */
 const N=8,v=[];for(let i=0;i<=N;i++)v.push(i/N-.5,-.5,i/N-.5,.5);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);vb=gl.createBuffer();
 const an=gl.getExtension('EXT_texture_filter_anisotropic'),set=(...a)=>a.forEach(([k,x])=>gl.texParameteri(gl.TEXTURE_2D,k,x)),edge=[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]];
 tex=[2,3].map((lv,i)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);set(...edge,[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAX_LEVEL,lv]);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([2,106,161,255]));gl.generateMipmap(gl.TEXTURE_2D);return t});
 const p=gl.createTexture(),[pw,ph,px]=ramps();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,p);set(...edge,[gl.TEXTURE_MIN_FILTER,gl.LINEAR]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,pw,ph,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
 gl.uniform1i(U.uS,0);gl.uniform1i(U.uG,1);gl.uniform1i(U.uP,2);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);return true};
/* hang them in reading order, the order the films hold them in */
const hang=()=>{const n=phone()?'ph':'lap';if(L===LAY[n])return;L=LAY[n];const taken=new Set(),o=[],rnd=SY.rng(11),wide=L.c,tall=L.r;
 const put=(x,y,s,at,[fw,fh,pw,ph],px,py)=>{const w=s-GAP,h=s*ROW-GAP,ar=w/h/(pw/ph),in_=at&&s>1?6:3,cw=(pw-2*in_)*Math.min(1,ar),ch=(ph-2*in_)*Math.min(1,1/ar),cx=x+s/2-wide/2,cy=-(y+s/2)*ROW,ax=cx/wide+.5,ay=-cy/(tall*ROW);
  o.push(cx,cy,w,h,(px+(pw-cw)/2)/fw,(py+(ph-ch)/2)/fh,cw/fw,ch/fh,at,0,still?1-5*(.86*ax+.14*ay):.14+.5*ax+.1*ay+.02*rnd())};
 L.open.forEach(([x,y],i)=>{const[, ,w,h]=L.big;put(x,y,2,1,L.big,i%4*w,(i>>2)*h);for(const a of[0,1])for(const b of[0,1])taken.add(x+a+'_'+(y+b))});
 let i=0,j=0;for(let y=0;y<tall;y++)for(let x=0;x<wide;x++){if(taken.has(x+'_'+y))continue;if(L.mid(x,y)){const[, ,w,h]=L.ring,[, ,bw,bh]=L.big,k=j++;k<9?put(x,y,1,1,L.ring,3*bw+k%3*w,bh+(k/3|0)*h):put(x,y,1,1,L.ring,(k-9)*w,2*bh)}else{const[fw,,w,h]=L.all,c=fw/w,k=i++;put(x,y,1,0,L.all,k%c*w,(k/c|0)*h)}}
 count=o.length/11;gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(o),gl.STATIC_DRAW);[[1,4,0],[2,4,16],[3,3,32]].forEach(([l,s,f])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,44,f);gl.vertexAttribDivisor(l,1)});
 dress(L,n)};
const load=(i,s)=>{if(!gl)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s);gl.generateMipmap(gl.TEXTURE_2D)};
/* without motion nothing else would draw it, so draw it now */
const paint=()=>{if(still)draw(1,0,0)};
/* pictures arrive in three steps, so a slow connection never shows blank screens: a tiny soft copy of them all (about 40 KB), a sharp still of each one at its best moment, then the films. Where films don't start, the stills stay. They're unpacked off the main thread, so they never stop the scroll */
const stand=(lay,n,i,url)=>new Promise(done=>{const up=s=>{if(L===lay&&!(films[n]&&films[n][i].ready)){load(i,s);paint()}done()},plain=()=>{const m=new Image();m.onload=()=>up(m);m.onerror=done;m.src=url};
 fetch(url).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b)).then(b=>{up(b);b.close()}).catch(plain)});
const dress=async(lay,n)=>{const has=films[n];if(has&&has.every(f=>f.ready))return has.forEach(f=>f.fresh=true);for(const e of['-0.webp','.webp'])await Promise.all(lay.films.map((s,i)=>stand(lay,n,i,s+e)));if(!still&&!films[n])films[n]=lay.films.map(s=>SY.film(s+'.mp4',sec,{near:1500}))};
/* one film a frame at most, so two big pictures never land on the same one */
const feed=()=>{const fs=films[phone()?'ph':'lap'];if(!fs)return;for(let j=0;j<2;j++){const i=turn=1-turn,f=fs[i],s=f.fresh&&f.src;if(s){f.fresh=false;load(i,s);return}}};
const size=()=>{if(!gl)return;const q=SY.fit(cv,st);W=q.W;H=q.H;hang();const m=phone(),a=L.half*Math.PI/180,bar=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar'))||(m?82:94);R=L.c/2/a;C=L.back*R;top=hd.offsetTop+hd.offsetHeight+(m?28:30);
 /* its ends are nearer than its middle, so they reach lower. On a phone the chat bar is as wide as the screen, so the ends have to clear it too */
 const near=(C+R)/(C+R*Math.cos(a)),across=2*R*Math.sin(a)*near,foot=H-(still?0:bar)-(m?10:24);u1=Math.min((W-(m?20:56))/across,((m?H/2+(foot-H/2)/near:foot)-top)/(L.r*ROW));u0=Math.max(u1,Math.min(L.near*W,m?1e4:.36*H));lens=u1*(C+R);paint()};
const view=(ex,ey,ez,tx,ty,tz)=>{let zx=ex-tx,zy=ey-ty,zz=ez-tz,l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;let xx=zz,xz=-zx;l=Math.hypot(xx,xz);xx/=l;xz/=l;const yx=zy*xz,yy=zz*xx-zx*xz,yz=-zy*xx;return new Float32Array([xx,yx,zx,0, 0,yy,zy,0, xz,yz,zz,0, -(xx*ex+xz*ez),-(yx*ex+yy*ey+yz*ez),-(zx*ex+zy*ey+zz*ez),1])};
const draw=(p,t,dt)=>{if(!gl||!W)return;feed();
 const n=sec.offsetHeight-innerHeight,q=still?1:(p*n-run.offsetTop)/Math.max(1,run.offsetHeight-H),pull=clamp((q-.015)/.5),e=still?1:pull*pull*(3-2*pull),v=clamp((q-.53)/.45);
 /* the weather only ever blows one way: time moves it on once the whole wall is there, scrolling (up or down) pushes it faster, and it never goes faster than a colour a second. Back at the start it settles on the nearest blue */
 if(!held&&!still){if(q>.5)w+=Math.min(dt*1.1,dt*.25+Math.abs(v-pv)*4);else if(w>0){const c=w%5,s=dt*1.6;w=Math.min(c,5-c)<=s?0:c<2.5?w-s:w+s}}pv=v;
 lx+=(mx-lx)*(1-Math.exp(-dt*3));ly+=(my-ly)*(1-Math.exp(-dt*3));
 const u=u0*Math.pow(u1/u0,e)*(1+.05*clamp(-q*6)),d=lens/u,cy=-(H/2-top)/u,k=still?0:lerp(.35,1,e),yaw=k*(lx*.05+.018*Math.sin(t*.31)),pit=k*(ly*.026+.008*Math.sin(t*.23+1)),z=-R,f=2*lens/W,nr=.2,fr=90;
 const V=view(d*Math.sin(yaw)*Math.cos(pit),cy+d*Math.sin(pit),z+d*Math.cos(yaw)*Math.cos(pit),0,cy,z),P=new Float32Array([f,0,0,0, 0,f*W/H,0,0, 0,0,-(fr+nr)/(fr-nr),-1, 0,0,-2*fr*nr/(fr-nr),0]);
 gl.uniformMatrix4fv(U.uM,false,SY.mul(P,V));gl.uniform1f(U.uR,R);gl.uniform1f(U.uA,-lerp(L.from,0,e)/R);gl.uniform1f(U.uW,w);gl.uniform1f(U.uB,still?1e-4:.05);gl.uniform1f(U.uT,.5);
 gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,18,count)};
/* it wakes up a couple of screens before you reach it, so it costs the top of the page nothing */
const says='A huge curved wall of screens. Each one is a different motion graphic, 199 in all. Across the wall their colours go from blue to violet, green, orange and pink.',flat=(...c)=>sec.classList.add('wall-flat',...c),
 wake=()=>{if(!start()){gl=null;cv.setAttribute('aria-label',says);return flat('wall-short')}size();new ResizeObserver(size).observe(st);document.fonts.ready.then(size);mq.addEventListener('change',size);
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;flat()});cv.addEventListener('webglcontextrestored',()=>{L=null;if(start()){sec.classList.remove('wall-flat');size()}})};
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){o.disconnect();wake()}},{rootMargin:'2000px 0px'}).observe(sec);
if(still)cv.setAttribute('aria-label',says);
if(matchMedia('(hover:hover)').matches){st.addEventListener('pointermove',e=>{mx=e.clientX/W*2-1;my=e.clientY/H*2-1},{passive:true});st.addEventListener('pointerleave',()=>{mx=my=0})}
const h=SY.stage(sec,draw,{rest:1}),sk=h.seek,fr=h.free;/* for photographs: scroll and time give the weather directly */h.seek=(p,t=0)=>{held=true;const n=sec.offsetHeight-innerHeight,q=(p*n-run.offsetTop)/Math.max(1,run.offsetHeight-H);w=4*clamp((q-.53)/.45)+t*.25;sk(p,t)};h.free=()=>{held=false;fr()};
})();
