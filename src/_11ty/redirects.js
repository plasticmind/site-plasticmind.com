/**
 * Builds public/_redirects from the hand-written rules in
 * redirects-manual.txt plus generated rules:
 *
 * - Each old category page (/category/<slug>/) and tag page (/tags/<slug>/,
 *   /tag/<slug>/) goes to its topic hub, as src/_data/topicMap.json says.
 * - Each retired post goes to its primary topic's hub.
 * - Journal list pages past the last one go to /journal/. Retiring posts
 *   shortened the list, and old page URLs (up to /journal/30/) stay valid.
 *
 * Then it rewrites every static rule whose target is itself redirected, so
 * no URL takes more than one hop. Generated rules go where the manual file
 * says "@generated", ahead of the dynamic rules: Cloudflare Pages counts any
 * static rule after a dynamic one against its 100-rule dynamic limit.
 */
const fs = require("fs");
const path = require("path");
const { topicMap, hubFor } = require("./topics.js");

const MANUAL = path.join(__dirname, "redirects-manual.txt");
const isDynamic = (from) => from.includes("*") || /\/:[a-z]/i.test(from);
const pathOf = (url) => url.split(/[?#]/)[0];

function parseRule(line) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return null;
    const [from, to, status = "301"] = trimmed.split(/\s+/);
    return { from, to, status };
}

/**
 * @param {Array} retiredPosts - [{ url, topic }] for each retired post
 * @param {number} journalPages - how many list pages /journal/ has
 * @return {{ text: string, rules: Array }} the _redirects file and its rules
 */
function buildRedirects(retiredPosts, journalPages) {
    const lines = fs.readFileSync(MANUAL, "utf8").split("\n");
    const manual = lines.map(parseRule);

    const generated = [];
    const add = (from, to, why) => generated.push({ from, to, status: "301", why });
    for (const [slug, entry] of Object.entries(topicMap.categories)) {
        add(`/category/${slug}/`, hubFor(entry, "category"), "category");
    }
    for (const [slug, entry] of Object.entries(topicMap.tags)) {
        add(`/tags/${slug}/`, hubFor(entry, "tag"), "tag");
        add(`/tag/${slug}/`, hubFor(entry, "tag"), "tag");
    }
    for (const post of retiredPosts) add(post.url, `/topics/${post.topic}/`, "retired post");
    for (let n = journalPages + 1; n <= 30; n++) add(`/journal/${n}/`, "/journal/", "journal page");

    // The manual file wins when both name the same source.
    const manualSources = new Set(manual.filter(Boolean).map((rule) => rule.from));
    const extra = generated.filter((rule) => !manualSources.has(rule.from));

    const statics = new Map();
    for (const rule of [...manual.filter(Boolean), ...extra]) {
        if (!isDynamic(rule.from) && !statics.has(rule.from)) statics.set(rule.from, rule.to);
    }
    // Follow each target to the end of its chain.
    const resolve = (to) => {
        let target = to;
        for (let hops = 0; hops < 10; hops++) {
            const next = statics.get(pathOf(target));
            if (!next || next === target) return target;
            target = next;
        }
        throw new Error(`Redirect loop at ${to}`);
    };

    const fmt = (rule) => `${rule.from.padEnd(40)} ${resolve(rule.to).padEnd(40)} ${rule.status}`;
    const out = [];
    lines.forEach((line, i) => {
        if (line.includes("@generated")) {
            const groups = {
                category: "Old category pages",
                tag: "Old tag pages",
                "retired post": "Retired posts",
                "journal page": "Journal list pages past the end",
            };
            for (const [why, heading] of Object.entries(groups)) {
                out.push(`# ${heading} (generated)`);
                for (const rule of extra.filter((r) => r.why === why)) out.push(fmt(rule));
                out.push("");
            }
        } else {
            const rule = manual[i];
            out.push(rule && !isDynamic(rule.from) ? fmt(rule) : line);
        }
    });

    const rules = [...manual.filter(Boolean), ...extra].map((rule) => ({
        ...rule,
        to: isDynamic(rule.from) ? rule.to : resolve(rule.to),
        dynamic: isDynamic(rule.from),
    }));
    return { text: out.join("\n"), rules };
}

module.exports = { buildRedirects, parseRule, isDynamic };
