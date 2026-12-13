// Notes: short, frequent posts in src/content/notes/, at /notes/<slug>/.
// Front matter: title, date, and optional topics. A note shows in the Now
// digest for 14 days, then lives at /notes/. Notes are indexed, but sit low
// in the sitemap.
const slugify = require("@sindresorhus/slugify");
const { topicsFor } = require("../../_11ty/topics.js");

module.exports = {
    layout: "layouts/post.njk",
    type: "note",
    priority: "0.3",
    eleventyComputed: {
        permalink: (data) => {
            if (data.draft) return false;
            return `/notes/${data.slug || slugify(String(data.title || data.page.fileSlug))}/`;
        },
        topics: (data) => topicsFor({ context: "professional", ...data }),
    },
};
