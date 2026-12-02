// The experiments on /labs/, newest first.
//
// Each lab lives in its own repository and deploys itself to
// plasticmind.com/labs/<slug>/ (see "Labs" in .claude/CLAUDE.md). Each lab
// also publishes two files that this page reads:
//
// - preview.webp: the screen cap on the card. Use 16:10, such as 1600x1000.
// - lab.json: {"updated": "<ISO date>"}, written by the lab's deploy script.
//
// The build reads each lab.json for the card's "Last updated" line. The page
// also refreshes that line in the browser, so a lab that deploys after the
// site's last build still shows its new date.
//
// Fields:
// - slug: the folder under /labs/.
// - title, kind, and description: the card's text.
// - preview: the screen cap's width and height, in pixels.
// - links: extra links after the main "Open" link, such as the source code.

const ORIGIN = "https://plasticmind.com";

const labs = [
  {
    slug: "stay-pinned",
    title: "Stay Pinned",
    kind: "Chrome extension",
    description:
      "Gives every new Chrome window the same pinned tabs, in the same order, the way Arc does. A keyboard shortcut puts them back the way you saved them.",
    cta: "Get Stay Pinned",
    preview: { width: 1280, height: 800 },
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

module.exports = async function () {
  return Promise.all(
    labs.map(async (lab) => ({
      ...lab,
      url: `/labs/${lab.slug}/`,
      previewUrl: `${ORIGIN}/labs/${lab.slug}/preview.webp`,
      labJsonUrl: `/labs/${lab.slug}/lab.json`,
      updated: await readUpdated(lab.slug),
    })),
  );
};
