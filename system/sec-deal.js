/* the whole system in one box (#price). One canvas draws a white cabinet in three parts: a middle, and two wings hinged on its front edges like doors.
   It opens, stands open while its eight compartments run, the doors swing shut, the band rolls round it, ChatGPT and Claude are standing beside it, and it opens again.
   All of it is a function of t. The moving pictures are cells of one film (media/deal-films.mp4), the still ones are in media/deal-art.webp, and words and logos are drawn here at the screen's own size.
   Units: x from the middle, y down from the top of the box, z towards you, 0 at its front. The box is 500 tall; --u in sec-deal.css is how big one unit is. */
(()=>{const {$,clamp,lerp,seg,E,clock,film,still}=SY,tall=matchMedia('(max-width:940px),(max-width:1000px) and (orientation:portrait)'),phone=()=>tall.matches,sec=$('#price'),view=sec&&$('.deal-view',sec),cv=view&&$('.deal-cv',view);if(!cv)return;
const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:/[?&]keep/.test(location.search)});
const flat=()=>{if($('.deal-pic',view))return;const im=new Image();im.className='deal-pic';im.alt='';im.src=`media/deal-still${phone()?'-s':''}.webp`;cv.replaceWith(im)};if(!gl)return flat();cv.addEventListener('webglcontextlost',flat);
const PI=Math.PI,{sin,cos,abs,floor,min,max,hypot}=Math,hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mod=(a,n)=>((a%n)+n)%n;
const WH=[1,1,1],INK=hx('#08070B'),GR=hx('#39383D'),DEEP=hx('#034C7C'),SKY=['#043761','#024F80','#026AA1','#0282C0','#1199D7','#3EA9DA','#6DB9DC','#9DCBDD','#CBDBDF'].map(hx);

/* ---- the box, on a laptop and on a phone ---- */
/* a compartment: its picture, which part it's in (0 middle, 1 left wing, 2 right wing), its opening, how tall the shelf edge under it is, and its label on that edge */
const cell=(id,p,x0,y0,x1,y1,lip,...say)=>({id,p,r:[x0,y0,x1,y1],lip,say});
const LAP={hw:360,ww:360,h:500,D:112,d:92,base:48,eye:[0,-290,2000],open:.215,push:400,rest:112,sink:14,hold:11.6,fs:17,name:27,NAME:60,bh:108,by:350,mark:176,block:{x:566,w:172,h:204,d:52,logo:90,name:23,from:.95},cells:[
 cell('research',1,-350,10,-10,197,34,"Finds what's working in your niche"),cell('write',1,-350,231,-10,418,34,'Scripts in your voice'),
 cell('edit',0,-350,10,-138,404,48,'The full edit,','raw take to finished Reel'),cell('faceless',0,-128,10,350,197,34,'Faceless Reels in viral formats'),{...cell('kit',0,-128,231,122,404,48,'199 motion graphics'),under:true},cell('brand',0,132,231,350,404,48,'Your colours,','type and corners'),
 cell('week',2,10,10,350,197,34,'Posts to six platforms'),cell('next',2,10,231,350,418,34,'What to make next')]};
/* the phone's is tall, and its doors are thin and plain. They fold right back along its sides, out of sight */
const PHO={hw:175,ww:175,h:804,D:74,d:9,base:40,eye:[0,-170,1900],open:-PI/2,plain:true,push:200,rest:1500,foot:752,hold:14,fs:14.3,name:22,NAME:39,bh:104,by:560,mark:150,block:{x:262,w:114,h:150,d:40,logo:62,name:24,from:1.5},cells:[
 cell('edit',0,-167,8,-13,272,36,'The full edit,','raw take to finished Reel'),cell('research',0,-5,8,167,124,36,"Finds what's working",'in your niche'),cell('write',0,-5,160,167,284,24,'Scripts in your voice'),
 cell('faceless',0,-167,308,167,434,24,'Faceless Reels in viral formats'),{...cell('kit',0,-167,458,-4,576,36,'199 motion graphics'),under:true},cell('brand',0,4,458,167,576,36,'Your colours, type','and corners'),
 cell('week',0,-167,612,-4,740,24,'Posts to six platforms'),cell('next',0,4,612,167,740,24,'What to make next')]};
let L=LAP,ph=false,k=1,W=0,H=0,dpr=1,oy=0;

/* ---- what's drawn: one instance is one flat piece, a corner and two edges, in the space of the part it belongs to ---- */
const F=36,MAX=1500,buf=new Float32Array(MAX*F);let n=0,b=0,pt=0,cl=null;
const q=(kind,ox,oy,oz,ux,uy,uz,vx,vy,vz,r=0)=>{if(n>=MAX)return;b=n++*F;buf[b]=ox;buf[b+1]=oy;buf[b+2]=oz;buf[b+3]=pt;buf[b+4]=ux;buf[b+5]=uy;buf[b+6]=uz;buf[b+7]=kind;buf[b+8]=vx;buf[b+9]=vy;buf[b+10]=vz;buf[b+11]=r;buf.fill(0,b+12,b+F);if(cl)for(let i=0;i<4;i++)buf[b+32+i]=cl[i]},
u0=r=>{for(let i=0;i<4;i++)buf[b+12+i]=r[i]},u1=r=>{for(let i=0;i<4;i++)buf[b+16+i]=r[i]},A=(c,a=1)=>{buf[b+20]=c[0];buf[b+21]=c[1];buf[b+22]=c[2];buf[b+23]=a},B=(c,a=1)=>{buf[b+24]=c[0];buf[b+25]=c[1];buf[b+26]=c[2];buf[b+27]=a},P=(x,y=0,z=0,w=0)=>{buf[b+28]=x;buf[b+29]=y;buf[b+30]=z;buf[b+31]=w};
const PLAIN=0,FILM=1,ART=2,WORD=3,SHADE=4,WALL=5,PLATE=6,BAND=7,ROLL=8,CORNER=9,GLASS=10;
const plain=(x,y,z,w,h,c,a=1,r=0,c2=c)=>{q(PLAIN,x,y,z,w,0,0,0,h,0,r);A(c,a);B(c2,a)};

