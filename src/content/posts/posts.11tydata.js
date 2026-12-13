const slugify = require('@sindresorhus/slugify');
const { topicsFor, tierFor } = require('../../_11ty/topics.js');
const todaysDate = new Date();

// A post builds unless it's a draft, dated in the future, or retired.
// Retired posts keep their files; the build redirects their URLs to
// their topic hub instead (see src/_11ty/redirects.js).
function shouldBuild(data) {
    const isDraft = 'draft' in data && data.draft !== false;
    const isFutureDate = data.page.date > todaysDate;
    return !isDraft && !isFutureDate && tierFor(data) !== 'retired';
}

module.exports = () => {
    return {
        layout: 'layouts/post.njk',
        ogtype: 'article',
        "changefreq": "monthly",
        "priority": "0.8",
        eleventyComputed: {
            eleventyExcludeFromCollections: data => shouldBuild(data) ? data.eleventyExcludeFromCollections : true,
            permalink: data => {
                if (!shouldBuild(data)) return false;
                const slug = data.slug || (typeof data.title === 'string' ? slugify(data.title) : data.page.fileSlug);
                return `/journal/${slug}/`;
            },
            tier: data => tierFor(data),
            topics: data => topicsFor(data),
            // Archived posts stay on the site and in site search, but out of
            // search engines and the sitemap.
            noindex: data => Boolean(data.noindex) || tierFor(data) === 'archived',
        }
    }
}
