// Run only against a local Firestore emulator with firestore.rules loaded.
import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import {
  connectFirestoreEmulator,
  getFirestore,
  setDoc,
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
  await setDoc(doc(user, "public/check:visitor:a"), {
    ...data,
    kind: "check",
    body: true,
  });
  await denied(write(other));
  await denied(write(user, { body: { ...data.body, seats: "fake" } }));
  await denied(write(user, { body: { ...data.body, gps: "x" } }));
  await write(user);
  assert.equal(
    (await getDoc(doc(guest, "live/visitor:a"))).data().body.seats,
    "many",
  );
  await denied(write(user));
  await denied(deleteDoc(doc(other, "live/visitor:a")));
  await deleteDoc(doc(user, "live/visitor:a"));
  await deleteDoc(doc(user, "public/check:visitor:a"));
  await denied(write(user));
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
  await write(user);
  await deleteDoc(doc(user, "live/visitor:a"));
  await fixture("block:visitor", { body: { booleanValue: true } });
  await denied(write(user));
  console.log("Live rules OK");
} finally {
  await Promise.all(databases.map((db) => terminate(db)));
}
