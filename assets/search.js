
(function(){var nav=document.querySelector('.nav-links');if(!nav||document.querySelector('.site-search'))return;
var wrap=document.createElement('div');wrap.className='site-search';
wrap.innerHTML='<input type="search" placeholder="Search products" aria-label="Search products" autocomplete="off"><div class="search-results" hidden></div>';
nav.appendChild(wrap);
var input=wrap.querySelector('input'),box=wrap.querySelector('.search-results'),data=null;
function load(){if(data)return Promise.resolve(data);return fetch('/assets/search-index.json?v=20270101search1').then(r=>r.json()).then(d=>data=d).catch(()=>data=[]);}
input.addEventListener('input',function(){var q=input.value.trim().toLowerCase();if(q.length<2){box.hidden=true;box.innerHTML='';return;}
load().then(function(d){var hits=d.filter(function(i){return (i.name+' '+i.brand+' '+i.cat+' '+(i.reference||'')).toLowerCase().indexOf(q)>-1;}).slice(0,12);
box.innerHTML=hits.length?hits.map(function(i){return '<a href="'+i.url+'"><span>'+i.name+'</span><small>'+i.cat+' '+i.price+'</small></a>';}).join(''):'<p>No matches</p>';box.hidden=false;});});
document.addEventListener('click',function(e){if(!wrap.contains(e.target))box.hidden=true;});
input.addEventListener('keydown',function(e){if(e.key==='Escape'){box.hidden=true;input.blur();}});
})();
