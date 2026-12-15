import type { Data, Entry, Group } from "./model";

declare const GITHUB_PAGES_BUILD: boolean;
export const deviceMode = false;
export const firebaseMode =
  typeof GITHUB_PAGES_BUILD !== "undefined" && GITHUB_PAGES_BUILD;
const viewer = { name: "Hồ sơ trên máy", id: "device", admin: false };
const empty: Data = { me: viewer, entries: [], stats: [] };

function openBrowserDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("taynguyenloco-v1", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("app");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function localData(
  op?: string,
  ref = "",
  body?: unknown,
): Promise<Data> {
  const db = await openBrowserDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("app", op ? "readwrite" : "readonly");
      const table = tx.objectStore("app");
      const req = table.get("data");
      let state: Data;
      tx.oncomplete = () => resolve(state);
      tx.onabort = () => reject(tx.error);
      req.onsuccess = () => {
        state = req.result || structuredClone(empty);
        if (!op) return;
        const entries = state.entries;
        const entry = (
          kind: string,
          id: string = crypto.randomUUID(),
          target = ref,
        ) => ({
          kind,
          author: viewer.id,
          created: Date.now(),
          id,
          ref: target,
          body,
        });
        let next: Entry | undefined;
        switch (op) {
          case "remove":
            state.entries = entries.filter((e) => e.id !== ref);
            break;
          case "review":
            next = entry(op);
            break;
          case "profile":
            next = entry(op, "profile:device");
            break;
          case "tour":
          case "collection":
            next = entry(op, ref || undefined, "");
            break;
          case "submission": {
            const id = "personal-" + crypto.randomUUID();
            next = entry("cafe", "cafe:" + id, id);
            break;
          }
          case "cafe":
            next = entry(op, "cafe:" + ref);
            break;
          case "delete":
            state.entries = entries.filter((e) => e.ref !== ref);
            break;
          case "favorite":
          case "check":
          case "visited":
          case "like": {
            const id = op + ":device:" + ref;
            if (body) next = entry(op, id);
            else state.entries = entries.filter((e) => e.id !== id);
            break;
          }
          default:
            tx.abort();
            return;
        }
        if (next)
          state.entries = [next, ...entries.filter((e) => e.id !== next!.id)];
        table.put(state, "data");
      };
    });
  } finally {
    db.close();
  }
}

export function snapshotLink(e: Entry<Group>) {
  const { title, ids, times } = e.body;
  const bytes = new TextEncoder().encode(
    JSON.stringify([e.kind, title, ids, times]),
  );
  return (
    "trip/" +
    btoa(String.fromCharCode(...bytes))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "")
  );
}
export function parseLink(value: string): Entry<Group> | undefined {
  if (!value || value.length > 15000) return;
  try {
    const bytes = Uint8Array.from(
      atob(value.replaceAll("-", "+").replaceAll("_", "/")),
      (s) => s.charCodeAt(0),
    );
    const [kind, title, ids, times] = JSON.parse(
      new TextDecoder().decode(bytes),
    );
    if (
      !["tour", "collection"].includes(kind) ||
      typeof title !== "string" ||
      title.length > 90 ||
      !Array.isArray(ids) ||
      ids.length > 100 ||
      ids.some((s) => typeof s !== "string" || !/^[-_a-z0-9]+$/i.test(s)) ||
      !Array.isArray(times) ||
      times.length > 10 ||
      times.some((s) => typeof s !== "string" || !/^\d\d:\d\d$/.test(s))
    )
      return;
    return {
      author: "",
      id: "from-link",
      kind,
      ref: "",
      created: 0,
      body: { title, ids, times, shared: true },
    };
  } catch {
    return;
  }
}
