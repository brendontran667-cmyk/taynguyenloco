import { locateForPost, LocationError } from "./gps";
import type { Cafe } from "./model";
import { ttl } from "./discovery";
import { region, slug, coast, regionalKey } from "./region";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  reload,
  getIdToken,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  getFirestore,
  GeoPoint,
  deleteDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  Timestamp,
  setDoc,
  serverTimestamp,
  writeBatch,
  runTransaction,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import config from "./firebase-config.json";
import type { Data, Entry } from "./model";
import { z } from "zod";
import { places } from "./places";
import { coastalCafes } from "./coastal-cafes";
const baseIds = (coast ? coastalCafes : places).map((c) => c.id);
const app = initializeApp(config),
  db = getFirestore(app),
  auth = getAuth(app);
// Remember only that cleanup is due. Never put coordinates in browser storage.
function cleanPresence(uid: string, retry = false) {
  const key = "cleanup-presence:" + uid;
  if (retry) {
    try {
      if (!localStorage.getItem(key)) return;
    } catch {
      return;
    }
  }
  void deleteDoc(doc(db, "presence", uid))
    .then(() => {
      try {
        localStorage.removeItem(key);
      } catch {}
    })
    .catch(() => {});
}
export const logout = () => signOut(auth);
auth.languageCode = "vi";
export const verify = () =>
  sendEmailVerification(auth.currentUser!, {
    url:
      "https://brendontran667-cmyk.github.io/taynguyenloco/" + slug + "/#user",
  });
export async function refreshVerification() {
  const user = auth.currentUser;
  if (!user) return false;
  await reload(user);
  if (!user.emailVerified) return false;
  await getIdToken(user, true);
  return true;
}
async function ensureProfile(user: NonNullable<typeof auth.currentUser>) {
  await reload(user);
  await getIdToken(user, true);
  const profile = doc(db, "public", "profile:" + user.uid);
  if (!(await getDoc(profile)).exists())
    await setDoc(profile, {
      author: user.uid,
      kind: "profile",
      ref: "",
      body: {
        name: (user.displayName || "Người yêu cà phê").slice(0, 55),
        bio: "",
      },
      created: serverTimestamp(),
    });
}
export async function googleLogin() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const { user } = await signInWithPopup(auth, provider);
  await ensureProfile(user);
}
export async function facebookLogin() {
  const { user } = await signInWithPopup(auth, new FacebookAuthProvider());
  await ensureProfile(user);
}
function readMetric(key: string) {
  const match = key.match(/^(view|search):(?:(da-nang|vung-tau):)?(.*)$/);
  return match && (match[2] || "tay-nguyen") === slug
    ? match[1] + ":" + match[3]
    : "";
}
export async function analytics(days: number) {
  const start = new Date(Date.now() + 7 * 3600000);
  start.setUTCHours(0, 0, 0, 0);
  const since = start.getTime() - 7 * 3600000 - (days - 1) * 86400000;
  const result = await getDocs(
    query(
      collection(db, "metrics"),
      where("created", ">=", Timestamp.fromMillis(since)),
      orderBy("created", "desc"),
      limit(5000),
    ),
  );
  return {
    rows: result.docs
      .map((d) => ({
        key: readMetric(String(d.data().key)),
        created: d.data().created?.toMillis() as number,
      }))
      .filter((d) => d.created && d.key),
    limited: result.size === 5000,
  };
}
export async function login(
  email: string,
  password: string,
  name: string,
  mode: string,
) {
  if (mode === "reset") return sendPasswordResetEmail(auth, email);
  if (mode === "login")
    return signInWithEmailAndPassword(auth, email, password);
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName: name });
  await setDoc(doc(db, "public", "profile:" + user.uid), {
    author: user.uid,
    kind: "profile",
    ref: "",
    body: { name, bio: "" },
    created: serverTimestamp(),
  });
  await verify().catch(() => {
    throw Error("verification");
  });
}
const strings = z.array(z.string()),
  photos = z
    .array(
      z.string().regex(/^(?:data:image\/jpeg;base64,|\.?\/cafes\/[\w.-]+$)/),
    )
    .max(15);
