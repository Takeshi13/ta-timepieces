/* StilHaus redesign: reveal fallback only. No scroll-story chapters. */
(function(){'use strict';
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduce&&'IntersectionObserver' in window&&!(window.CSS&&CSS.supports('animation-timeline: view()'))){
 document.documentElement.classList.add('js-reveal');
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{threshold:.12});
 document.querySelectorAll('.card,.mission,.contact').forEach(function(el){el.classList.add('reveal');io.observe(el)});
}
})();
