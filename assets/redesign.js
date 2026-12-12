/* StilHaus story stage: one reusable component driven by window.STILHAUS_WATCHES (data/watches.json mirror).
   Adding a watch = add entry to data/watches.json + assets/watches-data.js + images. No new animation code. */
(function(){'use strict';
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var saveData=navigator.connection&&(navigator.connection.saveData||/2g/.test(navigator.connection.effectiveType||''));
var watches=window.STILHAUS_WATCHES||[];
function base(){return location.pathname.indexOf('/watches/')>-1||location.pathname.indexOf('/faq/')>-1||location.pathname.indexOf('/reserve/')>-1||location.pathname.indexOf('/terms/')>-1?'../':''}
function fmt(n,c){return c==='PHP'?'\u20B1'+Math.round(n).toLocaleString('en-US'):'\u20AC'+Math.round(n)}
function currency(){try{var v=localStorage.getItem('ta-currency');if(v==='EUR'||v==='PHP')return v}catch(e){}return 'PHP'}
function chapterHTML(w,ch,img,i){
 return '<article class="story__chapter" data-chapter="'+i+'"><p class="story__kicker">'+ch.kicker+'</p><h2 class="story__title">'+ch.title+'</h2><img src="'+base()+img+'" alt="'+w.name+' '+w.reference+'" loading="'+(i===0?'eager':'lazy')+'"><p class="story__body">'+ch.body+'</p>'+
 (i===w.story.length-1?'<div class="story__buy"><span class="story__price" data-eur="'+w.eur+'" data-php="'+w.php+'">'+fmt(currency()==='PHP'?w.php:w.eur,currency())+'</span><a class="button" href="'+base()+'reserve/index.html?watch='+w.slug+'">Reserve</a><a class="button outline" href="https://m.me/61597560325835">Messenger</a></div>':'')+'</article>';
}
function buildStory(w){
 var sec=document.createElement('section');sec.className='story';sec.setAttribute('data-story','');sec.setAttribute('aria-label',w.name+' story');
 var chapters=w.story.map(function(ch,i){return chapterHTML(w,ch,w.images[Math.min(i,w.images.length-1)],i)}).join('');
 sec.innerHTML='<div class="story__runway"><div class="story__stage">'+chapters+'<div class="story__progress" aria-hidden="true"><i></i></div></div></div>';
 return sec;
}
function enhance(sec){
 if(reduce||saveData)return;
 sec.classList.add('story--enhanced');
 var runway=sec.querySelector('.story__runway'),chapters=[].slice.call(sec.querySelectorAll('.story__chapter')),bar=sec.querySelector('.story__progress i');
 var n=chapters.length,target=0,shown=0,running=false,visible=false;
 function progress(){var r=runway.getBoundingClientRect(),total=runway.offsetHeight-window.innerHeight;return total>0?Math.min(1,Math.max(0,-r.top/total)):0}
 function frame(){
   target=progress();shown+=(target-shown)*0.12;if(Math.abs(target-shown)<0.0005)shown=target;
   var c=shown*(n-1);
   chapters.forEach(function(el,i){var d=c-i,ad=Math.abs(d);var op=Math.max(0,1-ad*1.6);
     el.style.opacity=op.toFixed(3);
     el.style.transform='translateY('+(d*-24)+'px) scale('+(1.02-ad*0.04)+') rotate('+(d*-1.2)+'deg)';
     el.classList.toggle('is-active',Math.round(c)===i);});
   if(bar)bar.style.transform='scaleX('+shown+')';
   if(visible&&(Math.abs(target-shown)>0.0005||true))requestAnimationFrame(frame);else running=false;
 }
 if('IntersectionObserver' in window){
   new IntersectionObserver(function(es){es.forEach(function(e){visible=e.isIntersecting;if(visible&&!running){running=true;requestAnimationFrame(frame)}})},{rootMargin:'20% 0px'}).observe(sec);
 }else{visible=true;requestAnimationFrame(frame)}
}
/* Homepage: featured watch stage before catalog. PDP: story for that slug at top of main. */
var path=location.pathname,slugMatch=path.match(/\/watches\/([a-z0-9-]+)\//);
if(slugMatch){
 var w=watches.filter(function(x){return x.slug===slugMatch[1]})[0];
 var main=document.querySelector('main');
 if(w&&main){var s=buildStory(w);main.insertBefore(s,main.firstChild);enhance(s)}
}else if(document.querySelector('.catalog')){
 var f=watches.filter(function(x){return x.featured})[0]||watches[0];
 var catalog=document.querySelector('.catalog');
 if(f&&catalog){var s2=buildStory(f);catalog.parentNode.insertBefore(s2,catalog);enhance(s2)}
}
/* Reveal fallback */
if(!reduce&&'IntersectionObserver' in window&&!CSS.supports('animation-timeline: view()')){
 document.documentElement.classList.add('js-reveal');
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{threshold:.12});
 document.querySelectorAll('.card,.mission,.contact').forEach(function(el){el.classList.add('reveal');io.observe(el)});
}
})();
