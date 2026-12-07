import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import yaml from 'js-yaml';

const root=path.resolve('dist');
const exists=async p=>{try{await fs.access(p);return true;}catch{return false;}};
const files=await fs.readdir(root,{recursive:true});
const htmls=files.filter(name=>name.endsWith('.html'));
const errors=[];
let checkedLinks=0;
const redirects=(await fs.readFile('src/_redirects','utf8')).split('\n').filter(line=>line&&!line.startsWith('#')).map(line=>line.split(/\s+/)[0]);
function redirected(url){return redirects.some(route=>route.endsWith('*')?url.startsWith(route.slice(0,-1)):url.replace(/\/$/,'')===route.replace(/\/$/,''));}
for(const file of htmls){
  const html=await fs.readFile(path.join(root,file),'utf8');
  if(file.startsWith('admin/'))continue;
  if(!/<html lang="en">/.test(html))errors.push(`${file}: missing page language`);
  if((html.match(/<h1[ >]/g)||[]).length!==1)errors.push(`${file}: expected one main heading`);
  if(!/<title>[^<]+<\/title>/.test(html))errors.push(`${file}: missing page title`);
  if(!/name="description" content="[^"]+"/.test(html))errors.push(`${file}: missing description`);
  for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    const url=match[1].replaceAll('&amp;','&');
    if(!url.startsWith('/')||url.startsWith('//')||url.startsWith('/?'))continue;
    const pathname=decodeURIComponent(url.split(/[?#]/)[0]);
    if(redirected(pathname))continue;
    const resolved=path.join(root,pathname);
    if(!await exists(resolved)&&!await exists(path.join(resolved,'index.html')))errors.push(`${file}: missing ${pathname}`);
    checkedLinks++;
  }
  for(const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
    try{JSON.parse(match[1]);}catch{errors.push(`${file}: invalid structured data`);}
  }
  if(/(?:src|href)="https?:\/\/howardsmithrealestate.com\/wp-content/.test(html))errors.push(`${file}: media still depends on WordPress`);
}
const report=JSON.parse(await fs.readFile('migration/report.json','utf8'));
for(const post of report.posts){const destination=path.join(root,decodeURIComponent(post.url),'index.html');if(!await exists(destination))errors.push(`Missing migrated post: ${post.url}`);}
const config=yaml.load(await fs.readFile('src/admin/config.yml','utf8'));
assert.equal(config.backend.name,'github');
assert.equal(config.publish_mode,'editorial_workflow');
assert.equal(config.collections[0].folder,'src/posts');
assert.equal(config.media_folder,'src/assets/images/uploads');
assert(await exists(path.join(root,'admin/decap-cms-3.19.0.js')),'CMS bundle missing');
const contact=await fs.readFile(path.join(root,'contact/index.html'),'utf8');
assert.match(contact,/name="contact" method="POST" action="\/thank-you\/" data-netlify="true"/);
assert.match(contact,/name="form-name" value="contact"/);
assert.match(contact,/netlify-honeypot="company-website"/);
assert(await exists(path.join(root,'404.html')));
assert(await exists(path.join(root,'sitemap.xml')));
assert(await exists(path.join(root,'feed.xml')));
if(errors.length){console.error([...new Set(errors)].join('\n'));process.exit(1);}
console.log(`Verified ${htmls.length} HTML files, ${checkedLinks} internal links/assets, all ${report.posts.length} original article URLs, CMS configuration, structured data, and contact form markup.`);
if(config.backend.repo.includes('YOUR_GITHUB_USERNAME'))console.log('Setup remaining: configure the GitHub repository and Netlify OAuth provider before CMS sign-in.');