const VS=`#version 300 es
precision highp float;layout(location=0)in vec2 aQ;layout(location=1)in vec4 a0;layout(location=2)in vec4 a1;layout(location=3)in vec4 a2;layout(location=4)in vec4 a3;layout(location=5)in vec4 a4;layout(location=6)in vec4 a5;layout(location=7)in vec4 a6;layout(location=8)in vec4 a7;layout(location=9)in vec4 a8;
uniform vec4 uB[6];uniform vec2 uO[6];uniform vec3 uE[6];uniform vec3 uX,uY;uniform float uD;
out vec2 vQ;out vec3 vL;flat out vec2 vS,vK;flat out vec3 vE;flat out vec4 vU,vV,vA,vB,vP,vC;
void main(){int k=int(a0.w+.5);vec3 l=a0.xyz+a1.xyz*aQ.x+a2.xyz*aQ.y;vec4 m=uB[k];float x=uO[k].x+l.x*m.x+l.z*m.z,z=uO[k].y+l.x*m.y+l.z*m.w,w=1.-z/uD;
gl_Position=vec4(uX.x*(x-uX.z)+uX.y*w,-(uY.x*(l.y-uY.z)+uY.y*w),0.,w);vQ=aQ;vL=l;vS=vec2(length(a1.xyz),length(a2.xyz));vK=vec2(a1.w,a2.w);vE=uE[k];vU=a3;vV=a4;vA=a5;vB=a6;vP=a7;vC=a8;}`;
const FS=`#version 300 es
precision highp float;in vec2 vQ;in vec3 vL;flat in vec2 vS,vK;flat in vec3 vE;flat in vec4 vU,vV,vA,vB,vP,vC;uniform sampler2D uF,uG,uW;uniform vec4 uH[10];uniform float uR;out vec4 o;
float box(vec2 p,vec2 s,float r){vec2 q=abs(p-s*.5)-s*.5+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
/* a cell of the film, four looks at it, so a small picture doesn't shimmer */
vec3 cell(vec4 r,vec2 u){vec2 a=r.xy+u*r.zw,x=dFdx(a)*.25,y=dFdy(a)*.25,e=vec2(.0007,.0013),lo=r.xy+e,hi=r.xy+r.zw-e;return(textureLod(uF,clamp(a+x+y,lo,hi),0.).rgb+textureLod(uF,clamp(a+x-y,lo,hi),0.).rgb+textureLod(uF,clamp(a-x+y,lo,hi),0.).rgb+textureLod(uF,clamp(a-x-y,lo,hi),0.).rgb)*.25;}
vec3 act(float g){vec3 a=vec3(.012,.290,.478),b=vec3(.008,.388,.608),c=vec3(.008,.455,.678),d=vec3(.008,.522,.776);return g<.46?mix(a,b,max(g,0.)/.46):g<.78?mix(b,c,(g-.46)/.32):mix(c,d,min((g-.78)/.22,1.));}
void main(){vec2 p=vQ*vS;int k=int(vK.x+.5);float d=box(p,vS,vK.y),w=max(fwidth(d),1e-4),al=vK.y>0.&&k!=4?clamp(.1-d/w,0.,1.):1.,cut=1.;
/* only what can be seen through its own opening: follow the look back to the front of the box */
vec2 s=vE.xy+(vL.xy-vE.xy)*(vE.z/(vE.z-vL.z));float cd=box(s-vC.xy,vC.zw-vC.xy,uR)-1.,cw=max(fwidth(cd),1e-4);if(vC.z>vC.x)cut=clamp(.5-cd/cw,0.,1.);
vec4 c=vA;
if(k==0)c=mix(vA,vB,vP.x<.5?vQ.y:vQ.x);
else if(k==1){vec3 a=cell(vU,vQ);if(vV.z>0.){float e=p.x-vP.x,ew=max(fwidth(e),1e-4);a=mix(cell(vV,vQ),a,clamp(.5+e/ew,0.,1.));a=mix(a,vB.rgb,vB.a*clamp(.5+(vP.y-abs(e))/ew,0.,1.));}
 a=mix(a,vec3(1.),.30*clamp(1.5+d,0.,1.));c=vec4(a*vA.rgb,vA.a);}
else if(k==2){vec4 t=texture(uG,vU.xy+vQ*vU.zw,-.35);c=vP.x>.5?vec4(vA.rgb,vA.a*t.a):vec4(mix(t.rgb,vB.rgb,vB.a)*vA.rgb,vA.a);}
else if(k==3){vec4 t=texture(uW,vU.xy+vQ*vU.zw,-.55);if(vP.y>0.&&vQ.x>vP.y)t=vec4(0.);if(vP.x>.5){o=t*vA.a*cut;return;}c=vec4(vA.rgb,vA.a*t.a);}
else if(k==4){float g=1.-smoothstep(-vP.x,vP.x,box(p-vP.x,vS-2.*vP.x,vK.y));c.a*=g*g;}
else if(k==5){vec4 e=vec4(p,vS-p),h=1.-vU*exp(-e/vP.x);c.rgb=mix(vA.rgb,vB.rgb,vQ.y);vec2 g=(vQ-vec2(.5,0.))*vec2(1.9,1.25);c.rgb=mix(c.rgb,vec3(1.),vV.x*exp(-dot(g,g)*2.1));c.rgb=mix(vP.yzw,c.rgb,h.x*h.y*h.z*h.w);}
else if(k==6){float m=1e4;for(int i=0;i<int(vP.y+.5);i++){vec4 h=uH[int(vP.x+.5)+i];m=min(m,box(vL.xy-h.xy,h.zw-h.xy,uR));}float mw=max(fwidth(m),1e-4);c=vec4(mix(vA.rgb,vB.rgb,vQ.y)*(1.-.16*exp(-max(m,0.)/1.1)),1.-clamp(.5-m/mw,0.,1.));}
else if(k==7){c.rgb=act(mix(vP.x,vP.y,vQ.x));c.rgb=mix(c.rgb,vec3(.012,.157,.282),.62*max(vP.z*(1.-smoothstep(0.,16.,p.x)),vP.w*(1.-smoothstep(0.,16.,vS.x-p.x))));c.rgb+=vA.r*(clamp(1.4-p.y,0.,1.)*.16-clamp(1.4-(vS.y-p.y),0.,1.)*.08);c.rgb*=vA.g;}
else if(k==8){float g=vQ.x;vec3 a=vec3(.008,.227,.384),e=vec3(.008,.416,.631),f=vec3(.427,.725,.863),h=vec3(.008,.522,.776),j=vec3(.012,.247,.412);c.rgb=g<.22?mix(a,e,g/.22):g<.46?mix(e,f,(g-.22)/.24):g<.62?mix(f,h,(g-.46)/.16):mix(h,j,(g-.62)/.38);}
else if(k==9){float e=box(p-vP.xy,vec2(400.),vP.z),ew=max(fwidth(e),1e-4);c.rgb=mix(vA.rgb,vB.rgb,clamp(.5+(vP.w-abs(e))/ew,0.,1.));}
else if(k==10){c=vec4(cell(vU,vec2(vQ.x,1.-vQ.y)),vA.a*pow(max(0.,1.-vQ.y*vP.x),1.7));}
float a=c.a*al*cut;o=vec4(c.rgb*a,a);}`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
const un={};for(const u of['uB','uO','uE','uX','uY','uD','uF','uG','uW','uH','uR'])un[u]=gl.getUniformLocation(pr,u);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<9;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,F*4,i*16);gl.vertexAttribDivisor(1+i,1)}
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
const an=gl.getExtension('EXT_texture_filter_anisotropic'),tex=(i,mip)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(mip&&an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(i?[0,0,0,0]:[228,231,238,255]));if(mip)gl.generateMipmap(gl.TEXTURE_2D);return t};
tex(0,false);tex(1,true);tex(2,true);gl.uniform1i(un.uF,0);gl.uniform1i(un.uG,1);gl.uniform1i(un.uW,2);
const load=(i,s,mip)=>{gl.activeTexture(gl.TEXTURE0+i);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s);if(mip)gl.generateMipmap(gl.TEXTURE_2D)};
/* pictures are unpacked off the main thread, so they never stop the scroll */
const pic=(src,then)=>fetch(src).then(r=>r.blob()).then(b=>createImageBitmap(b,{premultiplyAlpha:'premultiply'})).then(then).catch(()=>{const im=new Image();im.onload=()=>then(im);im.src=src});

/* ---- pictures ---- */
/* cells of the film, as shares of it: raw take, finished Reel, twelve graphics, one Reel in five brands, five faceless Reels */
const at=(x,y,w,h)=>[x/2048,y/1088,w/2048,h/1088],RAW=at(0,0,414,736),DONE=at(416,0,414,736),GRA=[...Array(12)].map((_,i)=>at(832+i%4*304,floor(i/4)*222,302,220)),VAU=[...Array(5)].map((_,i)=>at(i*200,736,198,352)),FAC=[...Array(5)].map((_,i)=>at(1002+i*164,736,162,288));
const art=(x,y,w,h)=>[x/768,y/620,w/768,h/620],TILE=[...Array(96)].map((_,i)=>art(i%24*32,floor(i/24)*57,32,57)),REEL=[...Array(5)].map((_,i)=>art(i*112,232,108,192)),AA=[...Array(5)].map((_,i)=>art(i*148,428,146,146));
/* the brands the kit's page reads from their own websites: colours, and how round their corners are */
const BR=[{c:['#533AFD','#FE83DE','#FFA511'],r:4},{c:['#40A500','#58CC02','#98DB3B'],r:13},{c:['#FF4F00','#201515','#F4E9DD'],r:5},{c:['#E346C4','#FF90E8','#000000'],r:14},{c:['#7D2AE8','#6A4BFF','#00C4CC'],r:20}].map(o=>({c:o.c.map(hx),r:o.r}));

