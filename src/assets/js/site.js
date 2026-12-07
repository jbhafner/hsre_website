const toggle=document.querySelector('.menu-toggle');
const nav=document.querySelector('#primary-nav');
if(toggle&&nav){
  function closeMenu(){toggle.setAttribute('aria-expanded','false');nav.classList.remove('is-open');}
  toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open);});
  nav.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.classList.contains('is-open')){closeMenu();toggle.focus();}});
  document.addEventListener('click',event=>{if(!event.target.closest('.site-header'))closeMenu();});
}

const journal=document.querySelector('[data-journal]');
if(journal){
  const cards=[...journal.querySelectorAll('[data-post]')];
  const search=document.querySelector('#post-search');
  const category=document.querySelector('#post-category');
  const year=document.querySelector('#post-year');
  const status=document.querySelector('[data-results-status]');
  const more=document.querySelector('[data-load-more]');
  const empty=document.querySelector('[data-empty]');
  let limit=9;
  [...new Set(cards.map(card=>card.dataset.year))].sort().reverse().forEach(value=>{const o=document.createElement('option');o.value=value;o.textContent=value;year.append(o);});
  const params=new URLSearchParams(location.search);
  search.value=params.get('q')||'';
  if([...category.options].some(o=>o.value===params.get('category')))category.value=params.get('category');
  if([...year.options].some(o=>o.value===params.get('year')))year.value=params.get('year');
  function update(sync=false){
    const q=search.value.trim().toLocaleLowerCase();
    const matching=cards.filter(card=>(!q||card.dataset.title.includes(q))&&(!category.value||card.dataset.category===category.value)&&(!year.value||card.dataset.year===year.value));
    const visible=new Set(matching.slice(0,limit));
    cards.forEach(card=>card.hidden=!visible.has(card));
    status.textContent=`Showing ${visible.size} of ${matching.length} ${matching.length===1?'article':'articles'}`;
    more.hidden=matching.length<=limit;
    empty.hidden=matching.length>0;
    if(sync){const u=new URL(location.href);for(const [key,value]of[['q',search.value.trim()],['category',category.value],['year',year.value]]){if(value)u.searchParams.set(key,value);else u.searchParams.delete(key);}history.replaceState(null,'',u);}
  }
  search.addEventListener('input',()=>{limit=9;update(true);});
  [category,year].forEach(input=>input.addEventListener('change',()=>{limit=9;update(true);}));
  more.addEventListener('click',()=>{const firstHidden=cards.find(card=>card.hidden&&(!category.value||card.dataset.category===category.value)&&(!year.value||card.dataset.year===year.value)&&card.dataset.title.includes(search.value.trim().toLowerCase()));limit+=9;update();if(firstHidden){const link=firstHidden.querySelector('h3 a');link?.focus({preventScroll:true});}});
  document.querySelector('[data-reset-filters]')?.addEventListener('click',()=>{search.value='';category.value='';year.value='';limit=9;update(true);search.focus();});
  update();
}

const toc=document.querySelector('#article-toc');
if(toc){const used=new Set([...document.querySelectorAll('[id]')].map(el=>el.id));document.querySelectorAll('.article-prose h2').forEach((heading,index)=>{if(!heading.id){let id=heading.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||`section-${index+1}`;while(used.has(id))id+='-section';heading.id=id;used.add(id);}const a=document.createElement('a');a.href=`#${heading.id}`;a.textContent=heading.textContent;toc.append(a);});}

document.querySelector('[data-copy-link]')?.addEventListener('click',async()=>{const status=document.querySelector('[data-copy-status]');try{await navigator.clipboard.writeText(location.href);status.textContent='Link copied';}catch{status.textContent='Copy the address from your browser to share this article.';}});

const form=document.querySelector('[data-contact-form]');
if(form&&(location.hostname==='localhost'||location.hostname==='127.0.0.1')){
  const note=document.querySelector('[data-form-status]');
  note.textContent='Local preview: form delivery becomes available after Netlify Forms is enabled on the deployed site.';
  form.addEventListener('submit',event=>{event.preventDefault();note.textContent='Preview only — this message has not been sent. Use the phone or email links to contact Howard.';note.focus();});
}
