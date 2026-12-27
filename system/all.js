/* Made by build.py from data/cut.js, data/post.js, sec-scan.js, sec-cut.js, sec-tweak.js, sec-wall.js, sec-brand.js, sec-more.js, sec-less.js, sec-post.js, sec-weekly.js, sec-deal.js, sec-shut.js, page.js, /kit/hover.js. Change those, not this. */
try{
(()=>{const nav=SY.$('#nav'),blue=SY.$$('[data-blue]'),white=SY.$$('#tweak,#brand2'),end=SY.$('#close,#shut');let last=0,up=0;
 const look=()=>{const y=scrollY,on=blue.some(e=>{const r=e.getBoundingClientRect(),h=e.dataset.blue?+e.dataset.blue:1;return r.top+(+e.dataset.from||0)*innerHeight<34&&r.top+r.height*h>34});nav.classList.toggle('up',on);nav.classList.toggle('wh',white.some(e=>{const r=e.getBoundingClientRect();return r.top<-90&&r.bottom>120}));nav.classList.toggle('bare',on||y<10);
  if(y>last+6)up=0;else if(y<last-6)up=1;last=y;const busy=[...document.querySelectorAll('[data-stage]')].some(e=>{const r=e.getBoundingClientRect();return r.top<-40&&r.bottom>innerHeight*(+e.dataset.stage||1)});
  const shut=end&&end.getBoundingClientRect().top<-40;   /* the closing section has its own button and logo, so the bar stays away there: it used to land on the headline */
  nav.classList.toggle('solid',on&&busy&&y>=10);   /* scrolling back up over a picture: white on solid blue, so nothing shows through it */
  nav.classList.toggle('away',(shut||(busy&&!up))&&!nav.contains(document.activeElement))};
 addEventListener('scroll',look,{passive:true});addEventListener('resize',look);look();
 SY.$$('video[data-src]').forEach(SY.watch);
 {const Q=[],tell=id=>window.aotpEvent?window.aotpEvent('scroll','#'+id):Q.push(id),o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){o.unobserve(e.target);tell(e.target.id)}}),{rootMargin:'-40% 0px'});
 SY.$$('main>section[id]:not(#open),body>footer').forEach(s=>o.observe(s));addEventListener('load',()=>setTimeout(()=>{if(window.aotpEvent)Q.splice(0).forEach(tell)},500))}
 SY.$$('[data-buy]').forEach(b=>b.addEventListener('click',()=>{if(window.AOTPKit)return window.AOTPKit.buy(b);const n=SY.$('[data-buynote]',b.closest('[data-buybox]')||document)||SY.$('#buynote');if(n){n.hidden=false;n.textContent="The checkout isn't open yet. Please check back soon."}}));
})();
}catch(e){setTimeout(()=>{throw e})}
try{
(()=>{
const box=document.getElementById('hover');if(!box)return;
const WAIT=1500,go=box.querySelector('a'),more=box.querySelector('button'),root=document.documentElement,H=()=>innerHeight;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,tall=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)');
const buy=[...document.querySelectorAll('[data-buy]')],own=[...document.querySelectorAll(`a[href="${go.getAttribute('href')}"]`)].filter(e=>!e.closest('#hover,header')).concat(buy),foot=document.querySelector('body>footer');
const seen=e=>{const r=e.getBoundingClientRect();if(!r.width||r.bottom<8||r.top>H()-8||getComputedStyle(e).visibility!=='visible')return false;let o=1;for(let n=e;n&&n!==root;n=n.parentElement)o*=+getComputedStyle(n).opacity;return o>.4};
const corner=()=>{const on=!own.some(seen);go.classList.toggle('on',on);root.classList.toggle('hovering',on)};

const stops=()=>{const y=scrollY,h=H(),S=[];document.querySelectorAll('main>section,body>footer').forEach(s=>{const top=s.getBoundingClientRect().top+y,end=top+s.offsetHeight,hold=!still&&s.querySelector('[data-stops]');
  if(hold){let a=hold.parentElement.getBoundingClientRect().top+y;for(let e=hold.previousElementSibling;e;e=e.previousElementSibling)a+=e.offsetHeight;(tall.matches&&hold.dataset.stopsTall||hold.dataset.stops).split(' ').forEach(z=>S.push(a+z*h));return}
  let c=top;S.push(c);while(c+h<end-h*.2)S.push(c=Math.min(c+h*.85,end-h))});
 return S.sort((a,b)=>a-b)};
const next=()=>{const y=scrollY,max=root.scrollHeight-H(),t=stops().find(v=>v>y+H()*.06);return t===undefined||Math.min(t,max)<y+12?null:Math.min(t,max)};

const things=()=>{const h=H(),out=[],g=document.createRange(),got=new Map([[root,{o:1,b:[-1e6,-1e6,1e6,1e6]}]]);
 const box=e=>{let v=got.get(e);if(v)return v;const p=box(e.parentElement),c=getComputedStyle(e);v={o:p.o*c.opacity,b:p.b,on:c.visibility==='visible'&&(!e.checkVisibility||e.checkVisibility())};if(c.overflowX!=='visible'){const r=e.getBoundingClientRect();v.b=[Math.max(p.b[0],r.left),Math.max(p.b[1],r.top),Math.min(p.b[2],r.right),Math.min(p.b[3],r.bottom)]}got.set(e,v);return v};
 const add=(r,e,word)=>{if(r.bottom<h*.45||r.top>h||r.width<2)return;const v=box(e),q=[Math.max(r.left,v.b[0]),Math.max(r.top+(word?r.height*.17:0),v.b[1]),Math.min(r.right,v.b[2]),Math.min(r.bottom,v.b[3]),word];if(v.on&&v.o>.3&&q[2]-q[0]>1&&q[3]-q[1]>1)out.push(q)};
 document.querySelectorAll('main>section,body>footer').forEach(s=>{const r=s.getBoundingClientRect();if(r.top>h||r.bottom<h*.45)return;const w=document.createTreeWalker(s,5);let n;while(n=w.nextNode()){
  if(n.nodeType===3){if(n.textContent.trim()&&!/^(SCRIPT|STYLE)$/.test(n.parentElement.tagName)){g.selectNodeContents(n);for(const q of g.getClientRects())add(q,n.parentElement,1)}}
  else if(/^(A|BUTTON|INPUT|TEXTAREA|SELECT|SUMMARY)$/.test(n.tagName)||'keep'in(n.dataset||{}))add(n.getBoundingClientRect(),n)}});
 return out};
const place=kept=>{const w=more.offsetWidth,h=more.offsetHeight,W=root.clientWidth,m=parseFloat(getComputedStyle(go).right)||16,all=things();document.querySelectorAll('body>[data-keep]').forEach(e=>{if(seen(e)){const r=e.getBoundingClientRect();all.push([r.left,r.top,r.right,r.bottom,1])}});if(go.classList.contains('on'))all.push([go.offsetLeft-6,go.offsetTop,W,H(),1]);
 const cost=(x,y)=>{let t=0;for(const r of all){const a=Math.min(r[2],x+w)-Math.max(r[0],x),b=Math.min(r[3],y+h)-Math.max(r[1],y);if(r[4]&&a>0&&b>0)return 1/0;t+=Math.max(0,Math.min(r[2],x+w+6)-Math.max(r[0],x-6))*Math.max(0,Math.min(r[3],y+h+6)-Math.max(r[1],y-6))}return t};
 if(kept&&cost(...kept)<=kept[2])return kept;let at=null,least=1/0;
 find:for(let y=H()-m-h;y>H()*.5;y-=4)for(const x of[W/2-w/2,m,W-m-w]){const c=cost(x,y);if(c<least){least=c;at=[x,y,c]}if(!c)break find}
 if(at){more.style.left=at[0]+'px';more.style.bottom=H()-at[1]-h+'px'}return at};

let last=performance.now(),tried=0,gone=false,run=0,moving=false,q=0,n=0,spot;
const hide=()=>{more.classList.remove('on')},busy=()=>buy.some(seen)||!!foot&&foot.getBoundingClientRect().top<H()||!!document.querySelector('dialog[open]')||!!document.activeElement&&!!document.activeElement.closest('form,input,textarea')||!!String(getSelection());
setInterval(()=>{if(document.hidden)return;if(!(n++%3))corner();if(more.classList.contains('on')){if(busy())hide();else if(!(n%4)&&!(spot=place(spot))){hide();gone=true}return} // gone: it had to make way, so it doesn't come back until they move
 const t=performance.now();if(moving||gone||t-last<WAIT||t-tried<400||busy()||next()===null)return;tried=t;if(spot=place())more.classList.add('on')},100);
addEventListener('scroll',()=>{last=performance.now();gone=false;if(!moving)hide();if(!q)q=requestAnimationFrame(()=>{q=0;corner()})},{passive:true});
for(const t of['pointerdown','keydown'])addEventListener(t,e=>{if(!more.contains(e.target)){last=performance.now();gone=false}},{passive:true});

const EV=['wheel','touchstart','keydown','mousedown'],off=()=>{run++;moving=false;EV.forEach(t=>removeEventListener(t,off));last=performance.now()};
more.addEventListener('click',()=>{const to=next();hide();if(to===null)return;if(still){scrollTo({top:to,behavior:'instant'});return}
 off();moving=true;const id=run,a=scrollY,t0=performance.now(),T=1000*Math.min(3.6,Math.max(1.1,.9+1.25*Math.abs(to-a)/H()));EV.forEach(t=>addEventListener(t,off,{passive:true}));
 requestAnimationFrame(function f(t){if(id!==run)return;const u=Math.min(1,Math.max(0,(t-t0)/T));scrollTo({top:a+(to-a)*(u<.5?2*u*u:1-2*(1-u)*(1-u)),behavior:'instant'});u<1?requestAnimationFrame(f):off()})});
corner();
})();
}catch(e){setTimeout(()=>{throw e})}
;(()=>{const Q=[()=>{try{
window.CUT={"tiles":[[1,1],[2,0],[1,1],[1,0],[1,1],[1,1],[2,0],[1,1],[1,0],[1,1],[4,0],[1,1],[1,0],[1,1],[2,2],[3,0],[1,2],[3,0],[1,1],[1,0],[2,2],[1,0],[1,2],[2,0],[1,1],[1,0],[2,2],[2,0],[1,2],[4,0],[1,1],[1,0],[1,2],[3,0],[1,2],[2,0],[1,2],[16,0],[1,1],[1,0],[1,1],[1,1],[2,0],[2,1],[1,0],[2,1],[1,0],[1,1],[2,2],[1,1],[2,0],[1,2],[1,0],[1,2],[1,0],[1,2],[2,0],[1,2],[2,0],[1,2],[3,0],[1,1],[1,0],[1,1],[2,2],[2,0],[1,1],[1,0],[1,2],[5,0],[2,2],[2,0],[1,2],[3,0],[3,1],[8,0],[3,1],[2,0],[1,1],[1,0],[2,2],[1,0],[1,2],[2,0],[1,2],[3,0],[1,1],[2,2],[1,0],[2,1],[1,0],[1,1],[1,0],[1,1],[4,0],[3,2],[1,0]],"order":[19,20,24,30,31,33,38,39,42,49,53,56,86,87,91,93,95,98,101,108,109,114,146,147,124,120,121,149,152,157,158,170,171,172],"at":[0.0,1.83,3.64,4.94,6.77,8.78,10.16,11.75,13.68,15.17,18.25,19.33,21.93,23.8,25.7,26.87,29.0,30.19,32.9,34.48,36.04,38.15,39.3,40.87,43.21,44.2,45.43,47.39,49.13,51.33,53.18,55.5,57.04,59.11,60.82],"raw":"00KB9D7NKB46537E8255F03505E4437GHCF5BGAB526723520069HJCCJDA8735BGFCDEA83AA08B879G830527F97GH76GEBEKBA7A6E41A954GBG210CF945002000000104A4I700000020113D3211010000G00feZaWbEA600000000LifXTQJLLB0ZgWZaSdcaVacXXcaTR22366000000000100000000000000000MegTaXXL0000000000000000000000000000000UdaTcZUPVH000000000F0TcdZMaaZUVSVbWOWRRF00000000000SfYbaWSM000000000000000000000bfcbUWPXVI07000000600GdbdaXRXWRTYaUWWNKC0000000000000000000003YeZaXVQ6000000000000000000000000000000000000000009YXfdTOB00000000H00ScXXTUWSUH000000000000000000000000000000008addZR10058000A30000000000070PbZZTWTSC0000000027100800620000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000HbWabWVZU900000000500RTTOK3KLE57dcYWYXZHA8210013E40002000000B08RJ0acdYVZWRH7BE3C64000710000abaaVWXbbUYXZaaUQI7460410034AJPIABJcX75FcadXXVaYVbVcbUSQQM230EF5DKJ864000000000000000000000ZdVaYXN200100000000XZSWVSTMD000000000000SaSZYXK3000199C00000000100C05QbaWWXWUE0H8100A500700000000000YdYXVXS6427I00000000000000002792011000TcVYSQYSTL00000H40000abXSWSR2000WYdXVSNSPXSSYZRPQI0000000082016000800000cdRXOM3000000500000eaSYSVRD000000000000000000000000000000000000000000000000000000XZaXWTUWUWVNRRWQJ00000000000000000000000PZeRYK0000000000000000000000000000000LSKQQTSSRRQPTKUPNSU00QUPSQQKLA00000000000000000000000000000000000000000000000000000000000000000000000000000010CU90OWZYQQN00B00VcXVTTVMKUXRUG000000000000000000000LOUTQLQH00000000000000VaXZSSQUTMPRUVVQB000000000000SRbVUPJ0000000000000000000000NfXYXTVPB000000000000000000000000000000cZTWVaV90F0CcYSUUVYWWNcUZXRSR20070000000LZbZZVSXUTTQP80QQPM70620000000YccVVSTSG80000000000LdedVSURPB000000000000000000000000000000000000000000abeeXTSZSUQPWUVUQVXHSSIA0UK300000CDB54","fin":"rvpuuovwvsqtutrvtsonsxzrtittmeqvytotuurnrorurorophrzuvwtqqngvwuvutqrqsonuvssrniekwytvtspnmqvtrrosqqndtywmwtvkdpvwsrrsqpkmvvxttsvutuuvytqnnninuvrpxtuooqttrsrqqphaqwroutwnlsuvsrvrsslowysttrvrfssxtspsoeqpsrosutmpmbuurovpspgsquwsvulornsnnoorssnkstyzqpttjhuqyqrwsrksttsqkqpsnkrntxusojnrwtrutqsplqwstotqtrvtqsxrvuqpqlwuxvxtsqrvrqpmtrrsmtvmnqpiesh","bars":10,"film":{"fps":30,"still":72,"n":195,"t0":11.767,"shots":[[0,0],[27,1],[58,0],[103,2],[142,0]],"pose":[0.8574,61.6,743.6,0.8577,61.4,743.5,0.8581,61.2,743.4,0.8584,61.0,743.3,0.8588,60.8,743.2,0.8591,60.6,743.1,0.8594,60.4,743.0,0.8598,60.3,743.0,0.86,60.1,742.9,0.8603,60.0,742.8,0.8606,59.8,742.8,0.8608,59.7,742.7,0.861,59.6,742.7,0.8612,59.5,742.6,0.8613,59.4,742.6,0.8615,59.3,742.6,0.8616,59.2,742.5,0.8617,59.2,742.5,0.8618,59.1,742.5,0.8618,59.1,742.5,0.8619,59.1,742.5,0.8619,59.0,742.5,0.862,59.0,742.4,0.862,59.0,742.4,0.862,59.0,742.4,0.862,59.0,742.4,0.862,59.0,742.4,1.0366,-38.4,439.0,1.042,-41.4,436.5,1.0472,-44.3,434.1,1.0515,-46.8,432.1,1.0549,-48.6,430.5,1.0574,-50.0,429.4,1.0593,-51.1,428.5,1.0607,-51.9,427.8,1.0618,-52.5,427.3,1.0626,-52.9,427.0,1.0633,-53.3,426.6,1.0638,-53.6,426.4,1.0642,-53.8,426.2,1.0646,-54.0,426.0,1.0649,-54.2,425.9,1.0651,-54.3,425.8,1.0652,-54.4,425.7,1.0654,-54.5,425.7,1.0654,-54.5,425.6,1.0655,-54.5,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,1.0655,-54.6,425.6,0.8475,67.1,747.7,0.8449,68.5,748.0,0.8423,70.0,748.2,0.8398,71.4,748.5,0.8366,73.2,749.0,0.8335,74.9,749.6,0.8304,76.6,750.1,0.827,78.6,750.9,0.8235,80.5,751.7,0.8201,82.4,752.5,0.8167,84.3,753.5,0.8132,86.2,754.5,0.8098,88.1,755.6,0.8067,89.9,756.7,0.8035,91.6,757.9,0.8004,93.4,759.1,0.7978,94.8,760.2,0.7952,96.3,761.3,0.7926,97.7,762.4,0.7907,98.8,763.3,0.7887,99.9,764.3,0.7868,101.0,765.2,0.7854,101.7,765.8,0.7841,102.5,766.4,0.7827,103.2,767.0,0.7819,103.7,767.3,0.7811,104.2,767.6,0.7803,104.6,767.8,0.7798,104.9,767.9,0.7793,105.1,767.9,0.7788,105.4,768.0,0.7786,105.5,768.0,0.7784,105.7,767.9,0.7781,105.8,767.9,0.778,105.9,767.8,0.7779,105.9,767.8,0.7778,106.0,767.7,0.7778,106.0,767.7,0.7777,106.0,767.6,0.7777,106.1,767.6,0.7777,106.1,767.6,0.7776,106.1,767.6,0.7776,106.1,767.6,0.7776,106.1,767.6,0.7776,106.1,767.6,1.0374,-38.9,-26.2,1.0407,-40.7,-28.5,1.0441,-42.6,-30.9,1.0474,-44.5,-33.2,1.0506,-46.2,-35.4,1.0536,-47.9,-37.5,1.0562,-49.4,-39.4,1.0586,-50.7,-41.0,1.0607,-51.9,-42.5,1.0625,-52.9,-43.8,1.0641,-53.8,-44.9,1.0654,-54.5,-45.8,1.0666,-55.2,-46.6,1.0677,-55.8,-47.4,1.0686,-56.3,-48.0,1.0694,-56.7,-48.6,1.0701,-57.1,-49.1,1.0708,-57.5,-49.5,1.0713,-57.8,-49.9,1.0719,-58.1,-50.3,1.0723,-58.3,-50.6,1.0727,-58.6,-50.9,1.0731,-58.8,-51.2,1.0734,-59.0,-51.4,1.0737,-59.1,-51.6,1.074,-59.3,-51.8,1.0742,-59.4,-52.0,1.0745,-59.5,-52.1,1.0747,-59.7,-52.3,1.0748,-59.8,-52.4,1.075,-59.8,-52.5,1.0751,-59.9,-52.6,1.0752,-60.0,-52.7,1.0754,-60.1,-52.8,1.0755,-60.1,-52.8,1.0755,-60.2,-52.9,1.0756,-60.2,-52.9,1.0757,-60.2,-53.0,1.0757,-60.3,-53.0,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9,0.8621,59.0,707.9]},"words":[[-0.6,0.502,[["and",-0.6],["textures",-0.442],["and",0.065]]],[0.24,1.394,[["3D",0.24],["mockups",0.554],["for",0.956]]],[1.079,2.005,[["your",1.079],["backgrounds.",1.2]]],[2.318,2.925,[["Three,",2.318]]],[2.592,3.938,[["Libraries.dev",2.592],["for",3.483]]],[3.622,5.058,[["glowing",3.622],["AI",4.06],["effects",4.357]]],[4.794,6.037,[["like",4.794],["thinking",5.005],["orbs",5.477]]],[5.721,6.649,[["and",5.721],["liquid",5.844],["metal.",6.107]]]]};
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
window.POST_WEEK=[[0,1,0,0,0],[0,5,1,1,0],[0,5,2,2,0],[0,0,3,3,0],[0,5,0,4,0],[0,3,4,5,0],[0,0,5,6,0],[0,3,5,7,0],[0,4,5,8,0],[0,2,5,9,0],[0,4,0,10,0],[0,0,0,11,0],[0,3,0,12,0],[0,2,0,13,0],[0,0,6,14,0],[1,0,7,0,0],[1,0,8,1,0],[1,1,5,2,0],[1,5,9,3,0],[1,5,10,4,0],[1,0,11,5,0],[1,0,12,6,0],[1,5,5,7,0],[1,0,13,8,0],[1,0,14,9,0],[1,0,15,10,0],[1,0,16,11,0],[1,2,13,12,0],[1,0,17,13,0],[2,0,18,0,0],[2,1,16,1,0],[2,5,19,2,0],[2,5,4,3,0],[2,0,20,4,0],[2,4,16,5,0],[2,2,16,6,0],[2,3,16,7,0],[2,3,13,8,0],[2,0,21,9,0],[2,2,20,10,0],[2,0,22,11,1],[2,0,23,12,0],[2,0,24,13,0],[3,0,25,0,0],[3,0,26,1,0],[3,1,23,2,0],[3,5,16,3,0],[3,5,13,4,0],[3,2,24,5,0],[3,5,23,6,0],[3,0,27,7,0],[3,1,22,8,1],[3,4,23,9,0],[3,2,23,10,0],[3,3,23,11,0],[3,0,28,12,0],[3,4,22,13,1],[3,2,22,14,1],[3,3,22,15,1],[3,0,29,16,0],[3,2,27,17,0],[3,0,30,18,0],[3,0,31,19,0],[4,0,32,0,0],[4,1,29,1,0],[4,5,22,2,1],[4,5,20,3,0],[4,0,33,4,0],[4,1,30,5,0],[4,4,29,6,0],[4,2,29,7,0],[4,3,20,8,0],[4,0,34,9,0],[4,4,30,10,0],[4,2,30,11,0],[4,3,29,12,0],[4,0,35,13,0],[4,0,36,14,0],[4,0,37,15,0],[5,0,38,0,0],[5,0,39,1,0],[5,4,35,2,0],[5,2,35,3,0],[5,3,30,4,0],[5,0,40,5,0],[5,4,36,6,0],[5,2,36,7,0],[5,3,24,8,0],[5,0,41,9,0],[5,0,42,10,0],[5,2,38,11,0],[6,2,42,0,0],[6,0,43,1,0],[6,0,44,2,0],[6,4,41,3,0],[6,2,41,4,0],[6,3,27,5,0],[6,0,45,6,0],[6,4,46,7,0],[6,2,46,8,0],[6,3,35,9,0],[6,0,46,10,0],[6,0,47,11,0]];
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{const {$,$$,clamp,lerp,seg,E,rng,stage,phone,still}=SY,box=$('#scan');if(!box||still)return;
const tall=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait),(max-aspect-ratio:1/1)');
const st=$('.scan-full',box),cv=$('.scan-cv',box),heads=$$('.scan-head',box),logos=$$('.scan-logos li',box),notes=$$('.scan-notes li',box).map(e=>({e,wire:$('i',e),dot:$('u',e),p:$('p',e),tag:$('span',e),txt:$('b',e),end:e.appendChild(document.createElement('s'))})),page=$('.scan-page',box),parts=['.scan-l1','.scan-l2','.scan-l3'].map(s=>$(s,page)),F32=Float32Array;
const A={cols:16,rows:12,n:181},ROWS=74,LANES=13,FALL=1500,LAY=14;
const TW=[[25,.262,26],[22,.812,29],[20,.108,40],[18,.655,43],[17,.945,46],[15,.445,52],[14,.545,35],[13,.735,60],[12,.355,62],[12,.058,27],[11,.61,22.5],[11,.93,24.5],[10,.882,72],[10,.168,74]],
 TWP=[[25,.27,19.5],[22,.8,23],[18,.53,30],[15,.652,40],[12,.1,34],[12,.86,17],[11,.56,16],[10,.4,45]];
const T={flood:[-.21,-.035],sweep:[.2,.335],dive:[.2,.35],fly:[.43,.565],read:[.55,.665],pan:[.715,.8],page:[.722,.8]},
 JOIN=[.79,.826,.9],WRITE=[[.804,.846],[.842,.916],[.917,.955]];

const HEAD='#version 300 es\nprecision highp float;precision highp int;\n',CAM=`uniform vec4 uC,uV;
#define ss smoothstep
vec4 put(vec3 P){float D=P.z-uC.z;return vec4((uV.z/uV.x*2.-1.)*D+(P.x-uC.x)*uC.w*2./uV.x,(1.-uV.w/uV.y*2.)*D-(uC.y-P.y)*uC.w*2./uV.y,D-.3,D);}
vec3 rnd(float a,float b,float c){uvec3 v=uvec3(ivec3(int(a)+4096,int(b)+4096,int(c)+4096));v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return vec3(v)*(1./4294967296.);}
vec2 uvOf(int k,vec2 q){return (vec2(k%${A.cols},k/${A.cols})+vec2(10./128.,12./216.)+vec2(q.x+.5,1.-q.y)*vec2(108./128.,192./216.))/vec2(${A.cols}.,${A.rows}.);}
int pick(float g){int x=int(mod(g,${A.n}.)+.5),a=x*x%${A.n},b=a*a%${A.n};return b*b%${A.n}*a%${A.n}*x%${A.n};}
`,COVER='out vec2 vP,vU;flat out vec2 vS;flat out vec4 vE;';
const CROWD=HEAD+CAM+`layout(location=0)in vec2 aQ;layout(location=1)in vec3 aG;uniform vec4 uN,uS,uL,uR,uB;uniform float uO,uT;uniform vec4 uQ[14];${COVER}
void main(){float k=mod(aG.y-uO,uN.w),z=uN.z+uN.y*k,x=(aG.x+rnd(aG.y,9.,2.).x)*uN.x,d=z-uC.z;gl_Position=vec4(9.,9.,9.,1.);if(d<.4)return;
 float q=uC.w/d;vec2 b=vec2(uV.z+(x-uC.x)*q,uV.w+uC.y*q);if(b.x<-2.*q||b.x>uV.x+2.*q||b.y>uV.y+3.*q+uB.x*uB.y)return;
 float bx=b.x+uS.z*(b.y-uV.y*.6),e=mix(-uS.y,uV.x+uS.y,fract(uS.x))-bx,n=floor(uS.x),f=clamp(e/(uV.x*.1)+.5,0.,1.),lit=e>0.?exp(-e/(uV.x*.12)):exp(-e*e/(uV.x*uV.x*.0012));
 float lay=clamp((uL.x-bx)/uL.y,0.,1.);lay=lay*lay*(3.-2.*lay);float seen=clamp((z-uR.z)/uR.w,0.,1.);if(seen<=0.)return;
 float after=step(.5,f),th=(f*f*(3.-2.*f)-after)*3.14159*(1.-lay),up=lit*uS.w*(1.-lay),s=mix(.6,1.,seen)*(1.+.16*up)*mix(1.,.97,lay),fi=mix(.1,1.5707,lay),sx=(b.x/uV.x-.5)*2.;
 float lift=up*1.05-(1.-seen)*1.4+(1.-lay)*(.12*sin(x*.33+z*.21-uT*1.2)+uB.x*uB.y*sx*sx*mix(1.,.42,clamp((q-uB.z)/(uB.w-uB.z),0.,1.))/q);
 if(lay>.3){float ring=0.,calm=1.;for(int i=0;i<14;i++){vec4 w=uQ[i];if(w.z<=0.)continue;vec2 g=vec2(x,z)-w.xy;calm*=ss(1.6,4.6,length(g*vec2(1.,.55)));float r=length(g)-w.z*15.;ring+=w.w*(1.-w.z)*exp(-r*r*.35);}lift+=ring*calm*lay;}
 vec2 pad=vec2(1.3/q),sz=vec2(1.,1.77778)*s,l=vec2(aQ.x*(sz.x+2.*pad.x),(aQ.y-.5)*(sz.y+2.*pad.y));vP=l;vS=sz;
 vec3 p=vec3(l.x*cos(th),l.y+sz.y*.5,l.x*sin(th));gl_Position=put(vec3(x,lift,z)+vec3(p.x,p.y*cos(fi),p.z+p.y*sin(fi)));
 vU=uvOf(pick(aG.z+97.*(lay>.5?77.:n+after)),vec2(l.x/sz.x,l.y/sz.y+.5));vE=vec4(up,lay*uL.w*(1.-uL.z*lit),ss(uR.x,uR.y,z),ss(0.,.3,seen));}`;
const COVER_F=HEAD+`in vec2 vP,vU;flat in vec2 vS;flat in vec4 vE;uniform sampler2D uX;uniform vec3 uSand,uPale;out vec4 o;
void main(){float R=vS.x*.075;vec2 q=abs(vP)-vS*.5+R;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-R,w=max(fwidth(d),1e-5),a=(1.-smoothstep(-w*.6,w*.6,d))*vE.w;if(a<.004)discard;
 vec3 c=mix(texture(uX,vU).rgb,vec3(.93,.98,1.),vE.x*.5)*(1.+.16*vE.x);c=mix(mix(c,uPale,vE.y),uSand,vE.z*.92);a*=1.-vE.z*vE.z;o=vec4(c*a,a);}`;
const FALLS=HEAD+CAM+`layout(location=0)in vec2 aQ;layout(location=1)in vec4 aG;uniform float uP[5],uT;uniform vec4 uF;uniform vec2 uW;${COVER}
void main(){gl_Position=vec4(9.,9.,9.,1.);bool far=aG.w<.95;float T=mix(1.35,1.85,fract(aG.w*37.)),ph=uT/T+aG.z,u=fract(ph),n=floor(ph);if(u<uF.w)return;vec3 r=rnd(aG.z*4000.,n,aG.w*4000.),r2=rnd(aG.z*4000.,n+71.,aG.w*4000.);
 float X=uP[int(aG.x+.5)],z1=far?mix(uF.y,uC.z,.11-.22*r.x):mix(uF.y,uW.y,.2+.8*r.x*r.x),z=mix(uF.x,z1,u*(.35+.65*u)),fan=mix(uW.x,1.12,pow(u,.8))*${((LANES-1)/2).toFixed(1)},
 x=uC.x+X*((far?z:mix(uF.x,z,.75))-uC.z)/uC.w+(aG.y+(r.y-.5)*.16)*fan*(far?1.:1.+u),y=uF.z*(1.-u*(.55+.45*u));
 float d=z-uC.z;if(d<.5)return;float q=uC.w/d,s=ss(0.,.1,u)*mix(.72,1.,u)*(1.-.5*ss(.93,1.,u));
 vec2 pad=vec2(1.3/q),sz=vec2(1.,1.77778)*s,l=vec2(aQ.x*(sz.x+2.*pad.x),(aQ.y-.5)*(sz.y+2.*pad.y));vP=l;vS=sz;float ro=(r2.x-.5)*(far?.5:1.6)*(1.-u),ya=(r2.y-.5)*(far?1.5:3.)*(1.-u)*cos(uT*1.6+aG.w*40.);
 vec2 p=vec2(l.x*cos(ro)-l.y*sin(ro),l.x*sin(ro)+l.y*cos(ro));gl_Position=put(vec3(x,y,z)+vec3(p.x*cos(ya),p.y+sz.y*.5,p.x*sin(ya)));
 vU=uvOf(int(r2.z*${A.n-.01}),vec2(l.x/sz.x,l.y/sz.y+.5));vE=vec4(.12*(1.-u),0.,0.,1.);}`;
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

let gl=null,on=false,lost=false,dead=false,turn=0,fresh=true,P={},B={},V={},X={},NUM={},font=false,W=0,H=0,dp=1,ph=false,L={},off=0;
const flat=()=>{dead=true;on=false;gl=null;box.classList.add('flat');$$('[style]',box).forEach(e=>e.removeAttribute('style'));$$('.scan-l2 p',box).forEach(e=>e.hidden=false)};
const tex=(u,wrap)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(wrap));gl.generateMipmap(gl.TEXTURE_2D);return t};
if(SY.side.matches)flat();else SY.side.addEventListener('change',()=>{if(SY.side.matches&&!dead)flat()});
const boot=()=>{if(gl||dead)return;gl=cv.getContext('webgl2',{alpha:true,antialias:false,depth:true,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:/[?&]keep/.test(location.search)});if(!gl)return flat();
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
const paint=()=>{if(!gl||!font)return;const up=(u,t,c)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D)},
 sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{alpha:false});g.fillStyle='#000';g.fillRect(0,0,w,h);g.textAlign='center';g.globalCompositeOperation='lighter';return[c,g]},
 word=(g,s,x,y,size,wide,snug=.058)=>{g.save();g.translate(x,y);g.font=`400 ${size}px "Inter Tight"`;g.letterSpacing=(-size*snug).toFixed(1)+'px';const w=g.measureText(s).width+size*snug,z=Math.min(1,wide/w);g.scale(z,z);g.fillText(s,-size*snug/2,0);g.restore()};
 if(NUM.gl!==gl||NUM.ph!==ph){const z=ph?.5:1,[c,g]=sheet(2048*z,1024*z);g.scale(z,z);g.fillStyle='#f00';NUM={gl,ph};[...new Set([...TW,...TWP].map(t=>t[0]))].forEach((n,i)=>{NUM[n]=i;word(g,n+'×',(i%4)*512+256,Math.floor(i/4)*256+212,236,392)});up(1,X.nums,c)}
 const w=Math.round(L.cw*dp),h=Math.round(L.ch*dp),[c,g]=sheet(w,h),k=w/512,rt=Math.min(.87,1-33/L.cw);/* nothing on the card runs into the dots its three lines start from */g.fillStyle='#f00';word(g,'25×',256*k,(.06*512+212)*k,236*k,Math.min(392,(2*rt-1)*512+18)*k);
 g.fillStyle='#00f';word(g,'their usual views',256*k,L.usual*h,(ph?48:46)*k,400*k,.03);
 g.fillStyle=g.strokeStyle='#0f0';const bar=(x,y,W,H,r)=>{g.beginPath();g.roundRect(x,y,W,H,r);g.fill()},x0=.13*w,x1=rt*w,ly=L.y[1]*h,st=.0415*h,bh=.0125*h;for(let i=0;i<7;i++){const y=ly+(i-3)*st;bar(x0,y-bh/2,bh,bh,bh/2);bar(x0+.075*w,y-bh/2,(x1-x0-.075*w)*(1-i*.115),bh,bh/2)}
 const ey=L.y[2]*h,eh=.058*h;g.lineWidth=Math.max(1.5*dp,.005*w);g.beginPath();g.roundRect(x0,ey-eh/2,x1-x0,eh,eh/2);g.stroke();bar(x0+.055*w,ey-bh/2,.2*w,bh,bh/2);g.beginPath();g.arc(x1-eh/2,ey,eh*.27,0,7);g.fill();up(2,X.card,c)};