/* ---- words and logos, on one sheet, redrawn when the box changes size ---- */
const wc=document.createElement('canvas'),g=wc.getContext('2d'),T={};let gx=0,gy=0,gh=0,S=2;const LOGO={};
for(const f of['chatgpt','claude','instagram','linkedin','tiktok','youtube','facebook','x']){const im=new Image(96,96);im.decoding='async';im.onload=()=>{LOGO[f]=im;sheet()};im.src=`media/logos/${f}.svg`}{const im=new Image(250,250);im.onload=()=>{LOGO.mark=im;sheet()};im.src='/home/img/qualia-symbol-white.svg'}
const put=(key,w,h,draw)=>{const w1=Math.ceil(w*S)+6,h1=Math.ceil(h*S)+6;if(gx+w1>wc.width){gx=0;gy+=gh;gh=0}g.save();g.translate(gx+3,gy+3);g.scale(S,S);draw(g);g.restore();T[key]={r:[(gx+3)/wc.width,(gy+3)/wc.height,w*S/wc.width,h*S/wc.height],w,h};gx+=w1;gh=max(gh,h1)};
const TI="'Inter Tight','Inter',sans-serif",IN="'Inter',sans-serif",font=(z,f=TI,ls=-.02)=>{g.font=`400 ${z}px ${f}`;g.letterSpacing=(ls*z).toFixed(3)+'px'},wide=(s,z,f,ls)=>{font(z,f,ls);return g.measureText(s).width};
const say=(key,s,z,f=TI,ls=-.02)=>{const w=wide(s,z,f,ls)+1;put(key,w,z*1.36,()=>{font(z,f,ls);g.fillStyle='#fff';g.fillText(s,0,z*1.02)});T[key].b=z*1.02;T[key].z=z};
const logo=(key,z)=>put(key,z,z,()=>{const im=LOGO[key];im&&g.drawImage(im,0,0,z,z)});
/* how two of his real scripts start, word for word: the 10 UI libraries and the seven fastest growing AI tools. They're the two Reels this page follows */
const SCRIPT=[["Here are the 10 best UI libraries right now to kill AI slop.","One, affectUI. Components made for AI agent apps like agent maps and voice orbs.","One, affectUI."],["These are the seven fastest growing AI tools in the whole world this week.","Start with Strata. It can help you install large AI models right onto your computer in a single click.","Start with Strata."]];
let CARD=[],cardW=1,cardH=1;const CPS=38;
/* as many words to a line as there's room for, then the narrowest column that keeps as many lines, so none is left with one word on it */
const wrap=(s,z,f,ls,col)=>{const go=w=>{const o=[];let cur='';for(const d of s.split(' ')){const nx=cur?cur+' '+d:d;if(cur&&wide(nx,z,f,ls)>w){o.push(cur);cur=d}else cur=nx}o.push(cur);return o};let w=col,o=go(w);for(let p=o;w>40&&p.length===o.length;w-=4){o=p;p=go(w-4)}return o};
/* the page's type: the biggest that still fits its compartment */
const lay=()=>{const c=L.cells.find(c=>c.id==='write'),pad=ph?12:22,col=min(262,c.r[2]-c.r[0]-(ph?14:36)-2*pad),room=(c.r[3]-c.r[1]-22)/.966,m=13.1/k;
 for(const[big,small,f2,sh]of ph?[[15,max(13,m),IN,1]]:[[22,max(15,m),IN,0],[20,m,IN,0],[19.5,m,TI,0],[21,m,IN,1]]){CARD=SCRIPT.map(([hook,body,short])=>{const out=[];let y=ph?9:12.5,t=0;for(const[s,z,f,ls,lh]of[[hook,big,TI,-.028,ph?1.16:1.15],[sh?short:body,small,f2,-.012,ph?1.35:1.36]]){for(const l of wrap(s,z,f,ls,col)){out.push({s:l,z,f,ls,x:pad,y,h:z*lh,a:t,b:t+l.length/CPS,big:f===TI&&z===big});y+=z*lh;t+=l.length/CPS+.03}y+=ph?5:6.5;t+=.16}return{lines:out,secs:t,h:y}});cardH=max(...CARD.map(c=>c.h))+4;if(cardH<=room)break}
 cardW=max(...CARD.flatMap(c=>c.lines.map(l=>wide(l.s,l.z,l.f,l.ls))))+2*pad};
