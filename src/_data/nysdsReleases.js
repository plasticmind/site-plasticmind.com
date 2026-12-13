// Releases of the New York State Design System, from GitHub. They join the
// entries collection as "release" entries. Eleventy Fetch caches the API
// response for a day in .cache/, which keeps the build well under GitHub's
// limit of 60 unauthenticated requests an hour. If the API can't be reached,
// the build goes on without releases.
const Fetch = require("@11ty/eleventy-fetch");

const API = "https://api.github.com/repos/ITS-HCD/nysds/releases?per_page=20";

// Release notes are GitHub's generated list of merged pull requests, so the
// summary counts them instead of quoting one.
const summarize = (body = "") => {
    const changes = body.split("\n").filter((line) => /^\s*[*-]\s+\S/.test(line)).length;
    return changes ? `${changes} change${changes === 1 ? "" : "s"}` : "";
};

const titleOf = (release) => {
    const name = (release.name || release.tag_name).trim();
    return /^NYS Design System/i.test(name) ? name : `NYS Design System ${name}`;
};

module.exports = async function () {
    try {
        const releases = await Fetch(API, {
            duration: "1d",
            type: "json",
            fetchOptions: { headers: { "User-Agent": "plasticmind.com build", Accept: "application/vnd.github+json" } },
        });
        return releases
            .filter((release) => !release.draft && !release.prerelease && release.published_at)
            .map((release) => ({
                title: titleOf(release),
                version: release.tag_name,
                url: release.html_url,
                date: new Date(release.published_at),
                summary: summarize(release.body),
            }));
    } catch (error) {
        console.warn(`[nysdsReleases] Skipping NYSDS releases: ${error.message}`);
        return [];
    }
};
