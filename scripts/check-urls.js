/**
 * Checks that every URL the v2 site published still answers, in at most one
 * redirect. It reads the built site in public/ and public/_redirects, so run
 * it after a build: node scripts/check-urls.js [site folder]
 *
 * Eleventy doesn't empty public/ between builds, so check a fresh build:
 * files left over from an old build can hide a broken URL.
 *
 * URLs checked:
 *   - every line of scripts/v2-urls.txt (the v2 build's pages and feeds)
 *   - the source of every static rule in public/_redirects
 *
 * A URL passes when public/ has a file for it, or when one redirect takes it
 * to a file in public/ or to another site. The script exits with an error
 * (failing the build) when any URL ends in a 404 or needs a second redirect,
 * or when a redirect hides a page the build wrote. Cloudflare Pages applies
 * a matching redirect even when a file exists at that path.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PUBLIC = path.resolve(process.argv[2] || path.join(ROOT, "public"));
const { parseRule, isDynamic } = require(path.join(ROOT, "src/_11ty/redirects.js"));

const pathOf = (url) => decodeURI(url.split(/[?#]/)[0]);

function exists(url) {
    if (/^https?:\/\//.test(url)) return true;
    const p = pathOf(url);
    const file = path.join(PUBLIC, p);
    if (p.endsWith("/")) return fs.existsSync(path.join(file, "index.html"));
    return fs.existsSync(file) || fs.existsSync(path.join(file, "index.html"));
}

const rules = fs
    .readFileSync(path.join(PUBLIC, "_redirects"), "utf8")
    .split("\n")
    .map(parseRule)
    .filter(Boolean);
const statics = new Map(rules.filter((r) => !isDynamic(r.from)).map((r) => [r.from, r.to]));
const dynamics = rules
    .filter((r) => isDynamic(r.from))
    .map((r) => {
        const names = [];
        const pattern = r.from
            .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
            .replace(/\*/g, () => (names.push("splat"), "(.*)"))
            .replace(/:([a-z]+)/gi, (_, name) => (names.push(name), "([^/]+)"));
        return { re: new RegExp(`^${pattern}$`), names, to: r.to };
    });

// The rule that redirects `url`, if any: static rules first, then dynamic
// ones, top to bottom.
function redirectFor(url) {
    const p = pathOf(url);
    if (statics.has(p)) return statics.get(p);
    for (const rule of dynamics) {
        const m = p.match(rule.re);
        if (m) return rule.names.reduce((to, name, i) => to.replace(`:${name}`, m[i + 1]), rule.to);
    }
    return null;
}

// Where a request for `url` goes next. Cloudflare Pages applies a matching
// redirect even when a file exists at that path, so rules come first.
// Returns null when a file answers, undefined for a 404.
function next(url) {
    if (/^https?:\/\//.test(url)) return null;
    const to = redirectFor(url);
    if (to) return to;
    return exists(url) ? null : undefined;
}

const urls = new Set(
    fs
        .readFileSync(path.join(__dirname, "v2-urls.txt"), "utf8")
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#")),
);
for (const from of statics.keys()) urls.add(from);

const failures = [];

// A page the build wrote that a redirect hides: Cloudflare would never
// serve it. Check every page in the build, not only old URLs.
function builtPages(dir, base = "/") {
    const pages = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            if (!["assets", "pagefind"].includes(entry.name)) pages.push(...builtPages(path.join(dir, entry.name), `${base}${entry.name}/`));
        } else if (entry.name === "index.html") {
            pages.push(base);
        }
    }
    return pages;
}
for (const page of builtPages(PUBLIC)) {
    const to = redirectFor(page);
    if (to) failures.push(`${page}  built, but a redirect to ${to} hides it`);
}

for (const url of urls) {
    const first = next(url);
    if (first === null) continue;
    if (first === undefined) {
        failures.push(`${url}  404`);
        continue;
    }
    const second = next(first);
    if (second === null) continue;
    failures.push(second === undefined ? `${url} -> ${first}  404` : `${url} -> ${first} -> ${second}  two redirects`);
}

if (failures.length) {
    console.error(`check-urls: ${failures.length} of ${urls.size} old URLs fail:\n  ${failures.join("\n  ")}`);
    process.exit(1);
}
console.log(`check-urls: all ${urls.size} old URLs answer in at most one redirect.`);