const sheet=()=>{if(!W)return;const F0=L.fs=max(ph?14.2:16.8,13.2/k);S=k*dpr*1.12;wc.width=2048;wc.height=min(2048,max(1024,2**Math.ceil(Math.log2(620*S))));gx=gy=gh=0;g.clearRect(0,0,wc.width,wc.height);
 for(const c of L.cells)c.say.forEach((s,i)=>say(c.id+i,s,F0));say('tag','$49 on its own',max(13.8,13.05/k),IN,-.012);
 say('name','Content System',L.name,TI,-.03);say('NAME','Content System',L.NAME,TI,-.04);const m=LOGO.mark;for(const[key,z]of[['mark',32],['MARK',74],['EMB',L.mark]])put(key,z,z,()=>m&&g.drawImage(m,0,0,z,z));
 const B=L.block;logo('chatgpt',B.logo);logo('claude',B.logo);say('n-chatgpt','ChatGPT',B.name);say('n-claude','Claude',B.name);
 /* the day names and the views and leads switch stop growing on the narrowest phones (under about 370 px), where 13 px would run them into what's beside them */
 for(const f of PLAT)logo(f,24);['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach((s,i)=>say('d'+i,s,min(max(13.2,13.05/k),ph?14:99),IN,-.01));for(const s of new Set(SLAB.map(s=>s.n)))say('x'+s,s+'×',22,TI,-.045);const VL=min(max(13.4,13.05/k),ph?14.1:99);say('views','Views',VL,IN,-.01);say('leads','Leads',VL,IN,-.01);
 put('tick',30,30,()=>{g.strokeStyle='#fff';g.lineWidth=3.4;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(8.5,15.6);g.lineTo(13.2,20.2);g.lineTo(21.6,10.6);g.stroke()});
 lay();CARD.forEach((c,j)=>c.lines.forEach((l,i)=>say(`s${j}-${i}`,l.s,l.z,l.f,l.ls)));load(2,wc,true);over()};
/* the words on the box are part of the drawing, so nothing else on the page knows where they are. An empty element lies over each, as far as it sways, and "Keep scrolling" (/kit/hover.js) goes round those:
   while it's open the labels, the name on its foot, Rich, the script being typed, the days and the views and leads switch, and while it's shut the big name and the two it runs in */
const OVER=[...Array(16)].map(()=>{const e=document.createElement('i');e.dataset.keep='';view.append(e);return e});let shutNow=false;
const over=()=>{const D=L.eye[2],ey=L.eye[1],far=1/(1+L.rest/D),pan=L.foot?L.foot-ey-(L.h-ey)*far:L.sink-ey*(1-far),z=L.fs,N=L.block,out=[];
 /* pts: x from the middle and z towards you, and whether it turns with the box. y from its top. The same sums as the drawing's, at the ends of its sway */
 const cover=(shut,pts,y0,y1)=>{const X=[],Y=[];for(const a of[-1,1])for(const b of[-1,1]){const e=ph?0:a*150+(shut?0:b*46),f=shut?b*.1-(ph?0:a*.02):ph?0:b*.011-a*.02,c=cos(f),s=sin(f);
  for(const[x,zz,own]of pts){const w=1-((own?zz:c*zz-s*x)-(shut?L.rest:0))/D;X.push(e+((own?x:c*x+s*zz)-e)/w);for(const y of[y0,y1])Y.push(ey+(y-ey)/w+(shut?pan:0))}}out.push([shut,min(...X),min(...Y),max(...X),max(...Y)])};
 /* a point of a compartment. The wings are turned a little towards you */
 const at=(c,x,z=0)=>{const s=c.p===1?-1:1;return c.p?[s*L.hw+x*cos(L.open)-s*z*sin(L.open),s*x*sin(L.open)+z*cos(L.open)]:[x,z]},pick=(id,f)=>{const c=L.cells.find(c=>c.id===id);f(c,...c.r)};
 for(const c of L.cells){const two=c.say.length>1||c.under,m=c.r[3]+c.lip/2,hh=z*(two?1.17:.58),x=c.r[0]+2,w=max(...c.say.map((_,j)=>T[c.id+j].w),c.under?T.tag.w:0);cover(false,[at(c,x),at(c,x+w)],m-hh,m+hh)}
 {const w=T.name.w/2+(ph?16:21),y=L.h-L.base/2,m=ph?12:15;cover(false,[[-w,0],[w,0]],y-m,y+m)}{const w=T.NAME.w/2+(ph?30:48);cover(true,[[-w,L.d+3],[w,L.d+3]],L.by,L.by+L.bh)}
 for(const sg of[-1,1]){const w=T[sg<0?'n-chatgpt':'n-claude'].w/2,y=L.h-N.h*.155;cover(true,[[sg*N.x-w,64,1],[sg*N.x+w,64,1]],y-N.name*.8,y+N.name*.25)}
 pick('edit',(c,x0,y0,x1,y1)=>cover(false,[at(c,x0),at(c,x1)],y0,y1));
 /* its card leans back (write, below) */
 pick('write',(c,x0,y0,x1,y1)=>{const p=ph?12:22,X=(x0+x1-cardW)/2+p;cover(false,[X,X+cardW-2*p].flatMap(x=>[-10,-10-cardH*sin(.26)].map(z=>at(c,x,z))),y1-4-(cardH-8)*cos(.26),y1-10)});
 pick('week',(c,x0,y0,x1)=>cover(false,[at(c,x0),at(c,x1)],y0+2,y0+(ph?21:26)));
 pick('next',(c,x0,y0,x1)=>{const w=2*(max(T.views.w,T.leads.w)+(ph?(k<.95?7:8):17)),x=x1-(ph?6:13),y=y0+(ph?9:13);cover(false,[at(c,x-w),at(c,x)],y,y+(ph?19:25))});
 out.forEach(([shut,x0,y0,x1,y1],i)=>{const u=v=>(v*k).toFixed(1)+'px';OVER[i].className=shut?'deal-wrap':'';OVER[i].style.cssText=`left:calc(50% + ${u(x0)});top:${u(y0)};width:${u(x1-x0)};height:${u(y1-y0)}`})};
const word=(key,x,y,z,c,a=1,sc=1)=>{const t=T[key];if(!t)return;q(WORD,x,y-t.b*sc,z,t.w*sc,0,0,0,t.h*sc,0);u0(t.r);A(c,a)},mark=(key,x,y,z,s,a=1)=>{const t=T[key];if(!t)return;q(WORD,x,y,z,s,0,0,0,s,0);u0(t.r);A(WH,a);P(1)};

/* ---- light ---- */
/* inside it's the sky, lit from above: palest at the top of the back wall, deepest in the corners */
const SKYIN={top:hx('#1090CE'),bot:hx('#03497A'),up:hx('#02609A'),floor:hx('#024F80'),floor2:hx('#0279B4'),side:hx('#0277B2'),side2:hx('#033F6B'),dark:hx('#02284A')},NIGHT=hx('#021B33');
const lum=(x,z,y=0)=>.80+.20*clamp((x*-.30+z*.72-y*.62)/.72);
const wall=(ox,oy,oz,ux,uz,vy,vz,a,b2,l,t,r,m)=>{q(WALL,ox,oy,oz,ux,0,uz,0,vy,vz);A(a);B(b2);u0([l,t,r,m]);P(ph?16:24,...SKYIN.dark)};
const room=(r,z)=>{const[x0,y0,x1,y1]=r,w=x1-x0,h=y1-y0,I=SKYIN;wall(x0,y0,-z,w,0,h,0,I.top,I.bot,.34,.10,.34,.46);u1([.62,0,0,0]);wall(x0,y0,-z,w,0,0,z,I.up,I.top,.3,.4,.3,0);wall(x0,y0,-z,0,z,h,0,I.side,I.side2,.5,.1,0,.45);wall(x1,y0,-z,0,z,h,0,I.side,I.side2,.5,.1,0,.45);wall(x0,y1,-z,w,0,0,z,I.floor,I.floor2,.4,.55,.4,0)};
const shade=(x,y,z,w,dz,blur,a,c=DEEP)=>{q(SHADE,x-blur,y,z-blur,w+2*blur,0,0,0,0,dz+2*blur,4);A(c,a);P(blur)};
/* seen from up here, what's further back looks higher: these put a thing where it looks like it's at x, y */
const dn=(y,z)=>eyeAt[1]+(y-eyeAt[1])*(1-z/eyeAt[2]),ax=(x,z)=>eyeAt[0]+(x-eyeAt[0])*(1-z/eyeAt[2]);
/* a Reel standing on the shelf, with a little of it in the floor */
const stand=(X,Y,Z,ux,uz,w,h,c,y1)=>{q(GLASS,X,y1+1,Z,ux,0,uz,0,h,0,w*.075);u0(c);A(WH,.34);P(h/30);shade(X+min(0,ux)+3,y1-.4,Z+min(0,uz)-5,abs(ux)-6,10+abs(uz),8,.75,NIGHT);q(FILM,X,Y,Z,ux,0,uz,0,h,0,w*.075);u0(c);A(WH)};

/* ---- the eight compartments. Each gets its opening's corners, how deep it is and the time ---- */
const PLAT=['instagram','linkedin','tiktok','youtube','facebook','x'];
/* times their account's usual: real posts, from the research on this page (data/find.js). o: which pass of the light they stand up in */
const SLAB=[{x:.10,r:3,n:'38',h:.66,o:0},{x:.245,r:1,n:'59',h:1,o:0},{x:.40,r:4,n:'25',h:.54,o:0},{x:.53,r:2,n:'47',h:.86,o:0},{x:.67,r:4,n:'32',h:.60,o:0},{x:.80,r:1,n:'55',h:.95,o:0},{x:.925,r:3,n:'29',h:.58,o:0},{x:.075,r:1,n:'44',h:.8,o:1},{x:.18,r:4,n:'27',h:.52,o:1},{x:.32,r:2,n:'51',h:.94,o:1},{x:.465,r:4,n:'35',h:.62,o:1},{x:.60,r:1,n:'46',h:.86,o:1},{x:.735,r:3,n:'30',h:.58,o:1},{x:.87,r:2,n:'43',h:.80,o:1}];
/* a phone has room for four at a time: which, and where they stand */
const SMALL=new Map([[0,.13],[1,.38],[3,.63],[5,.87],[8,.14],[9,.37],[11,.61],[13,.86]]);
const DO={
 /* covers lie on a slope. A light passes over them, and what beat its account's usual stands up behind it */
 research(r,z,t){const[x0,y0,x1,y1]=r,w=x1-x0,h=y1-y0,rows=6,cols=Math.round(w/14.2),cw=w/cols,rise=h*.42,run=z-5,len=hypot(rise,run),vy=rise/len,vz=run/len,th=len/rows,s=(t+2.4)/5.2,no=floor(s),head=(s-no)*1.5-.24;
  for(let j=0;j<rows;j++){for(let i=0;i<cols;i++){const x=(i+.5)/cols,near=max(0,1-abs(x-head)/.17),v=j*th;q(ART,x0+i*cw+.8,y1-rise+v*vy,-z+2+v*vz,cw-1.6,0,0,0,(th-1.8)*vy,(th-1.8)*vz,1.4);u0(TILE[(i*17+j*29)%96]);A(WH);B([.05,.42,.62],.56*(1-near))}
   SLAB.forEach((o,m)=>{if(o.r!==j||ph&&!SMALL.has(m))return;const mine=o.o===(no&1),at=ph?SMALL.get(m):o.x,up=mine?clamp((head-at+.02)/.17):1-clamp((head-at+.20)/.14),e=mine?E.back(up):E.move(up);if(e<=.01)return;
   const bw=ph?29:min(41,w*.12),bz=ph?8:11,X=clamp(x0+at*w-bw/2,x0+4,x1-bw-4),v=(j+.62)*th,Y=y1-rise+v*vy,Z=-z+2+v*vz,hh=(Y-dn(y0+(ph?8:13),Z))*o.h*min(e,1.03),K=T['x'+o.n];
   shade(X,Y-.5,Z-bz,bw,bz,8,.7*min(1,e*2),NIGHT);q(PLAIN,X,Y-hh,Z-bz,bw,0,0,0,0,bz);A(SKY[8]);B(WH);q(PLAIN,eyeAt[0]>X+bw?X+bw:X,Y-hh,Z-bz,0,0,bz,0,hh,0);A(SKY[7]);B(SKY[5]);q(PLAIN,X,Y-hh,Z,bw,0,0,0,hh,0);A(WH);B(hx('#CFE2EC'));if(K&&hh>22){const c=min(ph?.62:.92,(bw-6)/K.w);word('x'+o.n,X+(bw-K.w*c)/2,Y-hh+(ph?4:7)+K.b*c,Z+.4,DEEP,seg(e,.22,.5,'lin'),c)}})}},
 /* cards that write themselves. A finished one steps back and the next comes up in front of it */
 write(r,z,t){const[x0,y0,x1,y1]=r,X=(x0+x1)/2-cardW/2,lean=.26,cy=cos(lean),sy=sin(lean),N=CARD.length;if(!N)return;const G=CARD.reduce((a,c)=>a+c.secs+2.7,0);let u=mod(t+2.6,G),i=0,no=floor((t+2.6)/G)*N;while(u>CARD[i].secs+2.7){u-=CARD[i].secs+2.7;i++;no++}
  const come=E.move(clamp(u/.75));for(let m=2;m>=0;m--){const c=CARD[mod(no-m,N)],back=m-1+come,sl=max(0,back),up=m?0:(1-come)*(cardH+30),tint=mix3(WH,SKY[7],.42*min(1.6,sl));if(back>1.98)continue;
   const Y=v=>y1-4-sl*(ph?3:4)+up-(cardH-v)*cy,Z=v=>-10-sl*(ph?9:13)-(cardH-v)*sy,xs=sl*(ph?4:8);
   if(!m)shade(X,y1-.5,-26,cardW,14,12,.7*come,NIGHT);q(SHADE,X+xs-10,Y(-8),Z(-8)-3,cardW-2*xs+20,0,0,0,(cardH+18)*cy,(cardH+18)*sy,4);A(NIGHT,.34);P(10);
   q(PLAIN,X+xs,Y(0),Z(0),cardW-2*xs,0,0,0,cardH*cy,cardH*sy,5);A(tint);B(m?tint:hx('#F4F7F9'));if(sl>1.02)continue;
   c.lines.forEach((l,j)=>{const K=T[`s${mod(no-m,N)}-${j}`],w0=u-.34;if(!K)return;const p=m?1:clamp((w0-l.a)/(l.b-l.a)),V=l.y+(l.h-K.h)/2,ink=a=>{q(WORD,X+l.x,Y(V),Z(V)+.6,K.w,0,0,0,K.h*cy,K.h*sy);u0(K.r);A(l.big?INK:GR,a)};if(p<1)ink(.13);if(p>0){ink(1);P(0,p<1?p:0)}
    if(!m&&w0>=l.a&&(j===c.lines.length-1||w0<c.lines[j+1].a)){const cv2=V+K.h*.08,al=p<1||w0*1.7%1<.6?1:0;q(PLAIN,X+l.x+K.w*p+1.5,Y(cv2),Z(cv2)+.7,1.9,0,0,0,K.h*.82*cy,K.h*.82*sy);A(SKY[3],al);B(SKY[3],al)}})}},
 /* the raw take and the finished Reel, the same second of both, with a line sweeping between them */
 edit(r,z,t){const[x0,y0,x1,y1]=r,h=min(y1-y0-(ph?22:30),(x1-x0-(ph?14:16))*16/9),w=h*9/16,X=(x0+x1)/2-w/2,Y=y1-4-h,Z=-z*.40,c=6.6,f=mod(t+1.2,c)/c,u=f<.5?E.move(clamp(f*3.1-.28)):1-E.move(clamp((f-.5)*3.1-.28)),x=w*lerp(.115,.885,u);
  stand(X,Y,Z,w,0,w,h,DONE,y1);u1(RAW);B(hx('#1199D7'),1);P(x,ph?1.2:1.7)},
 /* five whole Reels in a shallow curve */
 faceless(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,h=min(y1-y0-(ph?20:34),(W-(ph?26:44))/5.25*16/9),w=h*9/16,gap=(W-5*w)/5.8;for(const i of[2,1,3,0,4]){const o=i-2,a=-o*.085,Z=-z*.62+o*o*(ph?4.5:8.5),X=(x0+x1)/2+o*(w+gap),ux=cos(a)*w,uz=-sin(a)*w;stand(X-ux/2,y1-4-h,Z-uz/2,ux,uz,w,h,FAC[i],y1)}},
 /* two curved rows of graphics, one drifting each way */
 kit(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,h=(y1-y0-(ph?22:34))/2,w=h*302/220,R=W*.74,gp=ph?6:9,st=(w+gp)/R,X=(x0+x1)/2;for(let j=0;j<2;j++)for(let i=0;i<6;i++){const a=mod(i*st+(j?1:-1)*t*.05+j*st*.5+3*st,6*st)-3*st;if(abs(a)>1.2)continue;const cz=-z+6+R*(1-cos(a)),cx=X+R*sin(a),ux=cos(a)*w,uz=sin(a)*w,Y=dn(y0+(ph?7:13)+j*(h+gp-1),-z*.62);q(SHADE,cx-ux/2-6,Y-1,cz-uz/2-3,ux+12,0,uz,0,h+15,0,5);A(NIGHT,.5);P(7);q(FILM,cx-ux/2,Y,cz-uz/2,ux,0,uz,0,h,0,ph?3.5:5);u0(GRA[j*6+i]);A(WH)}},
 /* one Reel changing brand, and the three things that change with it */
 brand(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,h=y1-y0-(ph?18:30),w=h*9/16,c=2.15,s=t/c+.4,no=floor(s),f=(s-no)*c,i=mod(no,5),o=mod(no-1,5),cw=min(ph?70:88,W-w-(ph?36:44)),gp=ph?5:7,ch=(h-2*gp)/3,gap=(W-w-cw)/2.9,X=x0+gap,Y=y1-4-h,Z=-z*.42,e=E.move(clamp(f/.62)),cx=X+w+gap*.9;
  stand(X,Y,Z,w,0,w,h,VAU[o],y1);u1(VAU[i]);B(BR[i].c[0],e>0&&e<1?1:0);P(e*(w+6)-3,1.3);
  for(let j=0;j<3;j++){const u=E.move(clamp((f-.22-j*.09)/.55)),a=u*PI,on=u>.5?i:o,sg=u>.5?-1:1,vy=cos(a)*sg*ch,vz=sin(a)*sg*ch*.6,my=Y+j*(ch+gp)+ch/2,oy=my-vy/2,oz=Z+4-vz/2,N=BR[on];if(j===2)shade(cx+3,y1-.4,Z-4,cw-6,10,8,.7,NIGHT);
   if(!j){q(PLAIN,cx,oy,oz,cw,0,0,0,vy,vz,ph?5:8);A(N.c[0]);B(N.c[0]);const d=min(14,ch*.32);for(let m=1;m<3;m++){q(PLAIN,cx+cw-(3-m)*(d+4)-4,oy+vy*(1-(d+7)/ch),oz+vz*(1-(d+7)/ch)+.4,d,0,0,0,vy*d/ch,vz*d/ch,d/2);A(N.c[m]);B(N.c[m])}}
   else if(j===1){q(PLAIN,cx,oy,oz,cw,0,0,0,vy,vz,ph?5:8);A(WH);B(hx('#F6F8FA'));const m=ch*.94;q(ART,cx+(cw-m)/2,oy+vy*.03,oz+vz*.03+.4,m,0,0,0,vy*.94,vz*.94);u0(AA[on]);A(N.c[0]);P(1)}
   else{q(CORNER,cx,oy,oz,cw,0,0,0,vy,vz,ph?5:8);A(WH);B(N.c[0]);P(cw*.28,ch*.28,N.r*(ph?.8:1.3),ph?1.4:1.9)}}},
 /* the days go by, and each one fills with posts, a tile for every platform that got one. Which got one on which day is a real week, 14 to 20 December */
 week(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,H=y1-y0,head=ph?22:27,rows=6,ch=(H-head-(ph?8:13))/rows,cw=ph?33:46.5,v=t/1.8+2.4,Z=-z*.55,sc=1-Z/eyeAt[2];
  for(let c=floor(v)-1;c<=v+W/cw+1;c++){const X=x0+(c-v)*cw,day=mod(c,7),got=GOT[day],x=(X-x0)/W,K=T['d'+day];if(K)word('d'+day,ax(X+(cw-K.w)/2,Z),dn(y0+(ph?16:20),Z),Z,WH,min(clamp((X+(cw-K.w)/2-x0)/9),clamp((x1-X-(cw+K.w)/2)/9)),sc);
   for(let p=0;p<rows;p++){const Y=y0+head+p*ch,w0=cw-(ph?4:5),h0=ch-(ph?3:4),a=clamp((.93-x-p*.030-(p*7%5)*.013)/.13),e=E.out(a);q(PLAIN,ax(X+(cw-w0)/2,Z-7),dn(Y+1,Z-7),Z-7,w0*sc,0,0,0,h0*sc,0,ph?4:5.5);A(WH,.11);B(WH,.11);if(!got[p]||a<=0)continue;const s=lerp(1.45,1,e)*sc,zz=lerp(-9,Z,e),w=w0*s,h=h0*s,xx=ax(X+cw/2,zz)-w/2,yy=dn(Y+ch/2-1,zz)-h/2,f=seg(a,0,.35,'lin');q(SHADE,xx-3,yy-1,zz-3,w+6,0,0,0,h+8,0,6);A(NIGHT,.45*e);P(4);plain(xx,yy,zz,w,h,WH,f,(ph?4:5.5)*s);const l=min(h*.72,15.5);mark(PLAT[p],xx+(w-l)/2,yy+(h-l)/2,zz+.4,l,f)}}},
 /* the five Reels from the weekly review further up, as tall as their views, then as their leads. The one with the most views goes to the back of the line, and the one to make again gets the tick */
 next(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,H=y1-y0,c=8.4,f=mod(t+7.6,c),st=(W-14)/5,bw=st*.72,cvw=min(st*.57,37),cvh=cvw*16/9,Z=-z*.5,top=y1-dn(y0+(ph?8:10),Z)-cvh,go=E.move(clamp((f-3.1)/1.05))-E.move(clamp((f-7.3)/1.05)),arc=sin(PI*go),O=[];
  for(let i=0;i<5;i++)O.push({i,x:lerp(i,ER[i],go),hh:lerp(VW[i]/VW[0],EM[i]/EM[3],go)*(top-(ph?7:11))+(ph?7:11),z:Z+(i===3?28:i===0?-26:0)*arc});O.sort((a,b)=>a.z-b.z);
  /* the switch from that section, small */
  {const V=T.views,M=T.leads;if(V&&M){const zz=Z-15,sc=1-zz/eyeAt[2],pw=max(V.w,M.w)+(ph?(k<.95?7:8):17),h=ph?19:25,X=x1-(ph?6:13)-2*pw,Y=y0+(ph?9:13),u=E.move(clamp((f-2.95)/.45))-E.move(clamp((f-7.15)/.45));q(PLAIN,ax(X,zz),dn(Y,zz),zz,2*pw*sc,0,0,0,h*sc,0,h*sc/2);A(NIGHT,.34);B(NIGHT,.34);const g=ph?(k<.95?1.6:2):2.5;q(PLAIN,ax(X+g+u*pw,zz),dn(Y+g,zz),zz+.3,(pw-2*g)*sc,0,0,0,(h-2*g)*sc,0,(h/2-g)*sc);A(WH);B(WH);[V,M].forEach((K,m)=>{const on=m?u:1-u;word(m?'leads':'views',ax(X+m*pw+(pw-K.w)/2,zz),dn(Y+h/2+K.z*.355,zz),zz+.6,mix3(WH,DEEP,clamp(on*1.6-.3)),1,sc)})}}
  for(const o of O){const X=x0+7+o.x*st+(st-bw)/2,Y=y1,best=o.i===3,w=best?0:go,m=(c,k)=>mix3(c,SKY[5],w*k),bz=ph?8:12;shade(X,y1-.4,o.z-bz,bw,bz,9,.7,NIGHT);q(PLAIN,X,Y-o.hh,o.z-bz,bw,0,0,0,0,bz);A(m(SKY[8],.5));B(m(WH,.5));q(PLAIN,eyeAt[0]>X+bw?X+bw:X,Y-o.hh,o.z-bz,0,0,bz,0,o.hh,0);A(m(SKY[7],.6));B(m(SKY[5],.6));q(PLAIN,X,Y-o.hh,o.z,bw,0,0,0,o.hh,0);A(m(WH,.72));B(m(hx('#C4DCE8'),.8));
   const cx=X+(bw-cvw)/2,cy=Y-o.hh-cvh;q(ART,cx,cy,o.z-bz*.4,cvw,0,0,0,cvh,0,cvw*.075);u0(REEL[o.i]);A(WH);if(best){const g=E.back(clamp((f-4.25)/.5))*(1-seg(f,7.2,7.45,'lin'));if(g>.02){const d=(ph?16:23)*g,X1=cx+cvw-d*.62,Y1=cy-d*.30,K=T.tick;plain(X1,Y1,o.z+1,d,d,WH,1,d/2);plain(X1+1.6*g,Y1+1.6*g,o.z+1.2,d-3.2*g,d-3.2*g,SKY[2],1,d/2-1.6*g);if(K){q(WORD,X1+1.6*g,Y1+1.6*g,o.z+1.5,d-3.2*g,0,0,0,d-3.2*g,0);u0(K.r);A(WH)}}}}}
};
/* views, leads, and where each stands by leads (the same numbers as sec-weekly.js) */
const VW=[111527,74415,63228,46395,2381],EM=[36,325,156,329,4],ER=[3,1,2,0,4];
/* which platforms got a post on which day (data/post.js, already on the page) */
const GOT=[...Array(7)].map((_,d)=>PLAT.map((_,p)=>!window.POST_WEEK||POST_WEEK.some(r=>r[0]===d&&r[1]===p)));

/* ---- the three parts ---- */
const uB=new Float32Array(24),uO=new Float32Array(12),uE=new Float32Array(18);let eye=[0,0,2000],eyeAt=[0,0,0],LIT=1;
const part=(i,ux,uz,wx,wz,ox,oz)=>{uB.set([ux,uz,wx,wz],i*4);uO.set([ox,oz],i*2);const x=eye[0]-ox,z=eye[2]-oz;uE.set([x*ux+z*uz,eye[1],x*wx+z*wz],i*3)};
const use=i=>{pt=i;eyeAt=[uE[i*3],uE[i*3+1],uE[i*3+2]]};
const LID=[hx('#DFE5EB'),hx('#C8D1DC')],FACE=[WH,hx('#F1F4F8')],EDGE=[hx('#E6EBF0'),hx('#CFD8E1')];
const mul=(c,m)=>c.map(v=>v*m),mix3=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],u));
/* the flat front, with the openings cut out of it, their labels under them and the blue base */
const front=(i,x0,x1)=>{const l=lum(uB[i*4+2],uB[i*4+3]),cs=L.cells.filter(c=>c.p===i),z=L.fs;cl=null;q(PLATE,x0,0,0,x1-x0,0,0,0,L.h,0);A(mul(FACE[0],l));B(mul(FACE[1],l));P(cs[0].at,cs.length);
 for(const c of cs){const[a,,,y]=c.r,lh=z*1.17,two=c.say.length>1||c.under,base=j=>y+c.lip/2+z*.345+(two?(j-.5)*lh:0);c.say.forEach((s,j)=>word(c.id+j,a+2,base(j),.7,INK));if(c.under)word('tag',a+2,base(1),.7,DEEP)}
 /* the band along the foot: one strip, bent with the three parts */
 const tot=L.plain?2*L.hw:2*L.hw+2*L.ww,g0=(L.plain||i===1?0:i===0?L.ww:L.ww+2*L.hw)/tot,g1=g0+(x1-x0)/tot,y=L.h-L.base;q(PLAIN,x0,y-3.2,.5,x1-x0,0,0,0,3.2,0);A(DEEP,0);B(DEEP,.12);q(BAND,x0,y,2.2,x1-x0,0,0,0,L.base,0);A([1,l,0]);P(g0,g1,L.plain||i===1?1:0,L.plain||i===2?1:0);
 if(!i&&T.name){const w=T.name.w,m=ph?24:30,gp=ph?8:11,X=-(w+m+gp)/2;mark('mark',X,y+(L.base-m)/2,3,m);word('name',X+m+gp,y+L.base/2+T.name.z*.345,3,WH)}};
