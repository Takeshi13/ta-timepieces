/* StilHaus cart, talk-first communication tool. Live build Dec 20 2026.
   Cart = product subtotal only. No payment due here, no shipping/import payable,
   no payment push. Order is not confirmed until customer talks with
   StilHaus and agrees payment/shipping in chat. Watches deposit, clothing and accessories full payment upfront. */
(function(){
'use strict';
var LS_CART='sh_cart_v1',LS_SESSION='sh_cart_session_v1';
var WA='639524111556';
var TURNSTILE_SITEKEY='0x4AAAAAAG4KPStA4B3JbamV';
var turnstileToken='',turnstileWidget=null,turnstileLoading=false;
var LINKS={whatsapp:'https://wa.me/'+WA,messenger:'https://m.me/1516892301508518',viber:'viber://chat?number=%2B'+WA,instagram:'https://ig.me/m/tastilhaus',email:'mailto:ta.stilhaus@gmail.com'};
var CONTACTS=[['WhatsApp','+63 952 411 1556','whatsapp'],['Messenger','Stilhaus on Facebook','messenger'],['Viber','+63 952 411 1556','viber'],['Instagram','@tastilhaus','instagram'],['Email','ta.stilhaus@gmail.com','email']];
function contactListHtml(msg){return '<div class="sh-contact-list"><p class="sh-cart-note"><b>Contact StilHaus</b></p>'+CONTACTS.map(function(c){var href=c[2]==='whatsapp'?LINKS.whatsapp+'?text='+encodeURIComponent(msg):c[2]==='viber'?LINKS.viber+'&text='+encodeURIComponent(msg):c[2]==='email'?LINKS.email+'?subject='+encodeURIComponent('StilHaus cart request')+'&body='+encodeURIComponent(msg):LINKS[c[2]];return '<a class="sh-contact-row" target="_blank" rel="noopener" href="'+href+'"><span>'+c[0]+'</span><span>'+c[1]+'</span></a>'}).join('')+'</div>'}
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function php(n){return '₱'+Number(n||0).toLocaleString('en-PH')}
function eur(n){return '€'+Number(n||0).toLocaleString('en-IE',{minimumFractionDigits:2,maximumFractionDigits:2})}
function sessionId(){var s=localStorage.getItem(LS_SESSION);if(!s){s='c_'+Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem(LS_SESSION,s)}return s}
function loadCart(){try{return JSON.parse(localStorage.getItem(LS_CART)||'[]')}catch(e){return[]}}
function saveCart(c){localStorage.setItem(LS_CART,JSON.stringify(c));renderCount();syncCart(c)}
var cart=loadCart();
function currency(){var b=$('[data-currency-btn][aria-pressed="true"]');return b?b.dataset.currencyBtn:'PHP'}
function subtotal(){return cart.reduce(function(a,i){return{php:a.php+i.pricePhp*i.qty,eur:a.eur+i.priceEur*i.qty}}, {php:0,eur:0})}
function itemKey(i){return [i.slug,i.colour||'',i.size||''].join('|')}
function addItem(item){
  var k=itemKey(item),found=null;
  cart.forEach(function(i){if(itemKey(i)===k)found=i});
  if(found)found.qty=Math.min(10,found.qty+1);else cart.push(Object.assign({qty:1},item));
  saveCart(cart);showAdded(item);
}
function syncCart(c){
  var payload={sessionId:sessionId(),items:c.map(function(i){return{slug:i.slug,type:i.type,colour:i.colour||'',size:i.size||'',qty:i.qty}}),referrerPath:location.pathname};
  try{fetch('/api/cart',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),keepalive:true}).catch(function(){})}catch(e){}
}
/* ---------- product extraction ---------- */
function cardType(card){
  var link=$('a[href*="/clothing/"],a[href*="/accessories/"],a[href*="/watches/"]',card);
  if(link){var lm=link.getAttribute('href').match(/^\/(clothing|accessories|watches)\//);if(lm)return lm[1]}
  if(location.pathname.indexOf('/clothing')===0)return'clothing';
  if(location.pathname.indexOf('/accessories')===0)return'accessories';
  if(location.pathname.indexOf('/watches')===0)return'watches';
  if(card.dataset.variants)return card.dataset.url&&card.dataset.url.indexOf('/accessories')===0?'accessories':'clothing';
  return'watches';
}
function parseVariants(card){try{return JSON.parse(card.dataset.variants||'[]')}catch(e){return[]}}
function cardSlug(card){
  if(card.dataset.slug)return card.dataset.slug;
  var a=$('a[href*="/clothing/"],a[href*="/accessories/"],a[href*="/watches/"]',card);
  if(a){var m=a.getAttribute('href').match(/\/(?:clothing|accessories|watches)\/([^\/]+)\//);if(m)return m[1]}
  if(card.dataset.url){var m2=card.dataset.url.match(/\/([^\/]+)\/?$/);if(m2)return m2[1]}
  return (card.dataset.name||'item').toLowerCase().replace(/[^a-z0-9]+/g,'-');
}
function cardItem(card,size){
  var type=cardType(card),variants=parseVariants(card);
  var vi=Number(card.dataset.selectedVariant||0),v=variants[vi]||{};
  var img=$('img',card);
  var pricePhp=Number(card.dataset.price||0);
  var priceEur=v.priceEur?Number(String(v.priceEur).replace(/,/g,'')):Math.round(pricePhp/69.76*100)/100;
  if(v.pricePhp)pricePhp=Number(String(v.pricePhp).replace(/,/g,''));
  var name=card.dataset.name||(($('.brand',card)||{}).textContent||'')+' '+(( $('.model',card)||$('h3',card)||{}).textContent||'');
  if(type==='watches'){
    var pEl=$('[data-php]',card),eEl=$('[data-eur]',card);
    if(pEl)pricePhp=Number(pEl.dataset.php||pricePhp);
    if(eEl)priceEur=Number(eEl.dataset.eur||priceEur);
    name=name.trim();
  }
  return{slug:cardSlug(card),type:type,name:name.trim(),colour:v.name||'',size:size||'',pricePhp:pricePhp,priceEur:priceEur,img:img?img.src:'',url:location.origin+'/'+type+'/'+cardSlug(card)+'/'};
}
function needsSize(card){
  var variants=parseVariants(card),v=variants[Number(card.dataset.selectedVariant||0)]||{};
  return !!(v.sizes&&v.sizes.length);
}
/* ---------- UI ---------- */
var drawer,overlay,checkoutBox;
function buildUI(){
  overlay=document.createElement('div');overlay.className='sh-cart-overlay';overlay.addEventListener('click',closeDrawer);
  drawer=document.createElement('aside');drawer.className='sh-cart-drawer';drawer.setAttribute('aria-label','Your cart');
  drawer.innerHTML='<div class="sh-cart-head"><h2>Your cart</h2><button class="sh-cart-close" aria-label="Close cart">×</button></div>'+
  '<div class="sh-cart-items"></div>'+
  '<div class="sh-cart-foot"><div class="sh-cart-subtotal"><span>Product subtotal</span><span class="sh-sub-val"></span></div>'+
  '<p class="sh-cart-note">Shipping, import charges and payment are not confirmed here. Watches: deposit on confirmed order. Clothing and accessories: full payment upfront. Send your cart and talk with us first. Nothing is ordered or paid until we agree everything in chat.</p>'+
  '<p class="sh-cart-note">Your cart is saved on this device and an anonymous copy of the items is stored for up to 14 days so we can see what you added and help when you message us. We cannot contact you from a cart alone.</p>'+
  '<button class="sh-cart-talk">Send cart / Talk to us</button></div>';
  document.body.appendChild(overlay);document.body.appendChild(drawer);
  $('.sh-cart-close',drawer).addEventListener('click',closeDrawer);
  $('.sh-cart-talk',drawer).addEventListener('click',openCheckout);
  checkoutBox=document.createElement('div');checkoutBox.className='sh-checkout';
  checkoutBox.innerHTML='<div class="sh-checkout-box" role="dialog" aria-label="Send your cart">'+
  '<h2>Send cart / Talk to us</h2><p class="sh-cart-note">This sends us your cart so we can talk. It is not a confirmed order and no payment is taken here. We agree payment, shipping and import charges together in chat. Watches: deposit. Clothing and accessories: full payment upfront.</p>'+
  '<label>Your name *<input name="name" autocomplete="name" required></label>'+
  '<label>Phone / Email *<input name="phone" autocomplete="tel" required></label>'+
  '<label>City *<input name="city" required></label>'+
  '<label>Message *<textarea name="notes" rows="2" required aria-required="true" placeholder="Write your message">Hi, I added these to my cart, can we talk?</textarea></label>'+
  '<p class="sh-cart-note sh-form-error" aria-live="polite"></p>'+
  '<div class="sh-turnstile" aria-label="Verification"></div><p class="sh-cart-note sh-turnstile-status" aria-live="polite"></p>'+
  '<div class="sh-channel-row"><button class="sh-channel-btn sh-send">Send cart request</button><button class="sh-channel-btn secondary sh-close-co">Keep shopping</button></div>'+
  '<div class="sh-result" hidden><p class="sh-cart-note sh-result-note"></p><textarea class="sh-order-text" readonly></textarea>'+
  '<div class="sh-channel-row"><button class="sh-channel-btn sh-copy">Copy cart message</button></div><div class="sh-contacts"></div>'+
  '<p class="sh-copied" aria-live="polite"></p></div></div>';
  document.body.appendChild(checkoutBox);
  $('.sh-close-co',checkoutBox).addEventListener('click',function(){checkoutBox.classList.remove('open')});
  $('.sh-send',checkoutBox).addEventListener('click',submitRequest);
  $$('input,textarea',checkoutBox).forEach(function(el){el.addEventListener('input',function(){el.removeAttribute('aria-invalid')})});
  $('.sh-copy',checkoutBox).addEventListener('click',function(){copyText($('.sh-order-text',checkoutBox).value)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeDrawer();checkoutBox.classList.remove('open')}});
}
function showAdded(item){
  var t=$('.sh-added-toast');if(!t){t=document.createElement('div');t.className='sh-added-toast';t.setAttribute('aria-live','polite');document.body.appendChild(t)}
  t.innerHTML='<span>Added to cart: '+esc(item.name)+'</span><button type="button">View cart</button>';
  t.querySelector('button').addEventListener('click',function(){t.classList.remove('show');openDrawer()});
  t.classList.add('show');clearTimeout(t.__h);t.__h=setTimeout(function(){t.classList.remove('show')},2600);
  $$('.sh-cart-btn').forEach(function(b){b.classList.remove('sh-bump');void b.offsetWidth;b.classList.add('sh-bump')});
}
function renderCount(){$$('.sh-cart-count').forEach(function(el){el.textContent=cart.reduce(function(a,i){return a+i.qty},0)})}
function renderDrawer(){
  var wrap=$('.sh-cart-items',drawer),cur=currency(),sub=subtotal();
  if(!cart.length){wrap.innerHTML='<div class="sh-cart-empty"><p>Your cart is empty.</p><p>Add pieces you like, then send us the cart and we talk.</p></div>'}
  else wrap.innerHTML=cart.map(function(i,idx){
    var cartImg=i.img||'';if(/\.svg(?:\?|$)/i.test(cartImg))cartImg=cartImg.replace(/\.svg(?=\?|$)/i,'-1000.webp');return '<div class="sh-cart-item">'+(cartImg?'<img src="'+esc(cartImg)+'" alt="">':'')+
    '<div class="sh-cart-item-main"><p class="sh-cart-item-name">'+esc(i.name)+'</p>'+
    '<p class="sh-cart-item-meta">'+esc([i.colour,i.size].filter(Boolean).join(' · '))+'</p>'+
    '<p class="sh-cart-item-price">'+(cur==='EUR'?eur(i.priceEur*i.qty):php(i.pricePhp*i.qty))+'</p>'+
    '<span class="sh-qty"><button data-q="-1" data-i="'+idx+'" aria-label="Decrease quantity">−</button><span>'+i.qty+'</span><button data-q="1" data-i="'+idx+'" aria-label="Increase quantity">+</button></span>'+
    '<button class="sh-remove" data-r="'+idx+'">Remove</button></div></div>';
  }).join('');
  $('.sh-sub-val',drawer).textContent=cur==='EUR'?eur(sub.eur):php(sub.php);
  $('.sh-cart-talk',drawer).disabled=!cart.length;
  $$('[data-q]',wrap).forEach(function(b){b.addEventListener('click',function(){var i=Number(b.dataset.i);cart[i].qty+=Number(b.dataset.q);if(cart[i].qty<1)cart.splice(i,1);if(cart[i]&&cart[i].qty>10)cart[i].qty=10;saveCart(cart);renderDrawer()})});
  $$('[data-r]',wrap).forEach(function(b){b.addEventListener('click',function(){cart.splice(Number(b.dataset.r),1);saveCart(cart);renderDrawer()})});
}
function openDrawer(){renderDrawer();drawer.classList.add('open');overlay.classList.add('open')}
function closeDrawer(){drawer.classList.remove('open');overlay.classList.remove('open')}
function openCheckout(){closeDrawer();checkoutBox.classList.add('open');$('.sh-result',checkoutBox).hidden=true;renderTurnstile()}
function orderText(req){
  var sub=subtotal(),lines=[];
  lines.push('Hi StilHaus, I added these to my cart. Can we talk?');
  if(req&&req.requestId)lines.push('Cart request: '+req.requestId);
  if(req&&req.name)lines.push('Name: '+req.name);
  if(req&&req.phone)lines.push('Phone / Email: '+req.phone);
  if(req&&req.city)lines.push('City: '+req.city);
  lines.push('');
  cart.forEach(function(i){lines.push('- '+i.name+([i.colour,i.size].filter(Boolean).length?' ('+[i.colour,i.size].filter(Boolean).join(', ')+')':'')+' x'+i.qty+' — '+php(i.pricePhp*i.qty));lines.push('  '+i.url)});
  lines.push('');
  lines.push('Product subtotal: '+php(sub.php)+' / '+eur(sub.eur));
  lines.push('Shipping, import charges and payment to agree in chat. Watches: deposit. Clothing and accessories: full payment upfront. Nothing confirmed yet.');
  if(req&&req.notes)lines.push('Message: '+req.notes);
  return lines.join('\n');
}
function copyText(t){
  var done=function(){$('.sh-copied',checkoutBox).textContent='Copied. Paste it into the chat and send.'};
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done).catch(function(){fallback()})}else fallback();
  function fallback(){var ta=$('.sh-order-text',checkoutBox);ta.focus();ta.select();try{document.execCommand('copy')}catch(e){}done()}
}

function turnstileStatus(msg){var el=$('.sh-turnstile-status',checkoutBox);if(el)el.textContent=msg||''}
function resetTurnstile(){turnstileToken='';if(window.turnstile&&turnstileWidget!==null){try{window.turnstile.reset(turnstileWidget)}catch(e){}}}
function renderTurnstile(){
  var box=$('.sh-turnstile',checkoutBox);if(!box||turnstileWidget!==null)return;
  if(!window.turnstile){
    if(turnstileLoading)return;turnstileLoading=true;turnstileStatus('Loading verification…');
    var s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.defer=true;
    s.onload=function(){turnstileLoading=false;renderTurnstile()};
    s.onerror=function(){turnstileLoading=false;turnstileStatus('Verification could not load. Check connection, close and reopen Send cart, or copy your cart message below after tapping Send.')};
    document.head.appendChild(s);return;
  }
  try{
    turnstileWidget=window.turnstile.render(box,{sitekey:TURNSTILE_SITEKEY,theme:'light',action:'send-cart',
      callback:function(t){turnstileToken=t;turnstileStatus('Verified. You can send your cart.')},
      'expired-callback':function(){turnstileToken='';turnstileStatus('Verification expired. Please verify again.')},
      'error-callback':function(){turnstileToken='';turnstileStatus('Verification failed on this page address. Close and reopen Send cart. Preview links must be under tastilhaus.pages.dev.');return true}});
    turnstileStatus('Please complete verification, then send your cart.');
  }catch(e){turnstileStatus('Verification could not start. Close and reopen Send cart.')}
}
function submitRequest(){
  var f=function(n){return checkoutBox.querySelector('[name="'+n+'"]').value.trim()};
  var errEl=$('.sh-form-error',checkoutBox);
  var missing=[['name','your name'],['phone','phone / email'],['city','city'],['notes','a message']].filter(function(x){return !f(x[0])});
  ['name','phone','city','notes'].forEach(function(n){checkoutBox.querySelector('[name="'+n+'"]').removeAttribute('aria-invalid')});
  if(missing.length){errEl.textContent='Please fill in: '+missing.map(function(x){return x[1]}).join(', ')+'.';missing.forEach(function(x){checkoutBox.querySelector('[name="'+x[0]+'"]').setAttribute('aria-invalid','true')});var first=checkoutBox.querySelector('[name="'+missing[0][0]+'"]');first.scrollIntoView({block:'center'});first.focus();return}
  var sizeless=cart.filter(function(i){return i.type==='clothing'&&!i.size});
  if(sizeless.length){errEl.textContent='Size needed for '+sizeless.map(function(i){return i.name}).join(', ')+'. Remove it from the cart and add it again with a size selected.';return}
  errEl.textContent='';
  if(!turnstileToken){renderTurnstile();turnstileStatus('Please complete verification first, then tap Send cart request again.');return}
  var req={sessionId:sessionId(),turnstileToken:turnstileToken,name:f('name'),phone:f('phone'),city:f('city'),channel:'copy',notes:f('notes'),
    items:cart.map(function(i){return{slug:i.slug,type:i.type,colour:i.colour||'',size:i.size||'',qty:i.qty}})};
  var finish=function(requestId){
    req.requestId=requestId||'';
    var text=orderText(req),res=$('.sh-result',checkoutBox);res.hidden=false;
    $('.sh-order-text',checkoutBox).value=text;
    $('.sh-contacts',checkoutBox).innerHTML=contactListHtml(text);
    $('.sh-result-note',checkoutBox).textContent='Cart saved'+(requestId?' as '+requestId:'')+'. Copy the cart message and send it to us on any contact below. We will talk before anything is confirmed or paid.';
  };
  var sendBtn=$('.sh-send',checkoutBox);sendBtn.disabled=true;
  fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(req)})
    .then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d}})})
    .then(function(x){sendBtn.disabled=false;resetTurnstile();
      if(x.ok&&x.d.requestId)finish(x.d.requestId);
      else{finish('');$('.sh-result-note',checkoutBox).textContent='Your cart was not saved by the website ('+((x.d&&x.d.error)||'verification or connection failed')+'). Please verify again and resend, or copy the cart message and paste it into any contact below so we still see it.';turnstileStatus('Verification reset. Please verify again before resending.')}})
    .catch(function(){sendBtn.disabled=false;resetTurnstile();finish('');$('.sh-result-note',checkoutBox).textContent='Your cart was not saved by the website (connection failed). Please verify again and resend, or copy the cart message and paste it into any contact below so we still see it.'});
}

