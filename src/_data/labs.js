// The experiments on /labs/. The page lists them by when each was last updated,
// newest first, so the order of this array doesn't matter.
//
// Each lab lives in its own repository and deploys itself to
// plasticmind.com/labs/<slug>/ (see "Labs" in .claude/CLAUDE.md). Each lab
// also publishes two files that this page reads:
//
// - preview.webp: the screen cap on the card. Use 16:10, such as 1600x1000.
// - lab.json: {"updated": "<ISO date>"}, the date of the lab's latest commit,
//   written by the lab's deploy script. Commits that only publish the lab don't
//   count, so publishing an old project doesn't make it look new.
//
// The build reads each lab.json for the card's "Last updated" line and the
// order. The page also refreshes the dates and the order in the browser, so a
// lab that deploys after the site's last build still shows its new date.
//
// Fields:
// - slug: the folder under /labs/.
// - title, kind, and description: the card's text.
// - preview: the screen cap's width and height, in pixels.
// - links: extra links after the main "Open" link, such as the source code.
// - tags: lowercase topics, such as "open data". The search on /labs/ matches them, and the five most used
//   appear as suggestions under the search field. Reuse an existing tag when one fits.
//
// The page reads `labs.items` (the labs, with their dates) and `labs.tags` ([{name, slug, count}], most used first).

const ORIGIN = "https://plasticmind.com";

const labs = [
  {
    slug: "polymer",
    title: "Polymer",
    kind: "Music lab",
    description:
      "Live-code electronic music, and watch a wall of 63 small instruments turn every note into moving pictures. It comes with 33 tracks that slowly change as they play, including seven of my old tracker songs. Built on Strudel, and inspired by Switch Angel and Joshua Davis.",
    cta: "Open the lab",
    preview: { width: 1600, height: 1000 },
    tags: ["music", "generative art", "live coding", "data visualization", "open source"],
    links: [
      { label: "Download the source", url: "/labs/polymer/polymer-source.zip" },
      { label: "Strudel", url: "https://strudel.cc" },
    ],
  },
  {
    slug: "gradient-lab",
    title: "Gradient Lab",
    kind: "Web app",
    description:
      "Build grainy, banded gradient compositions from CSS gradients and one SVG noise filter, with no image files. Shape them into pills, columns, circles, or rings, then copy the CSS or download an iPhone or Mac wallpaper. Built with Claude.",
    cta: "Open Gradient Lab",
    preview: { width: 1600, height: 1000 },
    tags: ["css", "generative art", "wallpapers", "open source"],
    links: [
      { label: "Source on GitHub", url: "https://github.com/plasticmind/gradient-lab" },
    ],
  },
  {
    slug: "symbolassist",
    title: "SymbolAssist",
    kind: "Web app",
    description:
      "A categorized Unicode character map. Search by name or code point, then click a symbol to copy it as a character, HTML entity, CSS escape, or JavaScript escape. First built in 2008, rebuilt in 2026.",
    cta: "Open SymbolAssist",
    preview: { width: 1600, height: 1000 },
    tags: ["unicode", "typography", "productivity"],
    links: [
      { label: "The 2008 post", url: "/journal/twitter-symbols/" },
    ],
  },
  {
    slug: "inside-elementinternals",
    title: "Inside ElementInternals",
    kind: "Interactive course",
    description:
      "An eight-module course on ElementInternals for web component authors: form association, constraint validation, and accessibility across the shadow boundary. Every concept has a live demo, and it ends with a case study from the New York State Design System.",
    cta: "Start the course",
    preview: { width: 1600, height: 1000 },
    tags: ["web components", "accessibility", "tutorials", "open source"],
    links: [
      { label: "Source on GitHub", url: "https://github.com/plasticmind/elementinternals-a11y" },
    ],
  },
  {
    slug: "buildagon",
    title: "Buildagon",
    kind: "Browser game",
    description:
      "A cozy sandbox building game on a hexagonal grid. Shape islands, dig ponds that spill into waterfalls, and build little villages while the day drifts into night. Every model, effect, and sound is generated in code.",
    cta: "Play Buildagon",
    preview: { width: 1600, height: 1000 },
    tags: ["games", "three.js", "procedural"],
    links: [
      { label: "Source on GitHub", url: "https://github.com/plasticmind/game-buildagon" },
      { label: "Music credits", url: "/labs/buildagon/music/CREDITS.md" },
    ],
  },
  {
    slug: "stay-pinned",
    title: "Stay Pinned",
    kind: "Chrome extension",
    description:
      "Gives every new Chrome window the same pinned tabs, in the same order, the way Arc does. A keyboard shortcut puts them back the way you saved them.",
    cta: "Get Stay Pinned",
    preview: { width: 1280, height: 800 },
    tags: ["chrome extension", "productivity", "open source"],
    links: [
      { label: "Source on GitHub", url: "https://github.com/plasticmind/extension-stay-pinned" },
    ],
  },
  {
    slug: "nys-civ",
    title: "NYS Civ",
    kind: "Interactive map",
    description:
      "An interactive map of New York State generated from open data, in the style of a strategy game. Every hex, city, and number traces back to a public source. Built on Andrej Karpathy's usaciv.",
    cta: "Open the map",
    preview: { width: 1600, height: 1000 },
    tags: ["maps", "open data", "data visualization", "new york"],
    links: [
      { label: "Karpathy's usaciv", url: "https://karpathy.ai/usaciv/" },
    ],
  },
];

async function readUpdated(slug) {
  try {
    const response = await fetch(`${ORIGIN}/labs/${slug}/lab.json`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const { updated } = await response.json();
    return updated && !Number.isNaN(Date.parse(updated)) ? updated : null;
  } catch {
    // A lab that can't be reached still gets a card, without a date.
    return null;
  }
}

const tagSlug = (tag) => tag.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

module.exports = async function () {
  const items = await Promise.all(
    labs.map(async (lab) => ({
      ...lab,
      url: `/labs/${lab.slug}/`,
      previewUrl: `${ORIGIN}/labs/${lab.slug}/preview.webp`,
      labJsonUrl: `/labs/${lab.slug}/lab.json`,
      updated: await readUpdated(lab.slug),
      tags: (lab.tags || []).map((name) => ({ name, slug: tagSlug(name) })),
    })),
  );

  // Most recently updated first; a lab without a date goes last.
  const time = (lab) => (lab.updated ? Date.parse(lab.updated) : -Infinity);
  items.sort((a, b) => time(b) - time(a));

  const counts = new Map();
  for (const lab of items) {
    for (const tag of lab.tags) {
      counts.set(tag.slug, { ...tag, count: (counts.get(tag.slug)?.count || 0) + 1 });
    }
  }
  const tags = [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return { items, tags };
};
