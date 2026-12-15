"use client";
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
import { deviceMode } from "./device";
import { Management } from "./management";
const date = (n: number) =>
  new Date(n).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
function Gallery({ c }: { c: Cafe }) {
  const a = useApp(),
    [slide, set] = useState(0);
  const photos = c.photos?.length ? c.photos : ["/favicon.svg"];
  const next = (n: number) => set((slide + n + photos.length) % photos.length);
  return (
    <div className="gallery">
      <button onClick={() => a.push("photo", photos[slide])}>
        <img src={photos[slide]} alt={c.name} />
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
                key={u}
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
            <small>{s}</small>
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
function Detail({ c, onMap }: { c: Cafe; onMap: (id: string) => void }) {
  const a = useApp(),
    saved = a.saved.includes(c.id),
    visited = a.visited.includes(c.id),
    checked = a.has("check", c.id);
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
        <div className="between">
          <div className="line wrap">
            <Stars n={c.rating} />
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
        <button className="text" onClick={() => onMap(c.id)}>
          <MapPin size={18} />
          {c.address}, {c.area}
          {c.area === "Buôn Ma Thuột" ? "" : ", Buôn Ma Thuột"}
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
        <div className="line wrap">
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
            onClick={async () => {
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
            }}
          >
            <Camera />
            {checked
              ? "Gỡ check-in"
              : deviceMode
                ? "Check-in"
                : "Check-in công khai"}
          </button>
        </div>
        <p>{c.description}</p>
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
            ? "Điểm tổng hợp từ nguồn tham khảo và đánh giá trên trang."
            : ""}
        </small>
        {(c.source || sources.length > 0) && (
          <div className="sources line wrap">
            {c.source && (
              <a href={c.source} target="_blank" rel="noreferrer">
                Nguồn thông tin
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
            onClick={() => a.auth() && a.push("claim", c.id)}
          >
            <Store size={18} />
            Tôi là chủ quán này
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
    [busy, pending] = useState(false);
  return (
    <Modal title="Viết đánh giá">
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (scores.includes(0))
            return a.toast("Hãy chọn điểm cho cả 5 tiêu chí.");
          pending(true);
          if (
            await a.post(
              "review",
              id,
              {
                scores,
                photos,
                text: new FormData(e.currentTarget).get("text"),
              },
              "Đã đăng đánh giá",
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
        {criteria.map((c, i) => (
          <div className="between rate" key={c}>
            {c}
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
          maxLength={2500}
        />
        <Photos urls={photos} change={change} />
        <button className="solid" disabled={busy}>
          {deviceMode ? "Lưu đánh giá" : "Đăng đánh giá"}
        </button>
      </form>
    </Modal>
  );
}
function Feed({ person, mine = false }: { person?: string; mine?: boolean }) {
  const a = useApp(),
    [following, set] = useState(false);
  const records = a.entries.filter(
    (e) =>
      (!person || e.author === person) &&
      (!following || a.has("follow", e.author)) &&
      ((["check", "review", "cafe"].includes(e.kind) &&
        !a.entry("hidden:" + e.id) &&
        a.find(e.ref)) ||
        (["collection", "tour"].includes(e.kind) && e.body.shared) ||
        (mine && ["claim", "submission"].includes(e.kind))),
  );
  const people = a.of("profile").filter((e) => e.author !== a.uid && !person);
  return (
    <Modal
      title={
        mine ? "Đóng góp của tôi" : person ? "Hồ sơ thành viên" : "Cộng đồng"
      }
    >
      <div className="stack">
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
            <div className="line" hidden={deviceMode}>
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
          <div className="note">
            <p>
              {following
                ? "Chưa có hoạt động từ người bạn theo dõi."
                : "Chưa có hoạt động. Bạn có thể đóng góp một quán hoặc chia sẻ trải nghiệm sau khi ghé."}
            </p>
            <button
              className="outline pad"
              onClick={() => a.auth() && a.push("submit")}
            >
              <Plus />
              Thêm quán
            </button>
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
                <button className="text" onClick={() => a.push("shared", e.id)}>
                  Đã chia sẻ {e.kind === "tour" ? "hành trình" : "bộ sưu tập"}{" "}
                  {e.body.title}
                </button>
              ) : e.kind === "submission" || e.kind === "claim" ? (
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
    return <Feed person={key === "mine" ? a.uid : id} mine={key === "mine"} />;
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
  if (key === "profile")
    return (
      <Modal title="Hồ sơ của tôi">
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await a.post(
                "profile",
                "",
                Object.fromEntries(new FormData(e.currentTarget)),
                "Đã lưu hồ sơ",
              )
            )
              a.back();
          }}
        >
          <label>
            Tên hiển thị
            <input
              name="name"
              required
              defaultValue={a.profile(a.uid).name}
              maxLength={55}
            />
          </label>
          <label>
            Giới thiệu
            <textarea
              maxLength={250}
              name="bio"
              defaultValue={a.profile(a.uid).bio}
            />
          </label>
          <button className="solid">Lưu hồ sơ</button>
        </form>
      </Modal>
    );
  if (["report", "response", "claim"].includes(key)) {
    const [title, help] =
      key === "report"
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
            maxLength={key === "report" ? 500 : key === "claim" ? 800 : 1300}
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
