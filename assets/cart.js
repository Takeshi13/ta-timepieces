/* StilHaus cart, talk-first communication tool. Live build Dec 20 2026.
   Cart = product subtotal only. No payment due here, no shipping/import payable,
   no payment push. Order is not confirmed until customer talks with
   StilHaus and agrees payment/shipping in chat. Watches deposit, clothing and accessories full payment upfront. */
(function(){
'use strict';
var LS_CART='sh_cart_v1',LS_SESSION='sh_cart_session_v1',LS_CURRENCY='ta-currency';
var ONE_SIZE={
  'cold-culture-trace-belt':'ONE SIZE','cold-culture-original-belt':'ONE SIZE','cold-culture-stars-belt':'ONE SIZE','cold-culture-55-dollar-belt':'ONE SIZE','cold-culture-court-tote-bag':'ONE SIZE','cold-culture-fever-wallet':'ONE SIZE','cold-culture-fever-bag':'ONE SIZE',
  'scuffers-monogram-duffle-bag':'ONE SIZE','scuffers-monogram-suede-duffle-bag':'ONE SIZE','scuffers-nacar-totebag':'ONE SIZE','scuffers-tobacco-duffle-bag':'ONE SIZE','scuffers-sex-cap':'ONE SIZE','scuffers-yitu-cap':'ONE SIZE','scuffers-peach-cap':'ONE SIZE','scuffers-york-cap':'ONE SIZE',
  'axel-arigato-bud-cap':'ONE SIZE','axel-arigato-mini-cap':'ONE SIZE','axel-arigato-aa-logo-cap':'ONE SIZE','axel-arigato-task-cross-body-bag':'ONE SIZE','axel-arigato-jaunt-weekend-bag':'ONE SIZE','axel-arigato-thrive-socks':'One Size',
  'nude-project-212-cap':'One Size','nude-project-7line-earflap-cap':'One Size','nude-project-all-day-socks-black-3xpack':'One Size','nude-project-another-bottle-cap':'One Size','nude-project-apres-socks-2xpack':'One Size','nude-project-bear-cap':'One Size','nude-project-laurel-denim-cap-beige':'One Size','nude-project-scrolling-cap':'One Size','nude-project-therapy-cap':'One Size','nude-project-classique-cap-dark-green':'One Size','nude-project-mon-amour-cap-green':'One Size','nude-project-script-cap-baby-blue':'One Size',
  '6pm-puffed-backpack':'ONE','pegador-faro-logo-cap-beige':'ONE SIZE','pegador-bilbao-signature-logo-cap-vintage-black':'ONE SIZE','pegador-ovar-cap-olive-green':'ONE SIZE','pegador-almelo-canvas-tote-bag-deep-brown':'ONE SIZE','pegador-modica-corduroy-cap-dark-red':'ONE SIZE','pegador-catania-cap-cream':'ONE SIZE','pegador-sycamore-logo-nylon-shoulder-bag-black':'ONE SIZE','pegador-amatu-logo-nylon-cross-body-bag-grey':'ONE SIZE','pegador-zenith-cap-unbleached-cozy-brown':'ONE SIZE',
  'patta-x-eastpak-crossbody-bag':'One Size','daily-paper-stack-arch-cap':'One Size','daily-paper-stay-informed-cap':'One Size','daily-paper-muturu-cap':'One Size',
  'arte-antwerp-nylon-gym-bag':'One Size','arte-antwerp-nylon-essentials-bag':'One Size','arte-antwerp-arte-for-adidas-bag':'One Size','arte-antwerp-ripstop-big-a-cap':'One Size','arte-antwerp-sunfade-cap':'One Size','arte-antwerp-heart-logo-socks':'One Size','arte-antwerp-swirl-uniform-socks':'One Size','arte-antwerp-circle-logo-socks':'One Size'
};
var WA='639524111556';
var TURNSTILE_SITEKEY='0x4AAAAAAG4KPStA4B3JbamV';
var turnstileToken='',turnstileWidget=null,turnstileLoading=false,nextCartNumber='';
var LINKS={whatsapp:'https://wa.me/'+WA,messenger:'https://m.me/1516892301508518',viber:'viber://chat?number=%2B'+WA,instagram:'https://ig.me/m/tastilhaus',email:'mailto:ta.stilhaus@gmail.com'};
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function php(n){return '₱'+Number(n||0).toLocaleString('en-PH')}
function eur(n){return '€'+Number(n||0).toLocaleString('en-IE',{minimumFractionDigits:2,maximumFractionDigits:2})}
function sessionId(){var s=localStorage.getItem(LS_SESSION);if(!s){s='c_'+Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem(LS_SESSION,s)}return s}
function healCart(c){var changed=false;(Array.isArray(c)?c:[]).forEach(function(i){if(i&&(i.type==='clothing'||i.type==='accessories')&&!String(i.size||'').trim()){var d=ONE_SIZE[i.slug]||(i.requiresSize===false?'One Size':'');if(d){i.size=d;changed=true}}});if(changed)localStorage.setItem(LS_CART,JSON.stringify(c));return Array.isArray(c)?c:[]}
function loadCart(){try{return healCart(JSON.parse(localStorage.getItem(LS_CART)||'[]'))}catch(e){return[]}}
function saveCart(c){localStorage.setItem(LS_CART,JSON.stringify(c));renderCount();syncCart(c)}
var cart=loadCart();
function liveCart(){return window.__shCartBoot||window.StilHausCart}
function callLive(method,args){var live=liveCart();if(live&&live[method])return live[method].apply(null,args||[])}
var renderedCartSnapshot='';
function currency(){try{var saved=localStorage.getItem(LS_CURRENCY);if(saved==='EUR'||saved==='PHP')return saved}catch(e){}var b=$('[data-currency-btn][aria-pressed="true"],[data-currency][aria-pressed="true"]');return b?(b.dataset.currencyBtn||b.dataset.currency||'PHP'):'PHP'}
function subtotal(){return cart.reduce(function(a,i){return{php:a.php+i.pricePhp*i.qty,eur:a.eur+i.priceEur*i.qty}}, {php:0,eur:0})}
function itemKey(i){return [i.slug,i.colour||'',i.size||''].join('|')}
function addItem(item){
  cart=loadCart();
  if(item&&(item.type==='clothing'||item.type==='accessories')&&!String(item.size||'').trim()&&ONE_SIZE[item.slug])item.size=ONE_SIZE[item.slug];
  if(item&&item.soldout&&item.soldout.some(function(s){return String(s).trim().toLowerCase()===String(item.size||'').trim().toLowerCase()})){cartError('That size is sold out. Please choose another available size.');return}
  if(item&&item.requiresSize&&!item.size){cartError('Please choose an available size before adding this item.');return}
  var k=itemKey(item),found=null;
  cart.forEach(function(i){if(itemKey(i)===k)found=i});
  if(found)found.qty=Math.min(10,found.qty+1);else cart.push(Object.assign({qty:1},item));
  saveCart(cart);showAdded(item);
}
function syncCart(c){
  var payload={sessionId:sessionId(),items:c.map(function(i){return{slug:i.slug,type:i.type,colour:i.colour||'',size:i.size||'',qty:i.qty}}),referrerPath:location.pathname};
  try{fetch('/api/cart',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),keepalive:true}).then(function(r){if(r.status===400)return r.json().then(function(d){cartError((d&&d.error)||'A selected size is unavailable. Please remove it and choose an available size.')})}).catch(function(){})}catch(e){}
}
function toastIsBlocked(){return !!((drawer&&drawer.classList.contains('open'))||(checkoutBox&&checkoutBox.classList.contains('open')))}
function dismissToast(){var t=$('.sh-added-toast');if(t){clearTimeout(t.__h);t.__h=null;t.classList.remove('show')}}
function cartError(message){if(toastIsBlocked())return;var t=$('.sh-added-toast');if(!t){t=document.createElement('div');t.className='sh-added-toast';t.setAttribute('role','alert');document.body.appendChild(t)}t.textContent=message;t.classList.add('show');clearTimeout(t.__h);t.__h=setTimeout(function(){t.classList.remove('show')},4500)}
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
function normalizedSize(s){return String(s==null?'':s).trim().toLowerCase()}
function variantAvailable(v){
  var sizes=Array.isArray(v&&v.sizes)?v.sizes:[],sold=Array.isArray(v&&v.soldout)?v.soldout.map(normalizedSize):[];
  var mode=v&&v.sizeMode||'select';
  if(mode==='none')return sold.length===0;
  if(mode==='one'){var one=sizes[0]||'One size';return sold.indexOf(normalizedSize(one))<0&&sold.indexOf('one size')<0&&sold.indexOf('one')<0}
  return sizes.some(function(s){return sold.indexOf(normalizedSize(s))<0});
}
function productSoldOut(card){var vs=parseVariants(card);return vs.length>0&&vs.every(function(v){return !variantAvailable(v)})}
function selectedVariantAvailable(card){var vs=parseVariants(card);if(!vs.length)return true;var v=vs[Number(card&&card.dataset.selectedVariant||0)];return !!v&&variantAvailable(v)}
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
    name=name.trim().replace(/\s*[·|–-]\s*Stilhaus\s*$/i,'').trim();
  }
  return{slug:cardSlug(card),type:type,name:name.trim(),colour:v.name||'',size:size||'',requiresSize:!!(v.sizes&&v.sizes.length),soldout:v.soldout||[],pricePhp:pricePhp,priceEur:priceEur,img:(card.querySelector('.cc-slide[data-variant="'+vi+'"][data-view="Front"] img')||card.querySelector('.cc-slide[data-variant="'+vi+'"] img')||img)?.src||'',url:location.origin+'/'+type+'/'+cardSlug(card)+'/'};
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
  '<div class="sh-payment-breakdown" hidden></div><p class="sh-cart-note">You pay shipping and Philippine import charges on top of the product price. We quote and confirm both with you before payment. Nothing is charged until we confirm everything together.</p>'+
  '<p class="sh-cart-note">Your cart is saved on this device and an anonymous copy of the items is stored for up to 14 days so we can see what you added and help when you message us. We cannot contact you from a cart alone.</p>'+
  '<button class="sh-cart-talk">Send cart</button></div>';
  document.body.appendChild(overlay);document.body.appendChild(drawer);
  $('.sh-cart-close',drawer).addEventListener('click',closeDrawer);
  $('.sh-cart-talk',drawer).addEventListener('click',openCheckout);
  checkoutBox=document.createElement('div');checkoutBox.className='sh-checkout';
  checkoutBox.innerHTML='<div class="sh-checkout-box" role="dialog" aria-modal="true" aria-label="Send cart">'+
  '<h2>Send cart</h2><p class="sh-cart-note">Choose where you would like to talk with us. Nothing is ordered or paid on this website.</p>'+
  '<div class="sh-contact-options" role="group" aria-label="Choose a contact app">'+[['whatsapp','WhatsApp'],['messenger','Messenger'],['instagram','Instagram'],['viber','Viber'],['email','Email']].map(function(c){return '<button type="button" class="sh-channel-choice" data-channel="'+c[0]+'" aria-pressed="false">'+c[1]+'</button>'}).join('')+'</div>'+
  '<label for="sh-name">Your name</label><input id="sh-name" name="name" autocomplete="name" maxlength="120" required>'+
  '<label class="sh-contact-label" for="sh-contact">Phone number</label><input id="sh-contact" name="contact" type="tel" autocomplete="tel" maxlength="120" required>'+
  '<label for="sh-city">City</label><input id="sh-city" name="city" autocomplete="address-level2" maxlength="120" required>'+
  '<label for="sh-message">Message</label><textarea id="sh-message" name="message" maxlength="1000" placeholder="Tell us anything we should know (delivery area, questions...)" required></textarea>'+
  '<input type="text" name="hp_field_9x" tabindex="-1" autocomplete="off" aria-hidden="true" class="sh-honeypot">'+
  '<p class="sh-cart-note">This is a talk-first request. No payment is taken here.</p>'+
  '<p class="sh-cart-note sh-form-error" aria-live="polite"></p>'+
  '<div class="sh-turnstile" aria-label="Verification"></div><p class="sh-cart-note sh-turnstile-status" aria-live="polite"></p>'+
  '<div class="sh-channel-row"><button type="button" class="sh-channel-btn sh-send">Send Cart</button><button type="button" class="sh-channel-btn secondary sh-close-co">Keep shopping</button></div>'+
  '<div class="sh-result" hidden><p class="sh-cart-note sh-result-note" aria-live="polite"></p><p class="sh-cart-note sh-email-status"></p><p class="sh-cart-note sh-auto-reply"></p><div class="sh-result-actions"></div><p class="sh-copied" aria-live="polite"></p></div></div>';
  document.body.appendChild(checkoutBox);
  $('.sh-close-co',checkoutBox).addEventListener('click',function(){checkoutBox.classList.remove('open');updateScrollLock()});
  $('.sh-send',checkoutBox).addEventListener('click',submitRequest);
  $$('.sh-channel-choice',checkoutBox).forEach(function(b){b.addEventListener('click',function(){selectChannel(b.dataset.channel)})});
  $$('input,textarea',checkoutBox).forEach(function(el){el.addEventListener('input',function(){el.removeAttribute('aria-invalid')})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeDrawer();checkoutBox.classList.remove('open');updateScrollLock()}});
}
function showAdded(item){
  if(toastIsBlocked())return;
  var t=$('.sh-added-toast');if(!t){t=document.createElement('div');t.className='sh-added-toast';t.setAttribute('aria-live','polite');document.body.appendChild(t)}
  t.innerHTML='<span>Added to cart: '+esc(item.name)+'</span><button type="button">View cart</button>';
  t.querySelector('button').addEventListener('click',function(){t.classList.remove('show');callLive('openDrawer')});
  t.classList.add('show');clearTimeout(t.__h);t.__h=setTimeout(function(){t.classList.remove('show')},2600);
  $$('.sh-cart-btn').forEach(function(b){b.classList.remove('sh-bump');void b.offsetWidth;b.classList.add('sh-bump')});
}
function renderCount(){$$('.sh-cart-count').forEach(function(el){el.textContent=cart.reduce(function(a,i){return a+i.qty},0)})}
function renderDrawer(){
  if(!drawer)return;
  cart=loadCart();
  renderedCartSnapshot=JSON.stringify(cart);
  var wrap=$('.sh-cart-items',drawer),cur=currency(),sub=subtotal();
  if(!cart.length){wrap.innerHTML='<div class="sh-cart-empty"><p>Your cart is empty.</p><p>Add pieces you like, then send us the cart and we talk.</p></div>'}
  else wrap.innerHTML=cart.map(function(i,idx){
    var itemName=String(i.name||'').replace(/\s*(?:·|–|-|\|)\s*Stilhaus\s*$/i,'').trim();
    var cartImg=i.img||'';return '<div class="sh-cart-item">'+(cartImg?'<img src="'+esc(cartImg)+'" alt="'+esc(itemName)+'">':'')+
    '<div class="sh-cart-item-main"><p class="sh-cart-item-name">'+esc(itemName)+'</p>'+
    '<p class="sh-cart-item-meta">'+esc([i.colour,i.size].filter(Boolean).join(' · '))+'</p>'+
    '<p class="sh-cart-item-price">'+(cur==='EUR'?eur(i.priceEur*i.qty):php(i.pricePhp*i.qty))+'</p>'+
    '<span class="sh-qty"><button data-q="-1" data-i="'+idx+'" aria-label="Decrease quantity">−</button><span>'+i.qty+'</span><button data-q="1" data-i="'+idx+'" aria-label="Increase quantity">+</button></span>'+
    '<button class="sh-remove" data-r="'+idx+'">Remove</button></div></div>';
  }).join('');
  $('.sh-sub-val',drawer).textContent=cur==='EUR'?eur(sub.eur):php(sub.php);
  var watches=cart.filter(function(i){return i.type==='watches'}).reduce(function(a,i){var rate=Number(i.pricePhp)>100000?.5:.3;return{php:a.php+Math.round(i.pricePhp*i.qty*rate),eur:a.eur+Math.round(i.priceEur*i.qty*rate*100)/100}},{php:0,eur:0});
  var full=cart.filter(function(i){return i.type!=='watches'}).reduce(function(a,i){return{php:a.php+i.pricePhp*i.qty,eur:a.eur+i.priceEur*i.qty}},{php:0,eur:0});
  var due={php:watches.php+full.php,eur:Math.round((watches.eur+full.eur)*100)/100},rem={php:sub.php-due.php,eur:Math.round((sub.eur-due.eur)*100)/100};
  var bd=$('.sh-payment-breakdown',drawer);if(bd){bd.hidden=!cart.length;bd.innerHTML=(watches.php||watches.eur?'<div><span>Watch deposit (30% up to ₱100,000 / 50% over ₱100,000)</span><strong>'+(cur==='EUR'?eur(watches.eur):php(watches.php))+'</strong></div>':'')+(full.php||full.eur?'<div><span>Clothing &amp; accessories (full payment upfront)</span><strong>'+(cur==='EUR'?eur(full.eur):php(full.php))+'</strong></div>':'')+'<div class="sh-breakdown-total"><span>Due upfront after confirmation</span><strong>'+(cur==='EUR'?eur(due.eur):php(due.php))+'</strong></div>'+(rem.php||rem.eur?'<div><span>Remaining watch balance before shipping</span><strong>'+(cur==='EUR'?eur(rem.eur):php(rem.php))+'</strong></div>':'')+'</div>'}
  $('.sh-cart-talk',drawer).disabled=!cart.length;
  $$('[data-q]',wrap).forEach(function(b){b.addEventListener('click',function(){var fresh=loadCart();if(JSON.stringify(fresh)!==renderedCartSnapshot){cart=fresh;renderDrawer();return}cart=fresh;var i=Number(b.dataset.i);if(!cart[i]){renderDrawer();return}cart[i].qty+=Number(b.dataset.q);if(cart[i].qty<1)cart.splice(i,1);if(cart[i]&&cart[i].qty>10)cart[i].qty=10;saveCart(cart);renderDrawer()})});
  $$('[data-r]',wrap).forEach(function(b){b.addEventListener('click',function(){var fresh=loadCart();if(JSON.stringify(fresh)!==renderedCartSnapshot){cart=fresh;renderDrawer();return}cart=fresh;var i=Number(b.dataset.r);if(!cart[i]){renderDrawer();return}cart.splice(i,1);saveCart(cart);renderDrawer()})});
}
function rehydrateCart(){cart=loadCart();renderCount();if(drawer)renderDrawer()}
function updateScrollLock(){document.body.style.overflow=(drawer&&drawer.classList.contains('open'))||(checkoutBox&&checkoutBox.classList.contains('open'))?'hidden':''}
function openDrawer(){dismissToast();renderDrawer();drawer.classList.add('open');overlay.classList.add('open');updateScrollLock()}
function closeDrawer(){drawer.classList.remove('open');overlay.classList.remove('open');updateScrollLock()}
function openCheckout(){dismissToast();closeDrawer();checkoutBox.classList.add('open');updateScrollLock();$('.sh-result',checkoutBox).hidden=true;loadNextNumber();renderTurnstile()}
function selectChannel(ch){checkoutBox.dataset.channel=ch;$('.sh-form-error',checkoutBox).textContent='';var contactInput=$('[name="contact"]',checkoutBox);contactInput.removeAttribute('aria-invalid');$$('.sh-channel-choice',checkoutBox).forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.channel===ch))});var label=$('.sh-contact-label',checkoutBox),input=$('[name="contact"]',checkoutBox),cfg={whatsapp:['Phone number','tel','tel'],viber:['Phone number','tel','tel'],messenger:['Messenger username','text','username'],instagram:['Instagram handle','text','username'],email:['Email address','email','email']}[ch];label.textContent=cfg[0];input.type=cfg[1];input.autocomplete=cfg[2];updateSendLabel()}
function loadNextNumber(){fetch('/api/orders?next=1',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d.nextCartNumber)nextCartNumber=d.nextCartNumber;updateSendLabel()}).catch(function(){})}
function updateSendLabel(){var b=$('.sh-send',checkoutBox);if(b&&!b.disabled)b.textContent='Send '+(nextCartNumber||'Cart')}
function turnstileStatus(msg){var el=$('.sh-turnstile-status',checkoutBox);if(el)el.textContent=msg||''}
function resetTurnstile(){turnstileToken='';if(window.turnstile&&turnstileWidget!==null){try{window.turnstile.reset(turnstileWidget)}catch(e){}}}
function renderTurnstile(){
  var box=$('.sh-turnstile',checkoutBox);if(!box||turnstileWidget!==null)return;
  if(!window.turnstile){
    if(turnstileLoading)return;turnstileLoading=true;turnstileStatus('Loading verification…');
    var s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.async=true;s.defer=true;
    s.onload=function(){turnstileLoading=false;renderTurnstile()};
    s.onerror=function(){turnstileLoading=false;turnstileStatus('Verification could not load. Check your connection, then close and reopen Send cart.')};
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
  healCart(cart);
  var sendBtn=$('.sh-send',checkoutBox),popup=null,ch=checkoutBox.dataset.channel;
  var f=function(n){return checkoutBox.querySelector('[name="'+n+'"]').value.trim()};
  var errEl=$('.sh-form-error',checkoutBox),missing=[];
  if(!ch)missing.push('a contact app');if(!f('name'))missing.push('your name');if(!f('contact'))missing.push($('.sh-contact-label',checkoutBox).textContent.toLowerCase());if(!f('city'))missing.push('your city');if(!f('message'))missing.push('a message');
  ['name','contact','city','message'].forEach(function(n){$('[name="'+n+'"]',checkoutBox).removeAttribute('aria-invalid')});
  if(missing.length){if(popup)popup.close();var fieldsMissing=missing.filter(function(x){return x!=='a contact app'});errEl.textContent=!ch?(fieldsMissing.length?'Please choose a contact app and enter '+fieldsMissing.join(' and ')+'.':'Please choose a contact app.'):'Please enter '+fieldsMissing.join(' and ')+'.';if(!f('name'))$('[name="name"]',checkoutBox).setAttribute('aria-invalid','true');if(!f('contact'))$('[name="contact"]',checkoutBox).setAttribute('aria-invalid','true');if(!f('city'))$('[name="city"]',checkoutBox).setAttribute('aria-invalid','true');if(!f('message'))$('[name="message"]',checkoutBox).setAttribute('aria-invalid','true');if(!f('name'))$('[name="name"]',checkoutBox).focus();else if(!f('contact'))$('[name="contact"]',checkoutBox).focus();else if(!f('city'))$('[name="city"]',checkoutBox).focus();else if(!f('message'))$('[name="message"]',checkoutBox).focus();else if(!ch)$$('.sh-channel-choice',checkoutBox)[0].focus();return}
  if(ch==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f('contact'))){errEl.textContent='Enter a valid email address.';$('[name="contact"]',checkoutBox).setAttribute('aria-invalid','true');return}
  var sizeless=cart.filter(function(i){return (i.type==='clothing'||i.type==='accessories')&&!i.size});
  if(sizeless.length){if(popup)popup.close();errEl.textContent='Size needed for '+sizeless.map(function(i){return i.name}).join(', ')+'. Remove it from the cart and add it again with a size selected.';return}
  errEl.textContent='';
  if(!turnstileToken){renderTurnstile();turnstileStatus('Please complete verification first, then tap Send Cart again.');if(popup)popup.close();return}
  var req={sessionId:sessionId(),turnstileToken:turnstileToken,name:f('name'),contact:f('contact'),city:f('city'),message:f('message'),channel:ch,website:'',items:cart.map(function(i){return{slug:i.slug,type:i.type,colour:i.colour||'',size:i.size||'',qty:i.qty}})};
  if(ch&&ch!=='email'&&ch!=='viber')popup=window.open('about:blank','_blank');
  sendBtn.disabled=true;
  fetch('/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(req)})
    .then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d}})})
    .then(function(x){sendBtn.disabled=false;resetTurnstile();updateSendLabel();if(x.ok&&x.d.cartNumber)finishSuccess(x.d,ch,f('name'),f('contact'),popup);else{if(popup)popup.close();errEl.textContent='Your cart was not sent ('+((x.d&&x.d.error)||'verification or server error')+((x.d&&x.d.codes&&x.d.codes.length)?' ['+x.d.codes.join(', ')+']':'')+'). Please check the details and try again.';turnstileStatus('Verification reset. Please verify again before resending.')}})
    .catch(function(){sendBtn.disabled=false;resetTurnstile();updateSendLabel();if(popup)popup.close();errEl.textContent='Your cart was not sent because the connection failed. Please verify again and resend.';turnstileStatus('Verification reset. Please verify again before resending.')});
}
function copyCartText(text){
  var status=$('.sh-copied',checkoutBox),fallback=function(){var ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand('copy')}catch(e){}document.body.removeChild(ta);return ok};
  if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(text).then(function(){status.textContent=''}).catch(function(){if(!fallback())status.textContent='Copy this text: '+text});
  if(!fallback())status.textContent='Copy this text: '+text;return Promise.resolve();
}
function finishSuccess(x,ch,name,contact,popup){
  var n=x.cartNumber,res=$('.sh-result',checkoutBox),actions=$('.sh-result-actions',checkoutBox),note=$('.sh-result-note',checkoutBox),reply='Hi '+name+', thanks for sending '+n+'. We received your items. Al will confirm availability, sizes, shipping, import and payment here shortly.';
  cart=loadCart();localStorage.removeItem(LS_CART);cart=[];renderCount();renderDrawer();closeDrawer();res.hidden=false;$('.sh-form-error',checkoutBox).textContent='';note.textContent=n+' sent. We will message you shortly.';$('.sh-email-status',checkoutBox).textContent='';$('.sh-auto-reply',checkoutBox).textContent=ch==='email'?reply:'';actions.innerHTML='';$('.sh-copied',checkoutBox).textContent='';
  function link(label,url){var a=document.createElement('a');a.className='sh-channel-btn';a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener';actions.appendChild(a)}
  function copyButton(){var b=document.createElement('button');b.type='button';b.className='sh-channel-btn secondary';b.textContent='Copy '+n;b.addEventListener('click',function(){copyCartText(n).then(function(){if(!$('.sh-copied',checkoutBox).textContent)$('.sh-copied',checkoutBox).textContent=n+' copied. Paste it into the chat and send.'})});actions.appendChild(b)}
  if(ch==='whatsapp'){var wa=LINKS.whatsapp+'?text='+encodeURIComponent('Hi, my cart is '+n+'. Can we talk?');if(popup)popup.location=wa;else window.open(wa,'_blank','noopener');link('Open WhatsApp',wa)}
  else if(ch==='messenger'||ch==='instagram'||ch==='viber'){var url=ch==='messenger'?LINKS.messenger:ch==='instagram'?LINKS.instagram:LINKS.viber;copyCartText(n).then(function(){if(!$('.sh-copied',checkoutBox).textContent)$('.sh-copied',checkoutBox).textContent=n+' copied. Paste it into the chat and send.'});if(ch==='viber'){var viberLink=document.createElement('a');viberLink.href=url;viberLink.hidden=true;document.body.appendChild(viberLink);viberLink.click();document.body.removeChild(viberLink)}else if(popup)popup.location=url;else window.open(url,'_blank','noopener');link('Open '+(ch==='messenger'?'Messenger':ch==='instagram'?'Instagram':'Viber'),url);copyButton()}
  else {$('.sh-email-status',checkoutBox).textContent=x.customerEmailSent?'We sent a confirmation to '+contact+'.':'We received your cart. Al will reply to you by email shortly.'}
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
   if(c[0]==='messenger'||c[0]==='instagram'){copyCartText(msg);a.textContent=c[1]+' (message copied, paste it)';setTimeout(function(){a.textContent=c[1]},2500)}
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
function setTextIfChanged(el,value){if(el&&el.textContent!==value)el.textContent=value}
function setDisabledIfChanged(el,value){if(el&&el.disabled!==value)el.disabled=value}
function setAttrIfChanged(el,name,value){if(el&&el.getAttribute(name)!==value)el.setAttribute(name,value)}
function setClassIfChanged(el,name,on){if(el&&el.classList.contains(name)!==on)el.classList.toggle(name,on)}
function setHiddenIfChanged(el,value){if(el&&el.hidden!==value)el.hidden=value}
function detailItem(){
 var sizeBtn=$('#detailSizes .sizebtn.sel');
 var allSizes=$$('#detailSizes .sizebtn'),sizes=allSizes.filter(function(x){return !x.disabled});
 if(allSizes.length&&!sizeBtn)return null;if(sizeBtn&&(sizeBtn.disabled||sizeBtn.getAttribute('aria-disabled')==='true'))return null;
 var detail=$('#detailView'),slug=detail&&detail.dataset.slug||'';
 var card=window.__shCurrentCard;
 if(!card||!card.dataset||!card.dataset.slug||card.dataset.slug!==slug){
  card=$$('.card').filter(function(c){return slug&&c.dataset.slug===slug})[0]||null;
 }
 if(!card){
  var pathMatch=location.pathname.match(/^\/(clothing|accessories|watches)\/([^/]+)\/?$/);
  if(pathMatch)card=$$('.card').filter(function(c){return c.dataset.slug===pathMatch[2]||c.dataset.url===location.pathname})[0]||null;
 }
 if(card){if(!selectedVariantAvailable(card))return null;var cv=parseVariants(card)[Number(card.dataset.selectedVariant||0)]||{},chosen=sizeBtn?sizeBtn.textContent.trim():'';if(chosen&&Array.isArray(cv.soldout)&&cv.soldout.some(function(x){return normalizedSize(x)===normalizedSize(chosen)}))return null;return cardItem(card,chosen)}
 var brand=($('#detailBrand')||{}).textContent||'',model=($('#detailModel')||{}).textContent||'';
 var path=location.pathname.match(/^\/(clothing|accessories|watches)\/([^/]+)\/?$/);
 var colourEl=$('#detailColourLabel .colour-name')||$('#detailColourLabel');
 var pricePhp=Number((($('#detailPrice')||{}).textContent||'').replace(/[^0-9]/g,''))||0;
 return {slug:slug||(path&&path[2])||(brand+' '+model).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),type:path?path[1]:(location.pathname.indexOf('/accessories')===0?'accessories':'clothing'),name:(brand+' '+model).trim(),colour:colourEl?colourEl.textContent.replace(/^Colour:\s*/,'').trim():'',size:sizeBtn?sizeBtn.textContent.trim():'',pricePhp:pricePhp,priceEur:Math.round(pricePhp/69.76*100)/100,img:(($('#detailTrack .cc-slide[data-variant="'+(Number(card&&card.dataset.selectedVariant||0))+'"][data-view="Front"] img')||$('#detailTrack .cc-slide img'))||{}).src||'',url:location.href.split('#')[0],requiresSize:allSizes.length>0,soldout:[]};
}
/* ---------- injection ---------- */
function injectHeader(){
  var nav=$('header.nav')||$('header');if(!nav||$('.sh-cart-btn',nav))return;
  var wa=$$('a',nav).filter(function(a){return a.textContent.trim()==='WhatsApp'})[0];
  if(wa){var dd=makeDropdown('Contact us',function(){return 'Hello, I would like to ask about StilHaus.'},'sh-contact-dd',CONTACT_CHANNELS);wa.parentNode.replaceChild(dd,wa)}
  var b=document.createElement('button');b.className='sh-cart-btn';b.setAttribute('aria-label','Open cart');
  b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/><path d="M3 3h2l2.4 12.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6"/></svg><span class="sh-cart-count">0</span>';
  b.addEventListener('click',function(){callLive('openDrawer')});
  var links=$('.nav-links',nav);(links||nav).appendChild(b);renderCount();
}
function injectCards(){
  $$('.card').forEach(function(card){
    var soldOut=productSoldOut(card);
    setClassIfChanged(card,'sh-soldout-card',soldOut);
    $$('.colour-circle',card).forEach(function(circle){setClassIfChanged(circle,'stock-soldout',soldOut||!variantAvailable(parseVariants(card)[Number(circle.dataset.variant||0)]))});
    if($('.sh-card-add',card))return;
    if(!card.dataset.name&&!$('.model',card)&&!$('h3',card))return;
    $$('.ask-us.reserve-now',card).forEach(function(el){el.remove()});
    $$('.card-actions a.button',card).forEach(function(el){if(/reserve/i.test(el.textContent))el.remove()});
    if(soldOut&&!$('.sh-soldout-badge',card)){var badge=document.createElement('span');badge.className='sh-soldout-badge';badge.textContent='Sold out';badge.setAttribute('role','status');var photo=$('.watch-photo',card)||card;photo.appendChild(badge)}
    var b=document.createElement('button');b.className='sh-add-btn sh-card-add';b.textContent=soldOut?'Sold out':'Add to Cart';if(soldOut){b.disabled=true;b.setAttribute('aria-disabled','true')}
    b.addEventListener('click',function(e){
      e.stopPropagation();e.preventDefault();
      if(productSoldOut(card)){return}
      if(!selectedVariantAvailable(card))return;
      if(needsSize(card)){card.click();setTimeout(injectDetail,60);return}
      if((cardType(card)==='clothing'||cardType(card)==='accessories')&&!parseVariants(card).length){location.href='/'+cardType(card)+'/'+cardSlug(card)+'/';return}
      callLive('addItem',[cardItem(card,'')]);
    });
    var act=$('.card-actions',card);if(act)act.insertBefore(b,act.firstChild);else card.appendChild(b);
    if(act&&!$('.sh-reserve-dd',act)){
      $$('.card-actions button',act).forEach(function(old){if(/reserve\s*now/i.test(old.textContent))old.remove()});
      var reserve=soldOut?document.createElement('span'):makeDropdown('Reserve Now',function(){if(!selectedVariantAvailable(card))return null;if((cardType(card)==='clothing'||cardType(card)==='accessories')&&!parseVariants(card).length){location.href='/'+cardType(card)+'/'+cardSlug(card)+'/';return null}return reserveMsg(cardItem(card,''))},'sh-reserve-dd');
      if(soldOut){reserve.className='sh-soldout-action';reserve.textContent='Sold out';reserve.setAttribute('role','status')}
      var details=$$('.card-actions [data-action="open-detail"]',act).slice(-1)[0];if(details)act.insertBefore(reserve,details);else act.appendChild(reserve);
    }
    function syncCardButtons(){var unavailable=productSoldOut(card)||!selectedVariantAvailable(card),add=$('.sh-card-add',card),reserveButton=$('.sh-reserve-dd .sh-drop-btn',card);if(add&&!productSoldOut(card)){var addUnavailable=!selectedVariantAvailable(card);setDisabledIfChanged(add,addUnavailable);setAttrIfChanged(add,'aria-disabled',String(addUnavailable));setTextIfChanged(add,'Add to Cart')}if(reserveButton){setDisabledIfChanged(reserveButton,unavailable);setAttrIfChanged(reserveButton,'aria-disabled',String(unavailable));setTextIfChanged(reserveButton,unavailable?'Sold out':'Reserve Now')}}
    syncCardButtons();
    if(!card.__shStockObserver){card.__shStockObserver=new MutationObserver(syncCardButtons);card.__shStockObserver.observe(card,{attributes:true,attributeFilter:['data-selected-variant']})}
  });
}
function syncDetailAvailability(){
  var view=$('#detailView');if(!view)return;
  var card=window.__shCurrentCard,slug=view.dataset.slug||'';
  if(!card||card.dataset.slug!==slug)card=$$('.card').filter(function(c){return c.dataset.slug===slug})[0]||null;
  if(!card)return;
  var label=$('#detailColourLabel',view),actions=$$('.sh-detail-add,.sh-reserve-dd .sh-drop-btn',view),full=productSoldOut(card),available=selectedVariantAvailable(card);
  setClassIfChanged(view,'sh-detail-soldout',full);
  $$('.colour-circle',view).forEach(function(circle){setClassIfChanged(circle,'stock-soldout',full||!variantAvailable(parseVariants(card)[Number(circle.dataset.variant||0)]))});
  var note=$('.sh-detail-stock',view);
  if(!note){note=document.createElement('p');note.className='sh-detail-stock';note.setAttribute('role','status');if(label)label.insertAdjacentElement('afterend',note);else view.appendChild(note)}
  var message=full?'Sold out':(!available?'Sold out in this colour':'');setTextIfChanged(note,message);setHiddenIfChanged(note,!message);
  actions.forEach(function(el){var blocked=full||!available;setDisabledIfChanged(el,blocked);setAttrIfChanged(el,'aria-disabled',String(blocked));if(el.classList.contains('sh-detail-add'))setTextIfChanged(el,full?'Sold out':'Add to Cart');else setTextIfChanged(el,blocked?'Sold out':'Reserve Now')});
}
document.addEventListener('sh:variant-change',syncDetailAvailability);
function injectDetail(){
  var reserve=$('#detailReserve');
  syncDetailAvailability();
  if(reserve&&!$('.sh-detail-add')){
    var b=document.createElement('button');b.className='sh-add-btn sh-detail-add';b.textContent='Add to Cart';
    b.addEventListener('click',function(){
      var item=detailItem();
      if(!item){b.textContent='Select an available size';setTimeout(function(){b.textContent='Add to Cart'},1800);var pick=$('#detailPick');if(pick)pick.textContent='Please select an available size before adding this item.';return}
      callLive('addItem',[item]);
    });
    var dd=makeDropdown('Reserve Now',function(){
      var item=detailItem();
      if(!item){var pick=$('#detailPick');if(pick)pick.textContent='Please select an available size before reserving.';return null}
      return reserveMsg(item);
    },'sh-reserve-dd');
    reserve.parentNode.insertBefore(b,reserve);reserve.parentNode.insertBefore(dd,reserve);
    ['detailReserve','detailInsta','detailMsg','detailAsk'].forEach(function(id){var el=document.getElementById(id);if(el)el.remove()});
    syncDetailAvailability();
  }
  /* watch product page: Add to Cart + one Reserve Now dropdown (old solid ask-us removed) */
  if(/^\/watches\/[^/]+\/$/.test(location.pathname)&&!$('.sh-watch-add')){
    $$('.buy-actions .ask-us').forEach(function(el){el.remove()});
    var buy=$('.buy-actions');
    if(buy){
      var watchItem=function(){
        var slug=location.pathname.split('/')[2];
        var priceEl=$('[data-php]');var pricePhp=priceEl?Number(priceEl.dataset.php||0):0;
        var priceEur=priceEl&&priceEl.dataset.eur?Number(priceEl.dataset.eur):Math.round(pricePhp/69.76*100)/100;
        var name=(document.title||slug).replace(/\s*(?:·|–|-|\|)\s*Stilhaus\s*$/i,'').trim();
        return {slug:slug,type:'watches',name:name,colour:'',size:'',pricePhp:pricePhp,priceEur:priceEur,img:($('main img')||{}).src||'',url:location.href.split('#')[0]};
      };
      var wb=document.createElement('button');wb.className='sh-add-btn sh-watch-add';wb.textContent='Add to Cart';
      wb.addEventListener('click',function(){addItem(watchItem())});
      var wdd=makeDropdown('Reserve Now',function(){return reserveMsg(watchItem())},'sh-reserve-dd');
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
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-currency],[data-currency-btn]');if(!b)return;var c=b.dataset.currency||b.dataset.currencyBtn;if(c!=='EUR'&&c!=='PHP')return;try{localStorage.setItem(LS_CURRENCY,c)}catch(err){}$$('[data-currency],[data-currency-btn]').forEach(function(x){x.setAttribute('aria-pressed',String((x.dataset.currency||x.dataset.currencyBtn)===c))});if(drawer&&drawer.classList.contains('open'))renderDrawer()});
  window.addEventListener('pageshow',rehydrateCart);
  window.addEventListener('storage',function(e){if(e.key===LS_CART||e.key===LS_CURRENCY||e.key===null)rehydrateCart()});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')rehydrateCart()});
  new MutationObserver(function(){injectHeader();injectCards();injectDetail()}).observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.__shCartBoot={addItem:addItem,openDrawer:openDrawer,getCart:function(){return loadCart()}};
window.StilHausCart=window.__shCartBoot;
})();
