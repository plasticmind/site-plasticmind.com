/**
 * Every entry on the site, on-site and off, in one shape, newest first:
 *
 *   { type, title, url, date, datePrecision, topics, summary, external,
 *     pinUntil, tier }
 *
 * Types: essay (posts), note, lab, talk, podcast, interview, release, award,
 * press (src/content/elsewhere/), plus releases fetched from GitHub
 * (nysdsReleases) and newsletter issues fetched from the PDS feed
 * (pdsIssues). The Now digest, topic hubs, and feeds all read from this.
 */
const { topicsFor, tierFor } = require("../topics.js");

const firstSentence = (data) => data.excerpt || data.subtitle || data.meta_description || "";

function buildEntries(collection) {
    const all = collection.getAll();
    const global = all.length ? all[0].data : {};

    const essays = collection
        .getFilteredByGlob("./src/content/posts/*.md")
        .filter((post) => post.url)
        .map((post) => ({
            type: "essay",
            title: post.data.title,
            url: post.url,
            date: post.date,
            topics: topicsFor(post.data),
            summary: firstSentence(post.data),
            external: false,
            tier: tierFor(post.data),
        }));

    const notes = collection
        .getFilteredByGlob("./src/content/notes/*.md")
        .filter((note) => note.url)
        .map((note) => ({
            type: "note",
            title: note.data.title,
            url: note.url,
            date: note.date,
            topics: note.data.topics,
            summary: firstSentence(note.data),
            external: false,
            tier: "kept",
        }));

    const elsewhere = collection.getFilteredByGlob("./src/content/elsewhere/*.md").map((item) => ({
        type: item.data.type,
        title: item.data.title,
        url: item.data.url,
        venue: item.data.venue,
        date: item.date,
        datePrecision: item.data.date_precision || "day",
        topics: item.data.topics || [],
        summary: (item.rawInput || "").trim(),
        external: true,
        pinUntil: item.data.pin_until ? new Date(item.data.pin_until) : null,
        tier: "kept",
    }));

    // A release added by hand in elsewhere/ wins over the fetched copy.
    const handUrls = new Set(elsewhere.map((item) => item.url));
    const releases = (global.nysdsReleases || [])
        .filter((release) => !handUrls.has(release.url))
        .map((release) => ({
            type: "release",
            title: release.title,
            url: release.url,
            venue: "GitHub",
            date: release.date,
            topics: ["design-systems"],
            summary: release.summary,
            external: true,
            tier: "kept",
        }));

    const newsletter = (global.pdsIssues || []).map((issue) => ({
        type: "newsletter",
        title: issue.title,
        url: issue.url,
        venue: "Practical Design Systems",
        date: issue.date,
        topics: ["design-systems"],
        summary: issue.summary,
        external: true,
        tier: "kept",
    }));

    const labs = ((global.labs && global.labs.items) || [])
        .filter((lab) => lab.updated)
        .map((lab) => ({
            type: "lab",
            title: lab.title,
            url: lab.url,
            date: new Date(lab.updated),
            topics: [],
            summary: lab.description,
            kind: lab.kind,
            external: false,
            tier: "kept",
        }));

    return [...essays, ...notes, ...elsewhere, ...releases, ...newsletter, ...labs].sort((a, b) => b.date - a.date);
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * The Now digest, from the plan's rules:
 * - Pinned entries come first until their pin_until date.
 * - Then the newest entries, at most two of each type and six in all.
 * - An entry older than 60 days drops off unless pinned; a note, after 14.
 * - Archived and retired essays never show.
 * A daily scheduled rebuild expires entries without a commit.
 *
 * @param {Array} entries - output of buildEntries
 * @param {Date} today - the build date
 */
function selectNow(entries, today = new Date()) {
    const pinned = entries.filter((entry) => entry.pinUntil && entry.pinUntil >= today);
    const fresh = entries.filter((entry) => {
        if (pinned.includes(entry)) return false;
        if (entry.tier === "archived" || entry.tier === "retired") return false;
        if (entry.datePrecision === "year") return false;
        const maxAge = entry.type === "note" ? 14 : 60;
        return today - entry.date <= maxAge * DAY && entry.date <= today;
    });

    const perType = new Map();
    const now = [...pinned];
    for (const entry of fresh) {
        if (now.length >= 6) break;
        const count = perType.get(entry.type) || 0;
        if (count >= 2) continue;
        perType.set(entry.type, count + 1);
        now.push(entry);
    }
    return now;
}

module.exports = {
    entries: buildEntries,
    now: (collection) => selectNow(buildEntries(collection)),
    buildEntries,
    selectNow,
};