/* standing still (someone who's asked for less movement), each compartment shows its own best moment */
const REST=6,BEST={research:2.2,write:2.3,brand:5};
/* the lights come on from the middle out as it opens, and go off as it shuts */
const inside=(i,z,t)=>{for(const c of L.cells)if(c.p===i){cl=c.r;room(c.r,z);DO[c.id](c.r,z,still&&BEST[c.id]||t);const[x0,y0,x1,y1]=c.r,far=abs((x0+x1)/2)/(L.hw+L.ww),on=E.move(clamp((LIT-far*.45)/.55));if(on<.995){q(PLAIN,x0,y0,-.1,x1-x0,0,0,0,y1-y0,0);A(NIGHT,(1-on)*.62);B(NIGHT,(1-on)*.62)}}cl=null};
const lid=(x0,x1,z)=>{q(PLAIN,x0,0,-z,x1-x0,0,0,0,0,z);A(LID[1]);B(LID[0])};
const end=(i,x,z,s)=>{const l=lum(uB[i*4]*s,uB[i*4+1]*s);q(PLAIN,x,0,-z,0,0,z,0,L.h,0);A(mul(EDGE[0],l));B(mul(EDGE[1],l))};
/* a wing: its top, whichever end shows, and either its compartments or its outside, which carries half of the mark: shut the doors and it's whole */
const wing=(i,t,shut)=>{use(i);const s=i===1?-1:1,x0=s<0?-L.ww:0,x1=s<0?0:L.ww;lid(x0,x1,L.d);if(eyeAt[0]>x1&&!(shut&&s>0))end(i,x1,L.d,1);if(eyeAt[0]<x0&&!(shut&&s<0))end(i,x0,L.d,-1);
 if(eyeAt[2]>0){if(L.plain){const l=lum(uB[i*4+2],uB[i*4+3]);plain(x0,0,0,x1-x0,L.h,mul(FACE[0],l),1,0,mul(FACE[1],l))}else{inside(i,L.d-5,t);front(i,x0,x1)}}
 else if(eyeAt[2]<-L.d){const l=lum(-uB[i*4+2],-uB[i*4+3]),z=-L.d;plain(x0,0,z,x1-x0,L.h,mul(FACE[0],l),1,0,mul(FACE[1],l));const K=T.EMB;if(K){const m=L.mark,y=(L.by-m)/2+(ph?0:4),r=K.r,left=s<0;for(const[o,c]of[[-1.1,'#CDD7E1'],[1.2,'#FFFFFF'],[0,'#E7ECF1']]){q(WORD,left?x0+m/2:x1,y+o,z-.3,-m/2,0,0,0,m,0);u0([r[0]+(left?0:r[2]/2),r[1],r[2]/2,r[3]]);A(mul(hx(c),l))}}
  if(shut)plain(s<0?x0:x1-1.1,0,z-.4,1.1,L.h,DEEP,.16)}};

