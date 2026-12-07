import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sanitize from 'sanitize-html';
import yaml from 'js-yaml';

// Read-only migration. Never writes to WordPress. Existing local content is not overwritten.
const origin = 'https://howardsmithrealestate.com';
const root = process.cwd();
const report = { source: origin, importedAt: new Date().toISOString(), posts: [], pages: [], assets: [], warnings: [] };
const decode = s => s.replace(/&#(x[0-9a-f]+|\d+);/gi, (_, n) => String.fromCodePoint(n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n))).replace(/&(amp|quot|apos|lt|gt|nbsp|hellip|rsquo|lsquo|rdquo|ldquo|ndash|mdash);/g, (_, n) => ({ amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',hellip:'…',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',ndash:'–',mdash:'—' }[n]));
const plain = html => decode(sanitize(html, {allowedTags:[],allowedAttributes:{}})).replace(/\s+/g,' ').trim();
async function get(url) {
  for (let attempt=0;attempt<3;attempt++) {
    try {
      const r = await fetch(url, {signal:AbortSignal.timeout(45000)});
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return r;
    } catch (e) { if(attempt===2) throw e; }
  }
}
async function all(type) {
  let result=[];
  for(let page=1;;page++) {
    const r=await get(`${origin}/wp-json/wp/v2/${type}?per_page=100&page=${page}${type==='posts'?'&_embed=1':''}`);
    result.push(...await r.json());
    if(page >= Number(r.headers.get('x-wp-totalpages') || 1)) return result;
  }
}
const [posts,pages] = await Promise.all([all('posts'),all('pages')]);
await fs.mkdir(path.join(root,'migration'),{recursive:true});
await fs.writeFile(path.join(root,'migration/wordpress-backup.json'),JSON.stringify({posts,pages},null,2));
const assets=new Map();
const important = {
  logo:'/wp-content/uploads/2019/05/logo.png',
  brokerage:'/wp-content/uploads/2019/01/2023-logo.png',
  hero:'/wp-content/uploads/2019/05/gustavo-zambelli-446813-unsplash.jpg',
  kensington:'/wp-content/uploads/2019/05/AdobeStock_6511597-1024x682.jpeg',
  talmadge:'/wp-content/uploads/2019/05/christian-koch-79679-unsplash-1024x684.jpg',
  howard:'/wp-content/uploads/2019/05/howard-smith-683x1024.jpg',
  favicon:'/wp-content/uploads/2019/05/favicon.png'
};
function register(value) {
  try {
    const url=new URL(decode(value),origin);
    if(url.hostname!==new URL(origin).hostname || !url.pathname.includes('/wp-content/uploads/')) return value;
    url.search='';url.hash='';
    const key=url.href;
    if(!assets.has(key)) {
      const ext=path.extname(url.pathname).toLowerCase() || '.jpg';
      const name=decodeURIComponent(path.basename(url.pathname,ext)).replace(/[^a-z0-9_-]/gi,'-').slice(0,85);
      assets.set(key,`/assets/images/${name}-${crypto.createHash('sha1').update(key).digest('hex').slice(0,8)}${ext}`);
    }
    return assets.get(key);
  } catch {return value;}
}
const theme=Object.fromEntries(Object.entries(important).map(([key,url])=>[key,register(origin+url)]));
for(const item of [...posts,...pages]) {
  for(const match of item.content.rendered.matchAll(/(?:src|href)=["']([^"']+)["']/g)) register(match[1]);
  const featured=item._embedded?.['wp:featuredmedia']?.[0]?.source_url;
  if(featured) register(featured);
}
let done=0;
const queue=[...assets.entries()];
await Promise.all(Array.from({length:6},async()=>{
  while(queue.length) {
    const [url,target]=queue.shift();
    const full=path.join(root,'src',target);
    try {
      try {await fs.access(full);} catch {
        const r=await get(url);await fs.writeFile(full,Buffer.from(await r.arrayBuffer()));
      }
      report.assets.push({source:url,path:target});
    } catch(e) {report.warnings.push(`Asset not available: ${url}`);assets.set(url,url);}
    if(++done%25===0) console.log(`Copied ${done}/${assets.size} assets`);
  }
}));
function local(url) {
  try {const u=new URL(decode(url),origin);u.search='';u.hash='';return assets.get(u.href)||url;}catch{return url;}
}
function clean(html) {
  return sanitize(html.replace(/\[(?:\/?(?:caption|gallery|wpforms|contact-form-7|activecampaign|embed))[^\]]*\]/gi,''),{
    allowedTags:['p','br','h2','h3','h4','h5','h6','ul','ol','li','strong','em','b','i','a','img','figure','figcaption','blockquote','hr','table','thead','tbody','tr','th','td','small','sup','sub'],
    allowedAttributes:{a:['href','title','target','rel'],img:['src','alt','width','height','loading','decoding'],th:['scope','colspan','rowspan'],td:['colspan','rowspan']},
    transformTags:{
      h1:'h2',
      img:(tag,a)=>({tagName:tag,attribs:{src:local(a.src||''),alt:a.alt||'',loading:'lazy',decoding:'async'}}),
      a:(tag,a)=>{
        let href=local(a.href||'');
        if(href.startsWith(origin)) href=href.slice(origin.length)||'/';
        if(href.includes('avx028.wpengine.com')) href='/contact/';
        return {tagName:tag,attribs:{href,...(a.target==='_blank'?{target:'_blank',rel:'noopener noreferrer'}:{})}};
      }
    }
  }).replace(/<p>\s*(?:&nbsp;|<br\s*\/?>)*\s*<\/p>/g,'').trim();
}
async function save(kind,item,meta,body) {
  const file=path.join(root,`src/${kind}/${item.id}-${item.slug.replace(/[^a-z0-9_-]/gi,'-')}.md`);
  try {await fs.access(file);console.log(`Kept existing ${item.slug}`);}catch{
    await fs.writeFile(file,`---\n${yaml.dump(meta,{lineWidth:110,quotingType:'"'})}---\n\n${body}\n`);
  }
  report[kind].push({id:item.id,title:meta.title,url:meta.permalink || `/${meta.slug}/`,source:item.link});
}
for(const item of posts) {
  const title=plain(item.title.rendered);
  const image=item._embedded?.['wp:featuredmedia']?.[0];
  let category=/housing|market report|snapshot/i.test(title)?'Housing reports':/listing|listed|sold|pending|\d{3,}\s/i.test(title)?'Property archive':'Real estate insights';
  let body=clean(item.content.rendered);
  if(!plain(body)) {body='<p>This archived entry did not contain article text on the original website. Please contact Howard for more information.</p>';report.warnings.push(`Empty original post: ${item.link}`);}
  await save('posts',item,{
    title,slug:decodeURIComponent(item.slug),date:item.date_gmt+'Z',updated:item.modified_gmt+'Z',
    description:plain(item.excerpt.rendered).replace(/\s*\[?…\]?\s*$/,'').slice(0,230),
    category,draft:false,image:image?local(image.source_url):'',imageAlt:image?.alt_text || title,
    wordpressId:item.id,originalUrl:item.link
  },body);
}
const omitted=new Set(['home','san-diego-real-estate-news','contact','our-work']);
for(const item of pages) {
  if(omitted.has(item.slug)) continue;
  let body=clean(item.content.rendered);
  // A page's new title is rendered by its template, so remove the first duplicate heading.
  body=body.replace(/^([\s\S]*?)<h2>[^<]*<\/h2>/,'$1');
  const title=plain(item.title.rendered);
  const pageImages={kensington:theme.kensington,talmadge:theme.talmadge,'meet-the-team':theme.howard};
  const headlines={kensington:'A neighborhood with a character all its own.',talmadge:'Find your place in Talmadge.','meet-the-team':'Local knowledge. Personal commitment.','buy-a-house-in-san-diego':'A home for your next chapter.','sell-my-home-san-diego':'Make your next move with confidence.'};
  await save('pages',item,{title,heading:headlines[item.slug]||title,permalink:`/${item.slug}/`,description:plain(body).slice(0,170),image:pageImages[item.slug]||'',imageAlt:item.slug==='meet-the-team'?'Howard Smith, San Diego Realtor':title,wordpressId:item.id},body);
}
await fs.writeFile(path.join(root,'src/_data/images.json'),JSON.stringify(theme,null,2)+'\n');
await fs.writeFile(path.join(root,'migration/report.json'),JSON.stringify(report,null,2)+'\n');
console.log(`Imported ${report.posts.length} posts, ${report.pages.length} pages, ${report.assets.length} assets. ${report.warnings.length} items need review.`);
