// Run only against a local Firestore emulator with firestore.rules loaded.
import { readFile } from "node:fs/promises";
import { places } from "../app/places.ts";
import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import {
  connectFirestoreEmulator,
  getFirestore,
  setDoc,
  GeoPoint,
  Timestamp,
  writeBatch,
  collection,
  getDocs,
  getDoc,
  doc,
  deleteDoc,
  serverTimestamp,
  terminate,
  setLogLevel,
} from "firebase/firestore";
setLogLevel("silent");
const databases = [];
function local(uid) {
  const db = getFirestore(
    initializeApp({ projectId: "demo-loco" }, uid || "guest"),
  );
  connectFirestoreEmulator(
    db,
    "127.0.0.1",
    8183,
    uid ? { mockUserToken: { sub: uid, email_verified: false } } : {},
  );
  databases.push(db);
  return db;
}
const guest = local(),
  user = local("visitor"),
  other = local("other");
const data = {
  kind: "live",
  author: "visitor",
  ref: "a",
  created: serverTimestamp(),
  body: {
    seats: "many",
    sound: "quiet",
    wifi: "unknown",
    power: "yes",
    parking: "no",
  },
};
const write = (db, changes = {}) =>
  setDoc(doc(db, "live/visitor:a"), { ...data, ...changes });
const denied = (p) => assert.rejects(p, (e) => e.code === "permission-denied");
try {
  await denied(write(guest));
  await denied(write(user));
  const fix = () => ({
    ref: "soul",
    point: new GeoPoint(12.695, 108.0483),
    accuracy: 12,
    at: Timestamp.now(),
    created: serverTimestamp(),
  });
  const visit = {
    kind: "check",
    author: "visitor",
    ref: "soul",
    body: true,
    created: serverTimestamp(),
  };
  const presence = doc(user, "presence/visitor");
  const post = (changes = {}, report = {}, ref = "soul", db = user) => {
    const batch = writeBatch(db);
    batch.set(doc(db, "presence/visitor"), { ...fix(), ref, ...changes });
    batch.set(doc(db, "public/check:visitor:" + ref), { ...visit, ref });
    batch.set(doc(db, "live/visitor:" + ref), {
      ...data,
      ref,
      gps: true,
      ...report,
    });
    return batch.commit();
  };
  await denied(setDoc(doc(user, "public/check:visitor:soul"), visit));
  await denied(setDoc(presence, fix()));
  await denied(post({}, {}, "soul", other));
  await denied(post({ point: new GeoPoint(12.711, 108.0483) }));
  await denied(post({ point: new GeoPoint(12.6956, 108.0483) }));
  await denied(post({ ref: "b" }));
  await denied(post({}, {}, "unknown"));
  await denied(post({ at: Timestamp.fromMillis(Date.now() - 32000) }));
  await denied(post({ at: Timestamp.fromMillis(Date.now() + 60000) }));
  for (const accuracy of [0, -1, 31, "5", null])
    await denied(post({ accuracy }));
  await denied(post({ extra: true }));
  await denied(post({}, { author: "other" }));
  await denied(post({}, { body: { ...data.body, seats: "fake" } }));
  await denied(post({}, { body: { ...data.body, gps: "x" } }));
  await post();
  const target = doc(user, "live/visitor:soul");
  const record = (await getDoc(doc(guest, "live/visitor:soul"))).data();
  assert.equal(record.gps, true);
  assert.deepEqual(record.body, data.body);
  await denied(getDoc(presence));
  await denied(getDoc(doc(other, "presence/visitor")));
  await denied(getDocs(collection(guest, "presence")));
  await denied(deleteDoc(doc(other, "presence/visitor")));
  await denied(deleteDoc(doc(other, "live/visitor:soul")));
  await denied(post());
  await deleteDoc(target);
  await denied(setDoc(target, { ...data, ref: "soul", gps: true }));
  await deleteDoc(presence);
  const standalone = writeBatch(user);
  standalone.set(presence, fix());
  standalone.set(doc(user, "public/check:visitor:soul"), visit);
  await standalone.commit();
  await denied(post({ accuracy: 55 }));
  await deleteDoc(presence);
  await deleteDoc(doc(user, "public/check:visitor:soul"));
  async function fixture(id, fields) {
    const result = await fetch(
      "http://127.0.0.1:8183/v1/projects/demo-loco/databases/(default)/documents/public/" +
        id,
      {
        method: "PATCH",
        headers: {
          Authorization: "Bearer owner",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ fields }),
      },
    );
    assert.ok(result.ok);
  }
  await fixture("check:visitor:a", {
    kind: { stringValue: "check" },
    body: { booleanValue: true },
    author: { stringValue: "visitor" },
    ref: { stringValue: "a" },
    created: {
      timestampValue: new Date(Date.now() - 46 * 60000).toISOString(),
    },
  });
  await denied(write(user));
  await fixture("owner:a", { body: { stringValue: "visitor" } });
  await denied(write(user, { gps: true }));
  await denied(
    setDoc(doc(user, "public/gps:a"), {
      ...visit,
      kind: "gps",
      body: { lat: 12.695, lng: 108.0483 },
    }),
  );
  await fixture("gps:a", {
    body: {
      mapValue: {
        fields: {
          lat: { doubleValue: 12.695 },
          lng: { doubleValue: 108.0483 },
        },
      },
    },
  });
  await post({}, {}, "a");
  await deleteDoc(doc(user, "live/visitor:a"));
  await fixture("gps:a", { body: { booleanValue: false } });
  await denied(post({}, {}, "a"));
  // Exercise every bundled GPS anchor using the same rounding as a browser.
  for (const city of ["tay-nguyen", "da-nang", "vung-tau"]) {
    const cafes =
      city === "tay-nguyen"
        ? places
        : JSON.parse(await readFile("app/" + city + ".json", "utf8"));
    let count = 0;
    for (const c of cafes) {
      const point = new GeoPoint(+c.lat.toFixed(4), +c.lng.toFixed(4));
      const upload = post({ point }, {}, c.id);
      if (city === "tay-nguyen" ? c.approx : !c.pinSource) await denied(upload);
      else {
        await upload;
        count++;
      }
    }
    console.log(city, count, "GPS reports accepted of", cafes.length);
  }
  await fixture("block:visitor", { body: { booleanValue: true } });
  await denied(post());
  console.log("Live rules OK");
} finally {
  await Promise.all(databases.map((db) => terminate(db)));
}
