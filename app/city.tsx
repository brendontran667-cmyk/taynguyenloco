"use client";
import { brand, coast, region, slug, regions } from "./region";
import { Bridge, Lighthouse, Boat } from "./coast-art";
import { Album, CoffeeCup } from "./coffee-art";
import { Phin, Cherries, Longhouse, Plateau } from "./ban-me";
import { RegionalLogo } from "./regional-logo";
import { ScenicTitle } from "./scenic-title";

import { Taste } from "./taste";
import { useEffect, useState, useMemo } from "react";
import {
  MapPin,
  ChevronDown,
  Heart,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  LocateFixed,
  Clock3,
  Trees,
  Map,
  List,
  Check,
  ArrowDownWideNarrow,
  X,
  Coffee,
  Bookmark,
  MapPinCheck,
  UserRound,
  Store,
  LayoutDashboard,
  LogOut,
  LogIn,
  Flame,
  Award,
  Camera,
  ChevronRight,
} from "lucide-react";
import { Design, useDesign } from "./design";
import { logout } from "./cloud";
import { Ranking, Login, Legacy, Verification, GoogleButton } from "./accounts";
import { firebaseMode, deviceMode } from "./device";
import {
  Context,
  useAppState,
  useApp,
  Modal,
  Stars,
  Select,
  Sharing,
} from "./store";
import { distance, dist, normalize, type Cafe, isOpen } from "./model";
import {
  DiscoverButtons,
  MoodPanel,
  Roulette,
  LivePanel,
  LiveBadge,
} from "./discovery-ui";
import { fitsMood } from "./discovery";
import CoffeeMap from "./coffee-map";
import { pathBetween } from "./paths";
import { Panels } from "./panels";
import { Journeys } from "./journeys";
type Filter = {
  mood: number;
  area: string;
  rating: number;
  opened: boolean;
  near: boolean;
  tags: string[];
  special: string;
};
const clear: Filter = {
  mood: -1,
  area: "",
  rating: 0,
  opened: false,
  near: false,
  tags: [],
  special: "",
};
const sorts = ["Đề xuất", "Đánh giá cao", "Phổ biến", "Mới nhất"];
const toggle = (tags: string[], name: string) =>
  tags.includes(name) ? tags.filter((t) => t !== name) : [...tags, name];
