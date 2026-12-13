const { buildRedirects } = require("../../_11ty/redirects.js");
const { tierFor, topicsFor } = require("../../_11ty/topics.js");
const slugify = require("@sindresorhus/slugify");

// Writes public/_redirects. See src/_11ty/redirects.js.
module.exports = class {
    data() {
        return { permalink: "/_redirects", eleventyExcludeFromCollections: true };
    }

    render(data) {
        // Matches the pagination size in src/content/pages/blog.njk.
        const journalPages = Math.ceil(data.collections.posts.length / 30);
        return buildRedirects(retiredPosts(), journalPages).text;
    }
};

// Retired posts don't build, so they aren't in any collection. Read their
// front matter directly.
function retiredPosts() {
    const fs = require("fs");
    const path = require("path");
    const matter = require("gray-matter");
    const dir = path.join(__dirname, "../posts");
    return fs
        .readdirSync(dir)
        .filter((name) => name.endsWith(".md"))
        .map((name) => matter.read(path.join(dir, name)).data)
        .filter((data) => tierFor(data) === "retired")
        .map((data) => ({
            url: `/journal/${data.slug || slugify(String(data.title))}/`,
            topic: topicsFor(data)[0],
        }));
}