let seats=null;const MID=30,who=(l,k)=>{const w=2*MID+1;if(!seats){const R=rng(9),near=new Int32Array(A.n).fill(-1);seats=new Uint8Array(w*ROWS);for(let r=0;r<ROWS;r++)for(let i=0;i<w;i++){const me=r*w+i;for(let dr=-6;dr<=6;dr++){const q=(r+dr+ROWS)%ROWS;if(q>r)continue;for(let d=-11;d<=11;d++){const c=i+d;if(c<0||c>=w||(q===r&&d>=0)||d*d*1.25+dr*dr*3.7>169)continue;near[seats[q*w+c]]=me}}let v,n=0;do v=Math.floor(R()*A.n);while(near[v]===me&&++n<400);seats[me]=v}}
 return Math.abs(l)<=MID?seats[k*w+l+MID]:Math.abs(l*7919+k*104729)%A.n};

const words=[];parts.forEach((part,i)=>{const w=document.createTreeWalker(part,NodeFilter.SHOW_TEXT),list=[];while(w.nextNode())list.push(w.currentNode);list.forEach(n=>{const f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(s=>{if(!s.trim()){if(s)f.append(' ');return}const e=document.createElement('span');e.textContent=s;f.append(e);words.push({e,i,a:-1})});n.replaceWith(f)})});
const caret=document.createElement('i');caret.className='scan-caret';caret.setAttribute('aria-hidden','true');page.append(caret);
const lay=()=>{W=st.clientWidth;H=st.clientHeight;if(!W||!H)return;ph=tall.matches;dp=Math.min(devicePixelRatio||1,phone()?2:1.75);cv.width=Math.round(W*dp);cv.height=Math.round(H*dp);const snap=v=>Math.round(v*dp)/dp;
 const F=Math.min((ph?2.4:1.4)*W/2,H*1.35),foot=e=>e.offsetTop+e.offsetHeight,bar=phone()?82:94,lg=foot(heads[0])+(W<=760?40:52),yf=lg+(ph?96:lerp(100,146,clamp((H-680)/200))),k0=ph?Math.max(1,Math.sqrt(W*H)/552):Math.sqrt(W*H)/1140,qn=k0*(ph?22.5:42),qf=k0*(ph?4.4:7.6),zf=F/qf,
 from=(n,f)=>{const h=(H*1.02-yf)/(n-f);return{h,hy:yf-h*f,z:zf-F/f,qn:n,qf:f}};L={F,lg,zf,zn:F/qn-13,dz:1.92,dx:1.12,near:from(qn*1.5,qf*1.5),wide:from(qn,qf)};
 const n=Math.ceil(W/(F/(L.zn+ROWS*L.dz))/L.dx*1.05)+4,a=new F32(n*ROWS*3);let j=0;for(let k=ROWS-1;k>=0;k--)for(let i=0;i<n;i++){const l=i-Math.floor(n/2);a.set([l,k,who(l,k)],3*j++)}L.n=n;gl.bindBuffer(gl.ARRAY_BUFFER,B.crowd);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
 L.sp=ph?W*.17:Math.min(W*.155,F*.23);logos.forEach((e,i)=>{e._x=W/2+(i-2)*L.sp;e._y=lg});
 L.fall=[k0*(ph?6:8.6),L.sp/(LANES*L.dx)*(ph?1.5:1.04),ph?17*k0:36,ph?.5:.3];L.bowl=ph?34*k0:Math.min(96,H*.11);
 const c2={h:8,hy:H*(ph?.42:.385),z:14},tw=(ph?TWP:TW).map(([m,x,d])=>({m,x:(x*W-W/2)*d/F,z:c2.z+d}));L.tw=tw;const T0=tw[0];
 const edge=Math.max(16,W*.035);notes.forEach(o=>{o.txt.style.maxWidth=ph?W-2*edge-W*.49-14+'px':''});const wide=ph?0:Math.max(...notes.map(o=>o.txt.offsetWidth)),gap=ph?14:38,max=Math.min(W-(ph?32:112),1160*Math.max(1,H/860)),top=foot(heads[2])+(ph?22:30),bot=H-bar-(ph?14:20),cw=snap(ph?Math.min(W*.49,(bot-top-50)*9/16):Math.min((bot-top)*9/16,(max-wide-2*gap)/2)),ch=snap(cw*16/9),cy=snap(ph?Math.max(top+40,top+(bot-top-ch)*.45):bot-ch-Math.max(0,(bot-top-ch)*.35)),len=ph?W-2*edge-cw:Math.max(wide+gap+26,max*.36),
 x3=snap(ph?edge:W/2-(cw+len)/2)+cw/2,x4=ph?0:snap(W/2-max/2)+cw/2,pw=snap(ph?Math.min((bot-top)*9/16,W-120):cw),pH=pw*16/9,px=ph?W-edge-pw/2:snap(W/2+max/2-cw)+cw/2,py=ph?bot-pH:cy,b=cy+ch;
 page.style.width=pw+'px';page.style.height=pH+'px';page.style.setProperty('--k',pw/304+'px');
 const li=[...parts[1].children].filter(e=>e.tagName==='P');li.forEach(e=>e.hidden=false);const end=page.clientHeight-parseFloat(getComputedStyle(page).paddingBottom);for(let i=li.length-2;i>0&&foot(parts[2])>end+3;i--)li[i].hidden=true;/* the last one is the top of the ranking, so it stays */
 L.y=parts.map(e=>(e.offsetTop+e.offsetHeight/2)/pH);words.forEach(o=>{o.x=o.e.offsetLeft+o.e.offsetWidth;o.y=o.e.offsetTop;o.h=o.e.offsetHeight;o.on=o.h>0;let q=o.e.offsetParent;while(q&&q!==page){o.x+=q.offsetLeft;o.y+=q.offsetTop;q=q.offsetParent}});L.words=[0,1,2].map(i=>words.filter(o=>o.i===i&&o.on));
 notes.forEach(o=>{o.drop=o.p.offsetHeight-o.tag.offsetHeight});Object.assign(L,{cw,ch,cy,pw,pH,px,py,x3,x4,gap,len,usual:ph?.335:.325});
 const at=c=>{const q=F/(T0.z-c.z);return{X:W/2+T0.x*q,Y:c.hy+c.h*q,q,hy:c.hy}},low=b-(ph?H*.13:H*.2),
  b4=ph?py+pH:b,low4=ph?b4-H*.13:low,q3=(ph?pw:cw)/3,X4=ph?edge+2-pw/2:x4;L.k=[at(L.wide),at(c2),{X:x3,Y:b,q:cw/3,hy:low},{X:X4,Y:b4,q:q3,hy:low4}];
 const hh=(b4-low4)/q3,qp=(py+pH-low4)/hh,z4=T0.z-F/q3,x0=T0.x-(X4-W/2)/q3;L.page={x:x0+(px-W/2)/qp,z:z4+F/qp,w:pw/qp,h:pH/qp};paint()};

const camAt=(p,t)=>{if(p<T.dive[0]){const u=clamp((p+.14)/(T.dive[0]+.14)),v=u*u*(3-2*u),a=L.near,b=L.wide,h=lerp(a.h,b.h,v);return{x:0,h,z:lerp(a.z,b.z,v),F:L.F,ox:W/2,hy:lerp(a.hy,b.hy,v),q:1,X:W/2,Y:0,v}}const k=L.k,a=seg(p,...T.dive),b=seg(p,...T.fly),c=seg(p,...T.pan);let i=0,u=a;if(b>0){i=1;u=b}if(c>0){i=2;u=c}const m=k[i],n=k[i+1],q=Math.exp(lerp(Math.log(m.q),Math.log(n.q),u)),X=lerp(m.X,n.X,u),Y=lerp(m.Y,n.Y,u),hy=lerp(m.hy,n.hy,u),o=L.tw[0],
 sway=(ph?.5:1)*Math.sin(t*.34)*seg(p,.24,.36)*(1-.6*b);return{x:o.x-(X-W/2)/q+sway,h:(Y-hy)/q,z:o.z-L.F/q,F:L.F,ox:W/2+sway*q,hy,q,X,Y,v:1}};
let shown=[-1,-1,-1];
const draw=(p,t,dt)=>{if(!gl&&!lost)boot();if(dead)return;if(fresh){fresh=false;if(!W||st.clientWidth!==W||st.clientHeight!==H)lay()}if(!W)return;
 const flow=1.05*(1-seg(p,.19,.27,'lin'));off=dt>0?off+flow*dt/L.dz:t*1.05/L.dz;const C=camAt(p,t),sw=seg(p,...T.sweep,'lin'),fl=seg(p,...T.fly),dive=seg(p,...T.dive),pg=seg(p,...T.page);
 const xs=lerp(-W*.25,W*1.4,sw),list=L.tw.map((o,i)=>{const q=C.F/(o.z-C.z),X=C.ox+(o.x-C.x)*q,Y=C.hy+C.h*q,s0=L.k[1],g=sw>=1?1:clamp((xs-(C.ox+(o.x-C.x)*q)-.28*(Y-H*.6)-W*.08)/(W*.42)),d=i?1-seg(p,T.fly[0]+.01*(i%4),T.fly[0]+.06+.01*(i%4),'in'):1,u=g<=0||d<=0?0:E.back(g)*d,h0=o.m*.5;return{...o,i,q,X,Y,g,u,w:3*E.out(clamp(g*2.2))*(i?lerp(.5,1,clamp(u*2)):1),h:!i&&fl>0?lerp(h0*L.k[1].q,L.ch*(p>T.pan[0]?C.q*3/L.cw:1),fl)/C.q:h0*u}}),
  a=list[0],R=a.u>.002&&{x:a.X-a.w*a.q/2,y:a.Y-a.h*a.q,w:a.w*a.q,h:a.h*a.q,side:Math.max(0,C.ox+(a.x+a.w/2-C.x)*C.F/(a.z+.26-C.z)-(a.X+a.w*a.q/2))};
 if(on){gl.viewport(0,0,cv.width,cv.height);gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const use=n=>{const {p,u}=P[n];gl.useProgram(p);gl.uniform4f(u.uC,C.x,C.h,C.z,C.F);gl.uniform4f(u.uV,W,H,C.ox,C.hy);gl.bindVertexArray(V[n]);if(u.uSand){gl.uniform1i(u.uX,0);gl.uniform3f(u.uSand,.937,.922,.906);gl.uniform3f(u.uPale,.968,.962,.953);gl.uniform1f(u.uT,t)}return u};
 {const u=use('crowd');gl.uniform4f(u.uN,L.dx,L.dz,L.zn,ROWS);gl.uniform1f(u.uO,off);gl.uniform4f(u.uS,t/3.6+.35,W*.35,.28,1-seg(p,.17,.21,'lin'));gl.uniform4f(u.uL,sw>=1?1e7:xs,W*.22,lerp(.45,.12,fl),lerp(.84,.92,fl));gl.uniform4f(u.uB,1-dive,L.bowl,lerp(L.near.qf,L.wide.qf,C.v),lerp(L.near.qn,L.wide.qn,C.v));
  const dn=L.F/C.q;gl.uniform4f(u.uR,lerp(lerp(L.zf*.7,72,dive),C.z+dn*.9,fl),lerp(lerp(L.zf*1.04,150,dive),C.z+dn*3.4,fl),p>T.flood[1]?-99:lerp(L.zf*1.05,0,seg(p,...T.flood,'lin')),14);
  const Q=new F32(56);list.forEach((o,i)=>Q.set([o.x,o.z,i&&p>T.fly[0]?0:o.g,.05*o.m],i*4));gl.uniform4fv(u.uQ,Q);
  const wrap=((off%ROWS)+ROWS)%ROWS,w=Math.ceil(wrap),row=L.n*12;gl.bindBuffer(gl.ARRAY_BUFFER,B.crowd);[[ROWS-w,w],[0,ROWS-w]].forEach(([a,c])=>{if(c>0){gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,a*row);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,c*L.n)}})}
 /* it slides in from the right as it gets up, so it never leans over the words beside it */const slip=(1-pg)*L.page.w*.36;const dry=seg(p,.185,.24,'lin');if(dry<1){const u=use('falls');gl.uniform1fv(u.uP,logos.map(e=>e._x-W/2));gl.uniform4f(u.uF,C.z+C.F/L.fall[0],C.z+C.F/L.fall[1],C.h-(L.lg-C.hy)/L.fall[0],dry);gl.uniform2f(u.uW,L.fall[3],C.z+C.F/L.fall[2]);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,FALL)}
 const up=list.filter(o=>o.u>.002&&o.z-C.z>1).sort((a,b)=>b.z-a.z);
 if(up.length){const u=use('shade');gl.depthMask(false);const shade=(x,z,w,d,a)=>{gl.uniform4f(u.uB,x,z,w,d);gl.uniform1f(u.uA,a);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};up.forEach(o=>shade(o.x,o.z+.1,3.4,1.9,.32*clamp(o.u*3)));if(pg>0)shade(L.page.x+slip,L.page.z+.1,L.page.w/2+1.9,1.9,.2*pg);gl.depthMask(true);
  const v=use('slab');gl.uniform1i(v.uX,1);gl.uniform1i(v.uX2,2);gl.uniform3f(v.uEdge,.012,.19,.33);gl.uniform3f(v.uTop,.24,.66,.855);const read=seg(p,...T.read,'lin'),lit=seg(p,T.read[0],T.read[0]+.007,'lin')*(1-seg(p,T.read[1]-.012,T.read[1],'lin'));
  up.forEach(o=>{gl.uniform4f(v.uB,o.x,o.z,o.w,o.h);gl.uniform4f(v.uD,lerp(.55,.26,o.i?0:fl),0,0,0);gl.uniform4f(v.uK,o.i?NUM[o.m]||0:-1,.06,1,seg(o.h,1.8,2.6,'lin'));gl.uniform4f(v.uE,read*1.02,o.i?0:lit,seg(p,.54,.56,'lin')*.88,seg(p,.525,.56,'lin'));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,LAY)});
  if(pg>0){const s=lerp(1/L.page.w,1,E.out(clamp(pg*1.3)));gl.uniform3f(v.uEdge,.80,.82,.855);gl.uniform3f(v.uTop,1,1,1);gl.uniform4f(v.uB,L.page.x+slip,L.page.z,L.page.w*s,L.page.h*s);gl.uniform4f(v.uD,.2,0,(1-pg)*1.5707,1);gl.uniform4f(v.uK,0,0,1,0);gl.uniform4f(v.uE,0,0,0,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,LAY)}}}
 const hd=(i,a,b)=>{const e=heads[i],v=a*(1-b);e.style.opacity=v.toFixed(3);e.style.transform=`translateY(${((1-a)*26-b*22).toFixed(1)}px)`;e.style.visibility=v>.004?'visible':'hidden'};
 hd(0,1,seg(p,.205,.232,'in'));hd(1,seg(p,.238,.275,'out'),seg(p,.44,.468,'in'));hd(2,seg(p,.482,.52,'out'),seg(p,.705,.73,'in'));hd(3,seg(p,.745,.785,'out'),0);
 const lo=seg(p,.195,.24,'in');logos.forEach((e,i)=>{const a=1-clamp(lo*1.6-i*.1);e.style.opacity=a.toFixed(3);e.style.transform=`translate(${e._x.toFixed(1)}px,${(e._y-(1-a)*30).toFixed(1)}px) scale(${lerp(.8,1,a).toFixed(3)})`});
 const read=seg(p,...T.read,'lin')*1.13,pl=C.ox+(L.page.x-C.x)*C.F/(L.page.z-C.z)-L.pw/2,pan=seg(p,...T.pan,'lin');
 notes.forEach((o,i)=>{if(!R){o.e.style.opacity=0;return}const a=clamp((read-L.y[i])/.11),v=E.out(a),x0=R.x+R.w+R.side,y0=R.y+L.y[i]*R.h,run=E.move(clamp((pan-.1*i)/.8)),
  x1=lerp(lerp(x0+L.len,Math.min(x0+L.len,pl-(ph?9:24)),clamp(pan*4)),pl,seg(p,JOIN[i],JOIN[i]+.022)),n=x1-x0,hit=seg(p,JOIN[i]+.015,JOIN[i]+.032,'back');o.end.style.transform=`translateX(${n.toFixed(1)}px) scale(${hit.toFixed(3)})`;o.e.style.opacity=a>0?1:0;if(a<=0)return;
  o.e.style.transform=`translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px)`;o.wire.style.transform=`scaleX(${(n*v).toFixed(1)})`;const sd=Math.round(R.side);if(o.sd!==sd)o.e.style.setProperty('--s',(o.sd=sd)+'px');o.p.style.opacity=clamp(a*2-.6).toFixed(3);o.p.style.transform=`translate(${L.gap}px,${((1-v)*14).toFixed(1)}px)`;
  if(ph){const r=E.move(clamp((run-.25)/.75));o.txt.style.opacity=(1-clamp(pan*3.4)).toFixed(3);o.tag.style.transform=`translate(${(-6*r).toFixed(1)}px,${(r*o.drop).toFixed(1)}px)`}
  const f=(t/2.8+i*.31)%1;o.dot.style.opacity=(v>=1?clamp(Math.min(f,1-f)*9):0).toFixed(3);o.dot.style.transform=`translateX(${(n*E.move(f)).toFixed(1)}px)`});
 const wr=WRITE.map(w=>seg(p,...w,'lin'));page.style.visibility=wr[0]>0?'visible':'hidden';page.style.transform=`translate(${pl.toFixed(1)}px,${L.py.toFixed(1)}px)`;let last=null;
 wr.forEach((u,i)=>{const l=L.words[i],n=u*(l.length+2);if(u>0){const w=l[Math.min(l.length-1,Math.floor(n)-1)];if(w)last=w}if(shown[i]===n)return;shown[i]=n;l.forEach((o,j)=>{const a=clamp((n-j)/2);if(o.a!==a){o.a=a;o.e.style.opacity=a.toFixed(2)}})});
 caret.classList.toggle('done',wr[2]>=1);if(last)caret.style.cssText=`transform:translate(${(last.x+2).toFixed(1)}px,${(last.y+last.h*.12).toFixed(1)}px);height:${(last.h*.78).toFixed(1)}px;opacity:1`;else caret.style.opacity=0};
