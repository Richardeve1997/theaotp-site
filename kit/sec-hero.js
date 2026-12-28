/* The hero: Rich's Reels on the inside of a ring, with you standing in the middle.
   Two films hold 12 Reels each (6 across, 2 down). One draw call bends 48 tiles round the ring; scroll moves the rows and pulls the camera back. */
(()=>{
const $=s=>document.querySelector(s),hero=$('#hero'),cv=$('#wall'),copy=$('#hcopy'),stage=$('#hstage');
const still=document.documentElement.classList.contains('still'),mq=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)'),small=mq.matches;
/* a phone held sideways gets the laptop's camera: through the upright phone's lens each Reel is taller than its screen. Asked every time, because phones get turned */
const flat=matchMedia('(orientation:landscape) and (max-height:560px)');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,io=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,out=u=>1-Math.pow(1-u,4);
const FILMS=small?['wall-s']:['wall-a','wall-b'],COLS=16,ROWS=3,SEG=10,W=1,H=16/9,GAP=.085,R=COLS*(W+GAP)/(2*Math.PI);
const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
/* What loads first. Two tiny pictures of the wall come inside the page itself (WALL, put there by _build.mjs), so it goes up with the words however weak the signal is.
   Then the wall's real pictures, then its films. The stills further down wait for that: see restGo */
const get=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src}),got={},tiny=WALL.slice(0,FILMS.length).map(s=>get(s).catch(()=>null)),avif=tiny[0].then(Boolean);
/* pic(name): one of the stills in media, as a loaded image, or null if it can't be had. Fetched once. AVIF is a third lighter, and a browser that can't show it gets the WebP */
window.pic=n=>got[n]||(got[n]=avif.then(a=>get(`media/${n}.${a?'avif':'webp'}`).catch(()=>get(`media/${n}.webp`))).catch(()=>null));
const all=ns=>Promise.race([Promise.all(ns.map(pic)),new Promise(r=>setTimeout(r,5000))]);
window.wallUp=gl?all(FILMS):Promise.resolve();
/* restGo: the wall is playing, or someone has scrolled, or two seconds have gone (a phone in Low Power Mode plays nothing). Then come the stills the next section and the price open on */
let rest;window.restGo=new Promise(r=>rest=r);wallUp.then(()=>setTimeout(rest,gl&&!still?2000:0));addEventListener('scroll',rest,{passive:true,once:true});window.stillsUp=restGo.then(()=>all(['three','pack/wall','pack/take','pack/brand']));
/* two bytes of each film, asked for straight away: the network's nearest copy is fetched and waiting by the time the page wants the rest */
if(gl&&!still)FILMS.forEach(n=>fetch(`media/${n}.mp4`,{headers:{range:'bytes=0-1'},cache:'no-store',priority:'low'}).catch(()=>{}));
if(!gl){hero.classList.add('flat');return}
const VS=`#version 300 es
precision highp float;layout(location=0)in vec2 aL;layout(location=1)in vec3 aI;uniform float uOff[3],uY[3],uIn,uPush;uniform mat4 uM;out vec2 vL;flat out vec3 vT;out float vS;
const float W=1.,H=${H.toFixed(6)},G=${GAP},R=${R.toFixed(6)},LEN=${(COLS*(W+GAP)).toFixed(6)};
void main(){int r=int(aI.y);float c=mod(aI.x*(W+G)+uOff[r]+LEN*.5,LEN)-LEN*.5,a=abs(c)/R;
 float k=r==2?1.:clamp(uIn*2.1-a*.55-float(r)*.12,0.,1.);k=1.-pow(1.-k,4.); /* the top row waits off screen: it would rise through the headline */
 float th=(c+aL.x*W)/R,rr=R+(1.-k)*1.6;vec3 p=vec3(sin(th)*rr,uY[r]+aL.y*H-(1.-k)*2.6,-cos(th)*rr);
 p.y+=uPush*(aL.x)*.10*(r==0?1.:-1.);
 vL=aL*vec2(W,H);vT=vec3(mod(aI.z,6.),floor(mod(aI.z,12.)/6.),floor(aI.z/12.));vS=a;gl_Position=uM*vec4(p,1.);}`;
const FS=`#version 300 es
precision highp float;in vec2 vL;flat in vec3 vT;in float vS;uniform sampler2D uA,uB;out vec4 o;
void main(){vec2 s=vec2(1.,${H.toFixed(6)}),q=abs(vL)-s*.5+.075;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.075,w=fwidth(d);float al=1.-smoothstep(-w,w*.4,d);if(al<=0.)discard;
 vec2 u=vL/s+.5;u.y=1.-u.y;u=mix(vec2(.006,.0035),vec2(.994,.9965),u);u=(u+vT.xy)/vec2(6.,2.);vec3 c=vT.z<.5?texture(uA,u).rgb:texture(uB,u).rgb;
 c*=1.-.10*smoothstep(.2,1.3,vS);o=vec4(c*al,al);}`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
