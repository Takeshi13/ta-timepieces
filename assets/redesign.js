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
