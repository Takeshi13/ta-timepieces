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
/* Product-specific Reserve/Ask links: exact watch clicked */
(function(){'use strict';
var PRODUCTS={"hamilton-american-classic-cushion-mechanical-30mm-h36119520":["Hamilton American Classic Cushion Mechanical 30mm", "H36119520", 84026, 1204.5],"hamilton-jazzmaster-auto-40mm-h32435750":["Hamilton Jazzmaster Auto 40mm", "H32435750", 47960, 687.5],"longines-conquest-v-h-p-gmt-43mm-l3-728-2-56-6":["Longines Conquest V.H.P. GMT 43mm", "L3.728.2.56.6", 132753, 1903.0],"hamilton-boulton-mechanical-h13519711":["Hamilton Boulton Mechanical", "H13519711", 74818, 1072.5],"longines-hydroconquest-quartz-30mm-green-l3-369-4-09-6":["Longines HydroConquest Quartz 30mm Green", "L3.369.4.09.6", 111267, 1595.0],"tissot-prx-t137-410":["Tissot PRX 40mm Quartz","T137.410.11.041.00",30311,434.5],"junghans-milano-solar-14-4061-44":["Junghans Milano Solar","14/4061.44",37601,539.0],"hamilton-khaki-field-h70605540":["Hamilton Khaki Field Auto 42mm","H70605540",57168,819.5],"certina-ds-action-diver-38-c0488071109100":["Certina DS Action Diver 38mm Powermatic 80","C048.807.11.091.00",68295,979.0],"hamilton-ventura-quartz-h24411732":["Hamilton Ventura Quartz","H24411732",76352,1094.5],"moonswatch-snoopy-s033w701l":["Swatch x Omega MoonSwatch Mission to Earthphase Cold Moon Snoopy","S033W701L",68986,988.9],"junghans-milano-solar-014-4062-00":["Junghans Milano Solar Leather","014/4062.00",33764,484.0],"baltic-hms-002":["Baltic HMS 002","HMS 002",29543,423.5],"sternglas-naos-automatik-38":["Sternglas Naos Automatik 38","S02-NA44-PR04",32920,471.9],"junghans-form-ladies-34":["Junghans FORM Ladies 34","047/4055.00",37601,539.0],"zeppelin-atlantic-8466-3":["Zeppelin Atlantic Automatic","8466-3",26781,383.9],"laco-stuttgart-pro-watchtime-852141-1":["Laco Stuttgart Pro WatchTime Edition","852141_1",113569,1628.0],"laco-koeln-mb-862191-mb":["Laco Köln MB","862191.MB",95153,1364.0],"laco-navy-valencia-42-861651-2":["Laco Navy Valencia 42","861651.2",32229,462.0],"laco-navy-casablanca-39-862115":["Laco Navy Casablanca 39","862115",36066,517.0],"hamilton-ventura-elvis80-skeleton-dragon-h24535332":["Hamilton Ventura Elvis80 Skeleton Dragon Automatic","H24535332",166901,2392.5],"hamilton-khaki-field-automatic-black-42mm-h70575733":["Hamilton Khaki Field Automatic Black 42mm","H70575733",72899,1045]};
function slugFrom(href){var m=(href||'').match(/watches\/([^/]+)\//);return m?m[1]:null}
function price(w){return '\u20b1'+Number(w[2]).toLocaleString('en-US')+' (\u20ac'+Number(w[3]).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+')'}
function message(w,intent){var refPart=(w[1]&&w[0].indexOf(w[1])===-1)?' ('+w[1]+')':'';return intent==='ask'?'Hello, I have a question about the '+w[0]+refPart+' listed at '+price(w)+'.':'Hello, I would like to reserve the '+w[0]+refPart+' listed at '+price(w)+'.'}
function ref(w,intent,slug){return (intent+'_'+(slug||w[0])+'_PHP'+w[2]).replace(/[^A-Za-z0-9_-]+/g,'_').replace(/_+/g,'_')}
function applyToWrap(wrap,slug){
 var w=PRODUCTS[slug];if(!wrap||!w)return;
 var toggle=wrap.querySelector('.ask-us-toggle');
 var intent=(toggle&&/ask/i.test(toggle.textContent))?'ask':'reserve';
 var msg=message(w,intent);
 wrap.querySelectorAll('a').forEach(function(a){
  var label=(a.textContent||'').trim();
  if(/^Messenger/.test(label))a.href='https://m.me/1516892301508518?ref='+ref(w,intent,slug);
  else if(/^WhatsApp/.test(label))a.href='https://wa.me/639524111556?text='+encodeURIComponent(msg);
  else if(/^Viber/.test(label))a.href='viber://chat?number=%2B639524111556&draft='+encodeURIComponent(msg)+'&text='+encodeURIComponent(msg);
 });
 wrap.dataset.watchSlug=slug;
}
function applyMessengerLink(a,slug){var w=PRODUCTS[slug];if(a&&w)a.href='https://m.me/1516892301508518?ref='+ref(w,'reserve',slug)}
/* Cards: exact card clicked */
document.querySelectorAll('.card .ask-us').forEach(function(wrap){
 var card=wrap.closest('.card'),link=card&&card.querySelector('a[href*="watches/"]');
 applyToWrap(wrap,link&&slugFrom(link.getAttribute('href')));
});
/* Detail pages: buy Reserve, Ask us and detail sticky */
var detailSlug=slugFrom(location.pathname);
if(detailSlug&&PRODUCTS[detailSlug]){
 document.querySelectorAll('.ask-us').forEach(function(wrap){if(!wrap.closest('.card'))applyToWrap(wrap,detailSlug)});
}
/* Reserve page with ?watch=slug */
var querySlug=new URLSearchParams(location.search).get('watch');
if(querySlug&&PRODUCTS[querySlug]){
 document.querySelectorAll('.ask-us').forEach(function(wrap){applyToWrap(wrap,querySlug)});
}
/* Hero: Message us follows the active featured watch */
var heroBtn=document.querySelector('.home-hero a[href*="m.me/"]');
function activeHeroSlug(){var slide=document.querySelector('.hero-slide2.active');return slide&&slugFrom(slide.getAttribute('href'))}
function syncHero(){applyMessengerLink(heroBtn,activeHeroSlug())}
if(heroBtn){syncHero();setInterval(syncHero,600);document.querySelectorAll('.hero-dots2 button,.hero-slide2').forEach(function(el){el.addEventListener('click',function(){setTimeout(syncHero,60)})})}
/* Home/shop sticky: last watch card seen, falling back to active hero watch */
var stickyWrap=document.querySelector('.sticky-bar .ask-us');
if(stickyWrap&&!detailSlug){
 var stickySlug=activeHeroSlug();
 var firstCard=document.querySelector('.card a[href*="watches/"]');
 if(!stickySlug&&firstCard)stickySlug=slugFrom(firstCard.getAttribute('href'));
 applyToWrap(stickyWrap,stickySlug);
 if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){var link=e.target.querySelector('a[href*="watches/"]');var slug=link&&slugFrom(link.getAttribute('href'));if(slug)applyToWrap(stickyWrap,slug)}})},{threshold:.55});
  document.querySelectorAll('.card').forEach(function(card){io.observe(card)});
 }
}
})();

