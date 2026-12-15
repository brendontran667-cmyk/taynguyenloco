import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { outputFiles } = await build({
  stdin: {
    contents:
      "export * from './app/model';export * from './app/paths';export * from './app/places';export * from './app/photographs';export * from './app/device'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const api = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64")
);
const {
  places,
  photographs,
  pathBetween,
  normalize,
  isOpen,
  parseLink,
  snapshotLink,
  google,
} = api;
const map = await readFile("public/map.json", "utf8");
globalThis.fetch = async () => new Response(map);
assert.equal(new Set(places.map((c) => c.id)).size, places.length);
assert.equal(normalize("Đắk Lắk"), "daklak");
assert(isOpen(places[0], Date.parse("2026-12-15T01:00:00Z")));
assert(!isOpen(places[0], Date.parse("2026-12-15T17:30:00Z")));
const flush = places.find((c) => c.id === "bmt-31946");
assert.equal(flush.open, "07:00");
assert(isOpen(flush, Date.parse("2026-12-15T02:00:00Z")));
assert(!isOpen(flush, Date.parse("2026-12-15T16:00:00Z")));
const moak = places.find((c) => c.id === "bmt-27883");
assert(isOpen(moak, Date.parse("2026-12-15T16:00:00Z")));
assert.equal(
  new URL(google([flush], "walking")).searchParams.get("travelmode"),
  "walking",
);
assert.equal(
  new URL(google([flush], "bicycling")).searchParams.get("travelmode"),
  "bicycling",
);
for (const c of places) {
  const group = photographs[c.id];
  if (group.urls[0].endsWith("illustration.svg")) {
    assert.equal(group.sources.length, 0);
    continue;
  }
  assert.equal(group.urls.length, group.sources.length);
  assert(group.urls.length >= 1 && c.rating <= 5 && c.min <= c.max);
  for (const url of group.urls)
    assert((await readFile("public" + url)).length > 2000);
}
for (const ids of [
  ["trung-nguyen", "bao-tang", "nha-tren-doi", "soul"],
  ["daklac", "bo-la", "kaf"],
]) {
  const stops = ids.map((id) => places.find((c) => c.id === id));
  for (let i = 1; i < stops.length; i++) {
    const leg = await pathBetween(stops[i - 1], stops[i]);
    assert(!leg.direct && leg.km > 0 && leg.points.length > 2);
  }
  assert.equal(
    new URL(google(stops)).searchParams.get("waypoints").split("|").length,
    ids.length - 1,
  );
  const title = "Một ngày ở Buôn Ma Thuột";
  const encoded = snapshotLink({
    kind: "tour",
    body: { title, ids, times: [] },
  });
  assert.deepEqual(parseLink(encoded.split("/")[1]).body.ids, ids);
  assert.equal(parseLink(encoded.split("/")[1]).body.title, title);
}
assert.equal(parseLink("incomplete"), undefined);
const js = await readFile("docs/site.js", "utf8");
assert(js.includes("./map.json") && js.includes("./cafes/soul-1.jpg"));
assert(!(await readFile("docs/site.css", "utf8")).includes("url(/"));
console.log(
  "Verified " +
    places.length +
    " cafés, imagery, search, opening hours, routes, share links, and Pages asset paths.",
);
const make = (author, score, extra = {}, created = 1) => ({
  author,
  created,
  body: { scores: [score, 4, 4, 4, 4], approved: true, coffee: true, ...extra },
});
const score = api.localScore(
  [
    make("a", 1),
    make("a", 5, {}, 2),
    make("b", 3),
    make("c", 2, { coffee: false }),
    make("owner", 1),
    make("legacy", 5, { approved: false }),
    make("invalid", 8),
  ],
  "owner",
);
assert.equal(score.count, 3);
assert.equal(score.tasteCount, 2);
assert.equal(score.taste, 4);
assert(Math.abs(score.rating - 58 / 15) < 1e-8);
assert.deepEqual(api.localScore([]), {
  rating: 0,
  count: 0,
  taste: 0,
  tasteCount: 0,
});
assert.equal(api.localScore([make("tea", 5, { coffee: false })]).tasteCount, 0);
console.log(
  "Verified independent scoring, duplicate accounts, owner exclusion, invalid and unverified ratings, coffee-only taste.",
);
