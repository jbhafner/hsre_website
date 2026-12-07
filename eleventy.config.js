import yaml from 'js-yaml';

export default function(config) {
  config.addDataExtension('yaml', contents => yaml.load(contents));
  config.addPassthroughCopy('src/assets');
  config.addPassthroughCopy('src/admin');
  config.addPassthroughCopy({'src/_redirects':'_redirects'});
  const published = item => !item.data.draft && new Date(item.data.date || item.date) <= new Date();
  config.addCollection('posts', api => api.getFilteredByGlob('src/posts/*.md').filter(published).sort((a,b) => new Date(b.data.date)-new Date(a.data.date)));
  config.addFilter('dateLong',value => new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(value)));
  config.addFilter('year',value => new Date(value).getUTCFullYear());
  config.addFilter('isoDate',value => new Date(value).toISOString());
  config.addFilter('take',(value,n) => value.slice(0,n));
  config.addFilter('json',value => JSON.stringify(value).replace(/</g,'\\u003c'));
  config.addFilter('readingTime',value => Math.max(1,Math.ceil(String(value||'').replace(/<[^>]*>/g,' ').split(/\s+/).length/220)));
  config.addFilter('shortTitle',value => String(value).replace(/^Howard Smith[’']s /,'').replace(/^San Diego Housing (?:Market )?Report\s*[–—-]\s*/,'').replace(/^San Diego Housing Market Report\s*[–—-]\s*/,''));
  config.addFilter('absolute',(url,base) => new URL(url,base).href);
  config.addFilter('encode',value => encodeURIComponent(value));
  config.addGlobalData('currentYear',()=>new Date().getFullYear());
  config.addGlobalData('buildDate',()=>new Date().toISOString());
  return {dir:{input:'src',output:'dist',includes:'_includes',data:'_data'},markdownTemplateEngine:'njk',htmlTemplateEngine:'njk'};
}
