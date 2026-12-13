/**
 * Topic helpers shared by the post data file, the collections, and the
 * redirect generator. src/_data/topicMap.json is the source of truth.
 */
const topicMap = require("../_data/topicMap.json");
const slugify = require("./filters/slugify.js");

const TIERS = ["featured", "kept", "archived", "retired"];
const bySlug = new Map(topicMap.topics.map((topic) => [topic.slug, topic]));

/**
 * Returns a post's topics. Uses its `topics` front matter when present.
 * Otherwise a personal post goes to Life, and a professional one takes the
 * topics its tags and primary category map to.
 */
function topicsFor(data) {
    if (Array.isArray(data.topics) && data.topics.length) return data.topics;
    if (data.context !== "professional") return ["life"];
    const found = [];
    const add = (entry) => entry && entry.topic !== "life" && !found.includes(entry.topic) && found.push(entry.topic);
    for (const tag of data.tags || []) add(topicMap.tags[slugify(tag)]);
    add(topicMap.categories[slugify(data.primary_category || "")]);
    return found.length ? found : ["life"];
}

/** Returns a post's tier, "kept" when it has none. */
function tierFor(data) {
    return TIERS.includes(data.tier) ? data.tier : "kept";
}

/**
 * Returns the hub URL a retired category or tag page redirects to. A narrow
 * category or tag becomes a filter on the hub: ?c= for a category, ?t= for
 * a tag.
 */
function hubFor(entry, kind) {
    if (!entry) return null;
    const base = `/topics/${entry.topic}/`;
    return entry.filter ? `${base}?${kind === "category" ? "c" : "t"}=${entry.filter}` : base;
}

module.exports = { topicMap, bySlug, topicsFor, tierFor, hubFor, TIERS };