const group = z.object({
  title: z.string(),
  ids: strings,
  times: strings,
  shared: z.boolean(),
  city: z.string().optional(),
});
const cafe = z.object({
  name: z.string(),
  short: z.string(),
  address: z.string(),
  area: z.string(),
  lat: z.number().min(region.south).max(region.north),
  lng: z.number().min(region.west).max(region.east),
  approx: z.boolean(),
  min: z.number(),
  max: z.number(),
  open: z.string(),
  close: z.string(),
  description: z.string(),
  links: z.array(z.string().url().startsWith("https://")),
  photos,
  tags: strings,
  drinks: strings,
  menu: z.string().max(2000).optional(),
  promotion: z.string().max(400).optional(),
  promoUntil: z.string().optional(),
});
const schemas: Record<string, z.ZodType> = {
  submission: cafe,
  cafe,
  tour: group,
  collection: group,
  correction: z.string().max(800),
  pendingReview: z.object({
    receipt: z.string().regex(/^data:image\/jpeg;base64,/),
    coffee: z.boolean(),
    drink: z.string().max(90),
    text: z.string().max(2500),
    photos,
    scores: z.array(z.number().int().min(1).max(5)).length(5),
  }),
  review: z.object({
    approved: z.boolean().optional(),
    coffee: z.boolean().optional(),
    drink: z.string().optional(),
    text: z.string(),
    photos,
    scores: z.array(z.number().min(1).max(5)).length(5),
  }),
  live: z
    .object({
      seats: z.enum(["many", "busy", "full"]),
      sound: z.enum(["quiet", "normal", "noisy", "unknown"]),
      wifi: z.enum(["good", "weak", "unknown"]),
      power: z.enum(["yes", "no", "unknown"]),
      parking: z.enum(["yes", "no", "unknown"]),
    })
    .strict(),
  profile: z.object({ name: z.string(), bio: z.string() }),
};
function parse(s: QueryDocumentSnapshot): Entry[] {
  const d = s.data();
  if (
    d.kind === "live" &&
    (d.gps !== true ||
      s.ref.parent.id !== "live" ||
      s.metadata.hasPendingWrites ||
      !d.created)
  )
    return [];
  if (
    ["theme", "category"].includes(d.kind) &&
    s.id !== regionalKey(d.kind === "theme" ? "theme" : "categories")
  )
    return [];
  if (
    ["collection", "tour"].includes(d.kind) &&
    (d.body?.city || "tay-nguyen") !== slug
  )
    return [];
  const schema = schemas[d.kind];
  const body = schema ? schema.safeParse(d.body).data : d.body;
  if (body === undefined) return [];
  return [
    {
      id:
        d.kind === "live"
          ? "live:" + s.id
          : d.kind === "theme"
            ? "theme"
            : d.kind === "category"
              ? "categories"
              : s.id,
      author: d.author,
      kind: d.kind,
      ref: d.ref,
      created: d.created?.toMillis() ?? Date.now(),
      body,
    },
  ];
}
export function watch(update: (data: Data) => void, fail: () => void) {
  let generation = 0,
    clean: (() => void)[] = [];
  function clear() {
    generation++;
    clean.forEach((fn) => fn());
    clean = [];
  }
  const stop = onAuthStateChanged(auth, async (user) => {
    clear();
    const current = generation,
      uid = user?.uid;
    if (uid) cleanPresence(uid, true);
    let admin = false;
    if (user?.emailVerified)
      try {
        admin = (await getDoc(doc(db, "admin/access"))).exists();
      } catch {}
    if (current !== generation) return;
    const me = user
      ? {
          id: user.uid,
          name: user.displayName || "Người yêu cà phê",
          admin,
          verified: user.emailVerified,
        }
      : null;
    const parts: Record<string, Entry[]> = {};
    let stats: Data["stats"] = [];
    function emit() {
      if (current === generation) {
        const rows = Object.values(parts).flat();
        const ids = new Set([
          ...baseIds,
          ...(parts.base?.[0]?.body || []).map((c: { id: string }) => c.id),
          ...rows.filter((e) => e.kind === "cafe").map((e) => e.ref),
        ]);
        const related = new Set(
          rows
            .filter((e) => e.kind === "review" && ids.has(e.ref))
            .map((e) => e.id),
        );
        update({
          me,
          entries: rows
            .filter((e) =>
              [
                "review",
                "check",
                "live",
                "owner",
                "claim",
                "correction",
                "pendingReview",
                "feature",
                "deleted",
                "places",
                "favorite",
                "visited",
              ].includes(e.kind)
                ? ids.has(e.ref)
                : ["response", "like", "report", "hidden"].includes(e.kind)
                  ? related.has(e.ref)
                  : true,
            )
            .sort((a, b) => b.created - a.created),
          stats,
        });
      }
    }
    emit();
    if (!coast)
      clean.push(
        onSnapshot(
          doc(db, "catalog/base"),
          (s) => {
            if (s.exists())
              parts.base = [
                {
                  id: "catalog",
                  kind: "base",
                  ref: "",
                  author: "",
                  created: 0,
                  body: JSON.parse(s.data().json),
                },
              ];
            emit();
          },
          fail,
        ),
      );
    const sources = [
      query(collection(db, "public")),
      query(
        collection(db, "live"),
        where("created", ">", Timestamp.fromMillis(Date.now() - ttl)),
      ),
    ];
    if (uid) {
      sources.push(
        query(collection(db, "users", uid, "private")),
        admin
          ? query(collection(db, "queue"))
          : query(collection(db, "queue"), where("author", "==", uid)),
      );
      const guest = JSON.parse(localStorage.getItem("coffee-pins") || "{}");
      const batch = writeBatch(db);
      for (const kind of ["favorite", "visited"])
        for (const ref of guest[kind] || [])
          batch.set(
            doc(db, "users", uid, "private", kind + ":" + uid + ":" + ref),
            { kind, ref, author: uid, body: true, created: serverTimestamp() },
          );
      if (guest.favorite || guest.visited)
        void batch
          .commit()
          .then(() => localStorage.removeItem("coffee-pins"))
          .catch(fail);
    }
    sources.forEach((q, i) =>
      clean.push(
        onSnapshot(
          q,
          (s) => {
            parts[i] = s.docs.flatMap(parse);
            emit();
          },
          fail,
        ),
      ),
    );
    if (admin)
      clean.push(
        onSnapshot(
          query(
            collection(db, "metrics"),
            orderBy("created", "desc"),
            limit(1000),
          ),
          (s) => {
            const counts = new Map<string, number>();
            for (const d of s.docs) {
              const k = readMetric(d.data().key);
              if (!k) continue;
              counts.set(k, (counts.get(k) || 0) + 1);
            }
            stats = Array.from(counts, ([key, hits]) => ({ key, hits })).sort(
              (a, b) => b.hits - a.hits,
            );
            emit();
          },
          fail,
        ),
      );
  });
  return () => {
    stop();
    clear();
  };
}
export function metric(key: string) {
  void setDoc(doc(collection(db, "metrics")), {
    key: key.replace(":", ":" + regionalKey("")).slice(0, 100),
    created: serverTimestamp(),
  }).catch(() => {});
}
export async function write(
  op: string,
  ref: string,
  body: any,
  entries: Entry[],
  place?: Cafe,
  isAdmin = false,
) {
  const uid = auth.currentUser!.uid,
    batch = writeBatch(db),
    item = entries.find((e) => e.id === ref);
  const path = (kind: string, b: any) =>
    ["report", "claim", "submission", "correction", "pendingReview"].includes(
      kind,
    )
      ? "queue"
      : ["favorite", "visited"].includes(kind) ||
          (["tour", "collection"].includes(kind) && !b.shared)
        ? "users/" + uid + "/private"
        : "public";
  function put(kind: string, r: string, b: any, id = kind + ":" + r) {
    const value = schemas[kind] ? schemas[kind].parse(b) : b;
    if (JSON.stringify(value).length > 960000) throw Error("size");
    batch.set(doc(db, path(kind, b), id), {
      kind,
      ref: r,
      author: uid,
      body: value,
      created: serverTimestamp(),
    });
  }
  function remove(e: Entry) {
    batch.delete(doc(db, path(e.kind, e.body), e.id));
  }
  const unique = op + ":" + uid + ":" + ref;
  // Each report refreshes the public check-in and needs its own one-use fix.
  const proof = doc(db, "presence", uid);
  const verifying = !!body && (op === "live" || op === "check");
  if (verifying) {
    const fix = await locateForPost(place);
    if (auth.currentUser?.uid !== uid)
      throw new LocationError("Tài khoản đã thay đổi. Hãy thử lại.");
    batch.set(proof, {
      ref,
      point: new GeoPoint(fix.lat, fix.lng),
      accuracy: fix.accuracy,
      at: Timestamp.fromMillis(fix.at),
      created: serverTimestamp(),
    });
    put("check", ref, true, "check:" + uid + ":" + ref);
  }
  switch (op) {
    case "check":
      if (!body) batch.delete(doc(db, "public", unique));
      break;
    case "live": {
      const target = doc(db, "live", uid + ":" + ref);
      if (body)
        batch.set(target, {
          author: uid,
          kind: "live",
          gps: true,
          ref,
          body: schemas.live.parse(body),
          created: serverTimestamp(),
        });
      else batch.delete(target);
      break;
    }
    case "profile":
      put(op, "", body, "profile:" + uid);
      break;
    case "tour":
    case "collection":
      if (item && body.shared !== item.body.shared) remove(item);
      put(
        op,
        "",
        { ...body, city: slug },
        ref || op + ":" + uid + ":" + crypto.randomUUID(),
      );
      break;
    case "correction":
    case "pendingReview":
    case "claim":
    case "report":
      put(op, ref, body, unique);
      break;
    case "submission":
      put(op, ref, body, op + ":" + crypto.randomUUID());
      break;
    case "favorite":
    case "visited":
    case "follow":
    case "like":
      if (body) put(op, ref, true, unique);
      else batch.delete(doc(db, path(op, body), unique));
      break;
    case "remove":
      remove(item!);
      break;
    case "places":
      if (body) put("places", ref, body);
      else batch.delete(doc(db, "public", "places:" + ref));
      break;
    case "decide":
      if (item?.kind === "pendingReview") {
        const input = doc(db, "queue", item.id);
        const output = doc(
          db,
          "public",
          "review:" + item.author + ":" + item.ref,
        );
        const hash = Array.from(
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(item.body.receipt),
            ),
          ),
          (x) => x.toString(16).padStart(2, "0"),
        ).join("");
        const receipt = doc(db, "receipts", hash);
        const order = body
          ? String(body.order)
              .toUpperCase()
              .replace(/[^A-Z0-9]/g, "")
          : "";
        if (body && (!order || !body.date)) throw Error("stale");
        const key = Array.from(
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(
                JSON.stringify([item.ref, body.date, order]),
              ),
            ),
          ),
          (x) => x.toString(16).padStart(2, "0"),
        ).join("");
        const invoice = doc(db, "receipts", key);
        await runTransaction(db, async (tx) => {
          const snapshot = await tx.get(input),
            d = snapshot.data();
          if (!d || d.created.toMillis() !== item.created) throw Error("stale");
          if (body) {
            const owner = await tx.get(doc(db, "public", "owner:" + item.ref));
            if (
              owner.data()?.body === item.author ||
              (await tx.get(doc(db, "public", "block:" + item.author))).exists()
            )
              throw Error("stale");
            if (
              (await tx.get(invoice)).exists() ||
              (await tx.get(receipt)).exists() ||
              (await tx.get(output)).exists()
            )
              throw Error("duplicate");
            const { drink, coffee, text, scores, photos } =
              schemas.pendingReview.parse(d.body) as Entry["body"];
            tx.set(receipt, { created: serverTimestamp() });
            tx.set(invoice, { created: serverTimestamp() });
            tx.set(output, {
              author: d.author,
              ref: d.ref,
              kind: "review",
              created: serverTimestamp(),
              body: { drink, coffee, text, scores, photos, approved: true },
            });
          }
          tx.delete(input);
        });
        return;
      }
      if (body && item?.kind === "submission")
        put("cafe", ref, { ...item.body, approx: true });
      if (body && item?.kind === "claim") put("owner", item.ref, item.author);
      remove(item!);
      break;
    case "revoke":
      batch.delete(doc(db, "public", "owner:" + ref));
      break;
    case "category":
      put(op, "", body, regionalKey("categories"));
      break;
    case "theme":
      put(op, "", body, regionalKey("theme"));
      break;
    case "delete":
      put("deleted", ref, true);
      break;
    case "cafe":
      {
        const id = ref || crypto.randomUUID();
        put(op, id, body);
        if (isAdmin)
          put(
            "gps",
            id,
            body.approx ? false : { lat: body.lat, lng: body.lng },
          );
      }
      break;
    case "block":
    case "hidden":
      if (body) put(op, ref, true);
      else batch.delete(doc(db, "public", op + ":" + ref));
      if (op === "hidden")
        entries
          .filter((e) => e.kind === "report" && e.ref === ref)
          .forEach(remove);
      break;
    case "feature":
    case "response":
      put(op, ref, body);
      break;
    default:
      throw Error("operation");
  }
  if (verifying) {
    try {
      localStorage.setItem("cleanup-presence:" + uid, "1");
    } catch {}
  }
  try {
    await batch.commit();
  } catch (err) {
    if (verifying && (err as { code?: string }).code === "permission-denied")
      throw new LocationError(
        "Không xác nhận được check-in. Kiểm tra vị trí, giờ thiết bị và quyền đăng rồi thử lại.",
      );
    throw err;
  } finally {
    if (verifying) cleanPresence(uid);
  }
}
