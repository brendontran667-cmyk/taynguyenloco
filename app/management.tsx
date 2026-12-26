"use client";
import { region, slug, coast } from "./region";

import { normalize, type Cafe } from "./model";
import { CoffeeCup } from "./coffee-art";
import {
  Search,
  LayoutDashboard,
  Palette,
  MapPin,
  Tags,
  Inbox,
  MessageSquare,
  UsersRound,
  Images,
  ChevronRight,
} from "lucide-react";
import { Analytics } from "./analytics";
import { PlacesSearch } from "./places-search";
import { useState } from "react";
import { useApp, Modal, Photos } from "./store";
import { Customize } from "./design";
import { firebaseMode, deviceMode } from "./device";
import { ReviewCard } from "./panels";
import { Check, Plus, Star, SquarePen, Trash2, X, Store } from "lucide-react";
const split = (s: string) => [
  ...new Set(
    s
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  ),
];
function CafeForm({ id, submit }: { id: string; submit: boolean }) {
  const a = useApp(),
    c = submit ? undefined : a.find(id);
  const [images, setImages] = useState(c?.photos || []),
    [busy, setBusy] = useState(false);
  const [tags, setTags] = useState(c?.tags || []);
  const fields = (
    name: string,
    label: string,
    value?: string | number,
    type = "text",
    step = "any",
    required = true,
  ) => (
    <label>
      {label}
      <input
        type={type}
        step={step}
        name={name}
        required={required}
        defaultValue={value}
      />
    </label>
  );
  return (
    <Modal
      title={
        submit
          ? deviceMode
            ? "Thêm quán vào máy này"
            : "Đóng góp quán cà phê"
          : c
            ? "Cập nhật thông tin quán"
            : "Thêm quán cà phê"
      }
      wide
    >
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            str = (k: string) => String(f.get(k) || "").trim();
          setBusy(true);
          const ok = await a.post(
            submit ? "submission" : "cafe",
            id,
            {
              name: str("name"),
              short: str("short") || str("name").slice(0, 30),
              address: str("address"),
              area: str("area"),
              lat: Number(str("lat")),
              lng: Number(str("lng")),
              approx: f.has("approx"),
              open: str("open"),
              close: str("close"),
              min: Number(str("min")),
              max: Number(str("max")),
              tags,
              links: split(str("links")),
              drinks: split(str("drinks")),
              description: str("description"),
              photos: images,
              ...(firebaseMode && !submit
                ? {
                    menu: str("menu"),
                    promotion: str("promotion"),
                    promoUntil: str("promoUntil"),
                  }
                : {}),
            },
            submit
              ? deviceMode
                ? "Đã lưu quán"
                : "Đã gửi quán để duyệt"
              : "Đã lưu thông tin",
          );
          setBusy(false);
          if (ok) a.back();
        }}
      >
        <div className="grid">
          {fields("name", "Tên quán", c?.name)}
          {fields(
            "short",
            "Tên ngắn trên bản đồ",
            c?.short,
            "text",
            "any",
            false,
          )}
          {fields("address", "Địa chỉ", c?.address)}
          {fields("area", "Phường / khu vực", c?.area)}
          {fields(
            "lat",
            "Vĩ độ (" + region.south + " – " + region.north + ")",
            c?.lat,
            "number",
          )}
          {fields(
            "lng",
            "Kinh độ (" + region.west + " – " + region.east + ")",
            c?.lng,
            "number",
          )}
          {fields("open", "Mở cửa", c?.open, "time", "60", !firebaseMode)}
          {fields("close", "Đóng cửa", c?.close, "time", "60", !firebaseMode)}
          {fields("min", "Giá từ (nghìn đồng)", c?.min, "number")}
          {fields("max", "Đến (nghìn đồng)", c?.max, "number")}
        </div>
        {firebaseMode && !submit && (
          <>
            <label>
              Thực đơn và giá, mỗi món một dòng
              <textarea name="menu" maxLength={2000} defaultValue={c?.menu} />
            </label>
            <label>
              Ưu đãi
              <textarea
                name="promotion"
                maxLength={400}
                defaultValue={c?.promotion}
              />
            </label>
            <label>
              Ngày cuối ưu đãi (bắt buộc để hiển thị)
              <input
                type="date"
                name="promoUntil"
                defaultValue={c?.promoUntil}
              />
            </label>
          </>
        )}
        <label className="inline">
          <input
            type="checkbox"
            name="approx"
            defaultChecked={c?.approx ?? true}
          />
          Tọa độ gần đúng{" "}
          {firebaseMode &&
            a.me?.admin &&
            !submit &&
            "· Chỉ bỏ chọn khi đã xác nhận đúng điểm quán để bật check-in GPS và Live."}
        </label>
        <label>
          Giới thiệu
          <textarea
            name="description"
            maxLength={2000}
            defaultValue={c?.description}
          />
        </label>
        {fields(
          "drinks",
          "Món đặc trưng, cách nhau bằng dấu phẩy",
          c?.drinks.join(", "),
          "text",
          "any",
          false,
        )}
        {fields(
          "links",
          "Facebook, Instagram, website (https, cách nhau bằng dấu phẩy)",
          c?.links.join(", "),
          "text",
          "any",
          false,
        )}
        <div className="line wrap">
          {[
            ...new Set(
              Object.entries(a.catalogs)
                .filter(([k]) => k !== "Mức giá")
                .flatMap(([, values]) => values),
            ),
          ].map((t) => (
            <button
              type="button"
              className={"chip " + (tags.includes(t) ? "chosen" : "")}
              key={t}
              onClick={() =>
                setTags(
                  tags.includes(t) ? tags.filter((v) => v !== t) : [...tags, t],
                )
              }
            >
              {t}
            </button>
          ))}
        </div>
        <small>
          Ảnh đầu tiên là ảnh đại diện. Chỉ thêm ảnh bạn được quyền chia sẻ.
        </small>
        <Photos urls={images} change={setImages} max={15} />
        <button className="solid" disabled={busy}>
          {submit
            ? deviceMode
              ? "Lưu quán"
              : "Gửi để xét duyệt"
            : "Lưu thông tin"}
        </button>
      </form>
    </Modal>
  );
}
function GalleryManager({ id }: { id: string }) {
  const a = useApp(),
    cafe = a.find(id);
  const [photos, setPhotos] = useState(cafe?.photos || []);
  const [busy, setBusy] = useState(false);
  const allowed = a.me?.admin || a.entry("owner:" + id)?.body === a.uid;
  if (!cafe || !allowed)
    return (
      <Modal title="Quản lý ảnh">
        <p>Bạn không có quyền quản lý ảnh quán này.</p>
      </Modal>
    );
  function move(from: number, to: number) {
    const next = [...photos];
    [next[from], next[to]] = [next[to], next[from]];
    setPhotos(next);
  }
  return (
    <Modal title={"Ảnh · " + cafe.name}>
      <div className="stack">
        <p>
          Ảnh đầu tiên hiển thị trên bản đồ và thẻ quán. Chỉ dùng ảnh có quyền
          chia sẻ.
        </p>
        <div className="galleryManager">
          {photos.map((url, i) => (
            <div key={url}>
              <img src={url} alt={"Ảnh quán " + (i + 1)} />
              <div className="line wrap">
                <button
                  type="button"
                  disabled={!i}
                  onClick={() => move(i, i - 1)}
                >
                  Lên
                </button>
                <button
                  type="button"
                  disabled={i === photos.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  Xuống
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={() => setPhotos(photos.filter((_, j) => i !== j))}
                >
                  Bỏ
                </button>
              </div>
              <small>{i === 0 ? "Ảnh đại diện" : "Ảnh " + (i + 1)}</small>
            </div>
          ))}
        </div>
        <Photos
          urls={[]}
          change={(added) =>
            setPhotos((old) => [...old, ...added].slice(0, 15))
          }
          max={Math.max(0, 15 - photos.length)}
        />
        <button
          className="solid"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            if (await a.post("cafe", id, { ...cafe, photos }, "Đã lưu bộ ảnh"))
              a.back();
            setBusy(false);
          }}
        >
          Lưu bộ ảnh
        </button>
      </div>
    </Modal>
  );
}
function CafeLookup({
  cafes,
  children,
}: {
  cafes: Cafe[];
  children: (c: Cafe) => React.ReactNode;
}) {
  const [term, setTerm] = useState("");
  const matches = cafes.filter((c) =>
    normalize([c.name, c.address, c.area].join(" ")).includes(normalize(term)),
  );
  return (
    <>
      <label className="fieldIcon lookup">
        <Search />
        <input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Tìm tên quán, địa chỉ…"
          aria-label="Tìm tên quán, địa chỉ"
        />
      </label>
      <small role="status">
        {matches.length
          ? matches.length + " quán"
          : "Không tìm thấy quán phù hợp."}
      </small>
      {matches.map(children)}
    </>
  );
}
function Owner() {
  const a = useApp(),
    owned = a.of("owner").filter((e) => e.body === a.uid && a.find(e.ref));
  return (
    <Modal title="Quán của tôi" scenery>
      <div className="stack ownerSpace">
        {owned.map((e) => {
          const c = a.find(e.ref)!;
          const unanswered = a
            .reviews(e.ref)
            .filter((r) => !a.entry("response:" + r.id)).length;
          return (
            <section key={e.id} className="shop">
              <div className="shopPhoto">
                <img src={c.photos?.[0] || "/hills.svg"} alt="" />
                <div>
                  <h3>{c.name}</h3>
                  <span>{c.address}</span>
                </div>
              </div>
              <div className="memberStats">
                <div>
                  <b>{c.count}</b>
                  <small>Đánh giá</small>
                </div>
                <div>
                  <b>{a.of("check", e.ref).length}</b>
                  <small>Check-in</small>
                </div>
                <div>
                  <b>{unanswered}</b>
                  <small>Chưa trả lời</small>
                </div>
              </div>
              <div className="shopTools">
                <button
                  className="outline"
                  onClick={() => a.push("edit", c.id)}
                >
                  <SquarePen />
                  Cập nhật quán
                </button>
                <button
                  className="outline"
                  onClick={() => a.push("gallery", c.id)}
                >
                  <Images />
                  Quản lý ảnh
                </button>
                <button className="solid" onClick={() => a.details(c.id)}>
                  <MessageSquare />
                  Xem và trả lời đánh giá
                </button>
              </div>
            </section>
          );
        })}
        <div className="claimIntro">
          <div>
            <h3>Yêu cầu xác minh</h3>
            <small>
              Tìm quán của bạn và gửi thông tin để được cấp quyền quản lý.
            </small>
          </div>
          <CoffeeCup />
        </div>
        <CafeLookup cafes={a.cafes.filter((c) => !a.entry("owner:" + c.id))}>
          {(c) => (
            <button
              className="tile shopRow"
              disabled={a.has("claim", c.id)}
              onClick={() => a.push("claim", c.id)}
              key={c.id}
            >
              <img loading="lazy" alt="" src={c.photos?.[0] || "/hills.svg"} />
              <span>
                <b>{c.name}</b>
                <small>{c.address}</small>
              </span>
              <strong>{a.has("claim", c.id) ? "Đang chờ" : "Xác minh"}</strong>
              <ChevronRight size={15} />
            </button>
          )}
        </CafeLookup>
      </div>
    </Modal>
  );
}
function Admin() {
  const a = useApp(),
    [section, choose] = useState("Tổng quan"),
    [remove, ask] = useState("");
  const stats = (s: string) =>
    a.data.stats.filter((k) => k.key.startsWith(s + ":"));
  const total = (s: string) => stats(s).reduce((sum, k) => sum + k.hits, 0);
  const decide = (id: string) => (
    <div className="line">
      <button
        className="solid small"
        onClick={() => a.post("decide", id, true, "Đã duyệt")}
      >
        <Check />
        Duyệt
      </button>
      <button
        className="chip"
        onClick={() => a.post("decide", id, false, "Đã từ chối")}
      >
        <X />
        Từ chối
      </button>
    </div>
  );
  const icons: Record<string, typeof Store> = {
    "Tổng quan": LayoutDashboard,
    "Giao diện": Palette,
    "Google Places": MapPin,
    Quán: Store,
    "Danh mục": Tags,
    "Chờ duyệt": Inbox,
    "Đánh giá": MessageSquare,
    "Thành viên": UsersRound,
  };
  const tabs = [
    "Tổng quan",
    ...(firebaseMode ? ["Giao diện", "Google Places"] : []),
    "Quán",
    "Danh mục",
    "Chờ duyệt",
    "Đánh giá",
    "Thành viên",
  ];
  return (
    <Modal title="Quản trị Lô Cồ" wide>
      <div className="adminSpace">
        <div className="adminTabs" role="group" aria-label="Mục quản trị">
          {tabs.map((t) => {
            const Icon = icons[t];
            return (
              <button
                key={t}
                aria-pressed={section === t}
                onClick={(e) => {
                  choose(t);
                  ask("");
                  e.currentTarget.closest("dialog")?.scrollTo({ top: 0 });
                }}
              >
                <Icon size={18} />
                {t}
              </button>
            );
          })}
        </div>
        <div className="stack adminContent" key={section}>
          {section === "Google Places" && <PlacesSearch />}
          {section === "Giao diện" && <Customize />}
          {section === "Tổng quan" && (
            <>
              <div className="adminWelcome">
                <span className="eyebrow">Tổng quan</span>
                <h3>{region.city}</h3>
                <img
                  alt=""
                  src={coast ? "./" + slug + ".svg" : "/branch.svg"}
                />
              </div>
              <div className="adminMetrics">
                {[
                  [a.cafes.length, "Quán"],
                  [a.of("profile").length, "Hồ sơ"],
                  [a.reviews().length, "Đánh giá"],
                  [a.of("report").length, "Báo cáo"],
                  ...(!firebaseMode
                    ? [
                        [total("view"), "Lượt xem"],
                        [total("search"), "Tìm kiếm"],
                      ]
                    : []),
                ].map(([n, label]) => (
                  <div className="note" key={label}>
                    <h2>{n}</h2>
                    {label}
                  </div>
                ))}
              </div>
              {firebaseMode && <Analytics />}
              {firebaseMode && (
                <small>Quán được xem nhiều trong 1.000 sự kiện gần nhất</small>
              )}
              {(firebaseMode ? ["view"] : ["view", "search"]).map((k) => (
                <div key={k}>
                  {!firebaseMode && (
                    <h3>
                      {k === "view"
                        ? "Quán được xem nhiều"
                        : "Từ khóa thường tìm"}
                    </h3>
                  )}
                  {!stats(k).length && <small>Chưa có dữ liệu.</small>}
                  {stats(k)
                    .slice(0, 10)
                    .map((s) => (
                      <div className="between pad" key={s.key}>
                        {k === "view"
                          ? a.find(s.key.slice(5))?.name || "Quán đã gỡ"
                          : s.key.slice(7)}
                        <b>{s.hits}</b>
                      </div>
                    ))}
                </div>
              ))}
            </>
          )}
          {section === "Quán" && (
            <>
              <button className="solid" onClick={() => a.push("edit")}>
                <Plus />
                Thêm quán
              </button>
              <CafeLookup cafes={a.cafes}>
                {(c) => (
                  <div className="between section wrap manageRow" key={c.id}>
                    <img
                      alt=""
                      loading="lazy"
                      src={c.photos?.[0] || "/hills.svg"}
                    />
                    <div>
                      <b>{c.name}</b>
                      <small className="block">{c.address}</small>
                    </div>
                    <div className="line">
                      <button
                        title="Nổi bật"
                        onClick={() => a.post("feature", c.id, !c.featured)}
                      >
                        <Star
                          className={c.featured ? "gold" : ""}
                          fill={c.featured ? "currentColor" : "none"}
                        />
                      </button>
                      <button
                        title="Chỉnh sửa"
                        onClick={() => a.push("edit", c.id)}
                      >
                        <SquarePen />
                      </button>
                      <button
                        title="Quản lý ảnh"
                        onClick={() => a.push("gallery", c.id)}
                      >
                        <span>Ảnh</span>
                      </button>
                      <button
                        title="Xóa"
                        className="danger"
                        onClick={() =>
                          remove === c.id ? a.post("delete", c.id) : ask(c.id)
                        }
                      >
                        <Trash2 />
                        {remove === c.id ? "Xác nhận" : ""}
                      </button>
                    </div>
                  </div>
                )}
              </CafeLookup>
            </>
          )}
          {section === "Danh mục" && (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const entries = Object.entries(a.catalogs).map(([k, v]) => [
                  k,
                  k === "Mức giá" ? v : split(String(data.get(k))),
                ]);
                void a.post(
                  "category",
                  "",
                  Object.fromEntries(entries),
                  "Đã cập nhật danh mục",
                );
              }}
            >
              <p>Ngăn cách các lựa chọn bằng dấu phẩy.</p>
              {Object.entries(a.catalogs)
                .filter(([k]) => k !== "Mức giá")
                .map(([k, v]) => (
                  <label key={k}>
                    {k}
                    <input name={k} defaultValue={v.join(", ")} />
                  </label>
                ))}
              <button className="solid">Lưu danh mục</button>
            </form>
          )}
          {section === "Chờ duyệt" && (
            <>
              {firebaseMode && (
                <>
                  <h3>Góp ý địa điểm ({a.of("correction").length})</h3>
                  {a.of("correction").map((e) => (
                    <div className="note stack" key={e.id}>
                      <b>{a.find(e.ref)?.name}</b>
                      <p>{e.body}</p>
                      <button
                        className="outline"
                        onClick={() => a.push("edit", e.ref)}
                      >
                        Cập nhật thông tin
                      </button>
                      <button
                        className="chip"
                        onClick={() =>
                          a.post("decide", e.id, false, "Đã xử lý")
                        }
                      >
                        Đóng góp ý
                      </button>
                    </div>
                  ))}
                </>
              )}
              <h3>Quán đóng góp ({a.of("submission").length})</h3>
              {a.of("submission").map((e) => (
                <div key={e.id} className="note stack">
                  <b>
                    {e.body.name} · {e.body.address}, {e.body.area}
                  </b>
                  <small>
                    {e.body.lat}, {e.body.lng} · {e.body.open} – {e.body.close}{" "}
                    · {e.body.min}k – {e.body.max}k
                  </small>
                  <p>{e.body.description}</p>
                  <small>
                    {[...e.body.drinks, ...e.body.tags, ...e.body.links].join(
                      " · ",
                    )}
                  </small>
                  <div className="line wrap">
                    {e.body.photos.map((u: string) => (
                      <button key={u} onClick={() => a.push("photo", u)}>
                        <img src={u} alt="" width="76" height="70" />
                      </button>
                    ))}
                  </div>
                  {decide(e.id)}
                </div>
              ))}
              <small>
                Trước khi duyệt quyền quản lý, hãy đối chiếu thông tin qua kênh
                công khai chính thức của quán.
              </small>
              <h3>Yêu cầu xác minh ({a.of("claim").length})</h3>
              {a.of("claim").map((e) => (
                <div key={e.id} className="note stack">
                  <b>
                    {a.find(e.ref)?.name} · {a.profile(e.author).name}
                  </b>
                  <p>{e.body}</p>
                  {decide(e.id)}
                </div>
              ))}
              <h3>Quyền chủ quán</h3>
              {a.of("owner").map((e) => (
                <div className="between" key={e.id}>
                  {a.find(e.ref)?.name} · {a.profile(e.body).name}
                  <button
                    className="chip"
                    onClick={() => a.post("revoke", e.ref)}
                  >
                    Thu hồi
                  </button>
                </div>
              ))}
            </>
          )}
          {section === "Đánh giá" && (
            <>
              {firebaseMode && (
                <>
                  <h3>
                    Chờ đối chiếu hóa đơn ({a.of("pendingReview").length})
                  </h3>
                  <small>
                    Đối chiếu quán, món, ngày và mã đơn. Từ chối nếu bằng chứng
                    không rõ, có dấu hiệu chỉnh sửa hoặc ảnh công khai chứa dữ
                    liệu cá nhân. Không loại nhận xét chỉ vì chê quán.
                  </small>
                  {a.of("pendingReview").map((e) => (
                    <form
                      key={e.id}
                      className="note stack"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const data = new FormData(event.currentTarget);
                        await a.post(
                          "decide",
                          e.id,
                          { date: data.get("date"), order: data.get("order") },
                          "Đã duyệt đánh giá",
                        );
                      }}
                    >
                      <b>
                        {a.find(e.ref)?.name} · {e.body.drink}{" "}
                        {e.body.coffee ? "(cà phê)" : "(món khác)"}
                      </b>
                      <p>{e.body.text}</p>
                      <div className="line wrap">
                        {e.body.photos.map((u: string, i: number) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => a.push("photo", u)}
                          >
                            <img
                              src={u}
                              width="72"
                              height="72"
                              alt="Ảnh công khai"
                            />
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="outline"
                        onClick={() => a.push("photo", e.body.receipt)}
                      >
                        Xem hóa đơn riêng tư
                      </button>
                      <label>
                        Ngày trên hóa đơn
                        <input
                          type="date"
                          name="date"
                          required
                          max={new Date(Date.now() + 7 * 3600000)
                            .toISOString()
                            .slice(0, 10)}
                        />
                      </label>
                      <label>
                        Mã đơn để kiểm tra trùng
                        <input
                          required
                          name="order"
                          maxLength={80}
                          pattern=".*[a-zA-Z0-9].*"
                        />
                      </label>
                      <div className="between">
                        <button className="solid">
                          Duyệt và xóa ảnh hóa đơn
                        </button>
                        <button
                          type="button"
                          className="chip"
                          onClick={() =>
                            a.post("decide", e.id, false, "Đã từ chối")
                          }
                        >
                          Từ chối
                        </button>
                      </div>
                    </form>
                  ))}
                </>
              )}
              <h3>Báo cáo ({a.of("report").length})</h3>
              {a.of("report").map((e) => (
                <div key={e.id} className="note stack">
                  <p>{a.entry(e.ref)?.body.text}</p>
                  <b>Lý do báo cáo</b>
                  <p>{e.body}</p>
                  <div className="line">
                    {a.entry(e.ref) && (
                      <button
                        className="chip"
                        onClick={() => a.post("hidden", e.ref, true)}
                      >
                        Ẩn đánh giá
                      </button>
                    )}
                    <button
                      className="chip"
                      onClick={() => a.post("decide", e.id, false)}
                    >
                      Đóng báo cáo
                    </button>
                  </div>
                </div>
              ))}
              {a.of("review").map((e) => (
                <ReviewCard key={e.id} e={e} link moderate />
              ))}
            </>
          )}
          {section === "Thành viên" &&
            a.of("profile").map((e) => (
              <div className="between section" key={e.id}>
                <button onClick={() => a.push("person", e.author)}>
                  {e.body.name}
                </button>
                {e.author !== a.uid && (
                  <button
                    className="chip"
                    onClick={() =>
                      a.post("block", e.author, !a.entry("block:" + e.author))
                    }
                  >
                    {a.entry("block:" + e.author) ? "Mở khóa" : "Khóa đóng góp"}
                  </button>
                )}
              </div>
            ))}
        </div>
      </div>
    </Modal>
  );
}
export function Management() {
  const a = useApp(),
    { key, id = "" } = a.panel!;
  if (key === "admin" && a.me?.admin) return <Admin />;
  if (key === "gallery") return <GalleryManager id={id} />;
  if (key === "edit" || key === "submit")
    return <CafeForm id={id} submit={key === "submit"} />;
  if (key === "owner") return <Owner />;
  return (
    <Modal title="Địa điểm">
      <p>Quán này không còn trên bản đồ.</p>
    </Modal>
  );
}
