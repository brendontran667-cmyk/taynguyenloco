"use client";
import { LocationError } from "./gps";
import { liveIndex } from "./discovery";
import { slug, coast, brand, within } from "./region";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { Highlands } from "./highlands";
import * as cloud from "./cloud";
import {
  firebaseMode,
  deviceMode,
  localData,
  parseLink,
  snapshotLink,
} from "./device";
import { coastalCafes, coastalTours } from "./coastal-cafes";
import { places } from "./places";
import { photographs } from "./photographs";
import {
  type Data,
  type Cafe,
  type Group,
  type Entry,
  type Review,
  localScore,
  filters,
} from "./model";
import { X, Star, ChevronDown, ImagePlus, Check, Copy } from "lucide-react";
type Panel = { key: string; id?: string };
export function useAppState() {
  const [data, setData] = useState<Data>({ entries: [], me: null, stats: [] });
  const [preview, setPreview] = useState<Record<string, string>>();
  const [incoming, setIncoming] = useState<Entry<Group>>();
  const [stack, setStack] = useState<Panel[]>([]),
    [message, setMessage] = useState(""),
    [ready, setReady] = useState(false);
  const [local, setLocal] = useState<Record<string, string[]>>({
    favorite: [],
    visited: [],
  });
  const [tab, setTab] = useState("explore"),
    [route, setRoute] = useState(""),
    [collection, setCollection] = useState("favorite");
  const [pin, setPin] = useState(""),
    [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [list, setList] = useState(false),
    [full, setFull] = useState(false);
  const { me, entries } = data,
    uid = me?.id || "";
  const panel = stack.at(-1);
  const [clock, tick] = useState(() => Date.now());
  useEffect(() => {
    const refresh = () => tick(Date.now());
    const id = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const live = useMemo(
    () => liveIndex(entries, Math.max(clock, Date.now())),
    [entries, clock],
  );
  const timer = useRef(0);
  function toast(s: string) {
    setMessage(s);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 3800);
  }
  function push(key: string, id?: string) {
    setStack((a) => [...a, { key, id }]);
  }
  function back() {
    setStack((a) => a.slice(0, -1));
  }
  function reset() {
    setStack([]);
  }
  function auth() {
    if (!me) push("login");
    return !!me;
  }
  function nav(key: string) {
    reset();
    setTab(key);
    setRoute("");
    setList(false);
    setPin("");
    setFull(false);
    setCollection("favorite");
  }
  function metric(k: string) {
    if (firebaseMode) return cloud.metric(k);
    if (deviceMode) return;
    void fetch("/api/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op: "metric", body: k.slice(0, 100) }),
    }).catch(() => {});
  }
  function details(id: string) {
    push("detail", id);
    metric("view:" + id);
  }
  const writes = useRef(Promise.resolve());
  async function post(
    op: string,
    ref = "",
    body: unknown = true,
    success = "",
  ) {
    if (!auth()) return false;
    let result = false;
    const commit = async (): Promise<void> => {
      try {
        if (firebaseMode) {
          await cloud.write(op, ref, body, entries, find(ref), me?.admin);
          result = true;
          if (success) toast(success);
          return;
        }
        if (deviceMode) {
          const fresh = await localData(op, ref, body);
          setData(fresh);
          result = true;
          if (success) toast(success + " · Trên thiết bị này");
          return;
        }
        const res = await fetch("/api/data", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ op, ref, body }),
        });
        if (!res.ok) {
          toast(((await res.json()) as { error: string }).error);
          return;
        }
        setData(await res.json());
        result = true;
        if (success) toast(success);
      } catch (err) {
        if (err instanceof LocationError) return toast(err.message);
        if (err instanceof Error && err.message === "duplicate")
          return toast(
            "Hóa đơn đã được duyệt trước đó hoặc tài khoản đã đánh giá quán.",
          );
        if (err instanceof Error && err.message === "stale")
          return toast("Yêu cầu đã thay đổi hoặc không còn đủ điều kiện.");

        if (err instanceof Error && err.message === "size")
          return toast("Ảnh vượt giới hạn lưu. Hãy giảm số ảnh.");
        toast("Chưa lưu được thay đổi. Hãy thử lại.");
      }
    };
    writes.current = writes.current.then(commit, commit);
    await writes.current;
    return result;
  }
  useEffect(() => {
    function link() {
      const [key, id] = location.hash.substring(1).split("/");
      if (firebaseMode && key === "user") setStack([{ key: "user" }]);
      if (firebaseMode && key === "admin") setStack([{ key: "admin" }]);
      if ((deviceMode || firebaseMode) && key === "trip") {
        setIncoming(parseLink(id));
        setStack([{ key: "shared", id: "from-link" }]);
        return;
      }
      if (["detail", "shared"].includes(key) && id) setStack([{ key, id }]);
    }
    link();
    addEventListener("hashchange", link);
    async function load() {
      try {
        if (deviceMode) {
          setData(await localData());
          setReady(true);
          return;
        }
        const guest = JSON.parse(
          localStorage.getItem("coffee-pins") || '{"favorite":[],"visited":[]}',
        );
        setLocal(guest);
        const res = await fetch("/api/data");
        if (!res.ok) throw Error();
        let state: Data = await res.json();
        if (state.me) {
          for (const op of ["favorite", "visited"]) {
            for (const ref of guest[op]) {
              const r = await fetch("/api/data", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ op, ref, body: true }),
              });
              if (r.ok) state = await r.json();
            }
          }
          localStorage.removeItem("coffee-pins");
        }
        setData(state);
      } catch {
        toast("Chưa kết nối được dữ liệu cá nhân. Vui lòng tải lại trang.");
      }
      setReady(true);
    }
    if (firebaseMode) {
      setLocal(
        JSON.parse(
          localStorage.getItem("coffee-pins") || '{"favorite":[],"visited":[]}',
        ),
      );
      const stop = cloud.watch(
        (state) => {
          setData(state);
          setReady(true);
          if (state.me) setLocal({ favorite: [], visited: [] });
        },
        () => toast("Không thể đồng bộ Firebase. Vui lòng thử lại."),
      );
      return () => {
        stop();
        removeEventListener("hashchange", link);
      };
    }
    void load();
    return () => removeEventListener("hashchange", link);
  }, []);
  const of = (kind: string, ref?: string) =>
    entries.filter(
      (e) => e.kind === kind && (ref === undefined || ref === e.ref),
    );
  const mine = (k: string) => of(k).filter((e) => e.author === uid);
  const has = (k: string, id: string) => mine(k).some((e) => e.ref === id);
  const entry = (id: string) =>
    incoming?.id === id ? incoming : entries.find((e) => e.id === id);
  const profile = (id: string) =>
    entry("profile:" + id)?.body || {
      name: id === uid && me ? me.name : "Người yêu cà phê",
      bio: "",
    };
  const catalogs: typeof filters = entry("categories")?.body || filters;
  const reviews = (id?: string): Entry<Review>[] =>
    of("review", id).filter(
      (e) => !entry("hidden:" + e.id) && !entry("block:" + e.author),
    );
  const cafes = useMemo(() => {
    const map = new Map(
      ((coast ? coastalCafes : entry("catalog")?.body || places) as Cafe[]).map(
        (c, i) => [
          c.id,
          {
            ...c,
            photos:
              photographs[c.id]?.urls ||
              (coast ? ["./cafes/" + slug + "-illustration.svg"] : []),
            featured: i < 4,
            created: places.length - i,
          },
        ],
      ),
    );
    for (const e of of("cafe")) {
      const orig = map.get(e.ref);
      map.set(e.ref, {
        rating: 0,
        count: 0,
        verifiedRating: false,
        source: "",
        featured: false,
        ...orig,
        ...e.body,
        id: e.ref,
        created: orig?.created || e.created,
      });
    }
    for (const e of of("deleted")) map.delete(e.ref);
    return [...map.values()].map((c) => {
      const all = reviews(c.id);
      const score = localScore(all, entry("owner:" + c.id)?.body);
      return {
        ...c,
        referenceRating: c.rating,
        referenceCount: c.count,
        ...score,
        featured: entry("feature:" + c.id)?.body ?? c.featured,
      };
    }) as Cafe[];
  }, [entries]);
  const find = (id?: string) => cafes.find((c) => c.id === id);
  const getPins = (k: string) =>
    me ? mine(k).map((e) => e.ref) : (local[k] || []).filter(find);
  const saved = getPins("favorite"),
    visited = getPins("visited");
  function toggle(c: Cafe, k = "favorite") {
    const prev = me ? getPins(k) : local[k] || [],
      active = prev.includes(c.id);
    const msg =
      k === "favorite"
        ? active
          ? "Đã bỏ lưu " + c.name
          : "Đã lưu " + c.name
        : active
          ? "Đã bỏ đánh dấu"
          : "Đã đánh dấu từng ghé";
    if (me) void post(k, c.id, !active, msg);
    else {
      const updated = {
        ...local,
        [k]: active ? prev.filter((i) => i !== c.id) : [...prev, c.id],
      };
      setLocal(updated);
      localStorage.setItem("coffee-pins", JSON.stringify(updated));
      toast(msg + " trên thiết bị này");
    }
  }
  const savedTours: Entry<Group>[] = mine("tour");
  const suggested: Entry<Group>[] = coast
    ? coastalTours.map(([title, ...ids], i) => ({
        id: slug + "-tour-" + i,
        kind: "tour",
        author: "",
        ref: "",
        created: 0,
        body: {
          title,
          ids: ids.map((id) => slug + "-" + id).filter(find),
          times: ["07:30", "09:00", "10:30"],
          shared: true,
        },
      }))
    : [
        {
          id: "day",
          author: "",
          kind: "tour",
          ref: "",
          created: 0,
          body: {
            title: "Một ngày ở Buôn Ma Thuột",
            ids: ["trung-nguyen", "bao-tang", "nha-tren-doi", "soul"],
            times: ["08:00", "10:00", "14:00", "16:00"],
            shared: true,
          },
        },
        {
          id: "slow",
          author: "",
          kind: "tour",
          ref: "",
          created: 0,
          body: {
            title: "Sáng chậm giữa lòng phố",
            ids: ["daklac", "bo-la", "kaf"],
            times: ["07:30", "09:00", "10:30"],
            shared: true,
          },
        },
      ].map((e) => ({
        ...e,
        body: { ...e.body, ids: e.body.ids.filter(find) },
      }));
  const tours = [...savedTours, ...suggested];
  function share(key: string, id: string) {
    const e = entry(id);
    if (deviceMode && key === "shared" && e) {
      if (e.body.ids.some((v: string) => v.startsWith("personal-")))
        return toast("Chỉ có thể chia sẻ các điểm thuộc danh bạ chung.");
      push("share", snapshotLink(e));
      return;
    }
    push("share", key + "/" + id);
  }
  function locate(near?: () => void) {
    if (!navigator.geolocation) {
      toast("Trình duyệt chưa hỗ trợ định vị.");
      return;
    }
    toast("Đang tìm vị trí của bạn…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        setLoc({ lat, lng });
        if (!within({ lat, lng }))
          toast(
            "Bạn đang ở ngoài bản đồ. Khoảng cách vẫn tính từ vị trí của bạn.",
          );
        else toast("Đã xác định vị trí của bạn");
        near?.();
      },
      (e) =>
        toast(
          e.code === 1
            ? "Bạn chưa cấp quyền vị trí. Hãy cho phép trong cài đặt trình duyệt."
            : "Không lấy được vị trí. Hãy thử lại.",
        ),
      { timeout: 12000, maximumAge: 30000 },
    );
  }
  function showMap(id: string) {
    nav("explore");
    setPin(id);
    if (window.innerWidth <= 760) setFull(true);
  }
  return {
    live,
    clock,
    preview,
    setPreview,
    data,
    me,
    uid,
    entries,
    of,
    entry,
    profile,
    has,
    mine,
    reviews,
    cafes,
    find,
    catalogs,
    panel,
    stack,
    toast,
    message,
    push,
    back,
    reset,
    auth,
    nav,
    details,
    post,
    metric,
    ready,
    toggle,
    saved,
    visited,
    savedTours,
    suggested,
    tours,
    share,
    tab,
    route,
    setRoute,
    collection,
    setCollection,
    pin,
    setPin,
    list,
    setList,
    full,
    setFull,
    loc,
    locate,
    showMap,
  };
}
export const Context = createContext<ReturnType<typeof useAppState> | null>(
  null,
);
export const useApp = () => useContext(Context)!;
export function Stars({ n }: { n: number }) {
  return (
    <span className="rating">
      <Star size={15} fill="currentColor" />
      {n ? n.toFixed(1) : "Mới"}
    </span>
  );
}
export function Select({
  value,
  options,
  change,
  label,
}: {
  value: string;
  options: string[];
  change: (s: string) => void;
  label: string;
}) {
  return (
    <label className="select">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}
export function Modal({
  title,
  children,
  wide = false,
  scenery = false,
  close,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
  scenery?: boolean;
  close?: () => void;
}) {
  const a = useApp(),
    dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    d.scrollTop = 0;
    return () => d.close();
  }, []);
  return (
    <dialog
      className={(wide ? "wide " : "") + (scenery ? "scenic" : "")}
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        (close || a.back)();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) (close || a.back)();
      }}
    >
      <div className="modalBody">
        <div className="modalTop">
          {scenery && !a.entry("theme")?.body.hideart && <Highlands />}
          <div className="dialogTitle">
            {scenery && (
              <span className="eyebrow">
                {a.entry("theme")?.body.brand || brand}
              </span>
            )}
            <h2 key={title}>{title}</h2>
          </div>
          <button className="round" title="Đóng" onClick={close || a.back}>
            <X />
          </button>
        </div>
        {children}
      </div>
      {a.message && <div className="toast">{a.message}</div>}
    </dialog>
  );
}
export function Sharing({ path }: { path: string }) {
  const [copied, copy] = useState(false),
    ref = useRef<HTMLInputElement>(null);
  const url = location.origin + location.pathname + "#" + path;
  return (
    <Modal title="Chia sẻ liên kết">
      <p>
        {deviceMode
          ? "Liên kết lưu lại nội dung tại thời điểm chia sẻ."
          : "Người có quyền truy cập trang có thể mở liên kết này."}
      </p>
      <input
        ref={ref}
        readOnly
        value={url}
        onClick={() => ref.current?.select()}
      />
      <div className="line pad">
        <button
          className="solid"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              copy(true);
            } catch {
              ref.current?.select();
              copy(document.execCommand("copy"));
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Đã sao chép" : "Sao chép liên kết"}
        </button>
        {typeof navigator.share === "function" && (
          <button
            className="outline"
            onClick={() => navigator.share({ url }).catch(() => {})}
          >
            Chia sẻ
          </button>
        )}
      </div>
    </Modal>
  );
}
export function Photos({
  urls,
  change,
  max = 5,
}: {
  urls: string[];
  change: (s: string[]) => void;
  max?: number;
}) {
  const [busy, setBusy] = useState(false),
    { toast } = useApp();
  async function add(files: FileList | null) {
    if (!files) return;
    setBusy(true);
    const images = [...urls];
    try {
      for (const file of [...files].slice(0, max - urls.length)) {
        if (!file.type.startsWith("image/") || file.size > 20000000)
          throw Error();
        const image = await createImageBitmap(file);
        const factor = Math.min(
            1,
            (firebaseMode ? 880 : 1600) / Math.max(image.width, image.height),
          ),
          canvas = document.createElement("canvas");
        canvas.width = image.width * factor;
        canvas.height = image.height * factor;
        canvas
          .getContext("2d")!
          .drawImage(image, 0, 0, canvas.width, canvas.height);
        image.close();
        if (firebaseMode) {
          let quality = 0.8,
            url = canvas.toDataURL("image/jpeg", quality);
          while (url.length > 180000 && quality > 0.2) {
            quality -= 0.1;
            url = canvas.toDataURL("image/jpeg", quality);
          }
          if (
            url.length > 180000 ||
            images.join("").length + url.length > 940000
          )
            throw Error();
          images.push(url);
          continue;
        }
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.86),
        );
        if (deviceMode && blob) {
          images.push(
            await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = reject;
              reader.readAsDataURL(blob);
            }),
          );
          continue;
        }
        const res = await fetch("/api/photo", {
          method: "POST",
          body: blob,
          headers: { "Content-Type": "image/jpeg" },
        });
        if (!res.ok) throw Error();
        images.push(await res.json());
      }
    } catch {
      toast("Chưa tải được ảnh. Hãy thử ảnh JPG hoặc PNG nhỏ hơn 20 MB.");
    }
    change(images);
    setBusy(false);
  }
  return (
    <div className="line wrap upload">
      {urls.map((u, i) => (
        <div key={u}>
          <img src={u} alt="Ảnh quán" />
          {urls.length > 1 && i > 0 && (
            <button
              type="button"
              className="photoMove"
              title="Đặt làm ảnh đại diện"
              onClick={() => change([u, ...urls.filter((_, j) => j !== i)])}
            >
              Ảnh chính
            </button>
          )}
          <button
            type="button"
            title="Bỏ ảnh"
            onClick={() => change(urls.filter((_, j) => i !== j))}
          >
            <X size={16} />
          </button>
        </div>
      ))}
      {urls.length < max && (
        <label className="outline">
          <ImagePlus />
          {busy ? "Đang tải ảnh…" : "Thêm ảnh"}
          <input
            type="file"
            hidden
            multiple
            accept="image/*"
            disabled={busy}
            onChange={(e) => add(e.target.files)}
          />
        </label>
      )}
    </div>
  );
}
