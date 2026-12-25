/* the header: clear over blue, sand over sand, white over white, out of the way while a stage is playing (data-stage=".4" keeps it away until only that much of the screen is still the section). Films anywhere on the page. The buy button. */
(()=>{const nav=SY.$('#nav'),blue=SY.$$('[data-blue]'),white=SY.$$('#tweak,#brand2'),end=SY.$('#close,#shut');let last=0,up=0;
 const look=()=>{const y=scrollY,on=blue.some(e=>{const r=e.getBoundingClientRect(),h=e.dataset.blue?+e.dataset.blue:1;return r.top+(+e.dataset.from||0)*innerHeight<34&&r.top+r.height*h>34});nav.classList.toggle('up',on);nav.classList.toggle('wh',white.some(e=>{const r=e.getBoundingClientRect();return r.top<-90&&r.bottom>120}));nav.classList.toggle('bare',on||y<10);
  if(y>last+6)up=0;else if(y<last-6)up=1;last=y;const busy=[...document.querySelectorAll('[data-stage]')].some(e=>{const r=e.getBoundingClientRect();return r.top<-40&&r.bottom>innerHeight*(+e.dataset.stage||1)});
  const shut=end&&end.getBoundingClientRect().top<-40;   /* the closing section has its own button and logo, so the bar stays away there: it used to land on the headline */
  nav.classList.toggle('solid',on&&busy&&y>=10);   /* scrolling back up over a picture: white on solid blue, so nothing shows through it */
  nav.classList.toggle('away',(shut||(busy&&!up))&&!nav.contains(document.activeElement))};
 addEventListener('scroll',look,{passive:true});addEventListener('resize',look);look();
 SY.$$('video[data-src]').forEach(SY.watch);
 /* how far down people get, for the sales report: each section once, when it reaches the middle of the screen. The kit's page and the home page count the same way */
 {const Q=[],tell=id=>window.aotpEvent?window.aotpEvent('scroll','#'+id):Q.push(id),o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){o.unobserve(e.target);tell(e.target.id)}}),{rootMargin:'-40% 0px'});
 SY.$$('main>section[id]:not(#open),body>footer').forEach(s=>o.observe(s));addEventListener('load',()=>setTimeout(()=>{if(window.aotpEvent)Q.splice(0).forEach(tell)},500))}
 SY.$$('[data-buy]').forEach(b=>b.addEventListener('click',()=>{if(window.AOTPKit)return window.AOTPKit.buy(b);const n=SY.$('[data-buynote]',b.closest('[data-buybox]')||document)||SY.$('#buynote');if(n){n.hidden=false;n.textContent="The checkout isn't open yet. Please check back soon."}}));
})();