stage(box,draw,{rest:1,smooth:12});
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();(self.requestIdleCallback||setTimeout)(boot,{timeout:1500})},{rootMargin:'220%'}).observe(box);
addEventListener('resize',()=>{fresh=true});document.fonts.ready.then(()=>{fresh=true;W=0});
})();
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{const{$,$$,clamp,lerp,seg,E,rng,still}=SY,sec=$('#cut'),C=window.CUT;if(!sec||!C)return;
const stage=$('.cut-stage',sec),cv=$('.cut-strip',sec),ph=$('.cut-phone',sec),pc=$('canvas',ph),caps=$('.cut-caps',sec),[capA,capB]=$$('.cut-cap',sec),labels=$$('.cut-steps li',sec),small=()=>SY.phone(),TAU=Math.PI*2;
const flat=()=>sec.classList.add('flat');if(still)return flat();

const open=(c,alpha)=>c.getContext('webgl2',{alpha,antialias:alpha,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:/[?&]keep/.test(location.search)});
const program=(gl,vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const x=gl.createShader(t);gl.shaderSource(x,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error('cut',gl.getShaderInfoLog(x));gl.attachShader(p,x)}gl.linkProgram(p);gl.useProgram(p);const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}};
const texture=(gl,unit,{mip=false,near=false}={})=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);const set=(k,v)=>gl.texParameteri(gl.TEXTURE_2D,k,v);set(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);set(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);set(gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR);set(gl.TEXTURE_MIN_FILTER,near?gl.NEAREST:mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
 if(mip){const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(a.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}return t};

const T=[];C.tiles.forEach(([n,k],r)=>{for(let j=0;j<n;j++)T.push({i:T.length,r,k,first:!j,last:j===n-1,s:0,q:0,f:0,fin:-1})});C.order.forEach((i,n)=>T[i].fin=n);
const N=T.length,AT=9,A=C.order[AT],keep=T.filter(t=>t.k===2),kept=keep.length;keep.forEach((t,n)=>t.rank=n);                 // A: the frame behind the phone. It never moves, the strip closes up around it
const R=rng(11),bits=[];{let b=null;T.forEach(t=>{if(t.k===2){b=null;return}if(!b||b.r!==t.r||b.t.length>=b.n){b={r:t.r,n:t.k?2:1+Math.floor(R()*2.4),t:[],q:0,at:0};bits.push(b)}b.t.push(t);t.bit=b})}
bits.forEach(b=>{const m=b.t.reduce((a,t)=>a+t.i,0)/b.t.length,d=m-A;b.side=Math.sign(d);b.when=Math.pow(Math.abs(d)/(d<0?A:N-1-A),.62)*.985+R()*.015;b.rz=(R()<.5?-1:1)*lerp(.35,1.15,R())/Math.sqrt(b.t.length);b.rx=(R()<.5?-1:1)*lerp(.5,2.1,R());b.push=lerp(.6,1.4,R());b.g=lerp(.86,1.3,R());b.dx=lerp(-1,1,R())*clamp(Math.abs(d)/22-.35)*250});

const ribbon=cv=>{const gl=open(cv,true);if(!gl)return null;
 const P=program(gl,`layout(location=0)in vec2 aL;layout(location=1)in vec4 a0;layout(location=2)in vec4 a1;layout(location=3)in vec4 a2;layout(location=4)in vec4 a3;layout(location=5)in vec4 a4;layout(location=6)in vec4 a5;
uniform vec4 uV;uniform float uD;out vec2 vP;flat out vec4 v1,v2,v3,v4;flat out float vS;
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
  float y0=uK.y*2.+uK.w,m=y0+v4.y*.5,n=10.,bw=(W-4.*k)/n,x=(vP.x-2.*k)/bw,b=clamp(floor(x),0.,n-1.);float r=texelFetch(uWav,ivec2(int(v1.w*n+b),0),0).r,f=v4.x<0.?0.:texelFetch(uWav,ivec2(int(v4.x*n+b),1),0).r;
  float h=mix(pow(r,2.1)*.5,pow(f,3.),at.z)*v4.y*.5+1.*k,X=abs(vP.x-2.*k-(b+.5)*bw),db=box(vec2(X,vP.y-m),vec2(0.),vec2(bw*.27,h),bw*.27),cb=clamp(.5-db/px,0.,1.),cx=mix(clamp((bw*.27-X)/fw.x+.5,0.,1.),.54,smoothstep(.5*bw,1.1*bw,fw.x));
  cb=mix(cb,cx*clamp((h-abs(vP.y-m))/fw.y+.5,0.,1.),smoothstep(1.4,2.6,fw.x/fw.y))*step(-8.,vP.y-y0);
  c=mix(c,mix(mix(vec3(.616,.796,.867),vec3(.008,.51,.753),at.z),vec3(1.),at.x),cb);}
 c*=v4.z;c=mix(c,uSand,v3.x);a*=clamp((gl_FragCoord.y/uPx-uFade.x)/(uFade.y-uFade.x),0.,1.);o=vec4(c*a,a);}`);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,0,1,1,0,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const F=24,max=N+kept+16,buf=new Float32Array(max*F),vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<6;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,F*4,i*16);gl.vertexAttribDivisor(1+i,1)}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const names=['raw','cap','fin'],tx=names.map((n,i)=>{const t=texture(gl,i,{mip:true});gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(i<2?[168,132,108,255]:[226,232,238,255]));gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(P.u('u'+n[0].toUpperCase()+n.slice(1)),i);return t});
 {texture(gl,3,{near:true});const b62='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',w=N*C.bars,d=new Uint8Array(w*2);[...C.raw].forEach((c,i)=>d[i]=b62.indexOf(c)/61*255);[...C.fin].forEach((c,i)=>d[w+i]=b62.indexOf(c)/61*255);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,2,0,gl.RED,gl.UNSIGNED_BYTE,d);gl.uniform1i(P.u('uWav'),3)}
 const load=i=>fetch(`media/cut-${names[i]}${small()?'-s':''}.webp`).then(r=>r.blob()).then(b=>createImageBitmap(b)).then(b=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);b.close();o.dirty=true}).catch(()=>{});
 let n=0;const Q=[];const o={gl,dirty:true,load,begin:()=>{n=0;Q.length=0},put:(z,v)=>{if(Q.length<max)Q.push([z,v])},
  end:(W,H,d,ex,ey,k,mt,pw,phh)=>{Q.sort((a,b)=>a[0]-b[0]);Q.forEach(([,v],i)=>buf.set(v,i*F));gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4f(P.u('uV'),W,H,ex,ey);gl.uniform1f(P.u('uD'),D);gl.uniform4f(P.u('uK'),k,mt,pw,phh);gl.uniform1f(P.u('uPx'),d);gl.uniform2f(P.u('uFade'),...fade);gl.uniform3f(P.u('uSand'),.937,.922,.906);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf.subarray(0,Q.length*F));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Q.length)}};return o};

const screen=cv=>{const gl=open(cv,false);if(!gl)return null;
 const P=program(gl,`uniform sampler2D uS,uP;uniform vec2 uC;uniform float uG;out vec2 v;flat out vec3 pose;flat out vec4 bx;flat out vec2 mb;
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
 if(uFall.x<1.6){vec2 q=(v-.5-vec2(0.,uFall.x))*F;float s=sin(uFall.y),k=cos(uFall.y);q=vec2(q.x*k+q.y*s,q.y*k-q.x*s)/uFall.z;float in2=clamp(.5-box(q,vec2(0.),F*.5,uFall.x>0.?40.:0.)/px,0.,1.);vec2 r=q/F+.5;vec3 w=cell(0.,0.,r);float l=dot(w,vec3(.3,.59,.11)),L=clamp((uLit-abs(r.x-.5))*uW+.5,0.,1.);
  w=mix(w,mix(vec3(.01,.24,.42),vec3(.72,.87,.93),l),L);c=mix(c,w,in2);}
 float ln=uLine>0.&&uLine<.5?clamp(1.6-abs(abs(v.x-.5)-uLine)*uW,0.,1.):0.;c=mix(c,vec3(.067,.6,.843),ln);o=vec4(c,1.);}`);
 gl.bindVertexArray(gl.createVertexArray());const sheet=texture(gl,0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([168,132,108,255]));gl.uniform1i(P.u('uS'),0);
 {texture(gl,1,{near:true});const n=C.film.n,d=new Float32Array(n*4);let sh=0;for(let i=0;i<n;i++){while(sh+1<C.film.shots.length&&C.film.shots[sh+1][0]<=i)sh++;d.set([C.film.pose[i*3],C.film.pose[i*3+1],C.film.pose[i*3+2],C.film.shots[sh][1]],i*4)}gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,n,1,0,gl.RGBA,gl.FLOAT,d);gl.uniform1i(P.u('uP'),1)}
 let cw=1,ch=1,ok=false;return{gl,get ok(){return ok},take:s=>{const w=s.videoWidth||s.width,h=s.videoHeight||s.height;if(!w)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sheet);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s)}catch(e){return}cw=w/2;ch=h/2;ok=true},
  draw:(cssW,g,lit,line,fall)=>{gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(P.u('uC'),cw,ch);gl.uniform1f(P.u('uG'),g);gl.uniform1f(P.u('uLit'),lit);gl.uniform1f(P.u('uLine'),line);gl.uniform1f(P.u('uW'),cssW);gl.uniform3f(P.u('uFall'),...fall);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}};

let rib=ribbon(cv),scr=rib&&screen(pc),wait=0;if(!scr)return flat();const lost=new Set;
const low=matchMedia('(max-height:480px) and (orientation:landscape)'),lay=()=>sec.classList.toggle('flat',low.matches);lay();

let W=0,H=0,dpr=1,k=1,pw=94,pic=90,hp=160,mt=7,hw=34,ex=0,cy=0,ey=0,pW=300,pH=533,half=150;
let th=[.7,.7],far=1.04,D=1150,turnAt=[150,190],turnBy=[560,760],fade=[0,64];
const size=()=>{W=stage.clientWidth;H=stage.clientHeight;dpr=Math.min(devicePixelRatio||1,small()?2:1.75);for(const[c,w,h]of[[cv,W,H],[pc,ph.clientWidth,ph.clientHeight]]){const x=Math.round(w*(c===pc?Math.min(devicePixelRatio||1,2):dpr)),y=Math.round(h*(c===pc?Math.min(devicePixelRatio||1,2):dpr));if(c.width!==x||c.height!==y){c.width=x;c.height=y}}
 pW=ph.clientWidth;pH=ph.clientHeight;half=pW/2;k=pH*.3/160;pic=90*k;hp=160*k;pw=94*k;mt=7*k;hw=34*k;ex=ph.offsetLeft+pW/2;cy=ph.offsetTop+pH*.47;ey=cy-48*k;caps.style.transform=`scale(${pW/1080})`;
 const up=small()&&H>W,foot=H-ph.offsetTop-pH;turnAt=up?[40,70]:[150,190];turnBy=up?[190,300]:[560,760];fade=up?[foot+2,foot+96]:[0,64];D=up?W*1.12:1150*Math.max(.8,k);far=Math.atan(D/(W*(up?.57:.462)));const room=W/2-Math.max(26,W*.045),end=(a,L)=>{const[x,z]=bend(a,190*k,760*k)(L);return x*D/(D-z)};th=[(AT+.5)*pw,(kept-AT-.5)*pw].map(L=>{let a=0;while(a<1.5&&end(a,L)>room)a+=.01;return up?.9:a})};


const tail=small()?'-s':'',film=SY.film(`media/cut-sheet${tail}.mp4`,ph,{near:1500}),FL=C.film,loop=FL.n/FL.fps,now=()=>film.ready?film.v.currentTime%loop:(FL.still||0)/FL.fps;
film.v.addEventListener('seeked',()=>film.fresh=true);
for(const c of[cv,pc]){c.addEventListener('webglcontextlost',e=>{e.preventDefault();lost.add(c);clearTimeout(wait);wait=setTimeout(flat,2500)});
 c.addEventListener('webglcontextrestored',()=>{if(c===cv){rib=ribbon(cv);[0,1,2].forEach(i=>rib.load(i))}else scr=screen(pc);film.fresh=true;taken=false;lost.delete(c);if(!lost.size){clearTimeout(wait);lay();size()}})}
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();[0,1,2].forEach(i=>rib.load(i));
 fetch(`media/cut-sheet${tail}.webp`,{priority:'high'}).then(r=>r.blob()).then(b=>createImageBitmap(b)).then(b=>{film.img=b;film.fresh=true}).catch(()=>{})},{rootMargin:'1800px'}).observe(sec);
const shotAt=t=>{let s=0;const f=Math.floor(t*FL.fps+1e-3);for(let i=0;i<FL.shots.length;i++)if(FL.shots[i][0]<=f)s=i;return FL.shots[s]};let was='';
const say=(t,g)=>{const[f0,mode]=shotAt(t);let n=-1;C.words.forEach((w,i)=>{if(w[0]<=t+1e-4)n=i});const w=C.words[n],off=!w||t>w[1]||(t>=f0/FL.fps&&w[1]-.35<=f0/FL.fps+.02),on=off?-1:w[2].reduce((a,q,i)=>q[1]<=t+1e-4?i:a,0),key=n+'/'+on+'/'+mode;
 if(key!==was){was=key;const h=off?'':w[2].map((q,i)=>`<span${i===on?' class="on"':''}>${q[0]}</span>`).join(' ');capA.innerHTML=capB.innerHTML=h;capB.className='cut-cap'+(mode?' face':'');capA.style.top='1387px';capB.style.top=(mode===1?846:mode===2?1430:1056)-24+'px'}
 capA.style.opacity=mode===2?1:1-seg(g,.08,.4,'lin');capA.style.transform=mode===2?`scale(${lerp(1,62/92,g).toFixed(4)})`:'none';capB.style.opacity=mode===2?0:seg(g,mode?.7:.86,1,'lin')};
let whole=null,wv=null,on5=false,tries=0,tried=0,off5=0;const fetchWhole=()=>{if(whole)return;whole=SY.film(`media/cut-whole${tail}.mp4`,ph,{near:400});wv=whole.v;wv.className='cut-whole';wv.setAttribute('aria-hidden','true');ph.append(wv)};
const hand=(want,t)=>{if(!whole)return;
 if(want){if(on5){if(!film.v.paused&&t-off5>.5)film.v.pause();return}if(!whole.ready||wv.seeking)return;const target=FL.t0+now(),d=wv.currentTime-target;
  if(!wv.paused&&(Math.abs(d)<.07||(tries>5&&Math.abs(d)<.4))){on5=true;off5=t;tries=0;wv.classList.add('on')}else if(t-tried>(tries>9?2.5:.3)){tried=t;tries++;wv.currentTime=target+.08;wv.play().catch(()=>{})}}
 else if(on5){on5=false;off5=t;wv.classList.remove('on');const b=wv.currentTime-FL.t0;if(b>0&&b<loop-.2)film.v.currentTime=b;film.v.play().catch(()=>{})}
 else if(whole.ready&&!wv.paused&&t-off5>.5)wv.pause()};

const smooth=u=>u*u*(3-2*u),bend=(th,a,b)=>{const n=24,ds=b/n,X=[a],Z=[0];for(let i=0;i<n;i++){const h=th*smooth((i+.5)/n);X.push(X[i]+Math.cos(h)*ds);Z.push(Z[i]-Math.sin(h)*ds)}const c=Math.cos(th),s=Math.sin(th);
 return x=>{const q=Math.abs(x),g=x<0?-1:1;if(q<=a)return[x,0,0];const v=(q-a)/ds;if(v>=n){const r=q-a-b;return[g*(X[n]+c*r),Z[n]-s*r,g*th]}const i=v|0,f=v-i;return[g*lerp(X[i],X[i+1],f),lerp(Z[i],Z[i+1],f),g*th*smooth((q-a)/b)]}};
size();new ResizeObserver(size).observe(stage);low.addEventListener('change',()=>{lay();size();if(low.matches){film.v.pause();wv&&wv.pause()}else if(film.want)film.v.play().catch(()=>{})});document.fonts.ready.then(size);
const front=(w,far)=>w<=0?-1e5:half*clamp(w/.2)+far*Math.pow(clamp((w-.17)/.83),1.75),pass=(F,s)=>clamp((F-(Math.abs(s)-pw/2))/pw);
const FALL=.95,TURN=.62;let glide=0,qp=0,step=-1,idle=0,taken=false,shown=false;

const draw=(p,t,dt)=>{const seek=!dt;if(!W||lost.size||low.matches)return;
 const mark=seg(p,.075,.19,'lin'),drop=seg(p,.215,.385,'lin'),cap=seg(p,.455,.545,'lin'),turn=seg(p,.615,.745,'lin'),sound=seg(p,.815,.905,'lin'),morph=seg(p,.615,.72,'move');
 for(const b of bits){const w=drop>0?(drop-b.when*.86)/.14:0;if(seek)b.q=clamp(w);else b.q=clamp(b.q+(w>0?dt/FALL:-dt/.6))}
 const wp=drop>0?drop/.12:0;qp=seek?clamp(wp):clamp(qp+(wp>0?dt/.7:-dt/.5));
 const close=q=>seg(q,.26,.82,'move'),wid=t=>t.k===2?pw:pw*(1-close(t.bit.q));let gone=0;for(const b of bits)gone+=close(b.q)*b.t.length;gone/=N-kept;
 let s=0,w0=pw;T[A].s=0;for(let i=A+1;i<N;i++){const w=wid(T[i]);s+=(w0+w)/2;T[i].s=s;w0=w}const endR=s;s=0;w0=pw;for(let i=A-1;i>=0;i--){const w=wid(T[i]);s-=(w0+w)/2;T[i].s=s;w0=w}const endL=-s;
 const swap=seg(drop,.66,.98);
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
  if(q.k===2){const w=clamp((FT[side]-Math.abs(x)+pw*.5)/(pw*2.4));q.f=seek?w:clamp(q.f+(w>0?dt/TURN:-dt/.45))}
  const u=q.k===2?E.move(q.f):0,mid=u>0&&u<1,which=u>=1?2:mid?-1:0;
  rib.put(Z+moves,[X+Math.sin(h)*moves,cy-ey,Z+Math.cos(h)*moves,h, wd+.6,top,bot,0, 0,which,q.i,q.fin, q.k===2?0:pass(FM[side],x+off),q.k===2?pass(FC[side],x+off):0,pass(FS[side],x),sg, fog,1,cutL,cutR, 1,hgt,0,0]);
  if(mid){const a=u*Math.PI,back=a>Math.PI/2,r=back?a-Math.PI:a,lift=Math.sin(a)*26*k;rib.put(Z+moves+lift+1,[X+Math.sin(h)*lift,cy-ey,Z+Math.cos(h)*lift,h, pic,-hp/2-mt,hp/2-mt+mt,r, 0,back?2:0,q.i,q.fin, 0,back?0:1,0,sg, fog,1,0,0, 1-.3*Math.abs(Math.sin(a)),0,0,Math.pow(Math.cos(h),2.5)])}}
 const line=(F,far)=>{for(const g of[0,1]){const f=F[g];if(f<half*.96||f>far[g]+pw*.2)continue;const[X,Z,h]=shape((g?1:-1)*f);rib.put(Z+3,[X,cy-ey,Z,h, 2.6*k,top-9*k,hp/2+mt*2+hw+9*k,0, 0,9,0,-1, 0,0,0,1, fogAt(Z)*.8,1,0,0, 1,0,0,0])}};
 if(mark<1)line(FM,[endL,endR]);if(cap<1)line(FC,[lenL,lenR]);
 rib.end(W,H,dpr,ex,ey,k,mt,pic,hp);

 if(film.ready&&film.v.paused&&!on5&&film.v.currentTime<.05){if((idle+=dt)>.4){idle=0;film.v.currentTime=(FL.still+.4)/FL.fps}}else idle=0;
 {const s=film.fresh&&film.src;if(s){film.fresh=false;if(s===film.v||!taken){taken=true;scr.take(s)}}}
 const gate=w=>front(w,1e4)/pW,tm=now(),fy=qp<=0?0:Math.pow(clamp((qp-.1)/.9),2)*1.25-.016*Math.sin(Math.PI*clamp(qp/.2)),ln=mark>0&&mark<1?gate(mark):cap>0&&cap<1?gate(cap):-1;
 if(scr.ok&&!shown){shown=true;ph.classList.add('in')}if(scr.ok)scr.draw(pW*Math.min(devicePixelRatio||1,2),morph,mark<=0?-1:gate(mark),ln,qp>=1?[2,0,1]:[fy,qp*qp*.16,1-.05*seg(qp,0,.2)]);
 const cg=cap<=0?0:Math.min(1,gate(cap)*2);caps.style.clipPath=cg<1?`inset(0 ${(50-cg*50).toFixed(2)}%)`:'none';caps.style.visibility=cg>0&&!on5?'visible':'hidden';if(cg>0)say(tm,morph);
 if(p>.5)fetchWhole();hand(p>.80,t);
 const n=p<.085?0:p<.45?1:p<.61?2:p<.81?3:4;if(n!==step){step=n;labels.forEach((l,i)=>{l.className=i===n?'on':i<n?'was':''})}};
