/* sec-layers.js: plays the layers film while it is on screen, lights each layer's name when that layer has its moment, and lifts the film a little as it scrolls in. */
(()=>{
const sec=document.getElementById('layers2');if(!sec)return;
/* no film, no section: never leave an empty band with loose words on it */
const pic=sec.querySelector('img'),gone=()=>{sec.hidden=true;document.dispatchEvent(new Event('kit:height'))};if(pic.complete&&!pic.naturalWidth&&pic.currentSrc)gone();else pic.addEventListener('error',gone,{once:true});
const film=document.getElementById('l2-film'),v=document.getElementById('l2-video'),li=[...document.querySelectorAll('#l2-labels li')],btn=document.getElementById('l2-pause');
const calm=matchMedia('(prefers-reduced-motion:reduce)'),tall=matchMedia('(max-width:760px),(max-width:1000px) and (orientation:portrait),(orientation:landscape) and (max-height:560px)');
/* seconds each name is lit, in the order of the list. Kept in step with K.lit in the film's own source */
const LIT=[[1.55,2.02],[1.9,2.37],[2.25,2.72],[2.6,3.07],[2.95,14.1]];
const light=t=>li.forEach((e,i)=>e.classList.toggle('on',t>=LIT[i][0]&&t<LIT[i][1]));
let near=false,seen=false,held=false,raf=0;
const load=()=>{if(!near||calm.matches)return;const s=tall.matches?'media/layers-tall.mp4':'media/layers-wide.mp4';if(v.dataset.s===s)return;const t=v.currentTime||0;v.dataset.s=s;v.classList.remove('on');v.src=s;if(t)v.addEventListener('loadedmetadata',()=>{v.currentTime=t},{once:true})};
const tick=()=>{raf=0;if(v.paused)return;light(v.currentTime);raf=requestAnimationFrame(tick)};
const go=()=>{if(calm.matches){v.pause();light(2.96);return}load();if(seen&&!held&&!document.hidden){const p=v.play();p&&p.catch(()=>{})}else v.pause()};
v.addEventListener('playing',()=>{v.classList.add('on');if(!raf)raf=requestAnimationFrame(tick)});
btn.addEventListener('click',()=>{held=!held;btn.classList.toggle('off',held);btn.setAttribute('aria-label',held?'Play the film':'Pause the film');go()});
new IntersectionObserver(e=>{near=e[e.length-1].isIntersecting;load()},{rootMargin:'120% 0px'}).observe(film);
new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;go()},{threshold:.18}).observe(film);
document.addEventListener('visibilitychange',go);tall.addEventListener('change',()=>{load();go()});calm.addEventListener('change',go);
/* a light lift on the way in, transform only */
let q=0;const lift=()=>{q=0;if(calm.matches){film.style.transform='';return}const r=sec.getBoundingClientRect(),h=innerHeight;if(r.top>h||r.bottom<0)return;const u=Math.min(1,Math.max(0,(h-r.top)/(h*.95))),k=1-Math.pow(1-u,3);film.style.transform=`translate3d(0,${((1-k)*70).toFixed(1)}px,0) scale(${(.93+.07*k).toFixed(4)})`};
const ask=()=>{if(!q)q=requestAnimationFrame(lift)};addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);ask();go();
})();
