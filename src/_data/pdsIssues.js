// Issues of Practical Design Systems' daily newsletter, from its RSS feed.
// They join the entries collection as "newsletter" entries that link to the
// canonical copy. Eleventy Fetch caches the feed for a day in .cache/.
// If the feed can't be fetched or read, the build goes on without it.
const Fetch = require("@11ty/eleventy-fetch");

const FEED = "https://practicaldesignsystems.com/feed.xml";

const tag = (xml, name) => {
    const m = xml.match(new RegExp(`<${name}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${name}>`));
    return m ? m[1].trim() : "";
};
const decode = (s) =>
    s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const summarize = (html) => {
    const text = decode(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return text.length > 200 ? `${text.slice(0, 199).replace(/\s+\S*$/, "")}…` : text;
};

module.exports = async function () {
    try {
        const xml = await Fetch(FEED, { duration: "1d", type: "text" });
        return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
            .map(([, item]) => ({
                title: decode(tag(item, "title")),
                url: tag(item, "link"),
                date: new Date(tag(item, "pubDate")),
                summary: summarize(tag(item, "description")),
            }))
            .filter((issue) => issue.url && !Number.isNaN(issue.date.valueOf()))
            .sort((a, b) => b.date - a.date);
    } catch (error) {
        console.warn(`[pdsIssues] Skipping the PDS feed: ${error.message}`);
        return [];
    }
};
