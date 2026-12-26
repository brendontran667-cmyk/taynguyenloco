"use client";
import { region, brand } from "./region";

import { CoffeeCup, Album } from "./coffee-art";
import { Taste } from "./taste";
import { useState } from "react";
import {
  X,
  Heart,
  Star,
  Check,
  Flag,
  MapPin,
  Route,
  Navigation,
  Clock3,
  Globe,
  BookmarkPlus,
  Share2,
  MapPinned,
  ThumbsUp,
  MessageCircle,
  UserPlus,
  SquarePen,
  Store,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Camera,
  CheckCheck,
  Trash2,
  Plus,
  Image,
} from "lucide-react";
import { useApp, Modal, Photos, Select, Stars, Sharing } from "./store";
import { GroupForm, Shared, AddTo } from "./journeys";
import {
  type Cafe,
  type Review,
  type Entry,
  criteria,
  isOpen,
  mean,
  google,
} from "./model";
import { photographs } from "./photographs";
import { firebaseMode, deviceMode } from "./device";
import { Management } from "./management";
const date = (n: number) =>
  new Date(n).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
function Gallery({ c }: { c: Cafe }) {
  const a = useApp(),
    [index, set] = useState(0);
  const community = a
    .reviews(c.id)
    .filter((e) => e.body.approved)
    .flatMap((e) => e.body.photos);
  const gallery = [
    ...(c.photos || []).filter(
      (u) => !community.length || !u.endsWith("illustration.svg"),
    ),
    ...community,
  ];
  const photos = gallery.length ? gallery : ["/favicon.svg"];
  const slide = index % photos.length;
  const next = (n: number) => set((slide + n + photos.length) % photos.length);
  return (
    <div className="gallery">
      <button
        className="mainPhoto"
        aria-label={"Phóng to ảnh " + (slide + 1)}
        onClick={() => a.push("photo", photos[slide])}
      >
        <img key={slide} src={photos[slide]} alt={c.name} />
        <span className="photoArea">
          <MapPin size={15} />
          {c.area}
        </span>
        {photos.length > 1 && (
          <span className="photoCount" aria-live="polite">
            <Image size={15} />
            {slide + 1} / {photos.length}
          </span>
        )}
      </button>
      {photos.length > 1 && (
        <>
          <button
            className="round left"
            title="Ảnh trước"
            onClick={() => next(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="round right"
            title="Ảnh tiếp"
            onClick={() => next(1)}
          >
            <ChevronRight />
          </button>
          <div className="thumbs">
            {photos.map((u, i) => (
              <button
                key={i}
                aria-pressed={slide === i}
                className={slide === i ? "current" : ""}
                onClick={() => set(i)}
              >
                <img src={u} alt={"Ảnh " + (i + 1)} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function Reviewer({ id }: { id: string }) {
  const a = useApp(),
    name = a.profile(id).name,
    followed = a.has("follow", id);
  return (
    <div className="between">
      <div className="line">
        <b className="avatar">{name[0]?.toUpperCase()}</b>
        <button onClick={() => a.push("person", id)}>
          <b>{name}</b>
        </button>
      </div>
      {id !== a.uid && (
        <button
          className={"chip " + (followed ? "chosen" : "")}
          onClick={() => a.post("follow", id, !followed)}
        >
          {followed ? <Check /> : <UserPlus />}
          {followed ? "Đang theo dõi" : "Theo dõi"}
        </button>
      )}
    </div>
  );
}
export function ReviewCard({
  e,
  link = false,
  moderate = false,
}: {
  e: Entry<Review>;
  link?: boolean;
  moderate?: boolean;
}) {
  const a = useApp(),
    [remove, ask] = useState(false),
    liked = a.has("like", e.id),
    reply = a.entry("response:" + e.id),
    hidden = !!a.entry("hidden:" + e.id);
  return (
    <div className="review stack">
      <Reviewer id={e.author} />
      <div className="line wrap">
        <Stars n={mean(e.body.scores)} />
        <small>{date(e.created)}</small>
        {link && (
          <button className="text" onClick={() => a.details(e.ref)}>
            {a.find(e.ref)?.name}
          </button>
        )}
      </div>
      {e.body.approved && (
        <span className="approved">Đã đối chiếu hóa đơn · {e.body.drink}</span>
      )}
      <p>{e.body.text}</p>
      <div className="line wrap">
        {e.body.photos.map((u) => (
          <button key={u} onClick={() => a.push("photo", u)}>
            <img width="90" height="80" src={u} alt="Ảnh từ người đánh giá" />
          </button>
        ))}
      </div>
      <details>
        <summary>Điểm từng tiêu chí</summary>
        {criteria.map((s, i) => (
          <div className="between pad" key={s}>
            <small>{i === 0 && e.body.coffee ? "Vị cà phê" : s}</small>
            <Stars n={e.body.scores[i]} />
          </div>
        ))}
      </details>
      <div className="line wrap">
        <button className="chip" onClick={() => a.post("like", e.id, !liked)}>
          <ThumbsUp fill={liked ? "currentColor" : "none"} />{" "}
          {a.of("like", e.id).length}
        </button>
        {a.uid !== e.author ? (
          <button
            className="chip"
            onClick={() => a.auth() && a.push("report", e.id)}
          >
            <Flag />
            {a.has("report", e.id) ? "Đã báo cáo" : "Báo cáo"}
          </button>
        ) : (
          <button
            className="chip"
            onClick={() => (remove ? a.post("remove", e.id) : ask(true))}
          >
            <Trash2 />
            {remove ? "Xác nhận xóa" : "Xóa"}
          </button>
        )}
        {a.entry("owner:" + e.ref)?.body === a.uid && (
          <button className="chip" onClick={() => a.push("response", e.id)}>
            <MessageCircle />
            Phản hồi
          </button>
        )}
        {moderate && (
          <button
            className="chip"
            onClick={() => a.post("hidden", e.id, !hidden)}
          >
            {hidden ? "Hiện lại" : "Ẩn đánh giá"}
          </button>
        )}
      </div>
      {reply && (
        <div className="note">
          <b>Phản hồi từ chủ quán</b>
          <p>{reply.body}</p>
        </div>
      )}
    </div>
  );
}
import { gpsNotice, missingPin } from "./gps";
import { LiveSection } from "./discovery-ui";
function Detail({ c, onMap }: { c: Cafe; onMap: (id: string) => void }) {
  const a = useApp(),
    saved = a.saved.includes(c.id),
    visited = a.visited.includes(c.id),
    checked = a.has("check", c.id);
  const [checking, checkBusy] = useState(false);
  const [s, sort] = useState("Mới nhất");
  const reviews = a
    .reviews(c.id)
    .sort((x, y) =>
      s === "Điểm cao"
        ? mean(y.body.scores) - mean(x.body.scores)
        : s === "Điểm thấp"
          ? mean(x.body.scores) - mean(y.body.scores)
          : s === "Hữu ích"
            ? a.of("like", y.id).length - a.of("like", x.id).length
            : y.created - x.created,
    );
  const sources = [...new Set(photographs[c.id]?.sources || [])];
  return (
    <Modal title={c.name} wide>
      <div className="stack detail">
        <Gallery c={c} />
        <section className="coffeeScore">
          <div className="between">
            <div className="line wrap">
              <b>Điểm Lô Cồ</b>
              {c.rating ? <Stars n={c.rating} /> : <span>—</span>}
              <small>({c.count.toLocaleString("vi")} đánh giá)</small>
              <b>
                {c.max ? c.min + ".000 – " + c.max + ".000 đ" : "Chưa rõ giá"}
              </b>
            </div>
            <div className="line">
              <button
                className={"round " + (saved ? "liked" : "")}
                onClick={() => a.toggle(c)}
                title="Lưu quán"
              >
                <Heart fill={saved ? "currentColor" : "none"} />
              </button>
              <button
                title="Chia sẻ quán"
                className="round"
                onClick={() => a.share("detail", c.id)}
              >
                <Share2 />
              </button>
            </div>
          </div>
          <Taste c={c} />
          <details>
            <summary>Cách tính điểm</summary>
            <p>
              Điểm Lô Cồ là trung bình 5 tiêu chí của mỗi khách, sau đó lấy
              trung bình các khách. Thanh vị cà phê chỉ dùng điểm vị của món cà
              phê trên hóa đơn đã được quản trị viên đối chiếu. Mỗi tài khoản có
              một lượt cho mỗi quán. Không tính chủ quán, tài khoản bị khóa hoặc
              nhận xét bị ẩn.
            </p>
          </details>
        </section>
        <LiveSection c={c} />
        {a.entry("owner:" + c.id) && (
          <b className="approved">Đã xác minh chủ quán</b>
        )}
        {a.entry("places:" + c.id) && (
          <a
            className="text"
            target="_blank"
            rel="noreferrer"
            href={
              "https://www.google.com/maps/search/?api=1&query=" +
              encodeURIComponent(c.name) +
              "&query_place_id=" +
              encodeURIComponent(a.entry("places:" + c.id)!.body)
            }
          >
            Xem thông tin trên Google Maps
          </a>
        )}
        <button className="text" onClick={() => onMap(c.id)}>
          <MapPin size={18} />
          {c.address}, {c.area}
          {c.area === region.city ? "" : ", " + region.city}
        </button>
        <div className="line wrap">
          <Clock3 size={18} />
          {!c.open
            ? "Chưa rõ giờ mở cửa"
            : c.open === c.close
              ? "24 giờ"
              : c.open + " – " + c.close}{" "}
          <strong className={isOpen(c, Date.now()) ? "open" : "closed"}>
            {!c.open
              ? ""
              : isOpen(c, Date.now())
                ? "Đang mở cửa"
                : "Đã đóng cửa"}
          </strong>
        </div>
        <div className="line wrap">
          <a
            className="solid"
            href={google([c])}
            target="_blank"
            rel="noreferrer"
          >
            <Navigation />
            Chỉ đường
          </a>
          <button className="outline" onClick={() => onMap(c.id)}>
            <MapPinned />
            Bản đồ
          </button>
          <button
            className="outline"
            onClick={() => a.auth() && a.push("add-tour", c.id)}
          >
            <Route />
            Thêm vào hành trình
          </button>
        </div>
        <div className="line wrap cafeActions">
          <button
            className="chip"
            onClick={() => a.auth() && a.push("add-collection", c.id)}
          >
            <BookmarkPlus />
            Bộ sưu tập
          </button>
          <button
            className={"chip " + (visited ? "chosen" : "")}
            onClick={() => a.toggle(c, "visited")}
          >
            <CheckCheck />
            Đã ghé
          </button>
          <button
            className={"chip " + (checked ? "chosen" : "")}
            disabled={checking}
            onClick={async () => {
              if (firebaseMode && !checked) {
                if (c.approx) return a.toast(missingPin);
                if (
                  !a.auth() ||
                  !window.confirm(gpsNotice + " Tiếp tục check-in GPS?")
                )
                  return;
              }
              checkBusy(true);
              try {
                if (
                  (await a.post(
                    "check",
                    c.id,
                    !checked,
                    checked
                      ? "Đã gỡ check-in"
                      : deviceMode
                        ? "Đã check-in"
                        : "Đã check-in công khai",
                  )) &&
                  !visited &&
                  !checked
                )
                  a.toggle(c, "visited");
              } finally {
                checkBusy(false);
              }
            }}
          >
            <Camera />
            {checking
              ? "Đang xác thực…"
              : checked
                ? "Gỡ check-in"
                : deviceMode
                  ? "Check-in"
                  : firebaseMode
                    ? "Check-in GPS"
                    : "Check-in công khai"}
          </button>
        </div>
        {c.description && (
          <section className="story">
            <h3>Về quán</h3>
            <p>{c.description}</p>
          </section>
        )}
        {c.menu && (
          <details>
            <summary>Thực đơn và giá</summary>
            <p className="multiline">{c.menu}</p>
          </details>
        )}
        {c.promotion &&
          c.promoUntil &&
          c.promoUntil >=
            new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) && (
            <div className="note">
              <b>Ưu đãi đến {c.promoUntil.split("-").reverse().join("/")}</b>
              <p>{c.promotion}</p>
            </div>
          )}
        {firebaseMode && (
          <button
            className="text"
            disabled={a.has("correction", c.id)}
            onClick={() => a.auth() && a.push("correction", c.id)}
          >
            {a.has("correction", c.id)
              ? "Đã gửi góp ý"
              : "Góp ý thông tin hoặc báo quán đã đóng"}
          </button>
        )}
        {c.drinks.length > 0 && (
          <>
            <h3>Món đặc trưng</h3>
            <div className="tags">
              {c.drinks.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </>
        )}
        <h3>Không gian và tiện ích</h3>
        <div className="tags">
          {c.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="line wrap">
          {c.links.map((u) => (
            <a
              className="chip"
              key={u}
              target="_blank"
              rel="noreferrer"
              href={u}
            >
              <Globe />
              {u.includes("facebook.com")
                ? "Facebook"
                : u.includes("notes.tiktok.com")
                  ? "TikTok Notes"
                  : u.includes("instagram.com")
                    ? "Instagram"
                    : "Website"}
            </a>
          ))}
        </div>
        <small>
          {c.approx ? "Ghim gần đúng. Hãy đối chiếu địa chỉ khi đi. " : ""}Giờ
          mở cửa, thực đơn, tiện ích và giá mang tính tham khảo.{" "}
          {c.verifiedRating
            ? "Điểm tham khảo bên ngoài " +
              c.referenceRating?.toFixed(1) +
              "/5 (" +
              c.referenceCount +
              " lượt), không tính vào điểm Lô Cồ."
            : ""}
        </small>
        {(c.source || c.pinSource || sources.length > 0) && (
          <div className="sources line wrap">
            {c.source &&
              c.source !== c.pinSource &&
              !c.source.startsWith("https://www.openstreetmap.org/") && (
                <a href={c.source} target="_blank" rel="noreferrer">
                  Nguồn thông tin
                </a>
              )}
            {(c.pinSource ||
              c.source?.startsWith("https://www.openstreetmap.org/")) &&
              !c.approx &&
              !a.entry("gps:" + c.id) && (
                <a
                  href={c.pinSource || c.source}
                  target="_blank"
                  rel="noreferrer"
                >
                  Tọa độ ·{" "}
                  {(c.pinSource || c.source).includes("wanderlog.com/")
                    ? "Wanderlog"
                    : "© OpenStreetMap contributors"}
                </a>
              )}
            {sources.map((url, i) => (
              <a key={url} href={url} target="_blank" rel="noreferrer">
                Nguồn ảnh {i + 1}
              </a>
            ))}
          </div>
        )}
        <div className="between section">
          <h3>Đánh giá trên Lô Cồ ({reviews.length})</h3>
          <button
            className="solid small"
            onClick={() => a.auth() && a.push("review", c.id)}
          >
            <SquarePen />
            Viết đánh giá
          </button>
        </div>
        {reviews.length ? (
          <>
            <Select
              label="Sắp xếp đánh giá"
              options={["Mới nhất", "Hữu ích", "Điểm cao", "Điểm thấp"]}
              value={s}
              change={sort}
            />
            {reviews.map((e) => (
              <ReviewCard key={e.id} e={e} />
            ))}
          </>
        ) : (
          <small>Chưa có nhận xét trên Lô Cồ. Bạn đã ghé quán này chưa?</small>
        )}
        {deviceMode && c.id.startsWith("personal-") && (
          <button className="outline" onClick={() => a.push("edit", c.id)}>
            Chỉnh sửa quán của tôi
          </button>
        )}
        {!deviceMode && !a.entry("owner:" + c.id) && (
          <button
            className="text section"
            disabled={a.has("claim", c.id)}
            onClick={() => a.auth() && a.push("claim", c.id)}
          >
            <Store size={18} />
            {a.has("claim", c.id)
              ? "Đang chờ xác minh chủ quán"
              : "Tôi là chủ quán này"}
          </button>
        )}
      </div>
    </Modal>
  );
}
function ReviewForm({ id }: { id: string }) {
  const a = useApp(),
    [scores, set] = useState([0, 0, 0, 0, 0]),
    [photos, change] = useState<string[]>([]),
    [busy, pending] = useState(false),
    [receipt, setReceipt] = useState<string[]>([]),
    [coffee, setCoffee] = useState(false);
  if (firebaseMode && a.me?.admin)
    return (
      <Modal title="Đánh giá Lô Cồ">
        <p>
          Tài khoản quản trị xét duyệt hóa đơn nên không tham gia chấm điểm.
        </p>
      </Modal>
    );
  const existing = a.mine("pendingReview").find((e) => e.ref === id);
  if (
    firebaseMode &&
    (!a.me?.verified ||
      a.entry("owner:" + id)?.body === a.uid ||
      a.has("review", id) ||
      existing)
  )
    return (
      <Modal title="Đánh giá Lô Cồ">
        <div className="stack">
          {!a.me?.verified ? (
            <>
              <p>Hãy xác minh email trước khi gửi nhận xét.</p>
              <button className="outline" onClick={() => a.push("user")}>
                Tài khoản
              </button>
            </>
          ) : existing ? (
            <>
              <p>Đang chờ đối chiếu hóa đơn. Bạn có thể rút lại và gửi lại.</p>
              <button
                className="outline"
                onClick={async () => {
                  if (await a.post("remove", existing.id)) a.back();
                }}
              >
                Rút đánh giá
              </button>
            </>
          ) : (
            <p>
              {a.has("review", id)
                ? "Bạn đã gửi đánh giá cho quán này."
                : "Chủ quán không được tự đánh giá."}
            </p>
          )}
        </div>
      </Modal>
    );
  return (
    <Modal title="Viết đánh giá">
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (firebaseMode && !receipt[0])
            return a.toast("Hãy thêm hóa đơn đã che thông tin cá nhân.");
          if (scores.includes(0))
            return a.toast("Hãy chọn điểm cho cả 5 tiêu chí.");
          pending(true);
          if (
            await a.post(
              firebaseMode ? "pendingReview" : "review",
              id,
              {
                scores,
                photos,
                ...(firebaseMode
                  ? {
                      coffee,
                      drink: String(
                        new FormData(e.currentTarget).get("drink"),
                      ).trim(),
                      receipt: receipt[0],
                    }
                  : {}),
                text: new FormData(e.currentTarget).get("text"),
              },
              firebaseMode ? "Đã gửi để đối chiếu hóa đơn" : "Đã đăng đánh giá",
            )
          )
            a.back();
          pending(false);
        }}
      >
        <b>{a.find(id)?.name}</b>
        {deviceMode && (
          <small>Đánh giá và ảnh chỉ được lưu trên thiết bị này.</small>
        )}
        {firebaseMode && (
          <>
            <label>
              Món đã gọi
              <input name="drink" required maxLength={90} />
            </label>
            <label className="inline">
              <input
                type="checkbox"
                checked={coffee}
                onChange={(e) => setCoffee(e.target.checked)}
              />{" "}
              Tôi đã uống cà phê tại đây
            </label>
          </>
        )}
        {criteria.map((c, i) => (
          <div className="between rate" key={c}>
            {i === 0 && coffee ? "Vị cà phê" : c}
            <span className="line">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-label={c + " " + n + " sao"}
                  onClick={() => set(scores.map((x, j) => (i === j ? n : x)))}
                >
                  <Star
                    size={22}
                    fill={scores[i] >= n ? "currentColor" : "none"}
                    className={scores[i] >= n ? "gold" : ""}
                  />
                </button>
              ))}
            </span>
          </div>
        ))}
        <textarea
          name="text"
          placeholder="Bạn đã gọi món gì? Điều gì khiến bạn nhớ đến quán?"
          required
          minLength={firebaseMode ? 15 : 1}
          maxLength={2500}
        />
        {firebaseMode && (
          <small>
            Ảnh công khai của món hoặc quán (tùy chọn). Không đăng hóa đơn ở
            đây.
          </small>
        )}
        <Photos urls={photos} change={change} max={firebaseMode ? 3 : 5} />
        {firebaseMode && (
          <div className="note stack">
            <b>Hóa đơn riêng tư</b>
            <small>
              Giữ tên quán, ngày, mã đơn và món. Che tên, số điện thoại, QR và
              thông tin thanh toán. Chỉ bạn và quản trị viên xem được. Ảnh bị
              xóa khi xử lý xong, mã băm ảnh đã duyệt được giữ để phát hiện
              trùng.
            </small>
            <Photos urls={receipt} change={setReceipt} max={1} />
          </div>
        )}
        <button className="solid" disabled={busy}>
          {firebaseMode
            ? "Gửi để xác minh"
            : deviceMode
              ? "Lưu đánh giá"
              : "Đăng đánh giá"}
        </button>
      </form>
    </Modal>
  );
}
function Feed({ person, mine = false }: { person?: string; mine?: boolean }) {
  const a = useApp(),
    [following, set] = useState(false),
    [kind, filter] = useState("");
  const records = a.entries.filter(
    (e) =>
      (!person || e.author === person) &&
      (!kind || kind === e.kind) &&
      (!following || a.has("follow", e.author)) &&
      ((["check", "review", "cafe"].includes(e.kind) &&
        !a.entry("hidden:" + e.id) &&
        a.find(e.ref)) ||
        (["collection", "tour"].includes(e.kind) && e.body.shared) ||
        (mine &&
          ["claim", "submission", "correction", "pendingReview"].includes(
            e.kind,
          ))),
  );
  const people = a.of("profile").filter((e) => e.author !== a.uid && !person);
  return (
    <Modal
      title={
        mine ? "Đóng góp của tôi" : person ? "Hồ sơ thành viên" : "Cộng đồng"
      }
    >
      <div className="stack feed">
        {!person && (
          <div className="gather">
            <div>
              <span className="eyebrow">{brand}</span>
              <h3>Chuyện bên ly cà phê</h3>
              <small>
                {a.of("check").length} check-in · {a.reviews().length} đánh giá
              </small>
            </div>
            <CoffeeCup />
          </div>
        )}
        {deviceMode && (
          <p className="note">
            Trên GitHub Pages, chỉ bạn thấy hoạt động lưu trong trình duyệt này.
            Chia sẻ bộ sưu tập và hành trình bằng liên kết.
          </p>
        )}
        {person ? (
          <>
            <Reviewer id={person} />
            <p>{a.profile(person).bio}</p>
          </>
        ) : (
          <>
            <div className="feedTabs" hidden={deviceMode}>
              <button
                className={"chip " + (!following ? "chosen" : "")}
                onClick={() => set(false)}
              >
                Mới nhất
              </button>
              <button
                className={"chip " + (following ? "chosen" : "")}
                onClick={() => a.auth() && set(true)}
              >
                Đang theo dõi
              </button>
            </div>
            <div className="feedKinds" aria-label="Loại hoạt động">
              {[
                ["", "Tất cả"],
                ["review", "Đánh giá"],
                ["check", "Check-in"],
                ["tour", "Hành trình"],
                ["collection", "Bộ sưu tập"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  aria-pressed={key === kind}
                  onClick={() => filter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            {!!people.length && (
              <details>
                <summary>Thành viên ({people.length})</summary>
                {people.map((e) => (
                  <div className="pad" key={e.id}>
                    <Reviewer id={e.author} />
                  </div>
                ))}
              </details>
            )}
          </>
        )}
        {!records.length && (
          <div className="note feedEmpty" key={kind + following}>
            <p>
              {kind
                ? "Chưa có hoạt động thuộc nhóm này."
                : following
                  ? "Chưa có hoạt động từ người bạn theo dõi."
                  : "Chưa có hoạt động. Bạn có thể đóng góp một quán hoặc chia sẻ trải nghiệm sau khi ghé."}
            </p>
            {kind ? (
              <button className="outline pad" onClick={() => filter("")}>
                Xem tất cả
              </button>
            ) : (
              <button
                className="outline pad"
                onClick={() => a.auth() && a.push("submit")}
              >
                <Plus />
                Thêm quán
              </button>
            )}
          </div>
        )}
        {records.map((e) =>
          e.kind === "review" ? (
            <ReviewCard key={e.id} e={e} link />
          ) : (
            <div className="section stack" key={e.id}>
              <Reviewer id={e.author} />
              <small>{date(e.created)}</small>
              {["collection", "tour"].includes(e.kind) ? (
                <button
                  className="tile sharedLink"
                  onClick={() => a.push("shared", e.id)}
                >
                  <Album ids={e.body.ids} />
                  <span>
                    Đã chia sẻ {e.kind === "tour" ? "hành trình" : "bộ sưu tập"}{" "}
                    <b>{e.body.title}</b>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ) : [
                  "submission",
                  "claim",
                  "correction",
                  "pendingReview",
                ].includes(e.kind) ? (
                <p>Chờ xác minh · {e.body.name || a.find(e.ref)?.name}</p>
              ) : (
                <button className="tile" onClick={() => a.details(e.ref)}>
                  <img
                    alt=""
                    src={a.find(e.ref)?.photos?.[0] || "/favicon.svg"}
                  />
                  <span>
                    {e.kind === "check" ? "Đã check-in" : "Đã cập nhật quán"}
                    <b>{a.find(e.ref)?.name}</b>
                  </span>
                </button>
              )}
            </div>
          ),
        )}
      </div>
    </Modal>
  );
}
export function Panels({ onMap }: { onMap: (id: string) => void }) {
  const a = useApp(),
    { key, id = "" } = a.panel!,
    c = a.find(id);
  if (key === "detail" && c) return <Detail c={c} onMap={onMap} />;
  if (key === "review") return <ReviewForm id={id} />;
  if (key === "collection" || key === "tour")
    return <GroupForm kind={key} id={id} />;
  if (key === "add-tour" || key === "add-collection")
    return <AddTo kind={key === "add-tour" ? "tour" : "collection"} id={id} />;
  if (key === "photo")
    return (
      <Modal title="Hình ảnh" wide>
        <img className="largePhoto" src={id} alt="Ảnh quán" />
      </Modal>
    );
  if (key === "shared") return <Shared id={id} />;
  if (key === "community" || key === "mine" || key === "person")
    return (
      <Feed
        key={key + id}
        person={key === "mine" ? a.uid : id}
        mine={key === "mine"}
      />
    );
  if (key === "login")
    return (
      <Modal title="Chào bạn đến với Lô Cồ">
        <p>
          Đăng nhập bằng ChatGPT để lưu bộ sưu tập, chia sẻ hành trình và viết
          đánh giá. Hồ sơ được tạo khi bạn lưu hoạt động đầu tiên.
        </p>
        <a
          className="solid pad"
          href={
            "/signin-with-chatgpt?return_to=" +
            encodeURIComponent(location.pathname + location.hash)
          }
          target="_top"
        >
          <LogIn />
          Tiếp tục với ChatGPT
        </a>
      </Modal>
    );
  if (key === "profile") return <EditProfile />;
  if (["report", "response", "claim", "correction"].includes(key)) {
    if (key === "claim" && firebaseMode && !a.me?.verified)
      return (
        <Modal title="Xác minh chủ quán">
          <button onClick={() => a.push("user")}>
            Xác minh email trong Tài khoản trước khi gửi yêu cầu.
          </button>
        </Modal>
      );
    const [title, help] =
      key === "correction"
        ? [
            "Góp ý cho " + a.find(id)?.name,
            "Mô tả thay đổi và nguồn đối chiếu. Chỉ bạn và quản trị viên xem được.",
          ]
        : key === "report"
          ? ["Báo cáo đánh giá", "Nội dung nào không phù hợp?"]
          : key === "response"
            ? ["Phản hồi của chủ quán", "Viết phản hồi công khai"]
            : [
                "Xác minh chủ quán",
                "Cho biết vai trò, cách liên hệ và đường dẫn công khai chứng minh quyền quản lý quán. Chỉ quản trị viên và bạn xem được nội dung này.",
              ];
    return (
      <Modal title={title}>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await a.post(
                key,
                id,
                new FormData(e.currentTarget).get("text"),
                "Đã gửi thành công",
              )
            )
              a.back();
          }}
        >
          <p>{help}</p>
          <textarea
            name="text"
            maxLength={
              key === "report"
                ? 500
                : ["claim", "correction"].includes(key)
                  ? 800
                  : 1300
            }
            required
            defaultValue={
              key === "response" ? a.entry("response:" + id)?.body : ""
            }
          />
          <button className="solid">Gửi</button>
        </form>
      </Modal>
    );
  }
  return <Management />;
}

function EditProfile() {
  const a = useApp(),
    p = a.profile(a.uid);
  const [name, setName] = useState<string>(p.name),
    [bio, setBio] = useState<string>(p.bio),
    [busy, wait] = useState(false);
  return (
    <Modal scenery title="Hồ sơ của tôi">
      <form
        className="stack profileEdit"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          if (
            await a.post(
              "profile",
              "",
              { name: name.trim(), bio: bio.trim() },
              "Đã lưu hồ sơ",
            )
          )
            a.back();
          wait(false);
        }}
      >
        <div className="memberBio">
          <span className="monogram" key={name.trim()[0]}>
            {name.trim()[0]?.toUpperCase() || "?"}
          </span>
          <div>
            <h3>{name.trim() || "Tên hiển thị"}</h3>
            <small>Hồ sơ công khai trong cộng đồng</small>
          </div>
        </div>
        <label>
          Tên hiển thị
          <input
            required
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={55}
            autoComplete="nickname"
          />
        </label>
        <label>
          Giới thiệu
          <textarea
            name="bio"
            maxLength={250}
            placeholder="Bạn thường uống cà phê thế nào?"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
          <small>{bio.length}/250</small>
        </label>
        <button className="solid" disabled={busy || !name.trim()}>
          <Check />
          {busy ? "Đang lưu…" : "Lưu hồ sơ"}
        </button>
      </form>
    </Modal>
  );
}
