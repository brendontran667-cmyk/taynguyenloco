"use client";
import { useEffect, useState } from "react";
import {
  Leaf,
  Laptop,
  Heart,
  Camera,
  Sunset,
  Radio,
  BookOpen,
  CloudRain,
  Wallet,
  Dices,
  Smile,
  MapPin,
} from "lucide-react";
import { Modal, useApp } from "./store";
import { firebaseMode } from "./device";
import { type Cafe, normalize } from "./model";
import {
  moods,
  fitsMood,
  eligible,
  sample,
  signals,
  type Preferences,
  type Report,
} from "./discovery";

export function DiscoverButtons({ mood }: { mood: number }) {
  const a = useApp();
  return (
    <>
      <button className="chip pickMe" onClick={() => a.push("roulette")}>
        <Dices />
        Chọn giùm tui
      </button>
      <button
        className="chip feeling"
        style={
          mood < 0 ? {} : { background: moods[mood][4], color: moods[mood][3] }
        }
        onClick={() => a.push("mood")}
      >
        <Smile />
        {moods[mood]?.[0] || "Tâm trạng"}
      </button>
      {firebaseMode && (
        <button className="chip pulseLive" onClick={() => a.push("live")}>
          <Radio />
          Live{a.live.size ? " · " + a.live.size : ""}
        </button>
      )}
    </>
  );
}
export function MoodPanel({
  value,
  cafes,
  apply,
}: {
  value: number;
  cafes: Cafe[];
  apply: (m: number) => void;
}) {
  return (
    <Modal title="Mood Map">
      <div className="stack discover">
        <h3>Hôm nay bạn thấy thế nào?</h3>
        <p>
          Gợi ý theo mô tả, tiện ích và giá của quán trong kết quả tìm kiếm.
        </p>
        <div className="moodGrid">
          {moods.map(([title, sub, , color, background], i) => {
            const Icon = [
              Leaf,
              Laptop,
              Heart,
              Camera,
              Sunset,
              Radio,
              BookOpen,
              CloudRain,
              Wallet,
            ][i];
            return (
              <button
                key={title}
                style={{ color, background }}
                aria-pressed={value === i}
                onClick={() => apply(value === i ? -1 : i)}
              >
                <Icon />
                <strong>{title}</strong>
                <span>{sub}</span>
                <b>{cafes.filter((c) => fitsMood(c, i)).length} quán</b>
              </button>
            );
          })}
        </div>
        <button className="outline" onClick={() => apply(-1)}>
          Tất cả tâm trạng
        </button>
      </div>
    </Modal>
  );
}
const defaults: Preferences = {
  budget: 0,
  radius: 0,
  people: 1,
  mood: -1,
  unvisited: false,
  opened: false,
};
export function Roulette({
  show,
  mood,
}: {
  show: (id: string) => void;
  mood: number;
}) {
  const a = useApp(),
    [f, set] = useState({ ...defaults, mood }),
    [winner, win] = useState("");
  const [vote, start] = useState<{
    items: Cafe[];
    step: number;
    counts: number[];
  } | null>(null);
  const pool = a.cafes.filter((c) =>
    eligible(c, f, a.loc, a.visited, a.clock, a.live.get(c.id)),
  );
  useEffect(() => {
    if (!winner) return;
    const timer = setTimeout(
      () => show(winner),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 850,
    );
    return () => clearTimeout(timer);
  }, [winner]);
  function row(
    k: "budget" | "radius" | "people",
    label: string,
    values: number[],
    names: string[],
  ) {
    return (
      <div>
        <b>{label}</b>
        <div className="line wrap">
          {values.map((v, i) => (
            <button
              key={v}
              className="chip"
              aria-pressed={f[k] === v}
              onClick={() => set({ ...f, [k]: v })}
            >
              {names[i]}
            </button>
          ))}
        </div>
      </div>
    );
  }
  function choose(yes: boolean) {
    if (!vote) return;
    const { items, step, counts } = vote;
    const next = counts.map(
      (n, i) => n + Number(yes && i === step % items.length),
    );
    if (step + 1 < items.length * f.people)
      return start({ items, counts: next, step: step + 1 });
    const max = Math.max(...next);
    start(null);
    if (!max) return a.toast("Chưa ai thích quán nào. Thử nhóm quán khác nhé!");
    win(
      sample(
        items.filter((_, i) => next[i] === max),
        1,
      )[0].id,
    );
  }
  const current = vote && vote.items[vote.step % vote.items.length];
  return (
    <Modal title="Coffee Roulette">
      <div className="stack discover">
        {winner ? (
          <div className="diceSpin" role="status">
            <Dices />
            Đang chọn quán…
          </div>
        ) : vote && current ? (
          <>
            <h3>
              Bạn thứ {Math.floor(vote.step / vote.items.length) + 1} /{" "}
              {f.people}
            </h3>
            <p>
              Quán {(vote.step % vote.items.length) + 1} / {vote.items.length} ·
              Xem hết lượt rồi chuyển máy cho bạn kế tiếp. Nếu bằng phiếu, Lô Cồ
              sẽ bốc thăm.
            </p>
            <strong>{current.name}</strong>
            <p>
              {current.address} ·{" "}
              {current.min ? current.min + ".000đ trở lên" : "Chưa rõ giá"}
            </p>
            <p>{current.tags.join(" · ")}</p>
            <div className="line">
              <button className="outline" onClick={() => choose(false)}>
                Bỏ qua
              </button>
              <button className="solid" onClick={() => choose(true)}>
                <Heart />
                Thích
              </button>
            </div>
            <button className="text" onClick={() => start(null)}>
              Hủy bình chọn
            </button>
          </>
        ) : (
          <>
            <h3>Hôm nay đi đâu?</h3>
            <select
              aria-label="Tâm trạng"
              value={f.mood}
              onChange={(e) => set({ ...f, mood: +e.target.value })}
            >
              <option value={-1}>Tất cả tâm trạng</option>
              {moods.map(([name], i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
            {row(
              "budget",
              "Giá món thấp nhất",
              [0, 30, 50, 80],
              ["Bất kỳ", "≤ 30k", "≤ 50k", "≤ 80k"],
            )}
            {row(
              "radius",
              "Khoảng cách đường thẳng",
              [0, 1, 3, 5],
              ["Toàn vùng", "1 km", "3 km", "5 km"],
            )}
            {!!f.radius && !a.loc && (
              <button className="outline" onClick={() => a.locate()}>
                <MapPin />
                Dùng vị trí hiện tại
              </button>
            )}
            {row(
              "people",
              "Đi mấy người?",
              [1, 2, 3, 4, 5, 6],
              ["Một mình", "2", "3", "4", "5", "6"],
            )}
            {f.people > 2 && (
              <p>
                Ưu tiên quán có sân vườn, phù hợp gặp gỡ hoặc đang báo còn nhiều
                bàn. Hãy hỏi quán để chắc chắn có chỗ.
              </p>
            )}
            <div className="line wrap">
              <button
                className="chip"
                aria-pressed={f.unvisited}
                onClick={() => set({ ...f, unvisited: !f.unvisited })}
              >
                Chưa ghé
              </button>
              <button
                className="chip"
                aria-pressed={f.opened}
                onClick={() => set({ ...f, opened: !f.opened })}
              >
                Đang mở cửa
              </button>
              <button className="text" onClick={() => set(defaults)}>
                Đặt lại
              </button>
            </div>
            <p aria-live="polite">
              {f.radius && !a.loc
                ? "Cần vị trí để tính khoảng cách."
                : pool.length
                  ? pool.length +
                    " quán phù hợp trong vùng · Bỏ qua quán đang báo hết bàn."
                  : "Chưa có quán phù hợp. Thử nới điều kiện nhé."}
            </p>
            <button
              className="solid"
              disabled={!pool.length}
              onClick={() => win(sample(pool, 1)[0].id)}
            >
              <Dices />
              Chọn giùm tui
            </button>
            {f.people > 1 && (
              <button
                className="outline"
                disabled={!pool.length}
                onClick={() => {
                  const items = sample(pool, 4);
                  start({ items, step: 0, counts: items.map(() => 0) });
                }}
              >
                Bình chọn cùng nhóm trên máy này
              </button>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
function age(t: number, now: number) {
  const n = Math.floor((now - t) / 60000);
  return n > 0 ? n + " phút trước" : "Vừa xong";
}
export function LiveBadge({ c }: { c: Cafe }) {
  const a = useApp(),
    e = a.live.get(c.id);
  return e ? (
    <span className="liveBadge" data-seats={e.body.seats}>
      <Radio size={15} />
      {signals.seats[e.body.seats]} · {age(e.created, a.clock)}
    </span>
  ) : null;
}
export function LivePanel() {
  const a = useApp(),
    [q, set] = useState("");
  const time = (c: Cafe) => a.live.get(c.id)?.created || 0;
  const list = a.cafes
    .filter((c) => normalize(c.name + c.address).includes(normalize(q)))
    .sort((a, b) => time(b) - time(a));
  return (
    <Modal title="Lô Cồ Live">
      <div className="stack discover">
        <h3>
          {a.live.size
            ? a.live.size + " quán vừa cập nhật"
            : "Chưa có tin trong 45 phút qua"}
        </h3>
        <p>
          Chọn quán có tọa độ đã xác nhận để check-in GPS và chia sẻ tình hình
          bàn trống, tiếng ồn và tiện ích với mọi người.
        </p>
        <input
          type="search"
          placeholder="Tìm tên quán, địa chỉ"
          aria-label="Tìm quán Live"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        {!list.length && <p>Không tìm thấy quán.</p>}
        <div>
          {list.map((c) => (
            <button
              key={c.id}
              className="liveRow"
              onClick={() => a.details(c.id)}
            >
              <b>{c.name}</b>
              <small>
                {c.address}
                {c.approx ? " · Chờ xác nhận tọa độ" : " · Có check-in GPS"}
              </small>
              <LiveBadge c={c} />
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
const titles = {
  seats: "Bàn trống",
  sound: "Âm thanh",
  wifi: "Wi-Fi",
  power: "Ổ cắm",
  parking: "Đỗ xe",
};
import { gpsNotice, missingPin } from "./gps";
const keys = Object.keys(titles) as (keyof Report)[];
export function LiveSection({ c }: { c: Cafe }) {
  const a = useApp(),
    e = a.live.get(c.id),
    own = a.mine("live").find((x) => x.ref === c.id);
  const [open, toggle] = useState(false),
    [busy, wait] = useState(false);
  const [form, set] = useState<Partial<Report>>({
    sound: "unknown",
    wifi: "unknown",
    power: "unknown",
    parking: "unknown",
  });
  if (!firebaseMode) return null;
  async function send(body: unknown) {
    wait(true);
    try {
      if (
        await a.post(
          "live",
          c.id,
          body,
          body ? "Đã check-in GPS và đăng tin Live" : "Đã gỡ tin Live",
        )
      ) {
        if (body && !a.visited.includes(c.id)) a.toggle(c, "visited");
        toggle(false);
      }
    } finally {
      wait(false);
    }
  }
  return (
    <section className="discover liveCard">
      <div className="line">
        <Radio />
        <strong>Lô Cồ Live</strong>
      </div>
      {e ? (
        <>
          <LiveBadge c={c} />
          <p>
            {e.owner ? "Chủ quán" : "Khách check-in GPS"} ·{" "}
            {keys
              .slice(1)
              .map((k) => (signals[k] as Record<string, string>)[e.body[k]])
              .filter(Boolean)
              .join(" · ") || "Chỉ cập nhật bàn trống"}
          </p>
        </>
      ) : (
        <p>Chưa có cập nhật trong 45 phút qua.</p>
      )}
      {open ? (
        <div className="stack">
          <p>
            Tin công khai hiển thị 45 phút. Chỉ chọn những gì bạn quan sát được.
          </p>
          {c.approx ? (
            <p>{missingPin}</p>
          ) : (
            <>
              <p>
                {gpsNotice} Bán kính 75 m tính cả sai số, độ chính xác tối đa 30
                m.
              </p>
              {keys.map((k) => (
                <div key={k}>
                  <b>
                    {titles[k]}
                    {k === "seats" ? " *" : ""}
                  </b>
                  <div className="line wrap">
                    {Object.entries(signals[k]).map(([v, label]) => (
                      <button
                        key={v}
                        className="chip"
                        aria-pressed={form[k] === v}
                        onClick={() =>
                          set({
                            ...form,
                            [k]: form[k] === v && k !== "seats" ? "unknown" : v,
                          })
                        }
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button
                className="solid"
                disabled={
                  busy ||
                  !form.seats ||
                  (!!own && a.clock - own.created < 30000)
                }
                onClick={() => send(form)}
              >
                {busy
                  ? "Đang xác thực vị trí…"
                  : own && a.clock - own.created < 30000
                    ? "Chờ 30 giây giữa hai lần đăng"
                    : "Check-in GPS và đăng tin"}
              </button>
            </>
          )}
          <button
            className="text"
            disabled={busy}
            onClick={() => toggle(false)}
          >
            Hủy
          </button>
        </div>
      ) : (
        <div className="line wrap">
          {c.approx ? (
            <p>{missingPin}</p>
          ) : (
            <button className="chip" onClick={() => a.auth() && toggle(true)}>
              <MapPin />
              {a.me ? "Cập nhật bằng GPS" : "Đăng nhập để check-in GPS"}
            </button>
          )}
          {own && (
            <button
              className="text"
              disabled={busy}
              onClick={() => send(false)}
            >
              Gỡ tin của tôi
            </button>
          )}
        </div>
      )}
    </section>
  );
}