const h=SY.stage(sec,draw,{rest:1,smooth:10});h.film=film;h.draw=draw})();
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{const {$,$$,clamp,lerp,seg,clock,sheet,fit,phone,still}=SY,box=$('#tweak');if(!box)return;
const row=$('.tweak-row',box),reel=$$('.tweak-reel',box),fr=$$('.fr',box),cv=fr.map(f=>$('canvas',f)),g=cv.map(c=>c.getContext('2d',{alpha:false})),over=$('.tweak-light',box),k=over.getContext('2d'),mid=$('.tweak-mid',box),page=$('.tweak-page',box),pile=$$('.tweak-page>i',box).map(e=>({e,v:-1})),note=$('[role=status]',box),asks=$$('.tweak-asks button',box);
const line=$$('li',page).map(e=>({e,b:$('b',e),m:$('em',e),c:$('circle',e),p:$('path',e),s:$('em span',e),w:-1,t:-1}));
const film=sheet(phone()?'media/tweak-versions-s':'media/tweak-versions',box,{cols:4,rows:1});
const SAY=['Put it all back.','Make the captions bigger.','Highlight the words in pink.','Bring me a bit closer.'];
const GO=1.25,BACK=.6,END=.16,ez=u=>(1-Math.cos(Math.PI*clamp(u)))/2,inv=f=>Math.acos(1-2*clamp(f))/Math.PI;
let ph=false,A,B,way=[],od=1,X=[0,0,0,0],last=['',''],lit=true;
const at=e=>{let x=0,y=0,n=e;for(;n&&n!==row;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}return{x,y,w:e.offsetWidth,h:e.offsetHeight}};
const size=()=>{ph=phone();A=at(fr[0]);B=at(fr[1]);const p=at(page),o=ph?6:14,gap=ph?10:22;cv.forEach((c,i)=>fit(c,fr[i]));od=fit(over,over).d;last=['',''];
 const z0=B.x-o,z1=B.x+B.w+o,zy=B.y-9,L=z1-z0;X=[z0,z1];
 way=line.map(({e,b,m})=>{const r=at(e),y=r.y+r.h-.5,q=[],add=(x,y)=>{const n=q.length;q.push([x,y,n?q[n-1][2]+Math.hypot(x-q[n-1][0],y-q[n-1][1]):0])},
  bend=(ax,ay,bx,by,c,e)=>{for(let i=1;i<=30;i++){const u=i/30,v=1-u;add(v*v*v*ax+3*v*v*u*(ax+c)+3*v*u*u*(bx-e)+u*u*u*bx,(v+3*u)*v*v*ay+(u+3*v)*u*u*by)}};
  add(p.x-gap,y);add(p.x+p.w,y);
  if(ph){bend(p.x+p.w,y,z1,zy,18,-18);add(z0,zy)}else{const e=(z0-p.x-p.w)*clamp(.62+Math.abs(y-zy)/900,.62,1);bend(p.x+p.w,y,z0,zy,e,e);add(z1,zy)}
  const D=q[q.length-1][2],Z=D+B.h+18,when=v=>GO*inv((at(v).x-p.x+gap)/Z);return{q,L,D,Z,ts:when(b),tk:when(m),off:GO*inv((gap+p.w+L*.7)/Z)}})};
const thin=()=>ph?2.6:3.2,ink=(c,f)=>{k.lineCap=k.lineJoin='round';k.strokeStyle=c('255,255,255');k.lineWidth=thin()+2;f();k.strokeStyle=c('17,153,215');k.lineWidth=thin();f()};
const bar=(a,b,y,l)=>{const c=(a+b)/2,h=(b-a)/2*l-thin()/2;if(h>0)ink(v=>`rgb(${v})`,()=>{k.beginPath();k.moveTo(c-h,y);k.lineTo(c+h,y);k.stroke()})};
const ribbon=(q,s0,s1,fade)=>{const spot=s=>{let j=1;while(j<q.length-1&&q[j][2]<s)j++;const p=q[j-1],m=q[j],u=(s-p[2])/(m[2]-p[2]||1);return[lerp(p[0],m[0],u),lerp(p[1],m[1],u)]},t=thin()/2,a=spot(s0+t),b=spot(s1-t),way=[a,...q.filter(p=>p[2]>s0+t&&p[2]<s1-t),b];
 ink(v=>{const l=k.createLinearGradient(a[0],a[1],b[0],b[1]);l.addColorStop(0,`rgba(${v},${(1-fade).toFixed(3)})`);l.addColorStop(.62,`rgba(${v},1)`);return l},()=>{k.beginPath();way.forEach((p,i)=>i?k.lineTo(p[0],p[1]):k.moveTo(p[0],p[1]));k.stroke()})};
const paint=(n,m,a,fresh)=>{const w=line.map((_,j)=>j<n?1:0),tk=w.slice(),pg=w.slice(),to=m?m.k||m.to:n,down=to>=n,H=B.h;let y=-99,glow=0,nod=0,light=null;
 if(m&&m.k){const c=way[m.k-1],d=c.Z*ez(a/GO),f=d-c.D;glow=seg(a,0,.16,'out')*(1-seg(a,GO-.1,GO+END,'move'));y=f>0?f-9:-99;w[m.k-1]=seg(a,c.ts,c.ts+.42,'out');tk[m.k-1]=seg(a,c.tk-.06,c.tk+.5,'lin');nod=Math.sin(Math.PI*seg(a,c.off,c.off+.42,'lin'));pg[m.k-1]=seg(a,c.off+.04,c.off+.5,'back');
  light=()=>f>0?bar(X[0],X[1],B.y-9+f,glow):ribbon(c.q,Math.max(0,d-c.L),d,clamp((c.D-d)/c.L*1.6))}
 else if(m){const u=ez(a/BACK)*(H+18)-9,v=down?u:H-u;glow=seg(a,0,.12,'out')*(1-seg(a,BACK-.08,BACK+END,'move'));y=v;
  line.forEach((_,j)=>{if(j<n!==j<to){const o=.07*(down?j-n:n-1-j);w[j]=tk[j]=pg[j]=down?seg(a,o,o+.4,'out'):1-seg(a,o,o+.34,'move')}});light=()=>bar(X[0],X[1],B.y+v,glow)}
 cv.forEach((c,i)=>{const id=i?n+'|'+to+'|'+(to===n?0:Math.round(clamp(y,-70,H+70)*4))+'|'+Math.round(glow*20):'as it was';if(!fresh&&id===last[i])return;last[i]=id;
  const q=g[i],W=fr[i].clientWidth,h=fr[i].clientHeight,d=c.width/W,v=clamp(y,0,H);q.setTransform(d,0,0,d,0,0);if(!film.ok){q.fillStyle='#fff';q.fillRect(0,0,W,h);return}
  if(!i)return film.cell(q,0,0,0,W,h);
  film.cell(q,v>=H?(down?to:n):down?n:to,0,0,W,H);if(v>0&&v<H){q.save();q.beginPath();q.rect(0,0,W,v);q.clip();film.cell(q,down?to:n,0,0,W,H);q.restore()}
  if(to!==n&&y>-70&&y<H+70){const z=down?-1:1,l=q.createLinearGradient(0,y,0,y+z*70);l.addColorStop(0,`rgba(255,255,255,${(.62*glow).toFixed(3)})`);l.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=l;q.fillRect(0,down?y-70:y,W,70)}});
 line.forEach((l,j)=>{if(l.w!==w[j]){l.w=w[j];l.b.style.setProperty('--w',w[j].toFixed(3))}
  if(l.t!==tk[j]){const q=l.t=tk[j];l.c.setAttribute('r',(12*seg(q,0,.5,'back')).toFixed(2));l.p.style.strokeDashoffset=(1-seg(q,.3,.8,'move')).toFixed(3);l.p.style.opacity=q>.3?1:0;l.s.style.opacity=seg(q,.25,.7,'lin').toFixed(3);l.s.style.transform=`translateX(${(-9*(1-seg(q,.2,.9,'out'))).toFixed(1)}px)`}});
 pile.forEach((o,j)=>{if(o.v!==pg[j]){o.v=pg[j];o.e.style.transform=`translateY(${(5*(j+1)*pg[j]).toFixed(2)}px)`}});
 page.style.transform=nod>.004?`translateY(${(nod*3).toFixed(2)}px)`:'';
 if(light||lit){k.setTransform(od,0,0,od,0,0);k.clearRect(0,0,over.clientWidth,over.clientHeight);k.translate(24,26);lit=!!light;if(light)light()}};
let inn=-1;const arrive=t=>{const v=clamp(t/1.1);if(v===inn)return;inn=v;const a=1-seg(t,0,.95,'out'),b=1-seg(t,.06,1.01,'out'),c=1-seg(t,.12,1.1,'out'),o=ph?26:70;
 reel[0].style.transform=a?`translate(${(-a*o).toFixed(1)}px,${(a*20).toFixed(1)}px) rotate(${(-a*2.4).toFixed(2)}deg)`:'';mid.style.transform=b?`translateY(${(b*46).toFixed(1)}px)`:'';reel[1].style.transform=c?`translate(${(c*o).toFixed(1)}px,${(c*20).toFixed(1)}px) rotate(${(c*2.4).toFixed(2)}deg)`:''};
let n=0,m=null,a=0,rush=1,want=null,sent=false,hand=false,turn=0,asked=0,due=0,T=0,away=false,mine=false,view=0,held=null,shown=-1;
const mark=i=>asks.forEach((b,j)=>b.classList.toggle('on',j===i));
const ask=(i,by)=>{const my=++turn;want=i;hand=!!by;sent=false;asked=T;mark(i-1);if(SY.ask)SY.ask.type(SAY[i],()=>{if(my===turn)sent=true});else sent=true};
const drop=()=>{turn++;want=null;mark(-1)};
const step=(t,dt)=>{/* out of sight and back: start again */if(away){away=false;n=0;m=null;drop();due=t}
 if(m){a+=dt*rush;if(a>=(m.k?GO:BACK)+END){n=m.k||m.to;if(want===null){if(m.k)mark(-1);due=t+(!m.k?.4:m.by?4:n===3?2.2:.85)}m=null;rush=1}}
 if(want!==null&&!hand&&!mine)drop();
 if(m)return;
 if(want!==null){if(want&&n!==want-1){m={to:want-1};a=0}else if(sent||t-asked>2.4){m=want?{k:want,by:hand}:{to:0};a=0;if(hand&&want)note.textContent=line[want-1].b.textContent+'. Saved.';want=null}}
 else if(mine&&view>=(n?.35:.72)&&t>due)ask(n<3?n+1:0)};
const PLAN=[[1,1],[4.45,2],[7.9,3],[12.1,0]],moment=s=>{let n=0;for(const [t0,i] of PLAN){const u=s%14-t0;if(u<0)break;if(u<(i?GO:BACK)+END)return[n,i?{k:i}:{to:0},u];n=i}return[n,null,0]};
const draw=(t,dt)=>{T=t;const fresh=film.take();if(held!==null){const v=moment(held),i=v[1]?v[1].k||0:v[0]||(held%14<9?1:0);arrive(held);mark(v[1]&&v[1].k?i-1:-1);if(i!==shown){shown=i;if(SY.ask)SY.ask.type(SAY[i])}return paint(...v,fresh)}arrive(t);step(t,dt);paint(n,m,a,fresh)};
const rest=()=>{film.take();size();paint(n,null,0,true)};
asks.forEach((b,i)=>b.addEventListener('click',()=>{if(still){n=i+1;if(SY.ask)SY.ask.type(SAY[n]);note.textContent=line[i].b.textContent+'. Saved.';return rest()}if(m)rush=2.4;ask(i+1,true)}));
size();if(still)n=3;paint(n,null,0,true);document.fonts.ready.then(size);addEventListener('resize',size);
if(!still){/* the bar belongs to the section that crosses 62% of the window (ask.js) */const has=()=>{const r=box.getBoundingClientRect(),y=innerHeight*.62;return r.top<y&&r.bottom>y};
 new IntersectionObserver((es,_,e=es[es.length-1])=>{if(!e.isIntersecting)mine=false;else setTimeout(()=>{mine=has()},120)},{rootMargin:'-62% 0px -38% 0px'}).observe(box);
 new IntersectionObserver((es,_,e=es[es.length-1])=>{view=e.intersectionRatio},{threshold:[0,.2,.35,.5,.72,.9,1]}).observe(fr[0]);
 new IntersectionObserver(es=>{if(es.some(e=>!e.isIntersecting))away=true},{rootMargin:'40px'}).observe(box)}
const h=clock(box,still?rest:draw,{rest:9});
if(!still){h.seek=s=>{held=s};h.free=()=>{held=null;shown=-1};h.set=s=>{held=null;shown=-1;away=false;drop();[n,m,a]=moment(s);due=T+1}}})();
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{const {$,clamp,lerp,still,phone,mq}=SY,sec=$('#wall');if(!sec)return;
const run=$('.wall-run',sec),st=$('.wall-stage',sec),cv=$('.wall-c',sec),hd=$('.wall-h',sec),KEEP=/[?&]keep/.test(location.search);
const GAP=.07,ROW=(1-GAP)*.75+GAP,RAD=.082,LAY={
 lap:{c:20,r:11,open:[[7,0],[9,0],[11,0],[6,2],[8,2],[10,2],[12,2]],half:55,back:.7,near:.1765,from:0,films:['media/wall-all','media/wall-big'],all:[2720,1200,160,120],big:[3584,1536,896,672],ring:[3584,1536,256,192],mid:(x,y)=>y<2&&(x==5||x==6||x==13||x==14)||(y==2||y==3)&&(x==5||x==14)||y==4&&x>4&&x<15},
 ph:{c:11,r:20,open:[[2,0],[4,0],[6,0],[2,2],[4,2],[6,2],[4,4]],half:33,back:.8,near:.395,from:-.5,films:['media/wall-all-s','media/wall-big-s'],all:[2048,1152,128,96],big:[2048,768,512,384],mid:()=>false}};
const RAMP=[['#043761','#024F80','#026AA1','#0282C0','#1199D7','#3EA9DA','#6DB9DC','#9DCBDD','#CBDBDF'],
 ['#2A169B','#3B25C6','#533AFD','#6B4EFF','#8568FF','#A088FF','#BBA8FF','#D3C7FF','#E6E0F6'],
 ['#2E8200','#399500','#40A500','#58B90C','#7ACB2C','#98DB3B','#B4E57A','#CDEFAD','#E0EDD3'],
 ['#D63A00','#EA4400','#FF4F00','#FF6A00','#FF8416','#FF9C4C','#FFB47C','#FFCDA6','#F5E1D2'],
 ['#CB2DAE','#DA40BF','#EC5ACF','#F776DC','#FF90E8','#FFA6ED','#FFBBF1','#FFD2F6','#F6E3F1']];
const VS=`#version 300 es
precision highp float;layout(location=0)in vec2 aL;layout(location=1)in vec4 aP;layout(location=2)in vec4 aU;layout(location=3)in vec3 aK;
uniform mat4 uM;uniform float uR,uA,uW,uB,uT;out vec2 vL;flat out vec2 vS;out vec2 vU;flat out vec2 vC;out float vD;
void main(){float ph=uW-aK.z,n=max(0.,floor(ph+.5)),f=clamp((ph-n)/uB,-1.,1.),g=1.-abs(f);g=g*g*(3.-2.*g);float a=(f<0.?1.:-1.)*g*1.5708;
 vec2 q=aL*aP.zw;float z=q.x*sin(a)+g*uT,s=(aP.x+q.x*cos(a))/uR+uA,r=uR-z;vL=q;vS=aP.zw;vU=aU.xy+vec2(aL.x+.5,.5-aL.y)*aU.zw;vC=vec2(mod(max(0.,floor(ph)+1.),5.),aK.x);vD=cos(a);
 gl_Position=uM*vec4(r*sin(s),aP.y+q.y,-r*cos(s),1.);}`;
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
const ramps=()=>{const N=256,o=new Uint8Array(N*5*4),Y=c=>(c[0]*.2126+c[1]*.7152+c[2]*.0722)/255,base=RAMP[0].map(hex),ys=[0,...base.map(Y),1],bl=[[2,8,14],...base,[255,255,255]];
 RAMP.forEach((r,j)=>{const cs=r.map(hex),k=[cs[0].map(v=>v*.55),...cs,[255,255,255]];for(let i=0;i<N;i++){const y=i/(N-1);let n=0;while(n<ys.length-2&&y>ys[n+1])n++;const u=clamp((y-ys[n])/(ys[n+1]-ys[n])),a=(j*N+i)*4;for(let c=0;c<3;c++)o[a+c]=lerp(k[n][c],k[n+1][c],u);o[a+3]=clamp(lerp(bl[n][2]-bl[n][0],bl[n+1][2]-bl[n+1][0],u),0,255)}});return[N,5,o]};
const start=()=>{gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:KEEP});if(!gl)return false;
 const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error('wall',gl.getShaderInfoLog(x));return x},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return false;gl.useProgram(pr);['uM','uR','uA','uW','uB','uT','uS','uG','uP'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
 const N=8,v=[];for(let i=0;i<=N;i++)v.push(i/N-.5,-.5,i/N-.5,.5);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);vb=gl.createBuffer();
 const an=gl.getExtension('EXT_texture_filter_anisotropic'),set=(...a)=>a.forEach(([k,x])=>gl.texParameteri(gl.TEXTURE_2D,k,x)),edge=[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]];
 tex=[2,3].map((lv,i)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);set(...edge,[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAX_LEVEL,lv]);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([2,106,161,255]));gl.generateMipmap(gl.TEXTURE_2D);return t});
 const p=gl.createTexture(),[pw,ph,px]=ramps();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,p);set(...edge,[gl.TEXTURE_MIN_FILTER,gl.LINEAR]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,pw,ph,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
 gl.uniform1i(U.uS,0);gl.uniform1i(U.uG,1);gl.uniform1i(U.uP,2);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);return true};
const hang=()=>{const n=phone()?'ph':'lap';if(L===LAY[n])return;L=LAY[n];const taken=new Set(),o=[],rnd=SY.rng(11),wide=L.c,tall=L.r;
 const put=(x,y,s,at,[fw,fh,pw,ph],px,py)=>{const w=s-GAP,h=s*ROW-GAP,ar=w/h/(pw/ph),in_=at&&s>1?6:3,cw=(pw-2*in_)*Math.min(1,ar),ch=(ph-2*in_)*Math.min(1,1/ar),cx=x+s/2-wide/2,cy=-(y+s/2)*ROW,ax=cx/wide+.5,ay=-cy/(tall*ROW);
  o.push(cx,cy,w,h,(px+(pw-cw)/2)/fw,(py+(ph-ch)/2)/fh,cw/fw,ch/fh,at,0,still?1-5*(.86*ax+.14*ay):.14+.5*ax+.1*ay+.02*rnd())};
 L.open.forEach(([x,y],i)=>{const[, ,w,h]=L.big;put(x,y,2,1,L.big,i%4*w,(i>>2)*h);for(const a of[0,1])for(const b of[0,1])taken.add(x+a+'_'+(y+b))});
 let i=0,j=0;for(let y=0;y<tall;y++)for(let x=0;x<wide;x++){if(taken.has(x+'_'+y))continue;if(L.mid(x,y)){const[, ,w,h]=L.ring,[, ,bw,bh]=L.big,k=j++;k<9?put(x,y,1,1,L.ring,3*bw+k%3*w,bh+(k/3|0)*h):put(x,y,1,1,L.ring,(k-9)*w,2*bh)}else{const[fw,,w,h]=L.all,c=fw/w,k=i++;put(x,y,1,0,L.all,k%c*w,(k/c|0)*h)}}
 count=o.length/11;gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(o),gl.STATIC_DRAW);[[1,4,0],[2,4,16],[3,3,32]].forEach(([l,s,f])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,44,f);gl.vertexAttribDivisor(l,1)});
 dress(L,n)};
const load=(i,s)=>{if(!gl)return;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s);gl.generateMipmap(gl.TEXTURE_2D)};
const paint=()=>{if(still)draw(1,0,0)};
const stand=(lay,n,i,url)=>new Promise(done=>{const up=s=>{if(L===lay&&!(films[n]&&films[n][i].ready)){load(i,s);paint()}done()},plain=()=>{const m=new Image();m.onload=()=>up(m);m.onerror=done;m.src=url};
 fetch(url).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b)).then(b=>{up(b);b.close()}).catch(plain)});
const dress=async(lay,n)=>{const has=films[n];if(has&&has.every(f=>f.ready))return has.forEach(f=>f.fresh=true);for(const e of['-0.webp','.webp'])await Promise.all(lay.films.map((s,i)=>stand(lay,n,i,s+e)));if(!still&&!films[n])films[n]=lay.films.map(s=>SY.film(s+'.mp4',sec,{near:1500}))};
const feed=()=>{const fs=films[phone()?'ph':'lap'];if(!fs)return;for(let j=0;j<2;j++){const i=turn=1-turn,f=fs[i],s=f.fresh&&f.src;if(s){f.fresh=false;load(i,s);return}}};
const size=()=>{if(!gl)return;const q=SY.fit(cv,st);W=q.W;H=q.H;hang();const m=phone(),a=L.half*Math.PI/180,bar=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar'))||(m?82:94);R=L.c/2/a;C=L.back*R;top=hd.offsetTop+hd.offsetHeight+(m?28:30);
 const near=(C+R)/(C+R*Math.cos(a)),across=2*R*Math.sin(a)*near,foot=H-(still?0:bar)-(m?10:24);u1=Math.min((W-(m?20:56))/across,((m?H/2+(foot-H/2)/near:foot)-top)/(L.r*ROW));u0=Math.max(u1,Math.min(L.near*W,m?1e4:.36*H));lens=u1*(C+R);paint()};
const view=(ex,ey,ez,tx,ty,tz)=>{let zx=ex-tx,zy=ey-ty,zz=ez-tz,l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;let xx=zz,xz=-zx;l=Math.hypot(xx,xz);xx/=l;xz/=l;const yx=zy*xz,yy=zz*xx-zx*xz,yz=-zy*xx;return new Float32Array([xx,yx,zx,0, 0,yy,zy,0, xz,yz,zz,0, -(xx*ex+xz*ez),-(yx*ex+yy*ey+yz*ez),-(zx*ex+zy*ey+zz*ez),1])};
const draw=(p,t,dt)=>{if(!gl||!W)return;feed();
 const n=sec.offsetHeight-innerHeight,q=still?1:(p*n-run.offsetTop)/Math.max(1,run.offsetHeight-H),pull=clamp((q-.015)/.5),e=still?1:pull*pull*(3-2*pull),v=clamp((q-.53)/.45);
 if(!held&&!still){if(q>.5)w+=Math.min(dt*1.1,dt*.25+Math.abs(v-pv)*4);else if(w>0){const c=w%5,s=dt*1.6;w=Math.min(c,5-c)<=s?0:c<2.5?w-s:w+s}}pv=v;
 lx+=(mx-lx)*(1-Math.exp(-dt*3));ly+=(my-ly)*(1-Math.exp(-dt*3));
 const u=u0*Math.pow(u1/u0,e)*(1+.05*clamp(-q*6)),d=lens/u,cy=-(H/2-top)/u,k=still?0:lerp(.35,1,e),yaw=k*(lx*.05+.018*Math.sin(t*.31)),pit=k*(ly*.026+.008*Math.sin(t*.23+1)),z=-R,f=2*lens/W,nr=.2,fr=90;
 const V=view(d*Math.sin(yaw)*Math.cos(pit),cy+d*Math.sin(pit),z+d*Math.cos(yaw)*Math.cos(pit),0,cy,z),P=new Float32Array([f,0,0,0, 0,f*W/H,0,0, 0,0,-(fr+nr)/(fr-nr),-1, 0,0,-2*fr*nr/(fr-nr),0]);
 gl.uniformMatrix4fv(U.uM,false,SY.mul(P,V));gl.uniform1f(U.uR,R);gl.uniform1f(U.uA,-lerp(L.from,0,e)/R);gl.uniform1f(U.uW,w);gl.uniform1f(U.uB,still?1e-4:.05);gl.uniform1f(U.uT,.5);
 gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,18,count)};
const says='A huge curved wall of screens. Each one is a different motion graphic, 199 in all. Across the wall their colours go from blue to violet, green, orange and pink.',flat=(...c)=>sec.classList.add('wall-flat',...c),
 wake=()=>{if(!start()){gl=null;cv.setAttribute('aria-label',says);return flat('wall-short')}size();new ResizeObserver(size).observe(st);document.fonts.ready.then(size);mq.addEventListener('change',size);
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;flat()});cv.addEventListener('webglcontextrestored',()=>{L=null;if(start()){sec.classList.remove('wall-flat');size()}})};
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){o.disconnect();wake()}},{rootMargin:'2000px 0px'}).observe(sec);
if(still)cv.setAttribute('aria-label',says);
if(matchMedia('(hover:hover)').matches){st.addEventListener('pointermove',e=>{mx=e.clientX/W*2-1;my=e.clientY/H*2-1},{passive:true});st.addEventListener('pointerleave',()=>{mx=my=0})}
const h=SY.stage(sec,draw,{rest:1}),sk=h.seek,fr=h.free;/* for photographs: scroll and time give the weather directly */h.seek=(p,t=0)=>{held=true;const n=sec.offsetHeight-innerHeight,q=(p*n-run.offsetTop)/Math.max(1,run.offsetHeight-H);w=4*clamp((q-.53)/.45)+t*.25;sk(p,t)};h.free=()=>{held=false;fr()};
})();
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{
const root=document.getElementById('brand2');if(!root)return;
const $=(s,e=root)=>e.querySelector(s),$$=(s,e=root)=>[...e.querySelectorAll(s)],mk=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e};
const mq=matchMedia('(prefers-reduced-motion: reduce)'),calm=()=>mq.matches||document.documentElement.classList.contains('still');
const phone=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait)');
const VA=['vault','Rich talking, with a safe that shuts on your keys'],TU=['turn','A dial turned from 0 to 7'];
const B={
 stripe:{n:'Stripe',u:'stripe.com',m:'#533AFD',c:['#533AFD','#FE83DE','#FFA511'],at:[[.12,.6],[.9,.62],[.85,.3]],ty:[.2,.32],co:[.145,.575],w:500,r:4,t:['#F3F0FF','#D9D1FF'],
  v:[['clickF','Rich talking, with a switch'],['auto','Rich talking, with a row of dominoes'],['globe','A globe with flights between cities'],['dial','Rich talking, with a dial'],TU,VA]},
 duolingo:{n:'Duolingo',u:'duolingo.com',m:'#40A500',c:['#58CC02','#58A700','#98DB3B'],at:[[.66,.53],[.7,.556],[.4,.45]],ty:[.66,.4],co:[.56,.51],w:700,r:13,t:['#F0FBE3','#CDF0A4'],
  v:[['machineF','Rich talking, with a wall of icons'],['ahead','Rich talking, with a race in lanes'],['year','A ring of days with a streak'],['interview','Rich talking, with a chat between AI and him'],TU,VA]},
 zapier:{n:'Zapier',u:'zapier.com',m:'#FF4F00',c:['#FF4F00','#201515','#FFFEFB'],at:[[.62,.6],[.2,.3],[.9,.3]],ty:[.2,.42],co:[.6,.79],w:600,r:5,t:['#FFF4E8','#FFD6AE'],
  v:[['splitF','Rich talking, with one job split four ways'],['machine','Rich talking, with a wall of icons'],['switch','A switch turned on'],['holes','Rich talking, with a scan of an app'],TU,VA]},
 canva:{n:'Canva',u:'canva.com',m:'#7D2AE8',c:['#7D2AE8','#6A4BFF','#00C4CC'],at:[[.08,.08],[.08,.22],[.08,.45]],ty:[.4,.22],co:[.44,.36],w:400,r:16,t:['#F1ECFF','#BDEBF2'],
  v:[['motionF','Rich talking, with a ribbon of light'],['skill','Rich talking, with a flock of arrows'],['extrude','The word Yours turning solid'],['taste','Rich talking, with a glass ball over a word'],TU,VA]},
 gumroad:{n:'Gumroad',u:'gumroad.com',m:'#E346C4',c:['#FF90E8','#000000','#F4F4F0'],at:[[.74,.74],[.33,.61],[.5,.18]],ty:[.35,.39],co:[.31,.58],w:500,r:14,t:['#FFF0FC','#FFC9F4'],
  v:[['tasteF','Rich talking, with a ribbon of light behind him'],['agents','Rich talking, with a timeline of jobs'],['flap','A letter board changing its words'],['tests','Rich talking, with a plan that builds an app'],TU,VA]}};
const AT=c=>({globe:34,year:40,switch:26,extrude:12,flap:20,turn:10})[c]??(c.endsWith('F')?8:28);
const N=6,STEP=Math.PI*2/N,src=(b,c,x)=>`media/brands/${b}/${c}.${x}`;
const rig=$('.b2-rig'),ring=$('.b2-ring'),page=$('.b2-page'),disc=$('.b2-floor canvas'),tint=$('.b2-tint'),tabs=$$('[role=tab]'),panel=$('.b2-stage');
const clamp=(x,a,b)=>x<a?a:x>b?b:x,outE=u=>1-Math.pow(1-u,4),inE=u=>u*u*u,mod=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a};
let cur=null,sets=[],ang=0,boost=0,goto=null,held=false,wait=0,seen=false,raf=0,last=0,drag=null,cw=300,warmed={};

