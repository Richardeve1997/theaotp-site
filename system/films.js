/* films.js, loaded before everything else. A phone in Low Power Mode won't start a film by itself, even a silent one.
   Every section shows its still until then. The first tap anywhere starts the films on screen and unlocks all the others, because permission only counts while a tap is being handled.
   Scripts that make their own film call newFilm(). newFilm(true) is for one that lasts as long as the page, or until dropFilm(). */
(()=>{const P=HTMLMediaElement.prototype,play=P.play,pause=P.pause,want=new Set(),keep=new Set(),spare=[],open=new WeakSet();let asleep=false;
P.play=function(){want.add(this);const r=play.call(this);if(r)r.catch(e=>{if(e&&e.name==='NotAllowedError')asleep=true});return r};
P.pause=function(){want.delete(this);return pause.call(this)};
const ask=v=>{const on=want.has(v);if(open.has(v)&&!(on&&v.paused))return;open.add(v);const r=play.call(v);if(r)r.catch(()=>{});if(!on)pause.call(v)};
/* the spares are for sections that build their films after the tap */
const wake=()=>{while(spare.length<16)spare.push(document.createElement('video'));new Set([...document.querySelectorAll('video'),...keep,...want,...spare]).forEach(ask)};
window.newFilm=k=>{const v=spare.shift()||document.createElement('video');if(k)keep.add(v);return v};window.dropFilm=v=>{keep.delete(v);want.delete(v)};
/* face(film): what to put on the page to show it, for any section with more than one film showing at once. first() is called when it has a picture.
   Chrome takes two <video> tags showing together for a video call and holds the whole page at 30 frames a second from then on, even after they've gone.
   So there it's a canvas the film is painted on, and the film itself never goes on the page. Everywhere else it's the film. _checks/pace.py measures it. */
const paints=/Chrome\/\d/.test(navigator.userAgent);
window.face=(v,first)=>{if(!paints||!v.requestVideoFrameCallback){if(first)v.addEventListener('playing',first);return v}
 keep.add(v);const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false});let id=0,live=false;c.setAttribute('aria-hidden','true');
 const put=(s,w,h)=>{if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.drawImage(s,0,0,w,h)},ask=()=>{id=v.requestVideoFrameCallback(()=>{if(v.videoWidth){put(v,v.videoWidth,v.videoHeight);if(!live){live=true;first&&first()}}ask()})};
 ask();v.addEventListener('playing',()=>{v.cancelVideoFrameCallback(id);ask()});
 c.still=src=>{const i=new Image();i.onload=()=>{if(!live)put(i,i.naturalWidth,i.naturalHeight)};i.src=src};return c};
for(const n of ['touchend','click','keydown'])addEventListener(n,()=>{if(asleep){wake();setTimeout(wake,0);setTimeout(wake,400)}},{capture:true,passive:true})})();
