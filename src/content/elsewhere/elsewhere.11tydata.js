// Elsewhere: work that lives on other sites, such as talks, podcasts,
// interviews, releases, awards, and press. Each file is one entry:
//
//   ---
//   type: talk          # talk, podcast, interview, release, award, or press
//   title: "…"
//   url: https://…
//   venue: "…"          # who hosted or published it
//   date: 2026-11-11
//   date_precision: year   # optional: show only the year when the day isn't known
//   topics: [design-systems]
//   pin_until: 2027-01-15  # optional: keep it at the top of Now until this date
//   ---
//   One sentence of commentary.
//
// These files don't build pages. They feed the entries collection (Now,
// topic hubs, Speaking, and search).
module.exports = {
    permalink: false,
};
