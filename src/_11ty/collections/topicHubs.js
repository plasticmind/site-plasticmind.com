const { topicMap } = require("../topics.js");

/**
 * One entry per topic, with its posts newest first. A post appears on every
 * topic it lists; its first topic is its home. Featured posts lead as the
 * hub's "start here" picks.
 *
 * @param {Object} collection - Eleventy collection API
 * @return {Array} Array of { slug, name, description, current, posts, featured, years }
 */
module.exports = function (collection) {
    const posts = collection
        .getFilteredByGlob("./src/content/posts/*.md")
        .filter((post) => post.url)
        .sort((a, b) => b.date - a.date);

    return topicMap.topics.map((topic) => {
        const list = posts.filter((post) => (post.data.topics || []).includes(topic.slug));
        const years = list.map((post) => post.date.getFullYear());
        return {
            ...topic,
            posts: list,
            featured: list.filter((post) => post.data.tier === "featured").reverse(),
            years: years.length ? { from: Math.min(...years), to: Math.max(...years) } : null,
        };
    });
};
