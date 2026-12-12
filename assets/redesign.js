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
