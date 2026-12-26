import "./gps-pins.mjs";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { outputFiles } = await build({
  stdin: {
    contents:
      "export * from './app/gps';export * from './app/discovery';export * from './app/model';export * from './app/paths';export * from './app/places';export * from './app/photographs';export * from './app/device'",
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

assert.match(await readFile("docs/index.html", "utf8"), /atlas\.js/);
for (const slug of ["tay-nguyen", "da-nang", "vung-tau"]) {
  const html = await readFile("docs/" + slug + "/index.html", "utf8");
  assert(
    html.includes('data-region="' + slug + '"') &&
      html.includes('<base href="../">'),
  );
  if (slug === "tay-nguyen") continue;
  const built = await build({
    stdin: {
      contents:
        "export * from './app/coastal-cafes';export * from './app/region';export * from './app/paths'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: "node",
    format: "esm",
    write: false,
    banner: { js: 'const location={pathname:"/taynguyenloco/' + slug + '/"};' },
  });
  const city = await import(
    "data:text/javascript;base64," +
      Buffer.from(built.outputFiles[0].contents).toString("base64")
  );
  const byId = new Map(city.coastalCafes.map((c) => [c.id, c]));
  assert.equal(byId.size, slug === "da-nang" ? 30 : 32);
  assert.equal(byId.size, city.coastalCafes.length);
  assert.deepEqual(
    city.coastalCafes.filter(c=>c.approx).map(c=>c.id),
    slug === "da-nang" ? [] : ["vung-tau-12"]
  );
  for (const cafe of city.coastalCafes.filter(c=>!c.approx)) {
    assert.match(cafe.pinSource, /^https:\/\/(www\.openstreetmap\.org\/(node|way)|wanderlog\.com\/place\/details)\/\d+$/);
  }
  for (const c of city.coastalCafes) {
    assert(c.description && c.source.startsWith("https://"));
    const media = photographs[c.id];
    if (Number(c.id.split("-")[2]) >= 100)
      assert(media?.urls.length && c.address);
    if (!media) continue;
    assert.equal(media.urls.length, media.sources.length);
    for (const url of media.urls)
      assert(
        (await readFile("docs/" + url)).toString("ascii", 8, 12) === "WEBP",
      );
  }
  assert(
    city.coastalCafes.every((c) => city.within(c) && !c.rating && !c.count),
  );
  globalThis.fetch = async (url) => ({
    json: async () => JSON.parse(await readFile("docs/" + url, "utf8")),
  });
  for (const [, ...ids] of city.coastalTours) {
    const stops = ids.map((n) => byId.get(slug + "-" + n));
    assert(stops.every(Boolean));
    for (let i = 1; i < stops.length; i++) {
      const route = await city.pathBetween(stops[i - 1], stops[i]);
      assert(route.km > 0 && route.km < 25);
    }
  }
  console.log(
    "Verified regional catalog, local map and suggested routes for",
    slug,
  );
}

{
 const c={...places[0],tags:['Yên tĩnh'],min:25}
 const f={budget:30,radius:1,mood:0,people:1,unvisited:true,opened:false}
 assert.equal(api.eligible(c,f,c,[],0),true)
 assert.equal(api.eligible(c,f,null,[],0),false)
 assert.equal(api.eligible(c,f,c,[c.id],0),false)
 assert.equal(api.eligible({...c,min:0},f,c,[],0),false)
 assert.equal(api.eligible(c,f,c,[],0,{body:{seats:'full'}}),false)
 assert.equal(api.eligible(c,{...f,people:3},c,[],0),false)
 assert.equal(api.fitsMood(c,8),true)
 assert.equal(new Set(api.sample(places,4)).size,4)
 const live={kind:'live',ref:'a',author:'u',created:100,body:{seats:'many'}}
 const check={id:'check:u:a',created:50}
 assert.equal(api.liveIndex([live],100).size,0)
 assert.equal(api.liveIndex([live,check],100).get('a').owner,false)
 assert.equal(api.liveIndex([live,check,{id:'block:u'}],100).size,0)
 assert.equal(api.liveIndex([live,check],100+api.ttl).size,0)
 assert.equal(api.liveIndex([live,{id:'owner:a',body:'u'}],100).get('a').owner,true)
 assert.equal(api.liveIndex([live,check,{...live,created:110}],111).get('a').created,110)
 console.log('Discovery OK')
}

{
 const c=places.find(c=>c.id==="soul")
 const coords={latitude:c.lat,longitude:c.lng,accuracy:10}
 const fix={timestamp:100000,coords}
 assert.equal(api.validateFix(c,fix,100000).lat,12.695)
 for(const patch of [{latitude:12.70},{accuracy:31},{accuracy:0},{longitude:NaN}]){
   assert.throws(()=>api.validateFix(c,{...fix,coords:{...coords,...patch}},100000),api.LocationError)
 }
 assert.throws(()=>api.validateFix({...c,approx:true},fix,100000),api.LocationError)
 assert.throws(()=>api.validateFix(c,fix,130001),api.LocationError)
 assert.throws(()=>api.validateFix(c,fix,94999),api.LocationError)
 console.log("GPS checks OK")
}