/* ---- the story ---- */
/* it opens as you arrive, stays open, shuts, is wrapped, and opens again */
const T0=1.15,story=t=>{const HOLD=L.hold,SHUT=HOLD+1.45,OFF=SHUT+3.1,AGAIN=OFF+.25,END=AGAIN+1.35,s=t<END?t:T0+mod(t-T0,END-T0),o={};
 if(s<T0){o.l=o.r=lerp(ph?.5:.56,0,E.out(clamp(s/T0)));o.lit=clamp((s-.12)/.85)}else if(s<AGAIN){o.l=E.move(clamp((s-HOLD)/1.32));o.r=E.move(clamp((s-HOLD-.11)/1.32));o.lit=1-clamp((s-HOLD)/.7)}else{o.r=1-E.move(clamp((s-AGAIN)/1.2));o.l=1-E.move(clamp((s-AGAIN-.09)/1.2));o.lit=clamp((s-AGAIN-.5)/.75)}
 o.in=E.move(clamp((s-SHUT)/.82));o.out=E.move(clamp((s-OFF)/.6));o.shut=s>=HOLD+1.43&&s<=AGAIN;o.turn=(seg(s,HOLD+.3,SHUT+.8)-seg(s,OFF-.1,AGAIN+.9))*.10*cos((s-SHUT)*.72);o.near=seg(s,HOLD+.35,SHUT+.35,'out')-seg(s,AGAIN-.1,AGAIN+.75);return o};