const loc=n=>gl.getUniformLocation(pr,n),U={off:loc('uOff'),y:loc('uY'),in:loc('uIn'),push:loc('uPush'),m:loc('uM'),a:loc('uA'),b:loc('uB')};
{const v=[];for(let i=0;i<=SEG;i++)v.push(i/SEG-.5,-.5,i/SEG-.5,.5);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const I=[],n=12*FILMS.length;for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)I.push(c,r,FILMS.length>1?(r*8+c%8)%n:(c+r*5)%n);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(I),gl.STATIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(1,1)}
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(U.a,0);gl.uniform1i(U.b,FILMS.length>1?1:0);
/* tiny pictures, then the real ones, then the films. Nothing is drawn until every tile has a picture: a blank one would sit on top of the words */
const start=()=>{if(!t0)t0=performance.now();if(still)draw(0)},put=(o,i,im,k)=>{if(!im||o.film||o.has>k)return;up(i,im);o.has=k;if(T.every(o=>o.has))start();else if(k>1)setTimeout(start,1200)};
const T=FILMS.map((n,i)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([240,242,246,255]));
 const o={t,v:newFilm(true),fresh:false,film:false,has:0},v=o.v;tiny[i].then(im=>put(o,i,im,1));pic(n).then(im=>put(o,i,im,2));
 if(!still){v.muted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';wallUp.then(()=>{v.src=`media/${n}.mp4`;if(on)v.play().catch(()=>{})});const tick=()=>{o.fresh=true;rest();v.requestVideoFrameCallback&&v.requestVideoFrameCallback(tick)};v.requestVideoFrameCallback?v.requestVideoFrameCallback(tick):v.ontimeupdate=()=>o.fresh=true}return o});
const up=(i,src)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,T[i].t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src)};
/* cb: where the words end. climb: how far they can rise before the headline is under the menu */
let t0=0,on=true,vw=0,vh=0;let cb=0,climb=0;const head=copy.querySelector('h1'),bar=$('#nav');const size=()=>{vw=stage.clientWidth;vh=stage.clientHeight;cb=copy.offsetTop+copy.offsetHeight;climb=Math.max(0,copy.offsetTop+head.offsetTop-bar.offsetHeight);const d=Math.min(devicePixelRatio||1,small?2:1.75);cv.width=Math.round(vw*d);cv.height=Math.round(vh*d);gl.viewport(0,0,cv.width,cv.height)};size();document.fonts.ready.then(size);addEventListener('resize',()=>{size();if(still)draw(0)});
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=a[k*4+i]*b[j*4+k];return o};
/* the camera: f is the lens in half-widths, sy slides the horizon up or down the screen */
const cam=(x,y,z,yaw,pitch,f,sy)=>{const A=vw/vh,n=.05,fa=60,P=new Float32Array([f,0,0,0, 0,f*A,0,0, 0,-sy,-(fa+n)/(fa-n),-1, 0,0,-2*fa*n/(fa-n),0]),cy=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 return mul(mul(P,mul(new Float32Array([1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0,0,0,1]),new Float32Array([cy,0,s,0, 0,1,0,0, -s,0,cy,0, 0,0,0,1]))),new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, -x,-y,-z,1]))};
const off=[.2,.7,.45],DIR=[-1,1,1],off32=new Float32Array(3),y32=new Float32Array(3);let vel=0,ly=scrollY,mx=0,my=0,tx=0,ty=0,last=0,sp=0;
addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5},{passive:true});
const draw=now=>{const dt=Math.min(.05,(now-last)/1000||0),side=flat.matches,small=mq.matches&&!side;last=now;const p=still?0:clamp(-hero.getBoundingClientRect().top/(hero.offsetHeight-vh||1)),y=scrollY;
 vel+=((y-ly)-vel)*.18;ly=y;mx+=(tx-mx)*.05;my+=(ty-my)*.05;sp+=(p-sp)*(1-Math.exp(-dt*11));if(still)sp=0;
 for(let r=0;r<3;r++){off[r]+=DIR[r]*(dt*(r?.10:.13)+vel*(small?.0016:.00105));off32[r]=off[r]}
 const a=io(clamp(sp/.72)),step=H+GAP*1.15;
 /* start: one row under the words, the next just showing. end: three rows, edge to edge */
 const S=small?{y:-H*.5,z:.9,f:2.35}:{y:-H*.5,z:clamp(1.62-vh/vw*1.05,.7,1.3),f:1.08};S.sy=1-2*(cb+(small||side?26:44))/vh-S.f*vw/vh*H/(R+S.z);const E=small?{y:0,z:1.75,f:2.62,sy:0}:{y:0,z:1.5,f:1.04*Math.max(1,1.6*vh/vw),sy:0};
 y32[0]=0;y32[1]=-step;y32[2]=step+(1-a)*(small?4.6:3.2);
 gl.uniform1fv(U.off,off32);gl.uniform1fv(U.y,y32);gl.uniform1f(U.in,still?1:t0?clamp((now-t0)/1500):0);gl.uniform1f(U.push,clamp(vel/60,-1,1));
 gl.uniformMatrix4fv(U.m,false,cam(mx*.25,lerp(S.y,E.y,a),lerp(S.z,E.z,a),mx*.07,-my*.03+lerp(0,.0,a),lerp(S.f,E.f,a),lerp(S.sy,E.sy,a)));
 T.forEach((o,i)=>{if(o.fresh&&o.v.readyState>=2){up(i,o.v);o.fresh=false;o.film=true;if(!t0)start()}});
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(t0)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(SEG+1)*2,COLS*ROWS);
 /* the headline stops short of the menu, and it's gone before the wall gets to it */
 const c=clamp(sp/(small||side?.24:.27));copy.style.opacity=1-c*c;copy.style.transform=`translate3d(0,${(-Math.min(sp*vh*.55,climb)).toFixed(1)}px,0)`;copy.style.visibility=c<1?'visible':'hidden'};
if(still){draw(0);return}
let run=false;const loop=n=>{if(!on||document.hidden){run=false;return}draw(n);requestAnimationFrame(loop)},go=()=>{if(!run){run=true;ly=scrollY;last=performance.now();requestAnimationFrame(loop)}};
new IntersectionObserver((es,_,e=es[es.length-1])=>{on=e.isIntersecting;T.forEach(o=>on?o.v.play().catch(()=>{}):o.v.pause());if(on)go()},{rootMargin:'80px'}).observe(hero);document.addEventListener('visibilitychange',go);go();
})();