/* ---------- declutter: Contact us / Reserve dropdowns ---------- */
var CHANNELS=[['whatsapp','WhatsApp'],['messenger','Messenger'],['viber','Viber'],['instagram','Instagram']];
var CONTACT_CHANNELS=[['whatsapp','WhatsApp · +63 952 411 1556'],['messenger','Messenger · Stilhaus'],['viber','Viber · +63 952 411 1556'],['instagram','Instagram · @tastilhaus'],['email','Email · ta.stilhaus@gmail.com']];
function channelHref(ch,msg){
 if(ch==='whatsapp')return LINKS.whatsapp+'?text='+encodeURIComponent(msg);
 if(ch==='viber')return LINKS.viber+'&text='+encodeURIComponent(msg);
 if(ch==='email')return LINKS.email+'?subject='+encodeURIComponent('StilHaus enquiry')+'&body='+encodeURIComponent(msg);
 return LINKS[ch];
}
function makeDropdown(label,msgFn,cls,channels){
 var wrap=document.createElement('div');wrap.className='sh-dropdown '+(cls||'');
 var btn=document.createElement('button');btn.type='button';btn.className='sh-drop-btn';btn.setAttribute('aria-haspopup','true');btn.setAttribute('aria-expanded','false');
 btn.innerHTML=esc(label)+' <span class="sh-chev" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
 var menu=document.createElement('div');menu.className='sh-drop-menu';menu.setAttribute('role','menu');menu.hidden=true;
 (channels||CHANNELS).forEach(function(c){
  var a=document.createElement('a');a.setAttribute('role','menuitem');a.textContent=c[1];a.target='_blank';a.rel='noopener';a.href=LINKS[c[0]];
  a.addEventListener('click',function(){
   var msg=msgFn();if(msg===null){return}
   if(c[0]==='messenger'||c[0]==='instagram'){copyText(msg);a.textContent=c[1]+' (message copied, paste it)';setTimeout(function(){a.textContent=c[1]},2500)}
   a.href=channelHref(c[0],msg);
  });
  menu.appendChild(a);
 });
 function closeMenu(){menu.hidden=true;btn.setAttribute('aria-expanded','false');menu.style.position='';menu.style.left='';menu.style.top='';menu.style.right='';menu.style.zIndex='';if(menu.parentNode===document.body)wrap.appendChild(menu)}
 btn.addEventListener('click',function(e){e.stopPropagation();var open=menu.hidden;$$('.sh-drop-menu').forEach(function(m){m.hidden=true;m.style.position='';var owner=m.__shOwner;if(owner){var ob=owner.querySelector('.sh-drop-btn');if(ob)ob.setAttribute('aria-expanded','false');if(m.parentNode===document.body)owner.appendChild(m)}});if(!open){closeMenu();return}menu.hidden=false;btn.setAttribute('aria-expanded','true');menu.__shOwner=wrap;document.body.appendChild(menu);menu.style.position='fixed';menu.style.zIndex='99999';menu.style.left='8px';menu.style.right='auto';menu.style.top='8px';var br=btn.getBoundingClientRect(),mr=menu.getBoundingClientRect(),vw=document.documentElement.clientWidth||window.innerWidth,vh=document.documentElement.clientHeight||window.innerHeight;var x=Math.max(8,Math.min(br.left,vw-8-mr.width)),y=Math.max(8,Math.min(br.bottom+8,vh-8-mr.height));menu.style.left=x+'px';menu.style.top=y+'px'});
 menu.addEventListener('click',function(e){e.stopPropagation()});
 document.addEventListener('click',function(e){if(!wrap.contains(e.target)&&!menu.contains(e.target))closeMenu()});
 window.addEventListener('scroll',function(){if(!menu.hidden)closeMenu()},{passive:true,capture:true});
 window.addEventListener('resize',function(){if(!menu.hidden)closeMenu()});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!menu.hidden){closeMenu();btn.focus()}});
 wrap.appendChild(btn);wrap.appendChild(menu);return wrap;
}
function reserveMsg(item){
 var pay=item.type==='watches'?((item.pricePhp>100000?'50':'30')+'% deposit '+php(Math.round(item.pricePhp*(item.pricePhp>100000?0.5:0.3)))):'full payment upfront';
 return 'Hi StilHaus, I want to reserve the '+item.name+([item.colour,item.size].filter(Boolean).length?' ('+[item.colour,item.size].filter(Boolean).join(', ')+')':'')+'. Price '+php(item.pricePhp)+', '+pay+'. '+item.url+' Please confirm availability.';
}
function detailItem(){
 var sizeBtn=$('#detailSizes .sizebtn.sel');
 var sizes=$$('#detailSizes .sizebtn').filter(function(x){return !x.disabled});
 if(sizes.length&&!sizeBtn)return null;
 var card=window.__shCurrentCard;
 if(card)return cardItem(card,sizeBtn?sizeBtn.textContent.trim():'');
 var brand=($('#detailBrand')||{}).textContent||'',model=($('#detailModel')||{}).textContent||'';
 var colourEl=$('#detailColourLabel .colour-name')||$('#detailColourLabel');
 var pricePhp=Number((($('#detailPrice')||{}).textContent||'').replace(/[^0-9]/g,''))||0;
 return {slug:(brand+' '+model).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),type:location.pathname.indexOf('/accessories')===0?'accessories':'clothing',name:(brand+' '+model).trim(),colour:colourEl?colourEl.textContent.replace(/^Colour:\s*/,'').trim():'',size:sizeBtn?sizeBtn.textContent.trim():'',pricePhp:pricePhp,priceEur:Math.round(pricePhp/69.76*100)/100,img:($('#detailTrack img')||{}).src||'',url:location.href.split('#')[0]};
}
/* ---------- injection ---------- */
function injectHeader(){
  var nav=$('header.nav')||$('header');if(!nav||$('.sh-cart-btn',nav))return;
  var wa=$$('a',nav).filter(function(a){return a.textContent.trim()==='WhatsApp'})[0];
  if(wa){var dd=makeDropdown('Contact us',function(){return 'Hello, I would like to ask about StilHaus.'},'sh-contact-dd',CONTACT_CHANNELS);wa.parentNode.replaceChild(dd,wa)}
  var b=document.createElement('button');b.className='sh-cart-btn';b.setAttribute('aria-label','Open cart');
  b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M3 3h2l2.4 12.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6"/></svg><span class="sh-cart-count">0</span>';
  b.addEventListener('click',openDrawer);
  var links=$('.nav-links',nav);(links||nav).appendChild(b);renderCount();
}
function injectCards(){
  $$('.card').forEach(function(card){
    if($('.sh-card-add',card))return;
    if(!card.dataset.name&&!$('.model',card)&&!$('h3',card))return;
    $$('.ask-us.reserve-now',card).forEach(function(el){el.remove()});
    $$('.card-actions a.button',card).forEach(function(el){if(/reserve/i.test(el.textContent))el.remove()});
    var b=document.createElement('button');b.className='sh-add-btn sh-card-add';b.textContent='Add to cart';
    b.addEventListener('click',function(e){
      e.stopPropagation();e.preventDefault();
      if(needsSize(card)){card.click();setTimeout(injectDetail,60);return}
      if((cardType(card)==='clothing'||cardType(card)==='accessories')&&!parseVariants(card).length){location.href='/'+cardType(card)+'/'+cardSlug(card)+'/';return}
      addItem(cardItem(card,''));
    });
    var act=$('.card-actions',card);if(act)act.insertBefore(b,act.firstChild);else card.appendChild(b);
    if(act&&!$('.sh-reserve-dd',act)){
      $$('.card-actions button',act).forEach(function(old){if(/reserve\s*now/i.test(old.textContent))old.remove()});
      var reserve=makeDropdown('Reserve Now',function(){if((cardType(card)==='clothing'||cardType(card)==='accessories')&&!parseVariants(card).length){location.href='/'+cardType(card)+'/'+cardSlug(card)+'/';return null}return reserveMsg(cardItem(card,''))},'sh-reserve-dd');
      var details=$$('.card-actions [data-action="open-detail"]',act).slice(-1)[0];if(details)act.insertBefore(reserve,details);else act.appendChild(reserve);
    }
  });
}
function injectDetail(){
  var reserve=$('#detailReserve');
  if(reserve&&!$('.sh-detail-add')){
    var b=document.createElement('button');b.className='sh-add-btn sh-detail-add';b.textContent='Add to cart';
    b.addEventListener('click',function(){
      var item=detailItem();
      if(!item){b.textContent='Select a size to add';setTimeout(function(){b.textContent='Add to cart'},1800);var pick=$('#detailPick');if(pick)pick.textContent='Please select a size first, then Add to cart.';return}
      addItem(item);
    });
    var dd=makeDropdown('Reserve now',function(){
      var item=detailItem();
      if(!item){var pick=$('#detailPick');if(pick)pick.textContent='Please select a size first, then Reserve now.';return null}
      return reserveMsg(item);
    },'sh-reserve-dd');
    reserve.parentNode.insertBefore(b,reserve);reserve.parentNode.insertBefore(dd,reserve);
    ['detailReserve','detailInsta','detailMsg','detailAsk'].forEach(function(id){var el=document.getElementById(id);if(el)el.remove()});
  }
  /* watch product page: Add to cart + one Reserve now dropdown (old solid ask-us removed) */
  if(/^\/watches\/[^/]+\/$/.test(location.pathname)&&!$('.sh-watch-add')){
    $$('.buy-actions .ask-us').forEach(function(el){el.remove()});
    var buy=$('.buy-actions');
    if(buy){
      var watchItem=function(){
        var slug=location.pathname.split('/')[2];
        var priceEl=$('[data-php]');var pricePhp=priceEl?Number(priceEl.dataset.php||0):0;
        var priceEur=priceEl&&priceEl.dataset.eur?Number(priceEl.dataset.eur):Math.round(pricePhp/69.76*100)/100;
        var name=(document.title||slug).replace(/\s*[|\u2013-].*$/,'').trim();
        return {slug:slug,type:'watches',name:name,colour:'',size:'',pricePhp:pricePhp,priceEur:priceEur,img:($('main img')||{}).src||'',url:location.href.split('#')[0]};
      };
      var wb=document.createElement('button');wb.className='sh-add-btn sh-watch-add';wb.textContent='Add to cart';
      wb.addEventListener('click',function(){addItem(watchItem())});
      var wdd=makeDropdown('Reserve now',function(){return reserveMsg(watchItem())},'sh-reserve-dd');
      buy.appendChild(wb);buy.appendChild(wdd);
    }
  }
}
/* Track current detail card via card clicks */
document.addEventListener('click',function(e){
  var card=e.target.closest&&e.target.closest('.card');
  if(card&&card.dataset.variants)window.__shCurrentCard=card;
  setTimeout(function(){injectDetail();injectCards()},80);
},true);
function init(){buildUI();injectHeader();injectCards();injectDetail();renderCount();
  new MutationObserver(function(){injectHeader();injectCards();injectDetail()}).observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.StilHausCart={addItem:addItem,openDrawer:openDrawer,getCart:function(){return cart}};
})();
