(function(){
'use strict';
var header=document.querySelector('header.nav');if(!header)return;
var nav=header.querySelector('.nav-inner'),links=header.querySelector('.nav-links');if(!nav||!links)return;
var mq=window.matchMedia('(max-width: 768px)'), menu,shade,actions,searchPanel,menuButton,searchButton,closeButton;
var headerCurrency=links.querySelector('.currency-toggle'),headerContact=links.querySelector('.sh-contact-dd'),headerCart=links.querySelector('.sh-cart-btn'),headerSearch=links.querySelector('.site-search'),refreshing=false;
function svg(path){return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+path+'</svg>'}
menuButton=document.createElement('button');menuButton.type='button';menuButton.className='lx-menu-btn';menuButton.setAttribute('aria-label','Open menu');menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-controls','lx-menu');menuButton.innerHTML=svg('<path d="M4 7h16M4 12h16M4 17h16"/>');
searchButton=document.createElement('button');searchButton.type='button';searchButton.className='lx-search-btn';searchButton.setAttribute('aria-label','Search');searchButton.innerHTML=svg('<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4.2 4.2"/>');
actions=document.createElement('div');actions.className='lx-header-actions';actions.appendChild(searchButton);
shade=document.createElement('div');shade.className='lx-menu-shade';shade.hidden=true;
menu=document.createElement('aside');menu.className='lx-menu';menu.id='lx-menu';menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','true');menu.setAttribute('aria-label','Main menu');
menu.innerHTML='<div class="lx-menu-head"><span>MENU</span><button type="button" class="lx-close-btn" aria-label="Close menu">'+svg('<path d="m6 6 12 12M18 6 6 18"/>')+'</button></div><nav class="lx-menu-links" aria-label="Main"></nav><div class="lx-currency-wrap"><p>Currency</p></div><div class="lx-contact-wrap"><p>Contact us</p><div class="lx-contact-links"><div class="lx-contact-list"></div></div></div>';
closeButton=menu.querySelector('.lx-close-btn');
searchPanel=document.createElement('div');searchPanel.className='lx-search-panel';searchPanel.hidden=true;
nav.insertBefore(menuButton,nav.firstChild);nav.appendChild(actions);document.body.appendChild(shade);document.body.appendChild(menu);header.insertAdjacentElement('afterend',searchPanel);
function contactLinks(){var dd=header.querySelector('.sh-contact-dd'),out=menu.querySelector('.lx-contact-links .lx-contact-list');if(!dd||!out||out.children.length)return;var as=dd.querySelectorAll('.sh-drop-menu a');as.forEach(function(a){var c=a.cloneNode(true);c.removeAttribute('role');c.hidden=false;out.appendChild(c)});}
function saveAndMove(el,container){if(!el||el.parentNode===container)return;if(!el.__lxHome){el.__lxHome={parent:el.parentNode,next:el.nextSibling};}container.appendChild(el)}
function restore(el){if(!el||!el.__lxHome)return;var h=el.__lxHome;if(h.parent&&h.parent.isConnected){h.parent.insertBefore(el,h.next&&h.next.parentNode===h.parent?h.next:null)}delete el.__lxHome;}
function adapt(){if(refreshing)return;refreshing=true;var mobile=mq.matches;var cur=headerCurrency,dd=headerContact,cart=headerCart,search=headerSearch;
 if(mobile){
  if(cur&&cur.parentNode!==menu.querySelector('.lx-currency-wrap'))saveAndMove(cur,menu.querySelector('.lx-currency-wrap'));
  if(dd&&dd.parentNode!==menu.querySelector('.lx-contact-links'))saveAndMove(dd,menu.querySelector('.lx-contact-links'));
  if(cart&&cart.parentNode!==actions)actions.appendChild(cart);
  if(search&&search.parentNode!==searchPanel)saveAndMove(search,searchPanel);
  contactLinks();
 }else{
  if(cur&&cur.__lxHome)restore(cur);if(dd&&dd.__lxHome)restore(dd);if(search&&search.__lxHome)restore(search);
  if(cart&&cart.parentNode!==links)links.appendChild(cart);
  menu.classList.remove('is-open');shade.hidden=true;searchPanel.hidden=true;menuButton.setAttribute('aria-expanded','false');document.body.classList.remove('lx-menu-open');
 }refreshing=false;
}
function openMenu(){adapt();menu.classList.add('is-open');shade.hidden=false;menuButton.setAttribute('aria-expanded','true');menuButton.setAttribute('aria-label','Close menu');document.body.classList.add('lx-menu-open');closeButton.focus();}
function closeMenu(){menu.classList.remove('is-open');shade.hidden=true;menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Open menu');document.body.classList.remove('lx-menu-open');menuButton.focus();}
menuButton.addEventListener('click',function(){menu.classList.contains('is-open')?closeMenu():openMenu()});closeButton.addEventListener('click',closeMenu);shade.addEventListener('click',closeMenu);
menu.querySelector('.lx-menu-links').addEventListener('click',function(e){if(e.target.closest('a'))closeMenu()});
searchButton.addEventListener('click',function(){if(!mq.matches)return;var s=document.querySelector('.site-search');if(!s){location.href='/watches/';return;}if(!searchPanel.hidden){searchPanel.hidden=true;return;}adapt();searchPanel.hidden=false;var input=s.querySelector('input');if(input)input.focus();});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){if(menu.classList.contains('is-open'))closeMenu();if(!searchPanel.hidden){searchPanel.hidden=true;var input=searchPanel.querySelector('input');if(input)input.blur();}}});
function refresh(){if(refreshing)return;refreshing=true;var dest=menu.querySelector('.lx-menu-links');if(mq.matches){if(dest.children.length===0){Array.prototype.slice.call(links.querySelectorAll(':scope > a[href="/"],:scope > a[href="/watches/"],:scope > a[href="/accessories/"],:scope > a[href="/clothing/"],:scope > a[href="/faq/"]')).forEach(function(a){var placeholder=document.createComment('lx-nav-home');a.parentNode.insertBefore(placeholder,a);a.__lxNavHome={parent:a.parentNode,placeholder:placeholder};dest.appendChild(a);});}}else if(dest.children.length){Array.prototype.slice.call(dest.children).forEach(function(a){if(a.__lxNavHome){a.__lxNavHome.parent.insertBefore(a,a.__lxNavHome.placeholder);a.__lxNavHome.placeholder.remove();delete a.__lxNavHome;}});}refreshing=false;adapt();}
refresh();if(mq.addEventListener)mq.addEventListener('change',refresh);else mq.addListener(refresh);
new MutationObserver(function(records){if(records.some(function(r){return r.target!==links&&r.target!==nav&&r.target!==menu.querySelector('.lx-menu-links')&&r.target!==menu.querySelector('.lx-currency-wrap')&&r.target!==menu.querySelector('.lx-contact-links')&&r.target!==actions&&r.target!==searchPanel;}))refresh();}).observe(header,{childList:true,subtree:true});
})();