/* without motion nothing redraws it, so whatever arrives late asks for one */
const again=()=>{if(still)draw(REST,0)};
let px=0,to=0,wait=false,moved=-1e4,off=0,sent=null;
const F0=film(phone()?'media/deal-films-s.mp4':'media/deal-films.mp4',sec,{poster:phone()?'media/deal-films-s.webp':'media/deal-films.webp',near:1100});F0.onposter=again;
const draw=(t,dt)=>{if(!W)return;/* it doesn't shut on someone who's moving over it, or who has only part of it on a phone's screen */const was=story(t-off);if(dt&&!was.l&&!was.r&&(wait||performance.now()-moved<1400))off+=dt;const o=story(t-off);px+=(to-px)*(1-Math.exp(-dt*3.2));
 const f=F0.src;if(F0.fresh&&f){F0.fresh=false;if(f instanceof HTMLVideoElement)load(0,f,false);else if(sent!==f){sent=f;pic(f.src,b=>{if(F0.src!==f)return;load(0,b,false);again()})}}
 n=0;cl=null;LIT=o.lit;const both=max(o.l,o.r),sw=max(sin(PI*o.l),sin(PI*o.r)),dr=still?0:sin(t*.42)*(1-o.near),D=L.eye[2];
 const pz=-L.push*sw-L.rest*E.move(clamp((both-.15)/.85)),far=1/(1-pz/D),pan=L.foot?lerp(L.h,L.foot,both)-L.eye[1]-(L.h-L.eye[1])*far:L.sink*both-6*sw-L.eye[1]*(1-far);
 eye=[L.eye[0]+(ph?0:px*150+dr*46),L.eye[1],D];const fi=o.turn+(ph?0:dr*.011-px*.02),c=cos(fi),s=sin(fi),thR=lerp(L.open,PI,o.r),thL=lerp(L.open,PI,o.l),rot=(x,z)=>[c*x+s*z,-s*x+c*z];
 part(0,c,-s,s,c,0,pz);{const u=rot(cos(thL),-sin(thL)),w=rot(sin(thL),cos(thL)),a=rot(-L.hw,0);part(1,u[0],u[1],w[0],w[1],a[0],a[1]+pz)}{const u=rot(cos(thR),sin(thR)),w=rot(-sin(thR),cos(thR)),a=rot(L.hw,0);part(2,u[0],u[1],w[0],w[1],a[0],a[1]+pz)}
 const doors=!L.plain||both>.002;if(both>.5!==shutNow)view.classList.toggle('deal-shut',shutNow=!shutNow);
 /* shadows on the floor */
 use(0);shade(-L.hw-2,L.h-.5,-L.D,2*L.hw+4,L.D+8,30,.34);if(doors){use(1);shade(-L.ww,L.h-.5,-L.d,L.ww,L.d+4,26,.30);use(2);shade(0,L.h-.5,-L.d,L.ww,L.d+4,26,.30)}
 /* the two it runs in. On a laptop they've been standing behind the doors the whole time */
 if(both>.12){const N=L.block;for(const[i,sg,key]of[[3,-1,'chatgpt'],[4,1,'claude']]){const a=-sg*lerp(.05,.16,o.near),{w,h,d}=N;part(i,cos(a),-sin(a),sin(a),cos(a),sg*N.x*lerp(N.from,1,o.near),pz+lerp(-150,64,o.near));use(i);const l=lum(sin(a),cos(a)),y=L.h-h;shade(-w/2,L.h-.5,-d,w,d,20,.38);q(PLAIN,-w/2,y,-d,w,0,0,0,0,d);A(LID[1]);B(LID[0]);for(const e of[-1,1])if(e*eyeAt[0]>w/2){q(PLAIN,e*w/2,y,-d,0,0,d,0,h,0);A(EDGE[1]);B(mul(EDGE[1],.94))}plain(-w/2,y,0,w,h,mul(FACE[0],l),1,0,mul(FACE[1],l));mark(key,-N.logo/2,y+h*.17,.6,N.logo);const K=T['n-'+key];if(K)word('n-'+key,-K.w/2,L.h-h*.155,.6,INK)}}
 use(0);lid(-L.hw,L.hw,L.D);if(eyeAt[0]>L.hw)end(0,L.hw,L.D,1);if(eyeAt[0]<-L.hw)end(0,-L.hw,L.D,-1);if(!o.shut){inside(0,L.D-6,t);front(0,-L.hw,L.hw)}
 if(doors){wing(1,t,o.shut);wing(2,t,o.shut)}
 /* the band, rolled round it */
 if(o.in>0&&o.out<1){use(0);const z=L.d+2.5,X0=-L.hw-3,X1=L.hw+3,a=lerp(X0,X1,o.out),e=lerp(X0,X1,o.in),bh=L.bh,y=L.by;for(const sg of[-1,1])if(sg*eyeAt[0]>L.hw+3&&(sg>0?o.in>.98:o.out<.02)){q(BAND,sg*(L.hw+3),y,-L.D-2,0,0,L.D+z+2,0,bh,0);A([1,.80,0]);P(sg>0?1:0,sg>0?.9:0,0,0)}
  q(SHADE,a-4,y-4,z-1,e-a+8,0,0,0,bh+16,0,3);A(DEEP,.26);P(8);q(BAND,a,y,z,e-a,0,0,0,bh,0);A([1,1,0]);P((a-X0)/(X1-X0),(e-X0)/(X1-X0),.8,.8);
  const K=T.NAME;if(K){const m=ph?48:74,gp=ph?12:21,w=K.w+m+gp,x=-w/2,show=(X,w0,key,Y,h0,own)=>{const lo=clamp((a-X)/w0),hi=clamp((e-X)/w0);if(hi<=lo)return;const r=T[key].r;q(WORD,X+w0*lo,Y,z+.6,w0*(hi-lo),0,0,0,h0,0);u0([r[0]+r[2]*lo,r[1],r[2]*(hi-lo),r[3]]);A(WH);P(own)};show(x,m,'MARK',y+(bh-m)/2,m,1);show(x+m+gp,K.w,'NAME',y+bh/2+K.z*.345-K.b,K.h,0)}
  for(const[v,X]of[[o.in,e],[o.out,a]])if(v>0&&v<1){const w=36*min(1,(1-v)*9);q(ROLL,X-w/2,y-3,z+16,w,0,0,0,bh+6,0,3);A(WH)}}
 /* and out it goes */
 const oy1=oy+k*pan;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4fv(un.uB,uB);gl.uniform2fv(un.uO,uO);gl.uniform3fv(un.uE,uE);gl.uniform1f(un.uD,D);gl.uniform1f(un.uR,ph?4:6);gl.uniform3f(un.uX,2*k/W,2*(W/2+k*eye[0])/W-1,eye[0]);gl.uniform3f(un.uY,2*k/H,2*(oy1+k*eye[1])/H-1,eye[1]);
 gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf.subarray(0,n*F));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)};