function build(id){const s={id,t:0,out:0,cards:B[id].v.map(([c,label],i)=>{const e=mk('figure','b2-card'),im=mk('img'),v=newFilm(true),f=face(v,()=>f.classList.add('on'));im.alt=label;im.decoding='async';im.src=src(id,c,'webp');
  v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.preload='none';v.tabIndex=-1;v.disablePictureInPicture=true;
  e.append(im,f);e.style.setProperty('--t2',B[id].t[1]);e.style.setProperty('--p',AT(c)+'%');e.style.opacity=0;rig.append(e);return{e,v,c,i,on:false}})};return s}
const load=(s,k)=>{if(!k.v.src){k.v.src=src(s.id,k.c,'mp4');k.v.preload='auto'}};
const kill=s=>{s.cards.forEach(k=>{k.v.pause();k.v.removeAttribute('src');k.v.load();dropFilm(k.v);k.e.remove()});sets=sets.filter(x=>x!==s)};
const play=(s,k,on)=>{if(k.on===on)return;k.on=on;if(on){load(s,k);const p=k.v.play();p&&p.catch(e=>{if(e.name!=='NotAllowedError')k.on=false})}else k.v.pause()};
function warm(id,films=true){if(warmed[id]||id===cur)return;warmed[id]=1;const a=[new Image()];a[0].src=src(id,'site','webp');B[id].v.forEach(([c],i)=>{const m=new Image();m.src=src(id,c,'webp');a.push(m)});
  if(films&&!calm())[0,1,5].forEach(i=>fetch(src(id,B[id].v[i][0],'mp4'),{priority:'low'}).catch(()=>{}));warmed[id]=a}

function place(s,k,now){let q=1,o=0;const dly=k.i*.045;
  if(s.t)q=outE(clamp((now-s.t)/1000/1.25-dly,0,1));if(s.out)o=inE(clamp((now-s.out)/1000/.46-dly*.5,0,1));
  const a=mod(k.i*STEP-ang-(1-q)*2.7+o*1.1),c=Math.cos(a),n=Math.sin(a),R=cw*(phone.matches?1.3:1.5)*(.12+.88*q)*(1+o*1.5);
  const x=n*R,z=(c-1)*R*1.02+o*120,y=(1-c)*-cw*.2+(1-q)*cw*.5-o*cw*.5,op=Math.min(1,q*2.2)*(1-o);
  k.e.style.transform=`perspective(1300px) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${(n*22).toFixed(2)}deg)`;k.e.style.opacity=op.toFixed(3);k.e.style.zIndex=Math.round(c*50)+60;
  const v=((1-c)*.27).toFixed(2);if(v!==k.veil)k.e.style.setProperty('--v',k.veil=v);
  return c}
function fan(){const s=sets[sets.length-1];if(!s)return;s.cards.forEach(k=>{let p=((k.i-Math.round(ang/STEP))%N+N)%N;if(p>N/2)p-=N;const a=Math.abs(p),sp=phone.matches?.34:.46;
  k.e.style.transform=`translate3d(${p*cw*sp}px,${a*a*cw*.028}px,0) rotate(${p*5}deg) scale(${1-a*.07})`;k.e.style.opacity=1;k.e.style.zIndex=20-a*2+(p>0?1:0);k.e.style.setProperty('--v',a*.1);play(s,k,false)})}

function frame(now){raf=0;const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  if(drag&&drag.on){ang+=(drag.want-ang)*Math.min(1,dt*26)}
  else if(goto!==null){const d=goto-ang;ang+=d*(1-Math.exp(-dt*6.5));if(Math.abs(d)<.002){ang=goto;goto=null}}
  else{const go=held||now<wait?0:.5*(1-.88*Math.cos(ang*N));ang+=(go+boost)*dt}
  boost*=Math.exp(-dt*2.4);if(Math.abs(boost)<.004)boost=0;
  for(const s of sets.slice()){const f=s.cards.map(k=>[place(s,k,now),k]);
    if(s.out){if(now-s.out>640)kill(s);else s.cards.forEach(k=>play(s,k,false));continue}
    if(s.t&&now-s.t>1700)s.t=0;
    f.sort((a,b)=>b[0]-a[0]).forEach(([c,k],i)=>play(s,k,!held&&i<3&&c>.18));
    if(!s.t&&!s.all){s.all=1;s.cards.forEach(k=>load(s,k))}}
  disc.style.transform=`rotate(${(ang*57.2958).toFixed(2)}deg)`;
  if(!(held&&!boost&&goto===null&&!(drag&&drag.on)&&sets.length<2&&!(cur&&sets[0]&&sets[0].t)))wake()}
const wake=()=>{if(!raf&&seen&&!document.hidden&&!calm()){raf=requestAnimationFrame(frame)}};
const sleep=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=0;sets.forEach(s=>s.cards.forEach(k=>play(s,k,false)))};

function floor(m){const g=disc.getContext('2d');g.clearRect(0,0,1200,1200);g.fillStyle=m;for(let r=120;r<590;r+=36){const n=Math.round(r*Math.PI*2/38),f=1-Math.pow(r/600,3);g.globalAlpha=.15+.6*f;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+r*.01;g.beginPath();g.arc(600+Math.cos(a)*r,600+Math.sin(a)*r,2.2+3.6*f,0,7);g.fill()}}}

function read(id){const b=B[id],olds=$$('.b2-set:not(.off)'),old=olds[0],s=mk('div','b2-set');s.style.setProperty('--m',b.m);
  s.innerHTML=`<div class="b2-shot"><b>${b.u}</b><img src="${src(id,'site','webp')}" width="1120" height="700" alt="The top of ${b.u}"><div class="b2-scan"></div></div><div class="b2-chips"><div class="b2-chip"><u>${b.c.map(c=>`<i style="background:${c}"></i>`).join('')}</u>Colours</div><div class="b2-chip"><em style="font-family:'b2-${id}',sans-serif;font-weight:${b.w}">Aa</em>Type</div><div class="b2-chip"><s style="border-top-left-radius:${b.r}px"></s>Corners</div></div>`;
  page.append(s);const sm=phone.matches,E='cubic-bezier(.16,1,.3,1)';
  if(calm()||!s.animate){$$('.b2-set').forEach(e=>e!==s&&e.remove());return}
  const T=sm?'':'rotateY(9deg) rotateX(2deg)';
  olds.forEach(e=>{e.classList.add('off');e.animate([{opacity:1,transform:T||'none'},{opacity:0,transform:`translate3d(-46px,0,0) ${T}`}],{duration:260,easing:'ease-in',fill:'forwards'}).finished.then(()=>e.remove(),()=>e.remove())});
  s.animate([{opacity:0,transform:`translate3d(0,44px,0) ${T}`},{opacity:1,transform:T||'none'}],{duration:620,delay:old?130:0,easing:E,fill:'backwards'});
  const t0=old?380:320,img=s.querySelector('img'),scan=s.querySelector('.b2-scan'),im=img.getBoundingClientRect(),W=img.offsetWidth,H=img.offsetHeight;
  scan.animate([{transform:'translate3d(0,-100%,0)',opacity:.55},{transform:'translate3d(0,205%,0)',opacity:.55,offset:.94},{transform:'translate3d(0,220%,0)',opacity:0}],{duration:820,delay:t0,easing:'cubic-bezier(.4,0,.5,1)'});
  const at=e=>{let x=0,y=0,p=e;while(p&&p!==s){x+=p.offsetLeft;y+=p.offsetTop;p=p.offsetParent}return[x+e.offsetWidth/2,y+e.offsetHeight/2]},top=s.offsetHeight-H;
  const lift=(e,p,extra,d)=>{const[a,z]=at(e),dx=(sm?Math.max(p[0]*W,e.offsetWidth*.56):p[0]*W)-a,dy=top+p[1]*H-z;e.animate([{transform:`translate3d(${dx}px,${dy}px,0) scale(.3)`,opacity:0},{transform:`translate3d(${dx}px,${dy-14}px,0) scale(1.12)`,opacity:1,offset:.28},{transform:'none',opacity:1}],{duration:d||760,delay:t0+90+p[1]*560+extra,easing:'cubic-bezier(.3,.7,.2,1)',fill:'backwards'})};
  const ch=$$('.b2-chip',s);ch.forEach((e,i)=>lift(e,i===0?b.at[0]:i===1?b.ty:b.co,i*50));$$('u i',s).forEach((e,i)=>i&&e.animate([{transform:'translate3d(-60%,0,0) scale(.2)',opacity:0},{transform:'none',opacity:1}],{duration:420,delay:t0+560+i*110,easing:E,fill:'backwards'}))}

function pick(id,focus){if(id===cur)return;const first=!cur;cur=id;const b=B[id];
  tabs.forEach(t=>{const on=t.dataset.b===id;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;if(on&&focus)t.focus()});
  panel.setAttribute('aria-labelledby','b2-t-'+id);ring.setAttribute('aria-label',`Finished videos in ${b.n}'s brand. Use the left and right arrow keys to turn it.`);
  let g=$(`[data-g=${id}]`,tint);if(!g){g=mk('i');g.dataset.g=id;g.style.setProperty('--t1',b.t[0]);g.style.setProperty('--t2',b.t[1]);tint.append(g);g.offsetWidth}
  $$('i',tint).forEach(e=>e.classList.toggle('on',e===g));
  const now=performance.now();goto=null;boost=0;wait=0;
  if(calm()){sets.slice().forEach(kill);ang=0;sets.push(build(id));fan();floor(b.m);read(id);return}
  sets.forEach(s=>{if(!s.out)s.out=now});ang=Math.round(ang/(Math.PI*2))*Math.PI*2;const s=build(id);s.t=now+(first?0:170);sets.push(s);
  if(first)floor(b.m);else{disc.style.opacity=0;setTimeout(()=>{if(cur===id){floor(b.m);disc.style.opacity=1}},380)}
  read(id);wake()}

tabs.forEach((t,i)=>{t.addEventListener('click',()=>pick(t.dataset.b));['pointerenter','focus'].forEach(e=>t.addEventListener(e,()=>warm(t.dataset.b)));
  t.addEventListener('keydown',e=>{const j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:4}[e.key];if(j===undefined)return;e.preventDefault();pick(tabs[(j+5)%5].dataset.b,true)})});
function step(d){if(calm()){ang+=d*STEP;fan();return}goto=(Math.round((goto===null?ang:goto)/STEP)+d)*STEP;boost=0;wait=performance.now()+4200;wake()}
ring.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();step(d)}});
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>step(+b.dataset.go)));
$('[data-hold]').addEventListener('click',e=>{held=!held;root.classList.toggle('held',held);e.currentTarget.setAttribute('aria-label',held?'Play the videos':'Pause the videos');if(held)sets.forEach(s=>s.cards.forEach(k=>play(s,k,false)));wake()});
ring.addEventListener('pointerdown',e=>{if(e.button)return;drag={x:e.clientX,y:e.clientY,a:ang,want:ang,on:false,id:e.pointerId,vx:0,px:e.clientX,pt:e.timeStamp}});
ring.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x;if(!drag.on){if(Math.abs(dx)<6)return;drag.on=true;drag.x=e.clientX;drag.a=ang;goto=null;boost=0;ring.setPointerCapture(e.pointerId);return}
  drag.want=drag.a-(e.clientX-drag.x)/(cw*1.25);const dt=e.timeStamp-drag.pt;if(dt>0){drag.vx=drag.vx*.6+.4*(e.clientX-drag.px)/dt;drag.px=e.clientX;drag.pt=e.timeStamp}wake()});
const drop=e=>{if(!drag||drag.id!==e.pointerId)return;if(drag.on){if(calm()){ang=Math.round(drag.want/STEP)*STEP;fan()}else{const v=e.timeStamp-drag.pt>90?0:-drag.vx*1000/(cw*1.25);if(Math.abs(v)>.5)boost=clamp(v,-7,7);else{goto=Math.round(ang/STEP)*STEP}wait=performance.now()+2600}}
  drag=null;wake()};ring.addEventListener('pointerup',drop);ring.addEventListener('pointercancel',drop);ring.addEventListener('dragstart',e=>e.preventDefault());
let sy=scrollY;addEventListener('scroll',()=>{const d=scrollY-sy;sy=scrollY;if(seen&&!held&&goto===null&&!drag)boost=clamp(boost+d*.0042,-2.6,2.6)},{passive:true});

const size=()=>{const c=rig.firstElementChild;cw=c?c.offsetWidth:cw;if(calm())fan()};new ResizeObserver(size).observe(ring);
new IntersectionObserver((es,_,e=es[es.length-1])=>{seen=e.isIntersecting;if(seen)wake();else sleep()},{rootMargin:'80px 0px'}).observe(panel);
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){o.disconnect();if(!cur)warm('stripe',false)}},{rootMargin:'1200px 0px'}).observe(panel);
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();pick('stripe');size()},{rootMargin:'0px 0px -18% 0px'}).observe(panel);
new IntersectionObserver((es,_,e=es[es.length-1])=>{if(!e.isIntersecting)sets.forEach(s=>s.cards.forEach(k=>{const v=k.v,b=v.buffered;if(!v.src||b.length===1&&b.end(0)>v.duration-.2)return;v.pause();k.on=false;v.removeAttribute('src');v.load()}))},{rootMargin:'1800px 0px'}).observe(panel);
document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake());
const mode=()=>{root.classList.toggle('calm',calm());if(!cur)return;const id=cur;sleep();sets.slice().forEach(kill);cur=null;pick(id)};mq.addEventListener('change',mode);root.classList.toggle('calm',calm());
})();

document.querySelectorAll('#brand2 [role=tab]').forEach(t=>t.addEventListener('click',()=>{if(window.SY&&SY.ask)SY.ask.type(`Make it look like ${t.dataset.b}.com.`)}));
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{const {$,$$,clamp,lerp,seg,still,phone,sheet,clock}=SY,sec=$('#more');if(!sec)return;
const SAY="Please make variations of these I can post as trial Reels.",row=$('.more-row',sec),film=sheet('media/more-films'+(phone()?'-s':''),sec,{cols:3,rows:2,near:1400});
const C=$$('.more-c',sec).map((b,i)=>({b,i,k:i%3-1,hand:i/3|0,m:$('.more-m',b),cv:$('canvas',b),g:$('canvas',b).getContext('2d',{alpha:false}),sh:$('.more-s',b),tag:$('.more-t',b),lab:$('.more-l',b),f:0,v:0,ph:i*2.1+.6,z:-1}));
const swing=(u,w,z)=>{if(u<=0)return 0;const d=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*u)*(Math.cos(d*u)+z*w/d*Math.sin(d*u))};
let D=still?[-9,-9]:[1e9,1e9],one=false,W=0,ph=false,S=1,F=236,V=190,at=[],pick=-1,over=-1,sent=false,asked=0,wait=0,seen=[true,false];
const size=()=>{W=row.clientWidth;ph=phone();const H=innerHeight,TILT=ph?3:4,a=TILT*Math.PI/180;
 if(ph){F=Math.min((W-22)/2.725,H*.34,230);S=F/236}
 else{const top=row.offsetTop;S=Math.min((W-84)/1420,Math.max((H-94-top-74)/420,.56),1.22);F=236*S}
 V=F*.805;const fh=F*16/9,vh=V*16/9,half=V/2*Math.cos(a)+vh/2*Math.sin(a),off=F/2+half+(ph?3:3*S),gap=ph?0:32*S+off+half,base=fh+(ph?14:20*S),each=base+(ph?26:30),y1=ph?each+34:0;
 at=C.map(c=>{const film=c.k===0,w=film?F:V,h=film?fh:vh,cx=W/2+(ph?0:(c.hand?gap:-gap))+c.k*off,top=(ph&&c.hand?y1:0),cy=film?top+fh/2:top+base-(ph?3:4)-h/2-Math.sin(a)*w/2;return{w,h,cx,cy,top,film,lift:cy-top-fh/2,off:c.k*off,r:film?0:c.k*TILT,base:top+base,foot:base-(ph?3:2),together:ph?0:(c.hand?-1:1)*(gap-F/2-24*S)}});
 row.style.setProperty('--more-h',(ph?y1+each:each)+'px');
 C.forEach((c,i)=>{const p=at[i],d=Math.min(devicePixelRatio||1,ph?2:1.75),cw=Math.min(ph?288:432,Math.round(p.w*d*(p.film?1.08:1.2)));c.b.style.cssText=`width:${p.w.toFixed(1)}px;height:${(p.h+44).toFixed(1)}px;transform:translate(${(p.cx-p.w/2).toFixed(1)}px,${(p.cy-p.h/2).toFixed(1)}px)`;c.m.style.width=p.w.toFixed(1)+'px';c.m.style.height=p.h.toFixed(1)+'px';if(c.cv.width!==cw){c.cv.width=cw;c.cv.height=Math.round(cw*16/9);c.g.imageSmoothingQuality='high'}c.lw=c.lab.offsetWidth;c.z=-1});film.f.fresh=true;if(film.ok)paint()};
