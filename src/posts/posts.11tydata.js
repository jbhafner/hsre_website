export default {
  layout: 'layouts/post.njk',
  eleventyComputed: {
    permalink: data => data.draft || new Date(data.date) > new Date() ? false : `/${data.slug || data.page.fileSlug}/`,
    eleventyExcludeFromCollections: data => data.draft || new Date(data.date) > new Date()
  }
};