const match = (
  c: Cafe,
  f: Filter,
  catalog: Record<string, string[]>,
  now: number,
) => {
  if (
    !fitsMood(c, f.mood) ||
    (f.opened && !isOpen(c, now)) ||
    f.rating > c.rating ||
    (f.area && f.area !== c.area) ||
    (f.special === "Góc check-in" && !c.tags.includes("Chụp ảnh")) ||
    (f.special === "Nổi bật" && !c.featured)
  )
    return false;
  return Object.entries(catalog).every(([key, choices]) => {
    const chosen = choices.filter((t) => f.tags.includes(t));
    if (!chosen.length) return true;
    return chosen.some((tag) =>
      key === "Mức giá"
        ? [
            c.min > 0 && c.min < 30,
            c.min <= 50 && c.max >= 30,
            c.min <= 80 && c.max >= 50,
            c.max > 80,
          ][choices.indexOf(tag)]
        : c.tags.includes(tag),
    );
  });
};
function FilterPanel({
  current,
  apply,
  now,
}: {
  current: Filter;
  apply: (f: Filter) => void;
  now: number;
}) {
  const a = useApp(),
    [f, set] = useState(current),
    areas = [...new Set(a.cafes.map((c) => c.area))].sort();
  return (
    <Modal title="Bộ lọc">
      <div className="stack filters">
        <div className="between">
          <b>Khu vực</b>
          <Select
            label="Khu vực"
            options={["Tất cả", ...areas]}
            value={f.area || "Tất cả"}
            change={(area) =>
              set({ ...f, area: area === "Tất cả" ? "" : area })
            }
          />
        </div>
        <div className="line wrap">
          {["Nổi bật", "Đang được quan tâm"].map((s, i) => (
            <button
              className={"chip " + (f.special === s ? "chosen" : "")}
              key={s}
              onClick={() => set({ ...f, special: f.special === s ? "" : s })}
            >
              {i ? <Flame /> : <Award />}
              {s}
            </button>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={f.opened}
            onChange={() => set({ ...f, opened: !f.opened })}
          />{" "}
          Đang mở cửa
        </label>
        <b>Điểm đánh giá từ</b>
        <div className="line wrap">
          {[0, 3, 3.5, 4, 4.5].map((n) => (
            <button
              className={"chip " + (n === f.rating ? "chosen" : "")}
              key={n}
              onClick={() => set({ ...f, rating: n })}
            >
              {n ? <Stars n={n} /> : "Tất cả"}
            </button>
          ))}
        </div>
        {Object.entries(a.catalogs).map(([group, options]) => (
          <div key={group}>
            <b>{group}</b>
            <div className="line wrap pad">
              {options.map((name) => (
                <button
                  className={"chip " + (f.tags.includes(name) ? "chosen" : "")}
                  key={name}
                  onClick={() => set({ ...f, tags: toggle(f.tags, name) })}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="between actions">
        <button onClick={() => set(clear)}>Đặt lại</button>
        <button
          className="solid"
          onClick={() => {
            apply(f);
            a.back();
          }}
        >
          Xem {a.cafes.filter((c) => match(c, f, a.catalogs, now)).length} quán
        </button>
      </div>
    </Modal>
  );
}
function Header({ city, area }: { city: () => void; area: string }) {
  const a = useApp();
  const t = useDesign();
  const base = t.headerBg || t.green;
  const lightHeader =
    [0.299, 0.587, 0.114].reduce(
      (v, f, i) => v + f * parseInt(base.slice(1 + i * 2, 3 + i * 2), 16),
      0,
    ) > 156;
  const links = [
    [
      "explore",
      "Khám phá",
      coast ? (slug === "da-nang" ? Bridge : Lighthouse) : Phin,
    ],
    ["saved", "Đã lưu", coast ? Heart : Cherries],
    ["tour", "Hành trình", coast ? Boat : Plateau],
    ["community", "Cộng đồng", coast ? Phin : Longhouse],
  ] as const;
  return (
    <header
      className={lightHeader ? "lightHeader" : ""}
      style={{
        backgroundColor: t.headerBg || t.green,
        color: t.headerFg || (lightHeader ? t.text : t.contrast),
      }}
    >
      <div className="identity">
        <a
          href="./"
          title="Chọn thành phố"
          aria-label={t.brand + " · Chọn thành phố"}
          className={
            "localLogo " + (t.logo?.startsWith("https://") ? "customLogo" : "")
          }
        >
          {t.logo?.startsWith("https://") ? (
            <img src={t.logo} alt={t.brand} />
          ) : t.brand !== brand ? (
            <span>{t.brand}</span>
          ) : (
            <RegionalLogo />
          )}
        </a>
        <span className="bar" />
        <button onClick={city} className="city">
          <MapPin size={20} />
          <span>{area || t.city}</span>
          <ChevronDown size={16} />
        </button>
      </div>
      <nav>
        {links
          .filter(([key]) => !t["hide" + key])
          .map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() =>
                key === "community" ? a.push("community") : a.nav(key)
              }
              className={
                (
                  a.panel?.key === "community"
                    ? key === "community"
                    : a.tab === key
                )
                  ? "active"
                  : ""
              }
            >
              <Icon />
              {t[key] || label}
            </button>
          ))}
      </nav>
      <div className="account">
        <button
          aria-label="Thêm quán"
          className="outline add"
          style={t.hideadd ? { display: "none" } : undefined}
          onClick={() => a.auth() && a.push("submit")}
        >
          <Plus size={18} />
          <span>{t.add}</span>
        </button>
        <button
          className="user"
          aria-label="Tài khoản"
          onClick={() => a.push("user")}
        >
          <img
            alt=""
            src={t.avatar || (coast ? "./" + slug + ".webp" : "/hills.svg")}
          />
          <ChevronDown size={16} />
        </button>
      </div>
    </header>
  );
}
function UserPanel() {
  const a = useApp(),
    p = a.profile(a.uid);
  return (
    <Modal title="Tài khoản" scenery>
      <div className="menu stack memberMenu">
        {a.me ? (
          <>
            <div className="memberBio">
              <span className="monogram">
                {p.name.trim().slice(0, 1).toUpperCase()}
              </span>
              <div>
                <h3>{p.name}</h3>
                <small>
                  {a.me.admin
                    ? "Quản trị viên"
                    : a.of("owner").some((e) => e.body === a.uid)
                      ? "Chủ quán"
                      : "Thành viên"}
                </small>
                {p.bio && <p>{p.bio}</p>}
              </div>
            </div>
            <div className="memberStats">
              {[
                [a.saved.length, "Yêu thích"],
                [a.visited.length, "Đã ghé"],
                [a.savedTours.length, "Hành trình"],
              ].map(([n, label]) => (
                <div key={label}>
                  <b>{n}</b>
                  <small>{label}</small>
                </div>
              ))}
            </div>
            <button onClick={() => a.push("profile")}>
              <UserRound />
              Chỉnh sửa hồ sơ
            </button>
          </>
        ) : (
          <button className="solid" onClick={() => a.push("login")}>
            <LogIn />
            Đăng nhập hoặc đăng ký
          </button>
        )}
        <button onClick={() => a.nav("saved")}>
          <Bookmark />
          Bộ sưu tập của tôi
        </button>
        <button
          onClick={() => {
            a.nav("saved");
            a.setCollection("visited");
          }}
        >
          <MapPinCheck />
          Quán đã ghé
        </button>
        <button onClick={() => a.auth() && a.push("mine")}>
          <Coffee />
          Đóng góp của tôi
        </button>
        {deviceMode ? (
          <p className="note">
            Bản GitHub Pages lưu hồ sơ, ảnh, đánh giá và quán của bạn trên trình
            duyệt này. Bạn có thể gửi liên kết hành trình và bộ sưu tập cho
            người khác.
          </p>
        ) : (
          <button onClick={() => a.auth() && a.push("owner")}>
            <Store />
            Quản lý quán của tôi
          </button>
        )}
        {firebaseMode && a.me && <Legacy />}
        {a.me?.admin && (
          <button onClick={() => a.push("admin")}>
            <LayoutDashboard />
            Trang quản trị
          </button>
        )}
        {firebaseMode && a.me && !a.me.verified && <Verification />}
        {firebaseMode && a.me && (
          <button
            className="logout"
            onClick={() => logout().then(() => a.nav("explore"))}
          >
            <LogOut /> Đăng xuất
          </button>
        )}
        {!firebaseMode && !deviceMode && a.me && (
          <a href="/signout-with-chatgpt?return_to=%2F" target="_top">
            <LogOut />
            Đăng xuất
          </a>
        )}
      </div>
    </Modal>
  );
}
export function Result({
  c,
  now,
  hover,
}: {
  c: Cafe;
  now: number;
  hover?: (id: string) => void;
}) {
  const a = useApp(),
    liked = a.saved.includes(c.id),
    open = isOpen(c, now),
    [slide, setSlide] = useState(0);
  const tags = c.tags
    .filter(
      (t) =>
        !["Wi-Fi", "Cà phê", "Trà", "Máy lạnh", "Bãi đỗ xe", "Ổ cắm"].includes(
          t,
        ),
    )
    .slice(0, 2);
  return (
    <article
      className={"result " + (a.pin === c.id ? "selected" : "")}
      onMouseEnter={() => hover?.(c.id)}
      onMouseLeave={() => hover?.("")}
      onClick={() => a.details(c.id)}
    >
      <div className="cover">
        <img
          key={slide}
          src={c.photos?.[slide] || "/favicon.svg"}
          alt={c.name}
          loading="lazy"
        />
        {(c.photos?.length || 0) > 1 && (
          <div className="dots">
            {c.photos!.map((s, i) => (
              <button
                className={i === slide ? "current" : ""}
                key={s}
                onClick={(e) => {
                  e.stopPropagation();
                  setSlide(i);
                }}
                aria-label={"Ảnh " + (i + 1)}
              />
            ))}
          </div>
        )}
      </div>
      <div className="info">
        <div className="between">
          <button className="name">{c.name}</button>
          <button
            aria-label={(liked ? "Bỏ lưu " : "Lưu ") + c.name}
            className={"heart " + (liked ? "liked" : "")}
            onClick={(e) => {
              e.stopPropagation();
              a.toggle(c);
            }}
          >
            <Heart size={21} fill={liked ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="meta">
          {c.rating ? (
            <>
              <b>Lô Cồ</b>
              <Stars n={c.rating} />
            </>
          ) : (
            <span className="unrated">Chưa có đánh giá</span>
          )}
          {c.count > 0 && <span>({c.count.toLocaleString("vi")})</span>}
          <i />{" "}
          <span>{c.max ? c.min + "k – " + c.max + "k" : "Chưa rõ giá"}</span>
        </div>
        <Taste c={c} />
        <div className="address">
          <MapPin size={15} />
          <span>{c.address}</span>
          {a.loc && <strong>{distance(dist(c, a.loc))}</strong>}
        </div>
        <LiveBadge c={c} />
        <div className="status">
          <span className={open ? "open" : "closed"}>
            {!c.open ? "Chưa rõ giờ" : open ? "Đang mở" : "Đã đóng"}
          </span>
          <i />
          {!c.open
            ? ""
            : c.open === c.close
              ? "24 giờ"
              : c.open + " – " + c.close}
        </div>
        <div className="tags">
          {tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      </div>
    </article>
  );
}
function QuickFilters({ children }: { children: React.ReactNode }) {
  const [end, setEnd] = useState(false);
  if (useDesign().hidequick) return null;
  return (
    <div className="filterRail">
      <div
        className="quick"
        onScroll={(e) => {
          const rail = e.currentTarget;
          setEnd(rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2);
        }}
      >
        {children}
      </div>
      <button
        className="moreFilters"
        aria-label={end ? "Về bộ lọc đầu tiên" : "Xem thêm bộ lọc"}
        onClick={(e) => {
          const rail = e.currentTarget.previousElementSibling!;
          rail.scrollTo({
            left: end ? 0 : rail.scrollLeft + rail.clientWidth * 0.86,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
        }}
      >
        <ChevronRight size={17} style={{ rotate: end ? "180deg" : "0deg" }} />
      </button>
    </div>
  );
}
function Home() {
  const t = useDesign();
  const a = useApp();
  const [f, set] = useState(clear),
    [q, query] = useState(""),
    [sort, order] = useState(sorts[0]),
    [hover, highlight] = useState(""),
    [now, setNow] = useState(0);
  const [legs, setLegs] = useState<Awaited<ReturnType<typeof pathBetween>>[]>(
    [],
  );
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (q.trim()) {
      const t = setTimeout(() => a.metric("search:" + q.trim()), 900);
      return () => clearTimeout(t);
    }
  }, [q]);
  const explore = a.tab === "explore",
    tour = a.tab === "tour",
    saved = a.tab === "saved",
    trip = a.tours.find((t) => t.id === a.route);
  const group = a.entry(a.collection);
  const cids =
    trip?.body.ids ||
    (saved
      ? a.collection === "favorite"
        ? a.saved
        : a.collection === "visited"
          ? a.visited
          : group?.body.ids || []
      : null);
  const filterCount =
    Number(f.mood >= 0) +
    f.tags.length +
    Number(!!f.area) +
    Number(f.opened) +
    Number(!!f.rating) +
    Number(f.near) +
    Number(!!f.special);
  const candidates = useMemo(() => {
    if (cids) return (cids as string[]).map(a.find).filter(Boolean) as Cafe[];
    if (!explore) return a.cafes;
    let results = a.cafes.filter(
      (c) =>
        match(c, { ...f, mood: -1 }, a.catalogs, now) &&
        normalize(
          [
            c.name,
            c.short,
            c.address,
            c.area,
            ...c.tags,
            ...c.drinks,
            c.description,
          ].join(" "),
        ).includes(normalize(q)),
    );
    if (f.near && a.loc) results = results.filter((c) => dist(a.loc!, c) <= 5);
    const interest = (c: Cafe) =>
      a.entries.filter(
        (e) =>
          ["check", "like", "review"].includes(e.kind) &&
          e.ref === c.id &&
          e.created > now - 30 * 86400000,
      ).length *
        100 +
      c.count / 1000;
    return results.sort((x, y) =>
      f.near && a.loc
        ? dist(a.loc, x) - dist(a.loc, y)
        : f.special === "Đang được quan tâm"
          ? interest(y) - interest(x)
          : sort === sorts[1]
            ? y.rating - x.rating
            : sort === sorts[2]
              ? y.count - x.count
              : sort === sorts[3]
                ? (y.created || 0) - (x.created || 0)
                : Number(y.featured) - Number(x.featured),
    );
  }, [a.cafes, f, sort, q, now, a.loc, a.tab, JSON.stringify(cids)]);
  const filtered = useMemo(
    () =>
      explore && f.mood >= 0
        ? candidates.filter((c) => fitsMood(c, f.mood))
        : candidates,
    [explore, candidates, f.mood],
  );
  const mapKey =
    explore && !filterCount && !q
      ? "explore"
      : a.tab + filtered.map((c) => c.id).join();
  useEffect(() => {
    let valid = true;
    setLegs([]);
    if (trip)
      Promise.all(
        filtered.slice(1).map((c, i) => pathBetween(filtered[i], c)),
      ).then((l) => {
        if (valid) setLegs(l);
      });
    return () => {
      valid = false;
    };
  }, [trip?.id, filtered]);
  const reset = () => {
    query("");
    set(clear);
    order(sorts[0]);
    a.setPin("");
  };
  const mobileMap = a.full;
  const mode = (
    <div className="mode float">
      <button
        className={!a.list ? "active" : ""}
        onClick={() => {
          a.setList(false);
          a.setFull(false);
        }}
      >
        <Map />
        Bản đồ
      </button>
      <button
        className={a.list ? "active" : ""}
        onClick={() => {
          a.setList(true);
          a.setFull(false);
        }}
      >
        <List />
        Danh sách
      </button>
    </div>
  );
  const title = explore ? t.heading : tour ? t.tour : "Quán đã lưu";
  useEffect(() => {
    if (!a.pin || !explore) return;
    if (!filtered.some((c) => c.id === a.pin)) reset();
  }, [a.pin]);
  const panel = a.panel?.key;
  const showResults = explore || saved;
  return (
    <>
      <Design />
      <Header area={f.area} city={() => a.push("area")} />
      <main
        className={(a.list ? "list " : "") + (a.full ? "full " : "") + a.tab}
      >
        <aside>
          <div className="top">
            <div
              key={a.tab}
              className={
                "headline" +
                (!t.hideart && !t.art && !a.list ? " landscape" : "")
              }
            >
              {!t.hideart && !t.art && !a.list ? (
                <h1 className="cityCover">
                  <ScenicTitle
                    id={slug}
                    name={coast ? t.city : region.name}
                    caption={(coast ? "" : t.city + " · ") + title}
                  />
                </h1>
              ) : (
                <>
                  <div className="heroTitle">
                    {!a.list && <span className="eyebrow">{t.city}</span>}
                    <h1>{title}</h1>
                  </div>
                </>
              )}
              {!t.hideart && t.art && <img src={t.art} alt="" />}
            </div>
            {explore && (
              <>
                <div className="searchRow">
                  <label className="search">
                    <Search />
                    <input
                      value={q}
                      onChange={(e) => {
                        query(e.target.value);
                        a.setPin("");
                      }}
                      placeholder={t.placeholder}
                      aria-label="Tìm kiếm quán"
                    />
                    {q && (
                      <button onClick={() => query("")} title="Xóa">
                        <X size={16} />
                      </button>
                    )}
                  </label>
                  <button
                    className="solid filterBtn"
                    onClick={() => a.push("filters")}
                  >
                    <SlidersHorizontal />
                    {t.filter}
                    {filterCount > 0 && <sup>{filterCount}</sup>}
                  </button>
                </div>
                <QuickFilters>
                  <DiscoverButtons mood={f.mood} />
                  {!t.hideranking && (
                    <button
                      className="chip topRank"
                      onClick={() => a.push("ranking")}
                    >
                      <Award />
                      {t.ranking}
                    </button>
                  )}
                  <button
                    className={
                      "chip " + (f.special === "Góc check-in" ? "chosen" : "")
                    }
                    onClick={() =>
                      set({
                        ...f,
                        special:
                          f.special === "Góc check-in" ? "" : "Góc check-in",
                      })
                    }
                  >
                    <Camera /> Góc check-in
                  </button>
                  <button
                    className={"chip " + (f.near ? "chosen" : "")}
                    onClick={() =>
                      f.near
                        ? set({ ...f, near: false })
                        : a.locate(() =>
                            set((prev) => ({ ...prev, near: true })),
                          )
                    }
                  >
                    <LocateFixed />
                    {f.near ? "5 km" : t.near}
                  </button>
                  <button
                    className={"chip " + (f.opened ? "chosen" : "")}
                    onClick={() => set({ ...f, opened: !f.opened })}
                  >
                    <Clock3 />
                    {t.opened}
                  </button>
                  <button
                    className={"chip " + (f.rating === 4.5 ? "chosen" : "")}
                    onClick={() =>
                      set({ ...f, rating: f.rating === 4.5 ? 0 : 4.5 })
                    }
                  >
                    <Star className="gold" fill="currentColor" />
                    4.5+
                  </button>
                  <button
                    className={
                      "chip " + (f.tags.includes("Sân vườn") ? "chosen" : "")
                    }
                    onClick={() =>
                      set({ ...f, tags: toggle(f.tags, "Sân vườn") })
                    }
                  >
                    <Trees />
                    Sân vườn
                  </button>
                </QuickFilters>
              </>
            )}
            {saved && (
              <div className="quick shelf">
                {[
                  { id: "favorite", label: "Yêu thích", ids: a.saved },
                  { id: "visited", label: "Đã ghé", ids: a.visited },
                  ...a.mine("collection").map((e) => ({
                    id: e.id,
                    label: e.body.title,
                    ids: e.body.ids as string[],
                  })),
                ].map(({ id, label, ids }) => (
                  <button
                    key={id}
                    aria-pressed={a.collection === id}
                    onClick={() => {
                      a.setCollection(id);
                      a.setPin("");
                    }}
                  >
                    {id === "favorite" ? (
                      <Heart />
                    ) : id === "visited" ? (
                      <MapPinCheck />
                    ) : (
                      <Bookmark />
                    )}
                    <span>
                      {label}
                      <small>{ids.filter(a.find).length} quán</small>
                    </span>
                    <Album ids={ids} />
                  </button>
                ))}
                <button
                  className="newAlbum"
                  onClick={() => a.auth() && a.push("collection")}
                >
                  <Plus />
                  Tạo bộ sưu tập
                </button>
              </div>
            )}
            {a.list && mode}
          </div>
          {showResults && (
            <>
              <div className="summary between">
                <strong>
                  {coast ? <Boat /> : <Cherries />}
                  {filtered.length} quán cà phê
                </strong>
                {explore && (
                  <div className="line">
                    {(!!filterCount || q) && (
                      <button className="reset" onClick={reset}>
                        Bỏ lọc
                      </button>
                    )}
                    <ArrowDownWideNarrow size={17} />
                    <Select
                      label="Sắp xếp"
                      value={sort}
                      options={sorts}
                      change={(s) => {
                        order(s);
                        set({
                          ...f,
                          near: false,
                          special:
                            f.special === "Đang được quan tâm" ? "" : f.special,
                        });
                      }}
                    />
                  </div>
                )}
                {saved && group && (
                  <button onClick={() => a.push("collection", group.id)}>
                    Quản lý bộ sưu tập
                  </button>
                )}
              </div>
              <div
                className="results"
                key={saved ? a.collection + mapKey : mapKey}
              >
                {filtered.map((c) => (
                  <Result key={c.id} c={c} now={now} hover={highlight} />
                ))}
                {!filtered.length && (
                  <div className="empty">
                    {saved ? <CoffeeCup /> : <Coffee size={38} />}
                    <h3>
                      {explore
                        ? "Không tìm thấy quán phù hợp"
                        : a.collection === "favorite"
                          ? "Chạm vào trái tim để lưu quán"
                          : a.collection === "visited"
                            ? "Đánh dấu quán đã ghé trong trang chi tiết"
                            : "Bộ sưu tập chưa có quán"}
                    </h3>
                    <button
                      className="outline"
                      onClick={() => {
                        reset();
                        a.nav("explore");
                      }}
                    >
                      {explore ? "Xóa tìm kiếm và bộ lọc" : "Khám phá quán"}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
          {tour && <Journeys trip={trip} legs={legs} />}
        </aside>
        {!a.list && (
          <CoffeeMap
            mood={explore ? f.mood : -1}
            live={a.live}
            cafes={filtered}
            location={a.loc}
            locate={() => a.locate()}
            onOpen={(c) => a.details(c.id)}
            save={(c) => a.toggle(c)}
            saved={a.saved}
            focus={a.pin}
            setFocus={a.setPin}
            hover={hover}
            full={a.full}
            expand={() => a.setFull(!a.full)}
            routeMode={!!trip}
            route={legs.flatMap((l) => l.points)}
            fitKey={mapKey}
          >
            {showResults && mode}
          </CoffeeMap>
        )}
        {tour && (
          <button
            className="mobileToggle solid"
            onClick={() => {
              a.setFull(!mobileMap);
              a.setList(false);
            }}
          >
            {mobileMap ? (
              <>
                <List />
                Danh sách
              </>
            ) : (
              <>
                <Map />
                Bản đồ
              </>
            )}
          </button>
        )}
      </main>
      {panel === "mood" ? (
        <MoodPanel
          value={f.mood}
          cafes={candidates}
          apply={(m) => {
            set({ ...f, mood: m });
            a.setPin("");
            a.back();
          }}
        />
      ) : panel === "roulette" ? (
        <Roulette
          mood={f.mood}
          show={(id) => {
            reset();
            a.showMap(id);
          }}
        />
      ) : panel === "live" ? (
        <LivePanel />
      ) : panel === "ranking" ? (
        <Ranking />
      ) : firebaseMode &&
        (panel === "login" || (panel === "admin" && !a.me)) ? (
        <Login />
      ) : firebaseMode && panel === "admin" && !a.me?.admin ? (
        <Modal title="Quản trị">
          <div className="stack">
            {!a.me?.verified ? (
              <Verification />
            ) : (
              <>
                <p>
                  Tài khoản này chưa có quyền quản trị. Hãy chọn đúng tài khoản
                  Google quản trị.
                </p>
                <GoogleButton />
              </>
            )}
            <button className="outline" onClick={() => a.push("user")}>
              Tài khoản
            </button>
          </div>
        </Modal>
      ) : panel === "filters" ? (
        <FilterPanel current={f} apply={set} now={now} />
      ) : panel === "user" ? (
        <UserPanel />
      ) : panel === "area" ? (
        <Modal title={"Khu vực ở " + region.city}>
          <div className="regionLinks">
            {Object.entries(regions).map(([k, v]) => (
              <a
                key={k}
                href={"./" + k + "/"}
                aria-current={k === slug ? "page" : undefined}
              >
                {v.name}
              </a>
            ))}
            <a href="./">Bản đồ Việt Nam</a>
          </div>
          <div className="menu stack">
            {["", ...new Set(a.cafes.map((c) => c.area))].map((area) => (
              <button
                key={area}
                onClick={() => {
                  a.nav("explore");
                  query("");
                  set({ ...clear, area });
                }}
              >
                <MapPin />
                {area || "Tất cả khu vực"}
                {area === f.area && <Check />}
              </button>
            ))}
          </div>
        </Modal>
      ) : panel === "share" ? (
        <Sharing path={a.panel!.id!} />
      ) : panel ? (
        <Panels
          key={panel + (a.panel?.id || "")}
          onMap={(id) => {
            reset();
            a.showMap(id);
          }}
        />
      ) : null}
      {a.message && !a.panel && <div className="toast">{a.message}</div>}
    </>
  );
}
export default function Page() {
  const ctx = useAppState();
  return (
    <Context.Provider value={ctx}>
      <Home />
    </Context.Provider>
  );
}