const paint=()=>{C.forEach(c=>film.cell(c.g,c.i,0,0,c.cv.width,c.cv.height));row.classList.add('in')};/* until then the canvases are black, so the pale card behind them shows instead */
const LATE=[0,0,.13,.09,.07,.22];
let seenAt=0,lost=false;const watch=f=>{const n=f.v.currentTime;if(f.fresh)lost=false;else if(f.v.readyState>1&&Math.abs(n-seenAt)>(lost?.03:.15))lost=f.fresh=f.ready=true;else return;seenAt=n};
const draw=(t,dt)=>{if(!W)return;const ff=film.f;watch(ff);if(ff.ready&&ff.img&&ff.v.paused&&ff.v.currentTime<.05){ff.ready=false;ff.fresh=true}/* a phone saving power won't start it until a tap: the still is the better picture */if(film.take())paint();if(!still&&!one)deal(t,dt);
 C.forEach((c,i)=>{const p=at[i],d=D[c.hand],u=t-d,o=C[c.hand*3+1],hp=at[c.hand*3+1];
  const go=swing(u,6.2,.86),hx=hp.cx+hp.together*(1-go),wake=still?0:clamp((u-.6)/1.2),A=wake*Math.sin(t*.52+c.ph),B=wake*Math.sin(t*.66+c.ph*1.7);
  let x,y,r,s,shade=0;
  if(p.film){x=hx;y=p.cy-(u>0?7*S*Math.exp(-u*5)*Math.sin(Math.min(1,u/.5)*Math.PI):0);r=0;s=1;y+=B*2}
  else{const q=u-LATE[i],loose=seg(t,.1,1.25),k=c.k,X=swing(q,8.8,.74),Y=swing(q-.03,7.4,.7),R=swing(q-.02,7,.5),Z=swing(q,8,.85),back=q>-.16&&q<0?Math.sin((q+.16)/.16*Math.PI)*5:0;
   const dx=k*(lerp(5,15,loose)*S-back),dy=lerp(3,7,loose)*S,dr=k*lerp(1.4,4.2,loose);
   x=hx+lerp(dx,p.off,X);y=hp.cy+lerp(dy,p.lift,Y)-Math.sin(clamp(q/.62)*Math.PI)*30*S;r=lerp(dr,p.r,R);s=lerp(1.165,1,Z);
   shade=.34*(1-clamp((Math.abs(x-hx)-F*.12)/(F*.62)));x+=A*2.4;y+=B*3;r+=A*.45}
  const hot=pick>=0?pick:over,want=hot===i&&u>.5?1:0;if(dt){c.v+=((want-c.f)*190-c.v*22)*dt;c.f+=c.v*dt}const f=c.f;
  let push=0;for(const n of C)if(n!==c&&n.hand===c.hand&&n.f>.001)push+=Math.sign(c.i-n.i)*n.f*(ph?5:(at[n.i].film?12:18)*S);
  if(!p.film)push+=c.k*f*11*S;x+=push;r*=1-f;s*=1+f*(p.film?.07:ph?.42:F/V-1+.04);y=lerp(y,p.film?p.cy-F*.03:p.top+p.foot-p.h*s/2,f);if(ph&&!p.film)x=lerp(x,clamp(x,V*.71+9,W-V*.71-9),f);
  const ox=p.cx-p.w/2,oy=p.cy-p.h/2;
  c.m.style.transform=`translate(${(x-p.w/2-ox).toFixed(2)}px,${(y-p.h/2-oy).toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;c.sh.style.opacity=shade.toFixed(3);
  const z=f>.04?5+Math.round(f*3):p.film?3:1;if(z!==c.z)c.b.style.zIndex=c.z=z;
  if(c.tag){const g=u-LATE[i]-.56,e=seg(g,0,.34,'back'),k=c.k;c.tag.style.opacity=clamp(g/.1).toFixed(2);c.tag.style.transform=`translate(${(k*(ph?-9:lerp(-9,32,clamp((S-.5)/.35)))).toFixed(1)}%,-42%) rotate(${(-r-k*lerp(16,-2,e)).toFixed(2)}deg) scale(${(lerp(1.9,1,e)/s).toFixed(3)})`}
  const la=p.film?1:seg(u-LATE[i],.42,.82,'out'),lx=(p.film?hx:p.cx)+push;c.lab.style.opacity=la.toFixed(3);c.lab.style.transform=`translate(${(lx-c.lw/2-ox).toFixed(2)}px,${(p.base-oy+6+(1-la)*8).toFixed(2)}px)`;
  const on=u-LATE[i]>.55||(p.film);if(on!==c.on)c.b.classList.toggle('on',c.on=on)})};
const deal=(t,dt)=>{if(D[0]<1e8&&D[1]<1e8)return;wait+=dt;
 if(!sent){const r=sec.getBoundingClientRect(),H=innerHeight*.62;asked=r.top<H&&r.bottom>H?asked+dt:asked>1e3?asked:0;if(asked>.08&&asked<1e3&&SY.ask){asked=1e4;SY.ask.type(SAY,()=>{sent=true})}if(wait>2.6)sent=true;if(!sent)return}
 for(const h of [0,1])if(D[h]>1e8&&(!ph||seen[h])&&t>.4){D[h]=t+.02;if(!h&&film.f.v.readyState>1)film.f.v.currentTime=0}};   /* the film starts over as they go, on its best moment */
const h=clock(sec,draw,{rest:9});for(const k of ['seek','set']){const f=h[k];h[k]=s=>{one=true;D=[1.35,1.35];f(s)}}
new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))seen[1]=true},{threshold:.5}).observe(C[4].b);
const can=matchMedia('(hover:hover)').matches;C.forEach((c,i)=>{if(can){c.b.addEventListener('pointerenter',()=>{over=i});c.b.addEventListener('pointerleave',()=>{if(over===i)over=-1})}
 c.b.addEventListener('focus',()=>{if(c.b.matches(':focus-visible'))pick=i});c.b.addEventListener('blur',()=>{if(pick===i)set(-1)});c.b.addEventListener('click',()=>set(pick===i?-1:i))});
const set=i=>{pick=i;C.forEach((c,j)=>c.b.setAttribute('aria-pressed',String(j===i)));if(still){C.forEach((c,j)=>c.f=+(j===i));draw(9,0)}};
document.addEventListener('pointerdown',e=>{if(pick>=0&&!e.target.closest('.more-c'))set(-1)});
size();document.fonts.ready.then(()=>{size();if(still)draw(9,0)});let q=0;addEventListener('resize',()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>{if(ph&&phone()&&row.clientWidth===W)return;/* only a phone's toolbar */size();if(still)draw(9,0)})});
h.point=i=>{C.forEach((c,j)=>{c.f=+(j===i);c.v=0})}})();
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{const {$,$$,clamp,lerp,seg,still,phone,clock}=SY,sec=$('#less');if(!sec)return;
const row=$('.less-row',sec),head=$('.head',sec),D=Math.PI/180,STEP=9,can=matchMedia('(hover:hover)').matches;
let W=0,ph=phone(),w=250,hh=444,R=1759,P=1400,cy=236,lean=0,to=0,over=-1,cur=null;
const C=$$('.less-c',sec).map((b,i)=>{const cv=$('canvas',b),c={b,i,k:i-2,n:b.dataset.f,t0:+b.dataset.t,len:+b.dataset.l,s:$('.less-s',b),nm:$('.less-n',b),bar:$('.less-p b',b),img:$('img',b),cv,g:cv.getContext('2d',{alpha:false}),f:0,v:0,x0:0,at:0,lost:false,ready:false};
 c.film=SY.film(`media/less-${c.n}.mp4`,b,{near:ph?'900px 140':1200});const v=c.film.v;v.addEventListener('loadedmetadata',()=>{c.len=v.duration;v.currentTime=cur===c?0:c.t0},{once:true});v.addEventListener('seeked',()=>{c.ready=true;c.at=v.currentTime;landed(v)});return c});
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){o.disconnect();C.forEach(c=>c.img.loading='eager')}},{rootMargin:'1400px'}).observe(sec);
const place=a=>{const x=R*Math.sin(a),z=R*(1-Math.cos(a));return[x,z,P/(P-z)]},side=(a,u)=>(R*Math.sin(a)+u*w/2*Math.cos(a))*P/(P-R*(1-Math.cos(a))-u*w/2*Math.sin(a));let gut=20;
const size=()=>{W=row.clientWidth;ph=phone();const H=innerHeight;
 if(ph){gut=parseFloat(getComputedStyle(row).paddingLeft)||20;C.forEach(c=>{c.b.style.width='';c.b.style.height=c.b.style.transform=c.s.style.cssText=c.nm.style.cssText=''});row.style.removeProperty('--less-h');w=C[0].b.offsetWidth}
 else{const free=H-94-66-(row.getBoundingClientRect().top-head.getBoundingClientRect().top)-86;w=Math.min((W-140)/5.66,Math.max(free/1.893,150),310);/* the window's width always wins, so nothing is ever cut off */hh=w*16/9;R=w*7.036;P=w*5.6;const far=place(2*STEP*D)[2],half=hh/2*far;cy=half+4;
  C.forEach(c=>{const A=c.k*STEP*D,[x,,s]=place(A),bw=side(A,1)-side(A,-1),l=W/2+side(A,-1);c.x0=x*s;c.b.style.cssText=`--p0:${(c.t0/c.len).toFixed(3)};width:${bw.toFixed(1)}px;height:${(cy+half+84).toFixed(1)}px;transform:translate(${l.toFixed(1)}px,0)`;c.s.style.cssText=`width:${w.toFixed(1)}px;height:${hh.toFixed(1)}px;left:${(W/2-w/2-l).toFixed(1)}px;top:${(cy-hh/2).toFixed(1)}px`;c.nm.style.cssText=`left:0;top:${(cy+half+15).toFixed(1)}px;width:100%`});
  row.style.setProperty('--less-h',(cy+half+84).toFixed(0)+'px')}
 const out=$('.less-out',sec);sec.dataset.blue=((out.offsetTop+out.offsetHeight*.26)/sec.offsetHeight).toFixed(3)};
const fresh=(c,v)=>{const d=Math.abs(v.currentTime-c.at);if(c.film.fresh)c.lost=false;else if(d>(c.lost?.03:.15))c.lost=true;else return false;c.at=v.currentTime;c.film.fresh=false;return true};
const draw=(t,dt)=>{if(!W)return;
 for(const c of C){const v=c.film.v;if(c.ready&&v.readyState>1&&fresh(c,v)){c.g.drawImage(v,0,0,432,768);if(!c.go){c.go=true;c.b.classList.add('go')}if(cur===c&&!bv.ok)hold.drawImage(c.cv,0,0)}if(c.ready)c.bar.style.transform=`scaleX(${(v.currentTime/c.len).toFixed(4)})`}
 if(cur)return;
 if(ph){const st=w+16,x=row.scrollLeft,mx=Math.max(1,5*st-16+2*gut-W),on=lerp(gut+w/2,W-gut-w/2,clamp(x/mx));for(const c of C){const e=seg(t,.07*c.i,.9+.07*c.i,'out'),d=clamp((gut+w/2+c.i*st-x-on)/st,-1.3,1.3)+(1-e)*1.4;c.a=-d*11;c.b.style.transform=e<1?`translate3d(${((1-e)*(90+50*c.i)).toFixed(1)}px,0,0)`:'';c.s.style.transform=`perspective(1100px) rotateY(${c.a.toFixed(2)}deg)`}return}
 lean+=(to-lean)*(dt?1-Math.exp(-dt*3.4):0);/* it slides along its curve a little, never so far that an end screen could leave the window */
 const sway=still?0:Math.sin(t*.5)*.45*clamp((t-1)/2)+lean,hot=over<0?0:C[over].f;
 for(const c of C){const k=c.k,far=Math.abs(k),e=seg(t,far?.07*(far-1):0,1.02+(far?.07*(far-1):0),'out');
  if(dt){c.v+=(((over===c.i&&t>1?1:0)-c.f)*150-c.v*20)*dt;c.f+=c.v*dt}
  const a=(k*STEP+Math.sign(k)*(27+8*far)*(1-e)+sway+(hot&&over!==c.i&&far<2?Math.sign(c.i-over)*hot*.35:0))*D,[x,z0]=place(a),z1=z0-(k?0:(1-e)*w*.5),z=z1+c.f*w*.3,s=P/(P-z);
  c.s.style.transform=`perspective(${P.toFixed(0)}px) translate3d(${(x*(P-z)/(P-z1)).toFixed(2)}px,${((k?0:(1-e)*20)-hh/2*(s-P/(P-z1))/s).toFixed(2)}px,${z.toFixed(2)}px) rotateY(${(-a/D*(1-c.f*.8)).toFixed(3)}deg)`;c.a=-a/D;
  const q=c.f>.05?2:1;if(q!==c.q)c.b.style.zIndex=c.q=q;
  const l=seg(t,.3+.07*far,.85+.07*far,'out');c.nm.style.opacity=l.toFixed(3);c.nm.style.transform=`translate(${(x*P/(P-z0)-c.x0).toFixed(2)}px,${((1-l)*10).toFixed(2)}px)`}};
const pop=$('#less-pop'),big=$('.less-big',pop),bv=$('video',big),hold=$('canvas',big).getContext('2d',{alpha:false}),bar=$('.less-seek',pop),time=$('.less-time',pop),play=$('.less-play',pop),snd=$('.less-snd',pop),sndT=$('span',snd),root=document.documentElement;
let raf=0,want=null,drag=false,going=false,shutting=false,top=false,off=null,sound=false,moved=false,wait=0;const on=()=>bv.ok||!cur||!cur.film.v.readyState?bv:cur.film.v,len=()=>cur?cur.len:1,mmss=s=>`${s/60|0}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const show=s=>{const n=len(),f=(clamp(s/n)*100).toFixed(2);if(!drag)bar.value=f;bar.style.setProperty('--f',f+'%');const m=`${mmss(Math.min(s,n))} / ${mmss(n)}`;if(time.textContent!==m)time.textContent=m},say=s=>bar.setAttribute('aria-valuetext',`${Math.round(s)} of ${Math.round(len())} seconds`);
const mark=()=>{play.classList.toggle('held',!going);play.setAttribute('aria-label',going?'Pause':'Play')};
const run=()=>{going=true;mark();const v=on();if(top){top=false;go(0)}if(v!==bv)bv.play().catch(()=>{});v.play().catch(()=>{if(cur&&v===on()&&v.paused&&!wait)rest()})},rest=()=>{going=false;bv.pause();if(cur&&cur.film.v.src)cur.film.v.pause();mark();say(on().currentTime)},flip=()=>going?rest():run();
const go=s=>{top=false;want=clamp(s,0,len()-.06);const v=on();if(v.readyState&&!v.seeking)v.currentTime=want;show(want);say(want)};
const hear=()=>{bv.muted=!(sound&&bv.ok);snd.classList.toggle('on',sound);const m=!sound?'Turn on sound':bv.ok?'Mute':'Loading sound';if(sndT.textContent!==m)sndT.textContent=m};
const waitFor=c=>{clearTimeout(wait);c.film.v.pause();wait=setTimeout(()=>{wait=0;if(cur===c&&going&&!bv.ok)c.film.v.play().catch(()=>{})},2500)};
const early=()=>!moved&&on().currentTime<10,flipSound=()=>{sound=!sound;hear();if(!sound)return;const e=early();if(e)go(0);if(!going)run();if(e&&!bv.ok&&!still)waitFor(cur)};
const landed=v=>{if(!cur||want===null||v!==on())return;if(Math.abs(want-v.currentTime)>.03)v.currentTime=want;else if(!drag)want=null};bv.addEventListener('seeked',()=>landed(bv));
const join=c=>{const v=c.film.v,o={once:true,signal:off.signal};let k=0;const seen=()=>{if(cur!==c||shutting||bv.ok)return;if(going&&bv.paused){bv.play().then(seen).catch(()=>{});return}/* a phone saving power can refuse it: then the small one stays */bv.ok=true;bv.classList.add('on');v.pause();if(want!==null)go(want);else if(wait||sound&&early())go(0);clearTimeout(wait);wait=0;hear()};
 const meet=()=>{if(cur!==c||shutting)return;const s=want!==null?want:still?c.t0:v.readyState?v.currentTime+(going?.08:0):0;if(Math.abs(bv.currentTime-s)>.2&&k++<6){bv.addEventListener('seeked',meet,o);bv.currentTime=s;return}if(bv.requestVideoFrameCallback)bv.requestVideoFrameCallback(seen);setTimeout(seen,bv.requestVideoFrameCallback?300:80)};
 bv.addEventListener('loadeddata',meet,o)};
const lay=()=>{const VW=innerWidth,VH=innerHeight,p=phone(),h=Math.min(p?(VW-28)*16/9:1000,VH-(p?64:28)-(p?66:70)),t=p?Math.max(62,(VH-h-60)/2):Math.max(28,(VH-h-52)/2);pop.style.setProperty('--bh',h.toFixed(1)+'px');pop.style.setProperty('--bt',t.toFixed(1)+'px');return{h,x:VW/2,y:t+h/2}};
const small=c=>{const r=c.s.getBoundingClientRect(),m=lay();return`translate(${(r.left+r.width/2-m.x).toFixed(1)}px,${(r.top+r.height/2-m.y).toFixed(1)}px) perspective(1400px) rotateY(${(c.a||0).toFixed(2)}deg) scale(${(r.height/m.h).toFixed(4)})`};
const open=c=>{if(pop.open||!pop.showModal)return;const from=small(c),v=c.film.v;cur=c;off=new AbortController();shutting=drag=moved=false;want=null;hold.drawImage(c.go?c.cv:c.img,0,0,432,768);C.forEach(o=>o!==c&&o.film.v.pause());
 bv.preload='auto';bv.src=`media/less-${c.n}-l.mp4`;join(c);if(still){top=true;going=false;mark();show(c.t0);say(c.t0)}else{if(v.readyState){c.ready=false;v.currentTime=0}run();show(0);say(0);if(sound)waitFor(c)}hear();
 pop.setAttribute('aria-label',$('.less-w b',c.b).textContent);root.style.setProperty('--less-sb',innerWidth-root.clientWidth+'px');pop.classList.remove('off');pop.showModal();bar.focus({preventScroll:true});c.s.style.visibility='hidden';
 if(!still)big.animate([{transform:from},{transform:'none'}],{duration:620,easing:'cubic-bezier(.16,1,.3,1)'});
 const tick=()=>{if(!pop.open)return;raf=requestAnimationFrame(tick);if(!drag&&want===null&&(bv.ok||!still))show(on().currentTime)};raf=requestAnimationFrame(tick)};
const shut=()=>{if(!pop.open||shutting)return;shutting=true;bv.muted=true;if(still)return pop.close();const c=cur,v=c.film.v;pop.classList.add('off');if(bv.ok){c.t0=(bv.currentTime+(going?.42:0))%len();if(v.readyState){c.ready=false;v.currentTime=c.t0}}
 const a=big.animate([{transform:'none'},{transform:small(c)}],{duration:420,easing:'cubic-bezier(.45,0,.15,1)',fill:'forwards'});a.onfinish=()=>{if(bv.ok&&cur===c){c.g.drawImage(bv,0,0,432,768);c.go=true;c.b.classList.add('go')}pop.close();a.cancel()}};
pop.addEventListener('close',()=>{const c=cur;cancelAnimationFrame(raf);clearTimeout(wait);wait=0;off.abort();cur=null;drag=shutting=going=bv.ok=false;bv.muted=true;bv.classList.remove('on');bv.pause();bv.removeAttribute('src');bv.load();if(c){c.s.style.visibility='';c.b.focus({preventScroll:true})}if(!still)C.forEach(o=>{if(o.film.want&&o.film.v.src)o.film.v.play().catch(()=>{})})});
pop.addEventListener('cancel',e=>{e.preventDefault();shut()});pop.addEventListener('click',e=>{if(e.target===pop)shut()});$('.less-x',pop).addEventListener('click',shut);play.addEventListener('click',flip);big.addEventListener('click',flip);snd.addEventListener('click',flipSound);
pop.addEventListener('touchmove',e=>{if(e.target!==bar&&e.touches.length<2)e.preventDefault()},{passive:false});document.addEventListener('visibilitychange',()=>{if(!cur||!going||drag)return;if(!document.hidden)run();else if(sound)bv.pause()});
const seek=e=>{const r=bar.getBoundingClientRect(),u=clamp((e.clientX-r.left-9)/(r.width-18));bar.value=u*100;moved=true;go(u*len())},drop=()=>{if(!drag)return;drag=false;bar.focus({preventScroll:true});if(!on().seeking)want=null;if(going)run()};
bar.addEventListener('pointerdown',e=>{if(e.button)return;drag=true;on().pause();seek(e)});addEventListener('pointermove',e=>{if(drag)seek(e)});addEventListener('pointerup',drop);addEventListener('pointercancel',drop);bar.addEventListener('input',()=>{if(!drag){moved=true;go(bar.value/100*len())}});
bar.addEventListener('keydown',e=>{const s=want===null?on().currentTime:want,m={ArrowRight:s+2,ArrowUp:s+2,ArrowLeft:s-2,ArrowDown:s-2,PageUp:s+10,PageDown:s-10,Home:0,End:len()}[e.key];if(m!==undefined){e.preventDefault();moved=true;go(m)}else if(e.key===' '){e.preventDefault();flip()}});
C.forEach((c,i)=>{c.b.addEventListener('click',()=>open(c));if(can){c.b.addEventListener('pointerenter',()=>{over=i});c.b.addEventListener('pointerleave',()=>{if(over===i)over=-1})}});
if(can&&!still)sec.addEventListener('pointermove',e=>{to=-(e.clientX/innerWidth-.5)*.9},{passive:true});sec.addEventListener('pointerleave',()=>{to=0});
size();const h=clock(sec,draw,{rest:9,at:.42});h.point=i=>{over=i;C.forEach((c,j)=>{c.f=+(j===i);c.v=0})};
document.fonts.ready.then(()=>{size();if(still)draw(9,0)});let q=0;addEventListener('resize',()=>{cancelAnimationFrame(q);q=requestAnimationFrame(()=>{if(cur)lay();if(ph&&phone()&&row.clientWidth===W)return;/* only a phone's toolbar */size();if(still)draw(9,0)})})})();
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{const {$,$$,clamp,lerp,seg,E,stage,film,fit,phone,side,still}=SY,box=$('#post');if(!box)return;
const st=$('.post-stage',box),cal=$('.post-cal',box),cv=$('.post-pic',box),g=cv.getContext('2d'),ol=$('.post-days',box),days=$$('li',ol),caps=$$('.post-caps li',box),[s1,s2]=$$('.post-say',box),yes=$('.post-yes',box),cnt=$('.post-n',box),D=window.POST_WEEK,N=D.length,big=D.map((d,k)=>d[4]?k:-1).filter(k=>k>=0);
caps.forEach(e=>e.style.setProperty('--l',`url(media/logos/${e.dataset.l}.svg)`));
const logo=caps.map(e=>{const i=new Image();i.src=`media/logos/${e.dataset.l}.svg`;i.onload=()=>dirty=true;return i});let at=null,dirty=true;const f=film('media/post-reel.mp4',box,{poster:'media/post-reel.webp'});
const covers=u=>{const got=i=>{at=i;dirty=true},plain=()=>{const i=new Image();i.onload=()=>got(i);i.src=u};self.createImageBitmap?fetch(u).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b)).then(got,plain):plain()};
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(e.isIntersecting){o.disconnect();covers(phone()?'media/post-covers-s.webp':'media/post-covers.webp')}},{rootMargin:'1800px'}).observe(box);
let L={},sp=null;const size=()=>{const so=side.matches;if(!still){ol.style.top='';const low=s2.offsetTop+s2.offsetHeight+(so?8:phone()?14:Math.max(18,innerHeight*.022));if(ol.offsetTop<low)ol.style.top=low+'px'}const {W,H,d}=fit(cv,cal),ph=phone()&&!so,sm=ph||so,n=so?4:ph?2:3,pad=so?6:ph?4:14,gap=sm?3:7,head=so?27:ph?31:50,rows=Math.ceil(20/n),ox=ol.offsetLeft,oy=ol.offsetTop,sw=days[0].offsetWidth,sh=days[0].offsetHeight,tw=Math.max(3,Math.min((sw-2*pad-(n-1)*gap)/n,((sh-head-pad+gap)/rows-gap)*9/16)),th=tw*16/9,ins=(sw-n*tw-(n-1)*gap)/2;
 const cell=D.map(([dd,,,c])=>[ox+days[dd].offsetLeft+ins+tw/2+(c%n)*(tw+gap),oy+head+th/2+Math.floor(c/n)*(th+gap)]);
 const gut=ph?16:Math.max(20,Math.min(64,W*.042)),cols=ph?3:6,cw=(W-2*gut)/cols,rows6=ph?2:1,lab=ph?48:0,say=s1.offsetTop+s1.offsetHeight,topY=ph?say+20:so?say+12:Math.max(say+22,H*.292),rh=ph?Math.min((H-topY-14)/2-lab-16,cw*.86*16/9):Math.min(so?H-topY-58:H*.44,cw*.86*16/9),rw=rh*9/16;
 const six=caps.map((c,i)=>{const x=gut+cw*(i%cols+.5),y=topY+Math.floor(i/cols)*(rh+lab+16)+rh/2,w=ph?Math.max(rw,cw-12):cw-14;c.style.width=w+'px';c.dataset.x=ph?x-w/2:x-rw/2;c.dataset.y=y+rh/2+(sm?8:18);return[x,y]});
 const top0=say+(so?12:24),h0=ph?Math.min(H*.5,W*1.18):so?H-top0-8:Math.min(H*.6,580,H-top0-20),y0=ph?H*.66-6:Math.max(H*.625,top0+h0/2);/* the first Reel never climbs over the words above it */L={W,H,d,ph,sm,tw,th,cell,six,ox,oy,sw,head,pad,gap,n,dx:days.map(e=>e.offsetLeft),rw,rh,w0:h0*9/16,h0,y0,c6:caps.map(c=>[+c.dataset.x,+c.dataset.y])};dirty=true};
const make=()=>{if(!at||!L.tw)return;dirty=false;const {tw,th,d,sm}=L,k=Math.max(d,1.5),m=sm?1:6,bw=Math.ceil((tw+2*m)*k),bh=Math.ceil((th+2*m)*k),c=document.createElement('canvas'),q=c.getContext('2d'),n=13;c.width=bw*n;c.height=bh*Math.ceil(N/n);/* the sheet has only the covers this week needs, eight across and six down (tools/covers.py) */const cw=at.width/8,ch=at.height/6;
 D.forEach(([,pl,ix],i)=>{const x=i%n*bw+m*k,y=(i/n|0)*bh+m*k,w=tw*k,h=th*k;q.save();q.beginPath();q.roundRect(x,y,w,h,w*.1);q.clip();q.drawImage(at,ix%8*cw+.6,(ix/8|0)*ch+.6,cw-1.2,ch-1.2,x,y,w,h);q.restore();
  if(!sm){const r=tw*.2*k,cx=x+w-r*.62,cy=y+h-r*.62;q.fillStyle='#fff';q.beginPath();q.arc(cx,cy,r,0,7);q.fill();const im=logo[pl];if(im.naturalWidth)q.drawImage(im,cx-r*.6,cy-r*.6,r*1.2,r*1.2)}});sp={c,bw,bh,n,m,k}};
const sprite=(i,x,y,s,a)=>{if(!sp||a<=0)return;const w=sp.bw/sp.k*s,h=sp.bh/sp.k*s;g.globalAlpha=a;g.drawImage(sp.c,i%sp.n*sp.bw,(i/sp.n|0)*sp.bh,sp.bw,sp.bh,x-w/2,y-h/2,w,h);g.globalAlpha=1};
const rise=i=>[.505+i*.011,.6+i*.011],T0=.625,T1=.9;/* when each day's sheet has to be long enough for its next row */const ROW=days.map((_,i)=>{const o=[];D.forEach(([dd,,,c,b],k)=>{if(dd!==i)return;const s=b?.53:T0+(T1-T0)*k/N;o.push([c,s])});return o});let said='';
const draw=(p,t)=>{const {W,H,d,ph,tw,th,cell,six,rw,rh,w0,h0,y0,c6,ox,oy,sw,head,pad,gap,n:nc,dx}=L;if(!W)return;if(dirty)make();g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
 if(!still){const o=seg(p,.47,.52,'in'),n=seg(p,.53,.585,'out');s1.style.opacity=1-o;s1.style.transform=`translateY(${-o*50}px)`;s1.style.visibility=o>=1?'hidden':'';s2.style.opacity=n;s2.style.transform=`translateY(${(1-n)*34}px)`;s2.style.visibility=n<=0?'hidden':'';
  const y=E.back(clamp((p-.012)/.05)),z=seg(p,.1,.14,'in');yes.style.transform=`translate(${(ph?W/2-yes.offsetWidth*.5:W/2+w0/2+Math.min(34,W*.022)).toFixed(1)}px,${(ph?y0+h0*.5-yes.offsetHeight*.62:y0+h0*.12).toFixed(1)}px) scale(${Math.max(0,y*(1-z)).toFixed(3)})`;
  caps.forEach((c,i)=>{const a=seg(p,.2+i*.013,.275+i*.013,'out')*(1-seg(p,.47+i*.004,.505+i*.004,'in'));c.style.opacity=a;c.style.visibility=a<=0?'hidden':'';c.style.transform=`translate(${c6[i][0].toFixed(1)}px,${(c6[i][1]+(1-a)*22).toFixed(1)}px)`})}
 const lift=i=>still?0:(1-seg(p,...rise(i),'out'))*H*.42;days.forEach((e,i)=>{if(still)return;const q=seg(p,...rise(i),'out');e.style.transform=`translateY(${lift(i).toFixed(1)}px)`;e.style.opacity=q});
 g.fillStyle='#fff';if(p>.5||still)dx.forEach((x,i)=>{const q=still?1:seg(p,...rise(i),'out');let r=0;ROW[i].forEach(([c,s])=>r=Math.max(r,(Math.floor(c/nc)+1)*E.out(clamp((p-s+.02)/.05))));if(q<=0)return;g.globalAlpha=q;g.beginPath();g.roundRect(ox+x,oy+lift(i),sw,head+(r>0?r*(th+gap)+pad-gap:0),L.sm?8:14);g.fill();g.globalAlpha=1});
 let landed=0;const wave=p>.9&&!still?(t*15)%(N+40):-99;
 D.forEach(([dd,,,,b],k)=>{if(b)return;const s=T0+(T1-T0)*k/N,u=clamp((p-s)/.05);if(u<=0)return;if(u>.45)landed++;const e=E.out(u),w=Math.max(0,1-Math.abs(wave-k)/6),[x,y]=cell[k];sprite(k,x,y+lift(dd)-(1-e)*64-w*3,lerp(ph?2.4:2,1,E.back(u))*(1+w*.09),Math.min(1,u*3.2))});
 const src=f.src;[2,3,1,4,0,5].reverse().forEach(i=>{const k=big[i],c=Math.abs(i-2.5),a=seg(p,.095+c*.006,.225+c*.006,'move'),b=seg(p,.5+i*.009,.625+i*.009,'move'),arc=Math.sin(Math.PI*a);let x=lerp(W/2,six[i][0],a),y=lerp(y0,six[i][1],a)-arc*(ph?0:c*10),w=lerp(w0,rw,a),h=lerp(h0,rh,a),r=arc*(i-2.5)*2.6*Math.PI/180;
  if(b>0){const [cx,cy]=cell[k];x=lerp(x,cx,b);y=lerp(y,cy+lift(D[k][0]),b)-Math.sin(Math.PI*b)*H*.05;w=lerp(w,tw,b);h=lerp(h,th,b)}if(b>.9)landed++;
  const sw=Math.max(0,1-Math.abs(wave-k)/6);if(b>=1){sprite(k,x,y-sw*3,1+sw*.09,1);return}
  if(a<=0&&i!==0&&p<.09)return;g.save();g.translate(x,y+Math.sin(t*1.1+i*.9)*(1-b)*(2+2*a));g.rotate(r);g.beginPath();g.roundRect(-w/2,-h/2,w,h,w*.075);g.save();g.clip();if(src)g.drawImage(src,-w/2,-h/2,w,h);else{g.fillStyle='#E2E4EC';g.fill()}g.restore();g.restore();if(b>.72)sprite(k,x,y,w/tw,seg(b,.72,1,'lin'))});
 const s=String(still?N:Math.min(N,Math.max(6,landed)));if(s!==said&&p>.5){said=s;cnt.textContent=s}};
