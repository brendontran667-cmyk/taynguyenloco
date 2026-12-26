import { readFile, writeFile } from "node:fs/promises";
import { places } from "../app/places.ts";
const pins = places
  .filter((c) => c.approx === false)
  .map((c) => {
    if (!/^[\w:-]+$/.test(c.id)) throw Error("Invalid pin ID");
    return "      '" + c.id + "':{'lat':" + c.lat + ",'lng':" + c.lng + "}";
  })
  .join(",\n");
const rules = await readFile("firestore.rules", "utf8");
const next = rules.replace(
  /\/\/ BEGIN PIN DATA[\s\S]*?\/\/ END PIN DATA/,
  "// BEGIN PIN DATA\n" + pins + "\n      // END PIN DATA",
);
if (process.argv.includes("--write")) await writeFile("firestore.rules", next);
else if (next !== rules || !rules.includes(pins))
  throw Error(
    "Run node scripts/gps-pins.mjs --write and review the new GPS pins.",
  );
