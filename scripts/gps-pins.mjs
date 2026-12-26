import { readFile, writeFile } from "node:fs/promises";
import { places } from "../app/places.ts";
const coastal = (
  await Promise.all(
    ["da-nang", "vung-tau"].map(async (slug) =>
      JSON.parse(await readFile("app/" + slug + ".json", "utf8")),
    ),
  )
)
  .flat()
  .map((c) => ({ ...c, approx: !c.pinSource }));
const rows = [...places, ...coastal];
if (new Set(rows.map((c) => c.id)).size !== rows.length)
  throw Error("Duplicate GPS pin");
function table(rows) {
  return (
    "{\n" +
    rows
      .filter((c) => c.approx === false)
      .map((c) => {
        if (!/^[\w:-]+$/.test(c.id)) throw Error("Invalid pin ID");
        if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng))
          throw Error("Invalid coordinates");
        return "      '" + c.id + "':{'lat':" + c.lat + ",'lng':" + c.lng + "}";
      })
      .join(",\n") +
    "\n    }.get(ref,false)"
  );
}
// Evaluate just one small map per request to stay below the Firestore expression budget.
const prefixes = ["da-nang-", "vung-tau-", "osm-"];
const pins =
  prefixes
    .map(
      (prefix) =>
        "ref.matches('" +
        prefix +
        ".*') ? " +
        table(rows.filter((c) => c.id.startsWith(prefix))),
    )
    .concat(
      table(
        rows.filter((c) => !prefixes.some((prefix) => c.id.startsWith(prefix))),
      ),
    )
    .join(" :\n      ") + ";";

const rules = await readFile("firestore.rules", "utf8");
const next = rules.replace(
  /\/\/ BEGIN PIN DATA[\s\S]*?\/\/ END PIN DATA/,
  "// BEGIN PIN DATA\n    return " + pins + "\n      // END PIN DATA",
);
if (process.argv.includes("--write")) await writeFile("firestore.rules", next);
else if (next !== rules || !rules.includes(pins))
  throw Error(
    "Run node scripts/gps-pins.mjs --write and review the new GPS pins.",
  );
