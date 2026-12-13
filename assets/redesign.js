/* StilHaus redesign: reveal fallback only. No scroll-story chapters. */
(function(){'use strict';
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduce&&'IntersectionObserver' in window&&!(window.CSS&&CSS.supports('animation-timeline: view()'))){
 document.documentElement.classList.add('js-reveal');
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{threshold:.12});
 document.querySelectorAll('.card,.mission,.contact').forEach(function(el){el.classList.add('reveal');io.observe(el)});
}
})();

/* Ask us contact menus */
(function(){'use strict';
var wraps=document.querySelectorAll('.ask-us');
function closeAll(except){wraps.forEach(function(w){if(w!==except){w.querySelector('.ask-us-menu').hidden=true;w.querySelector('.ask-us-toggle').setAttribute('aria-expanded','false')}})}
wraps.forEach(function(w){var b=w.querySelector('.ask-us-toggle'),m=w.querySelector('.ask-us-menu');b.addEventListener('click',function(e){e.stopPropagation();var open=m.hidden;closeAll(w);m.hidden=!open;b.setAttribute('aria-expanded',String(open))});m.addEventListener('click',function(e){e.stopPropagation()})});
document.addEventListener('click',function(){closeAll(null)});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeAll(null)});
})();

/* Reserve page: prefill WhatsApp with the watch from ?watch= */
(function(){'use strict';
var names={'tissot-prx-t137-410':'Tissot PRX 40mm Quartz T137.410.11.041.00','junghans-milano-solar-14-4061-44':'Junghans Milano Solar 14/4061.44','hamilton-khaki-field-h70605540':'Hamilton Khaki Field Auto 42mm H70605540','certina-ds-action-diver-38-c0488071109100':'Certina DS Action Diver 38mm Powermatic 80 C048.807.11.091.00','hamilton-ventura-quartz-h24411732':'Hamilton Ventura Quartz H24411732','moonswatch-snoopy-s033w701l':'Swatch x Omega MoonSwatch Mission to Earthphase Cold Moon Snoopy S033W701L'};
var slug=new URLSearchParams(window.location.search).get('watch');
if(slug&&names[slug]){document.querySelectorAll('[data-reserve-whatsapp]').forEach(function(a){a.href='https://wa.me/639524111566?text='+encodeURIComponent('Hello, I would like to reserve the '+names[slug]+'.')})}
})();

/* Mobile reveal stagger + subtle hero parallax. No scroll chapters. */
(function(){'use strict';
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduce)return;
var mobile=window.matchMedia('(max-width: 820px)').matches;
/* Stagger cards/sections on all sizes, stronger on mobile. Replace view-timeline with IO for stagger control. */
if('IntersectionObserver' in window){
 document.documentElement.classList.add('js-reveal');
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{threshold:0,rootMargin:'0px 0px 12% 0px'});
 document.querySelectorAll('.card,.mission,.contact,.section-head,.trustbar,.faq-list details,.gallery-frame,.detail-layout').forEach(function(el,i){
   el.classList.add('reveal');
   el.style.setProperty('--reveal-delay',((i%3)*(mobile?90:60))+'ms');
   io.observe(el);
 });
 /* Safety: reveal anything still hidden after 2.5s */
 var safety=setInterval(function(){var left=0;document.querySelectorAll('.reveal:not(.is-in)').forEach(function(el){var r=el.getBoundingClientRect();if(r.top<window.innerHeight*1.2&&r.bottom>0){el.classList.add('is-in')}else{left++}});if(!left)clearInterval(safety)},350);setTimeout(function(){document.querySelectorAll('.reveal:not(.is-in)').forEach(function(el){var r=el.getBoundingClientRect();if(r.top<window.innerHeight&&r.bottom>0)el.classList.add('is-in')})},1800);window.addEventListener('scroll',function(){document.querySelectorAll('.reveal:not(.is-in)').forEach(function(el){var r=el.getBoundingClientRect();if(r.top<window.innerHeight*1.15&&r.bottom>0)el.classList.add('is-in')})},{passive:true});/*scroll-reveal-check*/window.addEventListener('pageshow',function(){document.querySelectorAll('.reveal:not(.is-in)').forEach(function(el){var r=el.getBoundingClientRect();if(r.top<window.innerHeight&&r.bottom>0)el.classList.add('is-in')})});
}
/* Subtle hero parallax, mobile + desktop, rAF throttled */
var hero=document.querySelector('.hero-show');
if(hero){
 var img=hero.querySelector('img'), ticking=false;
 function update(){
   ticking=false;
   var r=hero.getBoundingClientRect();
   if(r.bottom<0||r.top>window.innerHeight)return;
   var p=(window.innerHeight-r.top)/(window.innerHeight+r.height); /* 0..1 */
   var shift=(p-.5)*(mobile?14:10);
   hero.style.transform='translateY('+shift.toFixed(1)+'px)';
   if(img)img.style.transform='scale(1.04) translateY('+(-shift*.45).toFixed(1)+'px)';
 }
 window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});
 update();
}
})();
