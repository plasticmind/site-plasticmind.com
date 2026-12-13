const { topicMap } = require("../topics.js");

/**
 * Hub pages that opt out of collections.all (topic hubs and the section
 * indexes) but still belong in the sitemap. Each hub's lastmod is the date
 * of the newest post it lists.
 *
 * @param {Object} collection - Eleventy collection API
 * @return {Array} Array of { url, lastmod, priority } objects
 */
module.exports = function(collection) {
    const posts = collection
        .getFilteredByGlob("./src/content/posts/*.md")
        .filter((post) => post.url && !post.data.noindex);

    const newest = (list) =>
        list.reduce((latest, post) => (post.date > latest ? post.date : latest), new Date(0));

    const hubs = [
        { url: "/work/", lastmod: null, priority: "0.9" },
        { url: "/journal/", lastmod: newest(posts), priority: "0.9" },
        { url: "/archives/", lastmod: newest(posts), priority: "0.6" },
        { url: "/topics/", lastmod: newest(posts), priority: "0.7" },
    ];

    for (const topic of topicMap.topics) {
        const list = posts.filter((post) => (post.data.topics || []).includes(topic.slug));
        if (list.length) {
            hubs.push({ url: `/topics/${topic.slug}/`, lastmod: newest(list), priority: topic.current ? "0.8" : "0.6" });
        }
    }

    return hubs;
};
