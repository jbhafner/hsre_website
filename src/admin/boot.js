window.CMS_MANUAL_INIT=true;
async function startEditor(demo=false){
  const message=document.querySelector('#status-message');
  message.textContent='Loading the visual editor…';
  try{
    await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/admin/decap-cms-3.19.0.js';s.onload=resolve;s.onerror=()=>reject(new Error('The editor could not load. Please refresh and try again.'));document.head.append(s);});
    if(demo){
      window.CMS.init({config:{load_config_file:false,backend:{name:'test-repo'},media_folder:'src/assets/images/uploads',public_folder:'/assets/images/uploads',collections:[{name:'posts',label:'Blog posts · unsaved demo',folder:'posts',create:true,fields:[{label:'Title',name:'title',widget:'string'},{label:'Publication date',name:'date',widget:'datetime'},{label:'Short description',name:'description',widget:'text'},{label:'Cover photo',name:'image',widget:'image',required:false},{label:'Article',name:'body',widget:'markdown'}]}]}});
    }else window.CMS.init();
    document.querySelector('#editor-status').hidden=true;
    window.CMS.registerPreviewStyle('/assets/css/site.css');
    const h=window.h;
    window.CMS.registerPreviewTemplate('posts',({entry,widgetFor,getAsset})=>h('article',{className:'prose',style:{padding:'30px',maxWidth:'760px',margin:'auto'}},h('p',{className:'eyebrow'},entry.getIn(['data','category'])||'SAN DIEGO REAL ESTATE'),h('h1',{style:{fontSize:'42px'}},entry.getIn(['data','title'])||'Your article title'),entry.getIn(['data','image'])?h('img',{src:getAsset(entry.getIn(['data','image'])).toString(),alt:entry.getIn(['data','imageAlt'])||''}):null,widgetFor('body')));
  }catch(error){message.textContent=error.message;}
}
fetch('/admin/config.yml').then(r=>{if(!r.ok)throw new Error('The editor configuration is unavailable.');return r.text();}).then(config=>{
  if(config.includes('YOUR_GITHUB_USERNAME/')){document.querySelector('#status-message').textContent='One-time setup needed';document.querySelector('#setup-instructions').hidden=false;document.querySelector('#demo-button').addEventListener('click',()=>startEditor(true),{once:true});}else startEditor();
}).catch(error=>{document.querySelector('#status-message').textContent=error.message;});
