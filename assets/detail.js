(function(){
  'use strict';
  var currencyButtons=document.querySelectorAll('.currency-toggle button');
  function formatPrice(value,currency){var n=Number(value);return currency==='PHP'?'₱'+Math.round(n).toLocaleString('en-US'):'€'+String(Math.round(n));}
  function storedCurrency(){try{var value=localStorage.getItem('ta-currency');if(value==='EUR'||value==='PHP')return value;}catch(e){}return 'PHP';}
  function setCurrency(currency,save){if(currency!=='EUR'&&currency!=='PHP')currency='PHP';currencyButtons.forEach(function(button){button.setAttribute('aria-pressed',String(button.getAttribute('data-currency')===currency));});document.querySelectorAll('[data-eur][data-php]').forEach(function(node){node.textContent=formatPrice(currency==='PHP'?node.getAttribute('data-php'):node.getAttribute('data-eur'),currency);});document.querySelectorAll('[data-deposit-eur][data-deposit-php]').forEach(function(node){var range=(currency==='PHP'?node.getAttribute('data-deposit-php'):node.getAttribute('data-deposit-eur')).split('-');var low=formatPrice(range[0],currency),high=formatPrice(range[1],currency);if(high.charAt(0)===low.charAt(0))high=high.slice(1);var span=node.querySelector('span'),tail=span&&span.nextSibling?span.nextSibling.textContent:'';node.firstChild.textContent='Deposit on confirmed order '+low+' ';if(span){span.textContent='('+(node.dataset.depositPercent||'30')+'%)';if(span.nextSibling)span.nextSibling.textContent=tail;}});if(save){try{localStorage.setItem('ta-currency',currency);}catch(e){}}}
  currencyButtons.forEach(function(button){button.addEventListener('click',function(){setCurrency(button.getAttribute('data-currency'),true);});});
  setCurrency(storedCurrency(),false);window.addEventListener('pageshow',function(){setCurrency(storedCurrency(),false);});
  var track=document.querySelector('.gallery-track'),slides=document.querySelectorAll('.gallery-slide'),dots=document.querySelector('.gallery-dots'),thumbs=document.querySelectorAll('.thumb'),arrows=document.querySelectorAll('.gallery-arrow'),reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches,raf=0;
  if(track){
    function goTo(index){var s=slides[index];if(!s)return;track.scrollTo({left:s.getBoundingClientRect().left-track.getBoundingClientRect().left+track.scrollLeft,behavior:reduce?'auto':'smooth'});}
    slides.forEach(function(slide,index){var dot=document.createElement('button');dot.type='button';dot.setAttribute('aria-label','Show photo '+(index+1));dot.setAttribute('aria-current',index===0?'true':'false');dot.addEventListener('click',function(){goTo(index);});dots.appendChild(dot);});
    function update(){raf=0;var index=Math.max(0,Math.min(slides.length-1,Math.round(track.scrollLeft/track.clientWidth)));dots.querySelectorAll('button').forEach(function(dot,i){dot.setAttribute('aria-current',String(i===index));});thumbs.forEach(function(thumb,i){thumb.setAttribute('aria-current',String(i===index));});}
    track.addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(update);});
    thumbs.forEach(function(thumb){thumb.addEventListener('click',function(){goTo(Number(thumb.getAttribute('data-index')));});});
    function move(delta){track.scrollBy({left:delta*track.clientWidth,behavior:reduce?'auto':'smooth'});}
    if(arrows.length){arrows[0].addEventListener('click',function(){move(-1);});arrows[1].addEventListener('click',function(){move(1);});}
    track.addEventListener('keydown',function(event){if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowRight'?1:-1);}});
  }
  if('IntersectionObserver'in window){var sticky=document.querySelector('.detail-sticky'),buy=document.querySelector('.buy'),footer=document.querySelector('.footer'),buyVisible=true,footerVisible=false;function refresh(){sticky.classList.toggle('is-hidden',buyVisible||footerVisible);}var observer=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.target===buy)buyVisible=entry.isIntersecting;else if(entry.target===footer)footerVisible=entry.isIntersecting;});refresh();},{threshold:0.01,rootMargin:'-70px 0px 0px 0px'});observer.observe(buy);observer.observe(footer);}
  if(/^https?:$/.test(location.protocol)&&/\/index\.html$/.test(location.pathname)){history.replaceState(null,'',location.pathname.replace(/index\.html$/,'')+location.search+location.hash);}
}());
