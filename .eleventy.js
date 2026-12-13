/** @param {import("@11ty/eleventy").UserConfig} eleventyConfig */

// plugins
const eleventyPluginNavigation = require("@11ty/eleventy-navigation");
const eleventyPluginRss = require("@11ty/eleventy-plugin-rss");
const syntaxHighlight = require("@11ty/eleventy-plugin-syntaxhighlight");
const timeToRead = require('eleventy-plugin-time-to-read');
const markdownIt = require("markdown-it");

// filters
const limit = require("./src/_11ty/filters/limit.js");
const { dateISO, dateFull, dateFullWeekday, dateFeed, dateYear, dateShort, dateWork, dateMedium } = require("./src/_11ty/filters/date.js");
const shuffle = require("./src/_11ty/filters/shuffle.js");
const groupByYear = require("./src/_11ty/filters/groupByYear.js");
const slugify = require("./src/_11ty/filters/slugify.js");
const relatedPosts = require("./src/_11ty/filters/relatedPosts.js");
const postsByMonthYear = require("./src/_11ty/filters/postsByMonthYear.js");
const describe = require("./src/_11ty/filters/describe.js");

// collections
const posts = require("./src/_11ty/collections/posts.js");
const tagList = require("./src/_11ty/collections/tagList.js");
const categoryList = require("./src/_11ty/collections/categoryList.js");
const sitemapHubs = require("./src/_11ty/collections/sitemapHubs.js");
const topicHubs = require("./src/_11ty/collections/topicHubs.js");
const { bySlug, topicMap, hubFor } = require("./src/_11ty/topics.js");
const entries = require("./src/_11ty/collections/entries.js");

// transforms
const pictures = require("./src/_11ty/transforms/pictures.js");

module.exports = (eleventyConfig) => {

    // filters
    eleventyConfig.addFilter("dateISO", dateISO);
    eleventyConfig.addFilter("dateFull", dateFull);
    eleventyConfig.addFilter("dateFullWeekday", dateFullWeekday);
    eleventyConfig.addFilter("dateFeed", dateFeed);
    eleventyConfig.addFilter("dateYear", dateYear);
    eleventyConfig.addFilter("dateShort", dateShort);
    eleventyConfig.addFilter("dateWork", dateWork);
    eleventyConfig.addFilter("dateMedium", dateMedium);
    eleventyConfig.addFilter("groupByYear", groupByYear);
    eleventyConfig.addFilter("slugify", slugify);
    eleventyConfig.addFilter("limit", limit);
    eleventyConfig.addFilter("shuffle", shuffle);
    eleventyConfig.addFilter("relatedPosts", relatedPosts);
    eleventyConfig.addFilter("postsByMonthYear", postsByMonthYear);
    eleventyConfig.addFilter("describe", describe);
    eleventyConfig.addFilter("firstImage", describe.firstImage);
    // Display form of a lowercase tag or category name, for titles.
    eleventyConfig.addFilter("tagLabel", (name = "") => {
        const acronyms = { ai: "AI", sxsw: "SXSW", cms: "CMS", seo: "SEO", ux: "UX" };
        return name
            .split(" ")
            .map((word, i) => acronyms[word.toLowerCase()] || (i === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word))
            .join(" ")
            .replace(/^New york$/, "New York")
            .replace(/^Movable type$/, "Movable Type");
    });

    // A topic's display name from its slug, as src/_data/topicMap.json defines it.
    eleventyConfig.addFilter("topicName", (slug) => (bySlug.get(slug) || { name: slug }).name);

    // The topic hub an old category or tag now lives on (with its filter),
    // so links skip the redirect. Falls back to /topics/.
    eleventyConfig.addFilter("taxonomyHub", (name, kind) => {
        const map = kind === "category" ? topicMap.categories : topicMap.tags;
        return hubFor(map[slugify(String(name || ""))], kind) || "/topics/";
    });

    // collections
    eleventyConfig.addCollection("posts", posts);
    eleventyConfig.addCollection("tagList", tagList);
    eleventyConfig.addCollection("categoryList", categoryList);
    eleventyConfig.addCollection("sitemapHubs", sitemapHubs);
    eleventyConfig.addCollection("topicHubs", topicHubs);
    eleventyConfig.addCollection("entries", entries.entries);
    eleventyConfig.addCollection("now", entries.now);

    // transforms
    eleventyConfig.addTransform("pictures", pictures);

    // plugins
    eleventyConfig.addPlugin(eleventyPluginNavigation);
    eleventyConfig.addPlugin(eleventyPluginRss);
    eleventyConfig.addPlugin(syntaxHighlight);
    eleventyConfig.addPlugin(timeToRead, {
        style: 'short'
    });

    // markdown-it with smart quotes / typographer
    const md = markdownIt({
        html: true,
        typographer: true
    });
    eleventyConfig.setLibrary("md", md);

    // smartquotes filter for frontmatter strings (titles, subtitles, etc.)
    eleventyConfig.addFilter("smartquotes", (text) => {
        if (!text) return text;
        return text
            .replace(/"(\s)/g, '\u201D$1')       // closing double quote before space
            .replace(/(\s)"/g, '$1\u201C')        // opening double quote after space
            .replace(/^"/g, '\u201C')             // opening double quote at start
            .replace(/"$/g, '\u201D')             // closing double quote at end
            .replace(/"([.,;:!?)\]])/g, '\u201D$1') // closing before punctuation
            .replace(/(\w)"/g, '$1\u201D')        // closing after word char
            .replace(/"(\w)/g, '\u201C$1')        // opening before word char
            .replace(/'(\s)/g, '\u2019$1')        // closing single quote
            .replace(/(\s)'/g, '$1\u2018')        // opening single quote after space
            .replace(/^'/g, '\u2018')             // opening single quote at start
            .replace(/'$/g, '\u2019')             // closing single quote at end
            .replace(/(\w)'/g, '$1\u2019')        // apostrophe / closing after word
            .replace(/'(\w)/g, '\u2018$1')        // opening before word char
            .replace(/--/g, '\u2014')             // em dash
            .replace(/\.\.\./g, '\u2026');        // ellipsis
    });

    // passthrough copy
    eleventyConfig.addPassthroughCopy({ "./src/static/": "/" });
    eleventyConfig.addPassthroughCopy("./src/assets/img/"); // Theme images
    eleventyConfig.addPassthroughCopy("./src/assets/i/"); // Post-related images
    eleventyConfig.addPassthroughCopy("./src/assets/fonts/");
    eleventyConfig.addPassthroughCopy("./src/assets/css/");
    eleventyConfig.addPassthroughCopy("./src/assets/js/");
    eleventyConfig.addPassthroughCopy("./src/robots.txt");
    // public/_redirects comes from src/content/pages/redirects.11ty.js.
    eleventyConfig.addPassthroughCopy("./src/_headers"); // Cloudflare Pages headers

    // base config
    return {
        dir: {
            input: "src",
            output: "public",
            includes: "_includes",
            data: "_data"
        },
        templateFormats: ["njk", "md", "11ty.js"],
        htmlTemplateEngine: "njk",
        markdownTemplateEngine: "njk"
    };
};