#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const args=process.argv.slice(2),vi=args.indexOf('--version'),jsVersion=vi>=0?args[vi+1]:'20270102cart5',cssVersion='20270102cart4',check=args.includes('--check');
if(!jsVersion||!/^[-\w.]+$/.test(jsVersion))throw new Error('Use --version with a simple cache tag');
const readJson=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const data={watches:readJson('data/watches.json'),clothing:readJson('data/clothing.json'),accessories:readJson('data/accessories.json'),site:readJson('data/site.json')};
for(const [k,n] of Object.entries({watches:42,clothing:161,accessories:66}))if(data[k].length!==n)throw Error(`${k} expected ${n} products; got ${data[k].length}`);
const serverCatalogue=readJson('functions/_catalogue.json');
const liveSlugs=[...data.watches.map(r=>r.slug),...data.clothing.map(r=>r['data-slug']),...data.accessories.map(r=>r['data-slug'])];
const missingServerProducts=liveSlugs.filter(slug=>!serverCatalogue.items?.[slug]);
if(missingServerProducts.length)throw Error(`functions/_catalogue.json is missing ${missingServerProducts.length} live product(s): ${missingServerProducts.join(', ')}`);
const changes=new Map(),add=(file,transform)=>{const before=fs.readFileSync(file,'utf8'),after=transform(before);if(after!==before)changes.set(file,{before,after})};
const attr=value=>String(value).replace(/&(?!amp;|lt;|gt;|quot;|#39;|#\d+;|#x[\da-f]+;)/gi,'&amp;').replaceAll('\"','&quot;');
// Card product attributes are sourced from the catalogue JSON records. Keep the image, layout and interaction markup in the reviewed page templates.
for(const category of ['clothing','accessories']){const file=`${category}/index.html`,records=new Map(data[category].map(r=>[r['data-slug'],r]));add(file,s=>s.replace(/<article\b[^>]*\bdata-slug="([^"]+)"[^>]*>/g,(tag,slug)=>{const r=records.get(slug);if(!r)return tag;let out=tag;for(const [key,value] of Object.entries(r)){const val=attr(value);const re=new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}="[^"]*"`);out=out.replace(re,`${key}="${val}"`)}return out}))}
// Keep visible catalogue result labels synced to the rendered record totals.
for(const category of ['clothing','accessories'])add(`${category}/index.html`,s=>s.replace(/(<p class="results" id="resultsLabel">Showing )\d+( styles<\/p>)/,`$1${data[category].length}$2`));
// Reviewed SEO copy is stored in data and synced verbatim. Builds never invent metadata text.
const syncSeo=(s,r)=>s.replace(/<title>[^<]*<\/title>/,`<title>${r.seoTitle}</title>`).replace(/(<meta name="description" content=")[^"]*(">)/,`$1${r.seoDescription}$2`).replace(/(<meta property="og:title" content=")[^"]*(">)/,`$1${r.seoOgTitle}$2`).replace(/(<meta property="og:description" content=")[^"]*(">)/,`$1${r.seoOgDescription}$2`);
for(const category of ['clothing','accessories'])for(const r of data[category]){const slug=r['data-slug'],file=`${category}/${slug}/index.html`;if(!fs.existsSync(file))throw Error(`Missing ${category} detail ${file}`);const url=`https://tastilhaus.pages.dev/${category}/${slug}/`;add(file,s=>syncSeo(s,r).replace(/(<meta property="og:url" content=")[^"]*(">)/,`$1${url}$2`).replace(/(<link rel="canonical" href=")[^"]*(">)/,`$1${url}$2`))}
// Keep legal/navigation links available in the raw detail response without
// changing the loading paragraph or showing a second footer after the loader runs.
const fallbackFooter='<footer class="footer"><div class="wrap"><img class="footer-logo" src="/assets/logo-clean.svg?v=20270102logo1" alt="TA Stilhaus, Watches, Clothing and Accessories" decoding="async"><span>TA Stilhaus, brand-new watches, clothing and accessories from Europe, reserve free for priority.</span><span class="footer-links"><a href="/faq/">FAQ</a><a href="/reserve/">Reserve</a><a href="/terms/">Terms and Conditions</a><a href="/impressum/">Impressum</a><a href="/privacy/">Privacy Policy</a></span></div></footer>';
const fallbackMarker='<!-- stilhaus-generated-detail-fallback -->';
const fallbackStyles='<style>.footer{box-sizing:border-box;width:100vw;margin-left:calc(50% - 50vw);padding:22px 18px 32px;background:#4A0E18;color:#FAF5EC;font:13px/1.5 Arial,sans-serif}.footer .wrap{width:100%;max-width:none;box-sizing:border-box;margin:0;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.footer-logo{display:block;width:140px;height:auto}.footer-links{display:flex;flex-wrap:wrap;align-items:center;gap:10px 20px}.footer-links a{color:inherit;text-decoration:underline;text-underline-offset:3px}</style>';
const fallbackBlock=`<noscript data-stilhaus-detail-fallback>${fallbackMarker}${fallbackStyles}${fallbackFooter}</noscript>`;
const legacyFallbackStyle=/<style>(?=[\s\S]*?<\/style>)[\s\S]*?<\/style>/gi;
for(const category of ['clothing','accessories'])for(const r of data[category]){const file=`${category}/${r['data-slug']}/index.html`;add(file,s=>{
  s=s.replace(/<noscript\b[^>]*data-stilhaus-detail-fallback[^>]*>[\s\S]*?<\/noscript>/gi,'');
  s=s.replace(legacyFallbackStyle,style=>/\.footer\s*\{/i.test(style)&&/\.footer-links/i.test(style)&&/background:#FAF5EC/i.test(style)?'':style);
  s=s.replace(/<script>document\.documentElement\.classList\.add\("js"\)<\/script>/gi,'');
  s=s.replaceAll(fallbackFooter,'');
  const paragraph=/<p\b(?=[^>]*\bstyle="[^"]*font-family:Arial,sans-serif[^"]*")[^>]*>Loading product… <a href="\/(?:clothing|accessories)\/">Back to (?:clothing|accessories)<\/a><\/p>/;
  if(!paragraph.test(s))throw Error(`Loading paragraph not found in ${file}`);
  return s.replace(paragraph,match=>`${match}${fallbackBlock}`);
})}
// Watch page data and detail OG metadata share the watch records as their canonical source.
add('assets/watches-data.js',()=>`window.STILHAUS_WATCHES=${JSON.stringify(data.watches.map(({seoTitle,seoDescription,seoOgTitle,seoOgDescription,...watch})=>watch))};\n`);
for(const w of data.watches){const file=`watches/${w.slug}/index.html`;if(!fs.existsSync(file))throw Error(`Missing watch detail ${file}`);add(file,s=>syncSeo(s,w).replace('We&#x27;ll tell you the exact amount before you pay the balance.','We&#x27;ll tell you the exact amount before payment.'))}
add('watches/index.html',s=>s.replace('We&#x27;ll tell you the exact amount before you pay the balance.','We&#x27;ll tell you the exact amount before payment.').replace('import charges explained before you pay the balance.','shipping and import charges quoted and confirmed before payment.').replace('and explain import charges upfront.','and quote and confirm shipping and import charges with you before payment.'));
// Preserve the explicitly reviewed sitemap order in site data.
const sitemapUrls=data.site.sitemapUrls;
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemapUrls.map(u=>`<url><loc>https://tastilhaus.pages.dev${u}</loc></url>`).join('\n')+'\n</urlset>\n';
add('sitemap.xml',()=>sitemap);
// Cart assets get a dedicated cache tag; other reviewed image and script URLs retain their own tags.
const candidates=[];function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(['.git','node_modules','.tmp-work'].includes(e.name))continue;const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(/\.(?:html|js|json)$/.test(f)&&!f.startsWith('scripts/'))candidates.push(f)}}walk('.');
const heldLegalPaths=new Set(['terms/index.html','privacy/index.html','impressum/index.html','faq/index.html']);
for(const file of candidates)add(file,s=>heldLegalPaths.has(file)
  ?s.replace(/((?:src|href)="[^"]*\/cart\.js)(?:\?v=[^"\s]*)?"/g,`$1?v=${jsVersion}"`)
  :s.replace(/((?:src|href)="[^"]*\/cart\.(css|js))(?:\?v=[^"\s]*)?"/g,(_,asset,ext)=>`${asset}?v=${ext==='js'?jsVersion:cssVersion}"`));
for(const file of candidates.filter(file=>file.endsWith('.html')))add(file,s=>{let html=s.replace(/\s*<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["'][^"']*\/assets\/arch-background\.css(?:\?[^"']*)?["'])[^>]*>/gi,'').replace(/\s*<script\b(?=[^>]*\bsrc=["'][^"']*\/assets\/arch-background\.js(?:\?[^"']*)?["'])[^>]*>\s*<\/script>/gi,'');const tag='<link rel="stylesheet" href="/assets/arch-background.css?v=20261227arch6">\n<script defer src="/assets/arch-background.js?v=20261227arch6"></script>';const links=[...html.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])[^>]*>/gi)];if(links.length){const last=links.at(-1),end=last.index+last[0].length;html=html.slice(0,end)+'\n'+tag+html.slice(end)}else html=html.replace(/<\/head>/i,`${tag}</head>`);return html});
if(check){if(changes.size){console.error(`DRIFT: ${changes.size} generated file(s)`);for(const [f,v] of changes)console.error(` - ${f} (${crypto.createHash('sha256').update(v.before).digest('hex').slice(0,8)} → ${crypto.createHash('sha256').update(v.after).digest('hex').slice(0,8)})`);process.exitCode=1}else console.log(`PASS: no drift; watches ${data.watches.length}, clothing ${data.clothing.length}, accessories ${data.accessories.length}; cart.js ${jsVersion}, cart.css ${cssVersion}.`)}else{for(const [file,x] of changes)fs.writeFileSync(file,x.after);console.log(`Synced ${changes.size} generated files; watches ${data.watches.length}, clothing ${data.clothing.length}, accessories ${data.accessories.length}; cart.js ${jsVersion}, cart.css ${cssVersion}.`)}