/* ---- sizes: read when the window changes, never while it runs ---- */
const fit=()=>{ph=phone();L=ph?PHO:LAP;k=view.clientHeight/L.h;W=cv.clientWidth;H=cv.clientHeight;dpr=min(devicePixelRatio||1,ph?2:1.75);oy=-cv.offsetTop;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
 /* where the openings are, for the front that has them cut out of it */
 let i=0;const hs=new Float32Array(40);for(const p of[0,1,2]){let at=i;for(const c of L.cells.filter(c=>c.p===p)){hs.set(c.r,i*4);c.at=at;i++}}gl.uniform4fv(un.uH,hs);sheet()};
let rs=0;const re=()=>{cancelAnimationFrame(rs);rs=requestAnimationFrame(()=>{if(cv.clientWidth!==W||cv.clientHeight!==H||phone()!==ph)fit();again()})};
fit();clock(sec,draw,{rest:REST});addEventListener('resize',re);document.fonts.ready.then(()=>Promise.all(['400 20px "Inter Tight"','400 14px Inter'].map(f=>document.fonts.load(f)))).then(()=>{sheet();again()});
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();pic('media/deal-art.webp',b=>{load(1,b,true);again()})},{rootMargin:'1800px'}).observe(sec);
if(!still){if(matchMedia('(hover:hover)').matches){let lx=0,ly=0;view.addEventListener('pointermove',e=>{to=clamp(e.clientX/innerWidth*2-1,-1,1);if(abs(e.screenX-lx)+abs(e.screenY-ly)>2)moved=performance.now();lx=e.screenX;ly=e.screenY});view.addEventListener('pointerleave',()=>{to=0;moved=-1e4})}
 else new IntersectionObserver((es,_,e=es[es.length-1])=>{wait=ph&&e.intersectionRatio<.62},{threshold:[.5,.62,.75]}).observe(view)}
})();