size();addEventListener('resize',size);document.fonts.ready.then(size);stage(box,draw,{rest:1})})();
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{const {$,$$,clamp,lerp,seg,clock,sheet,fit,phone,still}=SY,box=$('.weekly');if(!box)return;
const row=$('.weekly-row',box),cv=$('.weekly-pic',box),g=cv.getContext('2d'),note=$('.weekly-note',box),by=$('.weekly-by',box),bt=$$('button',by),li=$$('li',box).map(e=>({e,a:$$('b span',e),tag:$('em',e),d:$('em',e).dataset.do}));
const V=[[111527,74415,63228,46395,2381],[36,325,156,329,4]],n=5,rank=V.map(a=>{const r=[];a.map((_,i)=>i).sort((x,y)=>a[y]-a[x]).forEach((i,k)=>r[i]=k);return r});
const film=sheet(phone()?'media/weekly-s':'media/weekly',box,{cols:5});
let L=[[],[]],W=0,H=0,d=1,ph=false,mode=0,tf=-9,T=0,next=2.7,from=null,cur=[],tag=Array(n).fill(0),mv=Array(n).fill(0),nt=0,mm=0;
const size=()=>{ph=phone();if(ph)row.style.setProperty('--rows',5*108+'px');({W,H,d}=fit(cv,cv,1.75));
 L=V.map((a,m)=>{const mx=Math.max(...a),r=rank[m],o=[];if(ph){a.forEach((v,i)=>{const y=r[i]*108;o[i]={x:29,b:y+100,h:92,w:51.75,bar:Math.max(.02,v/mx),lead:r[i]?0:1}});return o}
  const base=H-86,top=10,full=base-top,gap=clamp(W*.055,22,64),wd=a.map(v=>Math.max(full*v/mx,52)*9/16),col=wd.map(w=>Math.max(w,98)),all=col.reduce((s,c)=>s+c,0)+gap*(n-1),k=Math.min(1,W/all);let x=(W-all*k)/2;
  a.map((_,i)=>i).sort((p,q)=>r[p]-r[q]).forEach(i=>{const w=Math.min(wd[i],wd[i]*k<30?wd[i]:wd[i]*k),c=col[i]*k;o[i]={x:x+c/2,b:base,h:w*16/9,w,bar:0,lead:0};x+=c+gap*k});return o});
 if(!ph){const q=L[1][0],y=Math.max(4,H*.02);note.style.left=q.x+'px';note.style.top=y+'px';note.style.width=Math.min(320,W-q.x)+'px';note.style.setProperty('--l',q.b-q.h-y-16+'px')}else note.removeAttribute('style');
 cur=L[mode].map(o=>({...o}));from=null};
const sh=document.createElement('canvas');sh.width=128;sh.height=32;{const q=sh.getContext('2d'),r=q.createRadialGradient(0,0,0,0,0,1);q.setTransform(64,0,0,16,64,16);r.addColorStop(0,'rgba(8,7,11,.34)');r.addColorStop(.55,'rgba(8,7,11,.13)');r.addColorStop(1,'rgba(8,7,11,0)');q.fillStyle=r;q.fillRect(-1,-1,2,2)}
const flip=(m,hand)=>{if(m===mode&&from===null&&!hand)return;if(m!==mode){from=cur.map(o=>({...o}));tf=T;mode=m}by.dataset.m=m;bt.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===m)));next=T+(hand?16:m?10.5:4)};
bt.forEach((b,i)=>b.addEventListener('click',()=>{flip(i,true);if(still)rest()}));
const paint=t=>{g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
 const o=cur.map((q,i)=>({q,i,z:from?from[i].x-L[mode][i].x+(ph?from[i].b-L[mode][i].b:0):0})).sort((a,b)=>a.z-b.z);
 for(const {q,i} of o){const up=still?1:seg(t,.05+rank[0][i]*.07,.8+rank[0][i]*.07,'out'),w=q.w*(ph?1:lerp(.3,1,up)),h=q.h*(ph?1:lerp(.3,1,up)),x=q.x-w/2-(ph?(1-up)*90:0),y=q.b-h+(ph?0:(1-up)*60),s=li[i].d,v=tag[i];g.globalAlpha=clamp(up*1.6);
  if(ph){const x0=74,bw=W-x0,len=Math.max(10,bw*q.bar*up);g.fillStyle='#BEC4D2';g.beginPath();g.roundRect(x0,q.b-34,len,16,8);g.fill();if(q.lead>0){const l=g.createLinearGradient(x0,0,x0+len,0);l.addColorStop(0,'#034A7A');l.addColorStop(1,'#027DBA');g.globalAlpha*=q.lead;g.fillStyle=l;g.beginPath();g.roundRect(x0,q.b-34,len,16,8);g.fill();g.globalAlpha=clamp(up*1.6)}}
  else g.drawImage(sh,q.x-w*.62,q.b-9,w*1.24,20);
  if(s==='again'&&v>.01){g.save();g.translate(x+w/2,y+h);g.rotate(v*(ph?.05:.055));g.translate(v*w*(ph?.07:.085),0);g.beginPath();g.roundRect(-w/2,-h,w,h,w*.075);g.clip();film.cell(g,i,-w/2,-h,w,h);g.fillStyle='rgba(2,105,160,.42)';g.fillRect(-w/2,-h,w,h);g.restore()}
  g.save();g.beginPath();g.roundRect(x,y,w,h,w*.075);g.clip();if(film.ok)film.cell(g,i,x,y,w,h);else{g.fillStyle='#E2E4EC';g.fillRect(x,y,w,h)}if(s==='stop'&&v>.01){g.fillStyle=`rgba(239,235,231,${(.62*v).toFixed(3)})`;g.fillRect(x,y,w,h)}g.restore();
  g.lineWidth=1;g.strokeStyle='rgba(8,7,11,.12)';g.beginPath();g.roundRect(x+.5,y+.5,w-1,h-1,w*.075);g.stroke();g.globalAlpha=1;
  const {e,a,tag:tg}=li[i];e.style.transform=ph?`translateY(${(q.b-82).toFixed(1)}px)`:`translate(${q.x.toFixed(1)}px,${(q.b+16).toFixed(1)}px)`;e.style.opacity=up*(1-mv[i]);a[0].style.opacity=1-clamp(mm*2);a[1].style.opacity=clamp(mm*2-1);tg.style.opacity=clamp(v*1.4);tg.style.transform=`translateY(${((1-v)*12).toFixed(1)}px)`}
 note.style.opacity=ph?nt:clamp(nt*1.8-.6);note.style.setProperty('--u',clamp(nt*1.5).toFixed(3))};
const draw=(t,dt)=>{T=t;film.take();if(t>next)flip(1-mode);const a=t-tf;
 if(from){let end=true;const to=L[mode];cur.forEach((q,i)=>{const s=rank[mode][i]*.055,u=seg(a,s,s+.95,'move');if(u<1)end=false;/* its number steps out while it's on the move */mv[i]=rank[0][i]===rank[1][i]?0:clamp(Math.sin(Math.PI*u)*2.2);for(const k in q)q[k]=lerp(from[i][k],to[i][k],u);if(!ph)q.b-=Math.sin(Math.PI*u)*Math.min(26,Math.abs(from[i].x-to[i].x)*.05)});if(end)from=null}
 mm+=(clamp((a-.25)/.4)*(mode?1:-1)+(mode?0:1)-mm)*(1-Math.exp(-dt*16));const near=(v,to,k)=>v+(to-v)*(1-Math.exp(-dt*k));
 tag=tag.map((v,i)=>near(v,mode&&a>1.7+rank[1][i]*.16?1:0,mode?9:16));nt=near(nt,mode&&a>1?1:0,mode?5:16);paint(t)};
const rest=()=>{mm=mode;mv.fill(0);tag.fill(mode);nt=mode;cur=L[mode].map(o=>({...o}));from=null;film.take();paint(9)};
size();if(still){mode=1;by.dataset.m=1;bt.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===1)));rest()}
addEventListener('resize',()=>{size();if(still)rest()});document.fonts.ready.then(()=>{size();if(still)rest()});clock(box,still?()=>rest():draw,{rest:9})})();
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
(()=>{const {$,clamp,lerp,seg,E,clock,film,still}=SY,tall=matchMedia('(max-width:940px),(max-width:1000px) and (orientation:portrait)'),phone=()=>tall.matches,sec=$('#price'),view=sec&&$('.deal-view',sec),cv=view&&$('.deal-cv',view);if(!cv)return;
const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance',preserveDrawingBuffer:/[?&]keep/.test(location.search)});
const flat=()=>{if($('.deal-pic',view))return;const im=new Image();im.className='deal-pic';im.alt='';im.src=`media/deal-still${phone()?'-s':''}.webp`;cv.replaceWith(im)};if(!gl)return flat();cv.addEventListener('webglcontextlost',flat);
const PI=Math.PI,{sin,cos,abs,floor,min,max,hypot}=Math,hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mod=(a,n)=>((a%n)+n)%n;
const WH=[1,1,1],INK=hx('#08070B'),GR=hx('#39383D'),DEEP=hx('#034C7C'),SKY=['#043761','#024F80','#026AA1','#0282C0','#1199D7','#3EA9DA','#6DB9DC','#9DCBDD','#CBDBDF'].map(hx);

const cell=(id,p,x0,y0,x1,y1,lip,...say)=>({id,p,r:[x0,y0,x1,y1],lip,say});
const LAP={hw:360,ww:360,h:500,D:112,d:92,base:48,eye:[0,-290,2000],open:.215,push:400,rest:112,sink:14,hold:11.6,fs:17,name:27,NAME:60,bh:108,by:350,mark:176,block:{x:566,w:172,h:204,d:52,logo:90,name:23,from:.95},cells:[
 cell('research',1,-350,10,-10,197,34,"Finds what's working in your niche"),cell('write',1,-350,231,-10,418,34,'Scripts in your voice'),
 cell('edit',0,-350,10,-138,404,48,'The full edit,','raw take to finished Reel'),cell('faceless',0,-128,10,350,197,34,'Faceless Reels in viral formats'),{...cell('kit',0,-128,231,122,404,48,'199 motion graphics'),under:true},cell('brand',0,132,231,350,404,48,'Your colours,','type and corners'),
 cell('week',2,10,10,350,197,34,'Posts to six platforms'),cell('next',2,10,231,350,418,34,'What to make next')]};
const PHO={hw:175,ww:175,h:804,D:74,d:9,base:40,eye:[0,-170,1900],open:-PI/2,plain:true,push:200,rest:1500,foot:752,hold:14,fs:14.3,name:22,NAME:39,bh:104,by:560,mark:150,block:{x:262,w:114,h:150,d:40,logo:62,name:24,from:1.5},cells:[
 cell('edit',0,-167,8,-13,272,36,'The full edit,','raw take to finished Reel'),cell('research',0,-5,8,167,124,36,"Finds what's working",'in your niche'),cell('write',0,-5,160,167,284,24,'Scripts in your voice'),
 cell('faceless',0,-167,308,167,434,24,'Faceless Reels in viral formats'),{...cell('kit',0,-167,458,-4,576,36,'199 motion graphics'),under:true},cell('brand',0,4,458,167,576,36,'Your colours, type','and corners'),
 cell('week',0,-167,612,-4,740,24,'Posts to six platforms'),cell('next',0,4,612,167,740,24,'What to make next')]};
let L=LAP,ph=false,k=1,W=0,H=0,dpr=1,oy=0;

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
vec3 cell(vec4 r,vec2 u){vec2 a=r.xy+u*r.zw,x=dFdx(a)*.25,y=dFdy(a)*.25,e=vec2(.0007,.0013),lo=r.xy+e,hi=r.xy+r.zw-e;return(textureLod(uF,clamp(a+x+y,lo,hi),0.).rgb+textureLod(uF,clamp(a+x-y,lo,hi),0.).rgb+textureLod(uF,clamp(a-x+y,lo,hi),0.).rgb+textureLod(uF,clamp(a-x-y,lo,hi),0.).rgb)*.25;}
vec3 act(float g){vec3 a=vec3(.012,.290,.478),b=vec3(.008,.388,.608),c=vec3(.008,.455,.678),d=vec3(.008,.522,.776);return g<.46?mix(a,b,max(g,0.)/.46):g<.78?mix(b,c,(g-.46)/.32):mix(c,d,min((g-.78)/.22,1.));}
void main(){vec2 p=vQ*vS;int k=int(vK.x+.5);float d=box(p,vS,vK.y),w=max(fwidth(d),1e-4),al=vK.y>0.&&k!=4?clamp(.1-d/w,0.,1.):1.,cut=1.;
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
const pic=(src,then)=>fetch(src).then(r=>r.blob()).then(b=>createImageBitmap(b,{premultiplyAlpha:'premultiply'})).then(then).catch(()=>{const im=new Image();im.onload=()=>then(im);im.src=src});

const at=(x,y,w,h)=>[x/2048,y/1088,w/2048,h/1088],RAW=at(0,0,414,736),DONE=at(416,0,414,736),GRA=[...Array(12)].map((_,i)=>at(832+i%4*304,floor(i/4)*222,302,220)),VAU=[...Array(5)].map((_,i)=>at(i*200,736,198,352)),FAC=[...Array(5)].map((_,i)=>at(1002+i*164,736,162,288));
const art=(x,y,w,h)=>[x/768,y/620,w/768,h/620],TILE=[...Array(96)].map((_,i)=>art(i%24*32,floor(i/24)*57,32,57)),REEL=[...Array(5)].map((_,i)=>art(i*112,232,108,192)),AA=[...Array(5)].map((_,i)=>art(i*148,428,146,146));
const BR=[{c:['#533AFD','#FE83DE','#FFA511'],r:4},{c:['#40A500','#58CC02','#98DB3B'],r:13},{c:['#FF4F00','#201515','#F4E9DD'],r:5},{c:['#E346C4','#FF90E8','#000000'],r:14},{c:['#7D2AE8','#6A4BFF','#00C4CC'],r:20}].map(o=>({c:o.c.map(hx),r:o.r}));

const wc=document.createElement('canvas'),g=wc.getContext('2d'),T={};let gx=0,gy=0,gh=0,S=2;const LOGO={};
for(const f of['chatgpt','claude','instagram','linkedin','tiktok','youtube','facebook','x']){const im=new Image(96,96);im.decoding='async';im.onload=()=>{LOGO[f]=im;sheet()};im.src=`media/logos/${f}.svg`}{const im=new Image(250,250);im.onload=()=>{LOGO.mark=im;sheet()};im.src='/home/img/qualia-symbol-white.svg'}
const put=(key,w,h,draw)=>{const w1=Math.ceil(w*S)+6,h1=Math.ceil(h*S)+6;if(gx+w1>wc.width){gx=0;gy+=gh;gh=0}g.save();g.translate(gx+3,gy+3);g.scale(S,S);draw(g);g.restore();T[key]={r:[(gx+3)/wc.width,(gy+3)/wc.height,w*S/wc.width,h*S/wc.height],w,h};gx+=w1;gh=max(gh,h1)};
const TI="'Inter Tight','Inter',sans-serif",IN="'Inter',sans-serif",font=(z,f=TI,ls=-.02)=>{g.font=`400 ${z}px ${f}`;g.letterSpacing=(ls*z).toFixed(3)+'px'},wide=(s,z,f,ls)=>{font(z,f,ls);return g.measureText(s).width};
const say=(key,s,z,f=TI,ls=-.02)=>{const w=wide(s,z,f,ls)+1;put(key,w,z*1.36,()=>{font(z,f,ls);g.fillStyle='#fff';g.fillText(s,0,z*1.02)});T[key].b=z*1.02;T[key].z=z};
const logo=(key,z)=>put(key,z,z,()=>{const im=LOGO[key];im&&g.drawImage(im,0,0,z,z)});
const SCRIPT=[["Here are the 10 best UI libraries right now to kill AI slop.","One, affectUI. Components made for AI agent apps like agent maps and voice orbs.","One, affectUI."],["These are the seven fastest growing AI tools in the whole world this week.","Start with Strata. It can help you install large AI models right onto your computer in a single click.","Start with Strata."]];
let CARD=[],cardW=1,cardH=1;const CPS=38;
const wrap=(s,z,f,ls,col)=>{const go=w=>{const o=[];let cur='';for(const d of s.split(' ')){const nx=cur?cur+' '+d:d;if(cur&&wide(nx,z,f,ls)>w){o.push(cur);cur=d}else cur=nx}o.push(cur);return o};let w=col,o=go(w);for(let p=o;w>40&&p.length===o.length;w-=4){o=p;p=go(w-4)}return o};
const lay=()=>{const c=L.cells.find(c=>c.id==='write'),pad=ph?12:22,col=min(262,c.r[2]-c.r[0]-(ph?14:36)-2*pad),room=(c.r[3]-c.r[1]-22)/.966,m=13.1/k;
 for(const[big,small,f2,sh]of ph?[[15,max(13,m),IN,1]]:[[22,max(15,m),IN,0],[20,m,IN,0],[19.5,m,TI,0],[21,m,IN,1]]){CARD=SCRIPT.map(([hook,body,short])=>{const out=[];let y=ph?9:12.5,t=0;for(const[s,z,f,ls,lh]of[[hook,big,TI,-.028,ph?1.16:1.15],[sh?short:body,small,f2,-.012,ph?1.35:1.36]]){for(const l of wrap(s,z,f,ls,col)){out.push({s:l,z,f,ls,x:pad,y,h:z*lh,a:t,b:t+l.length/CPS,big:f===TI&&z===big});y+=z*lh;t+=l.length/CPS+.03}y+=ph?5:6.5;t+=.16}return{lines:out,secs:t,h:y}});cardH=max(...CARD.map(c=>c.h))+4;if(cardH<=room)break}
 cardW=max(...CARD.flatMap(c=>c.lines.map(l=>wide(l.s,l.z,l.f,l.ls))))+2*pad};
const sheet=()=>{if(!W)return;const F0=L.fs=max(ph?14.2:16.8,13.2/k);S=k*dpr*1.12;wc.width=2048;wc.height=min(2048,max(1024,2**Math.ceil(Math.log2(620*S))));gx=gy=gh=0;g.clearRect(0,0,wc.width,wc.height);
 for(const c of L.cells)c.say.forEach((s,i)=>say(c.id+i,s,F0));say('tag','$49 on its own',max(13.8,13.05/k),IN,-.012);
 say('name','Content System',L.name,TI,-.03);say('NAME','Content System',L.NAME,TI,-.04);const m=LOGO.mark;for(const[key,z]of[['mark',32],['MARK',74],['EMB',L.mark]])put(key,z,z,()=>m&&g.drawImage(m,0,0,z,z));
 const B=L.block;logo('chatgpt',B.logo);logo('claude',B.logo);say('n-chatgpt','ChatGPT',B.name);say('n-claude','Claude',B.name);
 for(const f of PLAT)logo(f,24);['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].forEach((s,i)=>say('d'+i,s,min(max(13.2,13.05/k),ph?14:99),IN,-.01));for(const s of new Set(SLAB.map(s=>s.n)))say('x'+s,s+'×',22,TI,-.045);const VL=min(max(13.4,13.05/k),ph?14.1:99);say('views','Views',VL,IN,-.01);say('leads','Leads',VL,IN,-.01);
 put('tick',30,30,()=>{g.strokeStyle='#fff';g.lineWidth=3.4;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(8.5,15.6);g.lineTo(13.2,20.2);g.lineTo(21.6,10.6);g.stroke()});
 lay();CARD.forEach((c,j)=>c.lines.forEach((l,i)=>say(`s${j}-${i}`,l.s,l.z,l.f,l.ls)));load(2,wc,true);over()};
const OVER=[...Array(16)].map(()=>{const e=document.createElement('i');e.dataset.keep='';view.append(e);return e});let shutNow=false;
const over=()=>{const D=L.eye[2],ey=L.eye[1],far=1/(1+L.rest/D),pan=L.foot?L.foot-ey-(L.h-ey)*far:L.sink-ey*(1-far),z=L.fs,N=L.block,out=[];
 const cover=(shut,pts,y0,y1)=>{const X=[],Y=[];for(const a of[-1,1])for(const b of[-1,1]){const e=ph?0:a*150+(shut?0:b*46),f=shut?b*.1-(ph?0:a*.02):ph?0:b*.011-a*.02,c=cos(f),s=sin(f);
  for(const[x,zz,own]of pts){const w=1-((own?zz:c*zz-s*x)-(shut?L.rest:0))/D;X.push(e+((own?x:c*x+s*zz)-e)/w);for(const y of[y0,y1])Y.push(ey+(y-ey)/w+(shut?pan:0))}}out.push([shut,min(...X),min(...Y),max(...X),max(...Y)])};
 const at=(c,x,z=0)=>{const s=c.p===1?-1:1;return c.p?[s*L.hw+x*cos(L.open)-s*z*sin(L.open),s*x*sin(L.open)+z*cos(L.open)]:[x,z]},pick=(id,f)=>{const c=L.cells.find(c=>c.id===id);f(c,...c.r)};
 for(const c of L.cells){const two=c.say.length>1||c.under,m=c.r[3]+c.lip/2,hh=z*(two?1.17:.58),x=c.r[0]+2,w=max(...c.say.map((_,j)=>T[c.id+j].w),c.under?T.tag.w:0);cover(false,[at(c,x),at(c,x+w)],m-hh,m+hh)}
 {const w=T.name.w/2+(ph?16:21),y=L.h-L.base/2,m=ph?12:15;cover(false,[[-w,0],[w,0]],y-m,y+m)}{const w=T.NAME.w/2+(ph?30:48);cover(true,[[-w,L.d+3],[w,L.d+3]],L.by,L.by+L.bh)}
 for(const sg of[-1,1]){const w=T[sg<0?'n-chatgpt':'n-claude'].w/2,y=L.h-N.h*.155;cover(true,[[sg*N.x-w,64,1],[sg*N.x+w,64,1]],y-N.name*.8,y+N.name*.25)}
 pick('edit',(c,x0,y0,x1,y1)=>cover(false,[at(c,x0),at(c,x1)],y0,y1));
 pick('write',(c,x0,y0,x1,y1)=>{const p=ph?12:22,X=(x0+x1-cardW)/2+p;cover(false,[X,X+cardW-2*p].flatMap(x=>[-10,-10-cardH*sin(.26)].map(z=>at(c,x,z))),y1-4-(cardH-8)*cos(.26),y1-10)});
 pick('week',(c,x0,y0,x1)=>cover(false,[at(c,x0),at(c,x1)],y0+2,y0+(ph?21:26)));
 pick('next',(c,x0,y0,x1)=>{const w=2*(max(T.views.w,T.leads.w)+(ph?(k<.95?7:8):17)),x=x1-(ph?6:13),y=y0+(ph?9:13);cover(false,[at(c,x-w),at(c,x)],y,y+(ph?19:25))});
 out.forEach(([shut,x0,y0,x1,y1],i)=>{const u=v=>(v*k).toFixed(1)+'px';OVER[i].className=shut?'deal-wrap':'';OVER[i].style.cssText=`left:calc(50% + ${u(x0)});top:${u(y0)};width:${u(x1-x0)};height:${u(y1-y0)}`})};
const word=(key,x,y,z,c,a=1,sc=1)=>{const t=T[key];if(!t)return;q(WORD,x,y-t.b*sc,z,t.w*sc,0,0,0,t.h*sc,0);u0(t.r);A(c,a)},mark=(key,x,y,z,s,a=1)=>{const t=T[key];if(!t)return;q(WORD,x,y,z,s,0,0,0,s,0);u0(t.r);A(WH,a);P(1)};

const SKYIN={top:hx('#1090CE'),bot:hx('#03497A'),up:hx('#02609A'),floor:hx('#024F80'),floor2:hx('#0279B4'),side:hx('#0277B2'),side2:hx('#033F6B'),dark:hx('#02284A')},NIGHT=hx('#021B33');
const lum=(x,z,y=0)=>.80+.20*clamp((x*-.30+z*.72-y*.62)/.72);
const wall=(ox,oy,oz,ux,uz,vy,vz,a,b2,l,t,r,m)=>{q(WALL,ox,oy,oz,ux,0,uz,0,vy,vz);A(a);B(b2);u0([l,t,r,m]);P(ph?16:24,...SKYIN.dark)};
const room=(r,z)=>{const[x0,y0,x1,y1]=r,w=x1-x0,h=y1-y0,I=SKYIN;wall(x0,y0,-z,w,0,h,0,I.top,I.bot,.34,.10,.34,.46);u1([.62,0,0,0]);wall(x0,y0,-z,w,0,0,z,I.up,I.top,.3,.4,.3,0);wall(x0,y0,-z,0,z,h,0,I.side,I.side2,.5,.1,0,.45);wall(x1,y0,-z,0,z,h,0,I.side,I.side2,.5,.1,0,.45);wall(x0,y1,-z,w,0,0,z,I.floor,I.floor2,.4,.55,.4,0)};
const shade=(x,y,z,w,dz,blur,a,c=DEEP)=>{q(SHADE,x-blur,y,z-blur,w+2*blur,0,0,0,0,dz+2*blur,4);A(c,a);P(blur)};
const dn=(y,z)=>eyeAt[1]+(y-eyeAt[1])*(1-z/eyeAt[2]),ax=(x,z)=>eyeAt[0]+(x-eyeAt[0])*(1-z/eyeAt[2]);
const stand=(X,Y,Z,ux,uz,w,h,c,y1)=>{q(GLASS,X,y1+1,Z,ux,0,uz,0,h,0,w*.075);u0(c);A(WH,.34);P(h/30);shade(X+min(0,ux)+3,y1-.4,Z+min(0,uz)-5,abs(ux)-6,10+abs(uz),8,.75,NIGHT);q(FILM,X,Y,Z,ux,0,uz,0,h,0,w*.075);u0(c);A(WH)};

const PLAT=['instagram','linkedin','tiktok','youtube','facebook','x'];
const SLAB=[{x:.10,r:3,n:'38',h:.66,o:0},{x:.245,r:1,n:'59',h:1,o:0},{x:.40,r:4,n:'25',h:.54,o:0},{x:.53,r:2,n:'47',h:.86,o:0},{x:.67,r:4,n:'32',h:.60,o:0},{x:.80,r:1,n:'55',h:.95,o:0},{x:.925,r:3,n:'29',h:.58,o:0},{x:.075,r:1,n:'44',h:.8,o:1},{x:.18,r:4,n:'27',h:.52,o:1},{x:.32,r:2,n:'51',h:.94,o:1},{x:.465,r:4,n:'35',h:.62,o:1},{x:.60,r:1,n:'46',h:.86,o:1},{x:.735,r:3,n:'30',h:.58,o:1},{x:.87,r:2,n:'43',h:.80,o:1}];
const SMALL=new Map([[0,.13],[1,.38],[3,.63],[5,.87],[8,.14],[9,.37],[11,.61],[13,.86]]);
const DO={
 research(r,z,t){const[x0,y0,x1,y1]=r,w=x1-x0,h=y1-y0,rows=6,cols=Math.round(w/14.2),cw=w/cols,rise=h*.42,run=z-5,len=hypot(rise,run),vy=rise/len,vz=run/len,th=len/rows,s=(t+2.4)/5.2,no=floor(s),head=(s-no)*1.5-.24;
  for(let j=0;j<rows;j++){for(let i=0;i<cols;i++){const x=(i+.5)/cols,near=max(0,1-abs(x-head)/.17),v=j*th;q(ART,x0+i*cw+.8,y1-rise+v*vy,-z+2+v*vz,cw-1.6,0,0,0,(th-1.8)*vy,(th-1.8)*vz,1.4);u0(TILE[(i*17+j*29)%96]);A(WH);B([.05,.42,.62],.56*(1-near))}
   SLAB.forEach((o,m)=>{if(o.r!==j||ph&&!SMALL.has(m))return;const mine=o.o===(no&1),at=ph?SMALL.get(m):o.x,up=mine?clamp((head-at+.02)/.17):1-clamp((head-at+.20)/.14),e=mine?E.back(up):E.move(up);if(e<=.01)return;
   const bw=ph?29:min(41,w*.12),bz=ph?8:11,X=clamp(x0+at*w-bw/2,x0+4,x1-bw-4),v=(j+.62)*th,Y=y1-rise+v*vy,Z=-z+2+v*vz,hh=(Y-dn(y0+(ph?8:13),Z))*o.h*min(e,1.03),K=T['x'+o.n];
   shade(X,Y-.5,Z-bz,bw,bz,8,.7*min(1,e*2),NIGHT);q(PLAIN,X,Y-hh,Z-bz,bw,0,0,0,0,bz);A(SKY[8]);B(WH);q(PLAIN,eyeAt[0]>X+bw?X+bw:X,Y-hh,Z-bz,0,0,bz,0,hh,0);A(SKY[7]);B(SKY[5]);q(PLAIN,X,Y-hh,Z,bw,0,0,0,hh,0);A(WH);B(hx('#CFE2EC'));if(K&&hh>22){const c=min(ph?.62:.92,(bw-6)/K.w);word('x'+o.n,X+(bw-K.w*c)/2,Y-hh+(ph?4:7)+K.b*c,Z+.4,DEEP,seg(e,.22,.5,'lin'),c)}})}},
 write(r,z,t){const[x0,y0,x1,y1]=r,X=(x0+x1)/2-cardW/2,lean=.26,cy=cos(lean),sy=sin(lean),N=CARD.length;if(!N)return;const G=CARD.reduce((a,c)=>a+c.secs+2.7,0);let u=mod(t+2.6,G),i=0,no=floor((t+2.6)/G)*N;while(u>CARD[i].secs+2.7){u-=CARD[i].secs+2.7;i++;no++}
  const come=E.move(clamp(u/.75));for(let m=2;m>=0;m--){const c=CARD[mod(no-m,N)],back=m-1+come,sl=max(0,back),up=m?0:(1-come)*(cardH+30),tint=mix3(WH,SKY[7],.42*min(1.6,sl));if(back>1.98)continue;
   const Y=v=>y1-4-sl*(ph?3:4)+up-(cardH-v)*cy,Z=v=>-10-sl*(ph?9:13)-(cardH-v)*sy,xs=sl*(ph?4:8);
   if(!m)shade(X,y1-.5,-26,cardW,14,12,.7*come,NIGHT);q(SHADE,X+xs-10,Y(-8),Z(-8)-3,cardW-2*xs+20,0,0,0,(cardH+18)*cy,(cardH+18)*sy,4);A(NIGHT,.34);P(10);
   q(PLAIN,X+xs,Y(0),Z(0),cardW-2*xs,0,0,0,cardH*cy,cardH*sy,5);A(tint);B(m?tint:hx('#F4F7F9'));if(sl>1.02)continue;
   c.lines.forEach((l,j)=>{const K=T[`s${mod(no-m,N)}-${j}`],w0=u-.34;if(!K)return;const p=m?1:clamp((w0-l.a)/(l.b-l.a)),V=l.y+(l.h-K.h)/2,ink=a=>{q(WORD,X+l.x,Y(V),Z(V)+.6,K.w,0,0,0,K.h*cy,K.h*sy);u0(K.r);A(l.big?INK:GR,a)};if(p<1)ink(.13);if(p>0){ink(1);P(0,p<1?p:0)}
    if(!m&&w0>=l.a&&(j===c.lines.length-1||w0<c.lines[j+1].a)){const cv2=V+K.h*.08,al=p<1||w0*1.7%1<.6?1:0;q(PLAIN,X+l.x+K.w*p+1.5,Y(cv2),Z(cv2)+.7,1.9,0,0,0,K.h*.82*cy,K.h*.82*sy);A(SKY[3],al);B(SKY[3],al)}})}},
 edit(r,z,t){const[x0,y0,x1,y1]=r,h=min(y1-y0-(ph?22:30),(x1-x0-(ph?14:16))*16/9),w=h*9/16,X=(x0+x1)/2-w/2,Y=y1-4-h,Z=-z*.40,c=6.6,f=mod(t+1.2,c)/c,u=f<.5?E.move(clamp(f*3.1-.28)):1-E.move(clamp((f-.5)*3.1-.28)),x=w*lerp(.115,.885,u);
  stand(X,Y,Z,w,0,w,h,DONE,y1);u1(RAW);B(hx('#1199D7'),1);P(x,ph?1.2:1.7)},
 faceless(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,h=min(y1-y0-(ph?20:34),(W-(ph?26:44))/5.25*16/9),w=h*9/16,gap=(W-5*w)/5.8;for(const i of[2,1,3,0,4]){const o=i-2,a=-o*.085,Z=-z*.62+o*o*(ph?4.5:8.5),X=(x0+x1)/2+o*(w+gap),ux=cos(a)*w,uz=-sin(a)*w;stand(X-ux/2,y1-4-h,Z-uz/2,ux,uz,w,h,FAC[i],y1)}},
 kit(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,h=(y1-y0-(ph?22:34))/2,w=h*302/220,R=W*.74,gp=ph?6:9,st=(w+gp)/R,X=(x0+x1)/2;for(let j=0;j<2;j++)for(let i=0;i<6;i++){const a=mod(i*st+(j?1:-1)*t*.05+j*st*.5+3*st,6*st)-3*st;if(abs(a)>1.2)continue;const cz=-z+6+R*(1-cos(a)),cx=X+R*sin(a),ux=cos(a)*w,uz=sin(a)*w,Y=dn(y0+(ph?7:13)+j*(h+gp-1),-z*.62);q(SHADE,cx-ux/2-6,Y-1,cz-uz/2-3,ux+12,0,uz,0,h+15,0,5);A(NIGHT,.5);P(7);q(FILM,cx-ux/2,Y,cz-uz/2,ux,0,uz,0,h,0,ph?3.5:5);u0(GRA[j*6+i]);A(WH)}},
 brand(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,h=y1-y0-(ph?18:30),w=h*9/16,c=2.15,s=t/c+.4,no=floor(s),f=(s-no)*c,i=mod(no,5),o=mod(no-1,5),cw=min(ph?70:88,W-w-(ph?36:44)),gp=ph?5:7,ch=(h-2*gp)/3,gap=(W-w-cw)/2.9,X=x0+gap,Y=y1-4-h,Z=-z*.42,e=E.move(clamp(f/.62)),cx=X+w+gap*.9;
  stand(X,Y,Z,w,0,w,h,VAU[o],y1);u1(VAU[i]);B(BR[i].c[0],e>0&&e<1?1:0);P(e*(w+6)-3,1.3);
  for(let j=0;j<3;j++){const u=E.move(clamp((f-.22-j*.09)/.55)),a=u*PI,on=u>.5?i:o,sg=u>.5?-1:1,vy=cos(a)*sg*ch,vz=sin(a)*sg*ch*.6,my=Y+j*(ch+gp)+ch/2,oy=my-vy/2,oz=Z+4-vz/2,N=BR[on];if(j===2)shade(cx+3,y1-.4,Z-4,cw-6,10,8,.7,NIGHT);
   if(!j){q(PLAIN,cx,oy,oz,cw,0,0,0,vy,vz,ph?5:8);A(N.c[0]);B(N.c[0]);const d=min(14,ch*.32);for(let m=1;m<3;m++){q(PLAIN,cx+cw-(3-m)*(d+4)-4,oy+vy*(1-(d+7)/ch),oz+vz*(1-(d+7)/ch)+.4,d,0,0,0,vy*d/ch,vz*d/ch,d/2);A(N.c[m]);B(N.c[m])}}
   else if(j===1){q(PLAIN,cx,oy,oz,cw,0,0,0,vy,vz,ph?5:8);A(WH);B(hx('#F6F8FA'));const m=ch*.94;q(ART,cx+(cw-m)/2,oy+vy*.03,oz+vz*.03+.4,m,0,0,0,vy*.94,vz*.94);u0(AA[on]);A(N.c[0]);P(1)}
   else{q(CORNER,cx,oy,oz,cw,0,0,0,vy,vz,ph?5:8);A(WH);B(N.c[0]);P(cw*.28,ch*.28,N.r*(ph?.8:1.3),ph?1.4:1.9)}}},
 week(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,H=y1-y0,head=ph?22:27,rows=6,ch=(H-head-(ph?8:13))/rows,cw=ph?33:46.5,v=t/1.8+2.4,Z=-z*.55,sc=1-Z/eyeAt[2];
  for(let c=floor(v)-1;c<=v+W/cw+1;c++){const X=x0+(c-v)*cw,day=mod(c,7),got=GOT[day],x=(X-x0)/W,K=T['d'+day];if(K)word('d'+day,ax(X+(cw-K.w)/2,Z),dn(y0+(ph?16:20),Z),Z,WH,min(clamp((X+(cw-K.w)/2-x0)/9),clamp((x1-X-(cw+K.w)/2)/9)),sc);
   for(let p=0;p<rows;p++){const Y=y0+head+p*ch,w0=cw-(ph?4:5),h0=ch-(ph?3:4),a=clamp((.93-x-p*.030-(p*7%5)*.013)/.13),e=E.out(a);q(PLAIN,ax(X+(cw-w0)/2,Z-7),dn(Y+1,Z-7),Z-7,w0*sc,0,0,0,h0*sc,0,ph?4:5.5);A(WH,.11);B(WH,.11);if(!got[p]||a<=0)continue;const s=lerp(1.45,1,e)*sc,zz=lerp(-9,Z,e),w=w0*s,h=h0*s,xx=ax(X+cw/2,zz)-w/2,yy=dn(Y+ch/2-1,zz)-h/2,f=seg(a,0,.35,'lin');q(SHADE,xx-3,yy-1,zz-3,w+6,0,0,0,h+8,0,6);A(NIGHT,.45*e);P(4);plain(xx,yy,zz,w,h,WH,f,(ph?4:5.5)*s);const l=min(h*.72,15.5);mark(PLAT[p],xx+(w-l)/2,yy+(h-l)/2,zz+.4,l,f)}}},
 next(r,z,t){const[x0,y0,x1,y1]=r,W=x1-x0,H=y1-y0,c=8.4,f=mod(t+7.6,c),st=(W-14)/5,bw=st*.72,cvw=min(st*.57,37),cvh=cvw*16/9,Z=-z*.5,top=y1-dn(y0+(ph?8:10),Z)-cvh,go=E.move(clamp((f-3.1)/1.05))-E.move(clamp((f-7.3)/1.05)),arc=sin(PI*go),O=[];
  for(let i=0;i<5;i++)O.push({i,x:lerp(i,ER[i],go),hh:lerp(VW[i]/VW[0],EM[i]/EM[3],go)*(top-(ph?7:11))+(ph?7:11),z:Z+(i===3?28:i===0?-26:0)*arc});O.sort((a,b)=>a.z-b.z);
  {const V=T.views,M=T.leads;if(V&&M){const zz=Z-15,sc=1-zz/eyeAt[2],pw=max(V.w,M.w)+(ph?(k<.95?7:8):17),h=ph?19:25,X=x1-(ph?6:13)-2*pw,Y=y0+(ph?9:13),u=E.move(clamp((f-2.95)/.45))-E.move(clamp((f-7.15)/.45));q(PLAIN,ax(X,zz),dn(Y,zz),zz,2*pw*sc,0,0,0,h*sc,0,h*sc/2);A(NIGHT,.34);B(NIGHT,.34);const g=ph?(k<.95?1.6:2):2.5;q(PLAIN,ax(X+g+u*pw,zz),dn(Y+g,zz),zz+.3,(pw-2*g)*sc,0,0,0,(h-2*g)*sc,0,(h/2-g)*sc);A(WH);B(WH);[V,M].forEach((K,m)=>{const on=m?u:1-u;word(m?'leads':'views',ax(X+m*pw+(pw-K.w)/2,zz),dn(Y+h/2+K.z*.355,zz),zz+.6,mix3(WH,DEEP,clamp(on*1.6-.3)),1,sc)})}}
  for(const o of O){const X=x0+7+o.x*st+(st-bw)/2,Y=y1,best=o.i===3,w=best?0:go,m=(c,k)=>mix3(c,SKY[5],w*k),bz=ph?8:12;shade(X,y1-.4,o.z-bz,bw,bz,9,.7,NIGHT);q(PLAIN,X,Y-o.hh,o.z-bz,bw,0,0,0,0,bz);A(m(SKY[8],.5));B(m(WH,.5));q(PLAIN,eyeAt[0]>X+bw?X+bw:X,Y-o.hh,o.z-bz,0,0,bz,0,o.hh,0);A(m(SKY[7],.6));B(m(SKY[5],.6));q(PLAIN,X,Y-o.hh,o.z,bw,0,0,0,o.hh,0);A(m(WH,.72));B(m(hx('#C4DCE8'),.8));
   const cx=X+(bw-cvw)/2,cy=Y-o.hh-cvh;q(ART,cx,cy,o.z-bz*.4,cvw,0,0,0,cvh,0,cvw*.075);u0(REEL[o.i]);A(WH);if(best){const g=E.back(clamp((f-4.25)/.5))*(1-seg(f,7.2,7.45,'lin'));if(g>.02){const d=(ph?16:23)*g,X1=cx+cvw-d*.62,Y1=cy-d*.30,K=T.tick;plain(X1,Y1,o.z+1,d,d,WH,1,d/2);plain(X1+1.6*g,Y1+1.6*g,o.z+1.2,d-3.2*g,d-3.2*g,SKY[2],1,d/2-1.6*g);if(K){q(WORD,X1+1.6*g,Y1+1.6*g,o.z+1.5,d-3.2*g,0,0,0,d-3.2*g,0);u0(K.r);A(WH)}}}}}
};
const VW=[111527,74415,63228,46395,2381],EM=[36,325,156,329,4],ER=[3,1,2,0,4];
const GOT=[...Array(7)].map((_,d)=>PLAT.map((_,p)=>!window.POST_WEEK||POST_WEEK.some(r=>r[0]===d&&r[1]===p)));

const uB=new Float32Array(24),uO=new Float32Array(12),uE=new Float32Array(18);let eye=[0,0,2000],eyeAt=[0,0,0],LIT=1;
const part=(i,ux,uz,wx,wz,ox,oz)=>{uB.set([ux,uz,wx,wz],i*4);uO.set([ox,oz],i*2);const x=eye[0]-ox,z=eye[2]-oz;uE.set([x*ux+z*uz,eye[1],x*wx+z*wz],i*3)};
const use=i=>{pt=i;eyeAt=[uE[i*3],uE[i*3+1],uE[i*3+2]]};
const LID=[hx('#DFE5EB'),hx('#C8D1DC')],FACE=[WH,hx('#F1F4F8')],EDGE=[hx('#E6EBF0'),hx('#CFD8E1')];
const mul=(c,m)=>c.map(v=>v*m),mix3=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],u));
const front=(i,x0,x1)=>{const l=lum(uB[i*4+2],uB[i*4+3]),cs=L.cells.filter(c=>c.p===i),z=L.fs;cl=null;q(PLATE,x0,0,0,x1-x0,0,0,0,L.h,0);A(mul(FACE[0],l));B(mul(FACE[1],l));P(cs[0].at,cs.length);
 for(const c of cs){const[a,,,y]=c.r,lh=z*1.17,two=c.say.length>1||c.under,base=j=>y+c.lip/2+z*.345+(two?(j-.5)*lh:0);c.say.forEach((s,j)=>word(c.id+j,a+2,base(j),.7,INK));if(c.under)word('tag',a+2,base(1),.7,DEEP)}
 const tot=L.plain?2*L.hw:2*L.hw+2*L.ww,g0=(L.plain||i===1?0:i===0?L.ww:L.ww+2*L.hw)/tot,g1=g0+(x1-x0)/tot,y=L.h-L.base;q(PLAIN,x0,y-3.2,.5,x1-x0,0,0,0,3.2,0);A(DEEP,0);B(DEEP,.12);q(BAND,x0,y,2.2,x1-x0,0,0,0,L.base,0);A([1,l,0]);P(g0,g1,L.plain||i===1?1:0,L.plain||i===2?1:0);
 if(!i&&T.name){const w=T.name.w,m=ph?24:30,gp=ph?8:11,X=-(w+m+gp)/2;mark('mark',X,y+(L.base-m)/2,3,m);word('name',X+m+gp,y+L.base/2+T.name.z*.345,3,WH)}};
const REST=6,BEST={research:2.2,write:2.3,brand:5};
const inside=(i,z,t)=>{for(const c of L.cells)if(c.p===i){cl=c.r;room(c.r,z);DO[c.id](c.r,z,still&&BEST[c.id]||t);const[x0,y0,x1,y1]=c.r,far=abs((x0+x1)/2)/(L.hw+L.ww),on=E.move(clamp((LIT-far*.45)/.55));if(on<.995){q(PLAIN,x0,y0,-.1,x1-x0,0,0,0,y1-y0,0);A(NIGHT,(1-on)*.62);B(NIGHT,(1-on)*.62)}}cl=null};
const lid=(x0,x1,z)=>{q(PLAIN,x0,0,-z,x1-x0,0,0,0,0,z);A(LID[1]);B(LID[0])};
const end=(i,x,z,s)=>{const l=lum(uB[i*4]*s,uB[i*4+1]*s);q(PLAIN,x,0,-z,0,0,z,0,L.h,0);A(mul(EDGE[0],l));B(mul(EDGE[1],l))};
const wing=(i,t,shut)=>{use(i);const s=i===1?-1:1,x0=s<0?-L.ww:0,x1=s<0?0:L.ww;lid(x0,x1,L.d);if(eyeAt[0]>x1&&!(shut&&s>0))end(i,x1,L.d,1);if(eyeAt[0]<x0&&!(shut&&s<0))end(i,x0,L.d,-1);
 if(eyeAt[2]>0){if(L.plain){const l=lum(uB[i*4+2],uB[i*4+3]);plain(x0,0,0,x1-x0,L.h,mul(FACE[0],l),1,0,mul(FACE[1],l))}else{inside(i,L.d-5,t);front(i,x0,x1)}}
 else if(eyeAt[2]<-L.d){const l=lum(-uB[i*4+2],-uB[i*4+3]),z=-L.d;plain(x0,0,z,x1-x0,L.h,mul(FACE[0],l),1,0,mul(FACE[1],l));const K=T.EMB;if(K){const m=L.mark,y=(L.by-m)/2+(ph?0:4),r=K.r,left=s<0;for(const[o,c]of[[-1.1,'#CDD7E1'],[1.2,'#FFFFFF'],[0,'#E7ECF1']]){q(WORD,left?x0+m/2:x1,y+o,z-.3,-m/2,0,0,0,m,0);u0([r[0]+(left?0:r[2]/2),r[1],r[2]/2,r[3]]);A(mul(hx(c),l))}}
  if(shut)plain(s<0?x0:x1-1.1,0,z-.4,1.1,L.h,DEEP,.16)}};

const T0=1.15,story=t=>{const HOLD=L.hold,SHUT=HOLD+1.45,OFF=SHUT+3.1,AGAIN=OFF+.25,END=AGAIN+1.35,s=t<END?t:T0+mod(t-T0,END-T0),o={};
 if(s<T0){o.l=o.r=lerp(ph?.5:.56,0,E.out(clamp(s/T0)));o.lit=clamp((s-.12)/.85)}else if(s<AGAIN){o.l=E.move(clamp((s-HOLD)/1.32));o.r=E.move(clamp((s-HOLD-.11)/1.32));o.lit=1-clamp((s-HOLD)/.7)}else{o.r=1-E.move(clamp((s-AGAIN)/1.2));o.l=1-E.move(clamp((s-AGAIN-.09)/1.2));o.lit=clamp((s-AGAIN-.5)/.75)}
 o.in=E.move(clamp((s-SHUT)/.82));o.out=E.move(clamp((s-OFF)/.6));o.shut=s>=HOLD+1.43&&s<=AGAIN;o.turn=(seg(s,HOLD+.3,SHUT+.8)-seg(s,OFF-.1,AGAIN+.9))*.10*cos((s-SHUT)*.72);o.near=seg(s,HOLD+.35,SHUT+.35,'out')-seg(s,AGAIN-.1,AGAIN+.75);return o};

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
 use(0);shade(-L.hw-2,L.h-.5,-L.D,2*L.hw+4,L.D+8,30,.34);if(doors){use(1);shade(-L.ww,L.h-.5,-L.d,L.ww,L.d+4,26,.30);use(2);shade(0,L.h-.5,-L.d,L.ww,L.d+4,26,.30)}
 if(both>.12){const N=L.block;for(const[i,sg,key]of[[3,-1,'chatgpt'],[4,1,'claude']]){const a=-sg*lerp(.05,.16,o.near),{w,h,d}=N;part(i,cos(a),-sin(a),sin(a),cos(a),sg*N.x*lerp(N.from,1,o.near),pz+lerp(-150,64,o.near));use(i);const l=lum(sin(a),cos(a)),y=L.h-h;shade(-w/2,L.h-.5,-d,w,d,20,.38);q(PLAIN,-w/2,y,-d,w,0,0,0,0,d);A(LID[1]);B(LID[0]);for(const e of[-1,1])if(e*eyeAt[0]>w/2){q(PLAIN,e*w/2,y,-d,0,0,d,0,h,0);A(EDGE[1]);B(mul(EDGE[1],.94))}plain(-w/2,y,0,w,h,mul(FACE[0],l),1,0,mul(FACE[1],l));mark(key,-N.logo/2,y+h*.17,.6,N.logo);const K=T['n-'+key];if(K)word('n-'+key,-K.w/2,L.h-h*.155,.6,INK)}}
 use(0);lid(-L.hw,L.hw,L.D);if(eyeAt[0]>L.hw)end(0,L.hw,L.D,1);if(eyeAt[0]<-L.hw)end(0,-L.hw,L.D,-1);if(!o.shut){inside(0,L.D-6,t);front(0,-L.hw,L.hw)}
 if(doors){wing(1,t,o.shut);wing(2,t,o.shut)}
 if(o.in>0&&o.out<1){use(0);const z=L.d+2.5,X0=-L.hw-3,X1=L.hw+3,a=lerp(X0,X1,o.out),e=lerp(X0,X1,o.in),bh=L.bh,y=L.by;for(const sg of[-1,1])if(sg*eyeAt[0]>L.hw+3&&(sg>0?o.in>.98:o.out<.02)){q(BAND,sg*(L.hw+3),y,-L.D-2,0,0,L.D+z+2,0,bh,0);A([1,.80,0]);P(sg>0?1:0,sg>0?.9:0,0,0)}
  q(SHADE,a-4,y-4,z-1,e-a+8,0,0,0,bh+16,0,3);A(DEEP,.26);P(8);q(BAND,a,y,z,e-a,0,0,0,bh,0);A([1,1,0]);P((a-X0)/(X1-X0),(e-X0)/(X1-X0),.8,.8);
  const K=T.NAME;if(K){const m=ph?48:74,gp=ph?12:21,w=K.w+m+gp,x=-w/2,show=(X,w0,key,Y,h0,own)=>{const lo=clamp((a-X)/w0),hi=clamp((e-X)/w0);if(hi<=lo)return;const r=T[key].r;q(WORD,X+w0*lo,Y,z+.6,w0*(hi-lo),0,0,0,h0,0);u0([r[0]+r[2]*lo,r[1],r[2]*(hi-lo),r[3]]);A(WH);P(own)};show(x,m,'MARK',y+(bh-m)/2,m,1);show(x+m+gp,K.w,'NAME',y+bh/2+K.z*.345-K.b,K.h,0)}
  for(const[v,X]of[[o.in,e],[o.out,a]])if(v>0&&v<1){const w=36*min(1,(1-v)*9);q(ROLL,X-w/2,y-3,z+16,w,0,0,0,bh+6,0,3);A(WH)}}
 const oy1=oy+k*pan;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform4fv(un.uB,uB);gl.uniform2fv(un.uO,uO);gl.uniform3fv(un.uE,uE);gl.uniform1f(un.uD,D);gl.uniform1f(un.uR,ph?4:6);gl.uniform3f(un.uX,2*k/W,2*(W/2+k*eye[0])/W-1,eye[0]);gl.uniform3f(un.uY,2*k/H,2*(oy1+k*eye[1])/H-1,eye[1]);
 gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf.subarray(0,n*F));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)};

const fit=()=>{ph=phone();L=ph?PHO:LAP;k=view.clientHeight/L.h;W=cv.clientWidth;H=cv.clientHeight;dpr=min(devicePixelRatio||1,ph?2:1.75);oy=-cv.offsetTop;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
 let i=0;const hs=new Float32Array(40);for(const p of[0,1,2]){let at=i;for(const c of L.cells.filter(c=>c.p===p)){hs.set(c.r,i*4);c.at=at;i++}}gl.uniform4fv(un.uH,hs);sheet()};
let rs=0;const re=()=>{cancelAnimationFrame(rs);rs=requestAnimationFrame(()=>{if(cv.clientWidth!==W||cv.clientHeight!==H||phone()!==ph)fit();again()})};
fit();clock(sec,draw,{rest:REST});addEventListener('resize',re);document.fonts.ready.then(()=>Promise.all(['400 20px "Inter Tight"','400 14px Inter'].map(f=>document.fonts.load(f)))).then(()=>{sheet();again()});
new IntersectionObserver((es,o,e=es[es.length-1])=>{if(!e.isIntersecting)return;o.disconnect();pic('media/deal-art.webp',b=>{load(1,b,true);again()})},{rootMargin:'1800px'}).observe(sec);
if(!still){if(matchMedia('(hover:hover)').matches){let lx=0,ly=0;view.addEventListener('pointermove',e=>{to=clamp(e.clientX/innerWidth*2-1,-1,1);if(abs(e.screenX-lx)+abs(e.screenY-ly)>2)moved=performance.now();lx=e.screenX;ly=e.screenY});view.addEventListener('pointerleave',()=>{to=0;moved=-1e4})}
 else new IntersectionObserver((es,_,e=es[es.length-1])=>{wait=ph&&e.intersectionRatio<.62},{threshold:[.5,.62,.75]}).observe(view)}
})();
}catch(e){setTimeout(()=>{throw e})}},
()=>{try{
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
}catch(e){setTimeout(()=>{throw e})}}],c=new MessageChannel(),go=()=>{const f=Q.shift();if(f){f();c.port2.postMessage(0)}};c.port1.onmessage=go;go()})();
