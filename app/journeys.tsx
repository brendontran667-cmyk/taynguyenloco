"use client";
import { region } from "./region";

import { Trail, Album } from "./coffee-art";
import { useState } from "react";
import {
  ChevronUp,
  ChevronRight,
  ChevronLeft,
  Car,
  Footprints,
  Bike,
  ChevronDown,
  Clock3,
  Route,
  Bookmark,
  Plus,
  Trash2,
  MapPinned,
  Share2,
  Settings2,
  Check,
  MapPin,
  Copy,
} from "lucide-react";
import { type Entry, type Cafe, type Group, distance, google } from "./model";
import { deviceMode } from "./device";
import { useApp, Modal } from "./store";
type G = Entry<Group>;
export function Journeys({
  trip,
  legs,
}: {
  trip?: G;
  legs: { km: number; direct: boolean }[];
}) {
  const [mode, setMode] = useState<"driving" | "walking" | "bicycling">(
    "driving",
  );
  const speed = { driving: 20, walking: 4, bicycling: 12 }[mode];
  const a = useApp(),
    km = legs.reduce((s, l) => s + l.km, 0),
    mins = (n: number) => Math.max(1, Math.ceil((n * 60) / speed));
  const tile = (t: G) => (
    <button
      key={t.id}
      className="tile postcard"
      onClick={() => {
        a.setPin("");
        a.setRoute(t.id);
      }}
    >
      <img src={a.find(t.body.ids[0])?.photos?.[0] || "/hills.svg"} alt="" />
      <Trail />
      <span>
        <b>{t.body.title}</b>
        <small>
          {t.body.ids.length} điểm dừng
          {t.body.times[0] ? " · " + t.body.times[0] : ""}
        </small>
      </span>
      <ChevronRight />
    </button>
  );
  if (!trip)
    return (
      <div className="scroll stack journey" key="index">
        <button className="solid" onClick={() => a.auth() && a.push("tour")}>
          <Plus />
          Tạo hành trình
        </button>
        {a.savedTours.length > 0 && (
          <>
            <h3>Hành trình của tôi</h3>
            {a.savedTours.map(tile)}
          </>
        )}
        <h3>Hành trình gợi ý</h3>
        {a.suggested.map(tile)}
      </div>
    );
  const cafes = trip.body.ids.map(a.find).filter(Boolean) as Cafe[];
  const suggested = trip.author === "";
  return (
    <div className="scroll stack journey itinerary" key={trip.id}>
      <div className="between">
        <button
          onClick={() => {
            a.setRoute("");
            a.setPin("");
          }}
        >
          <ChevronLeft size={16} />
          Tất cả hành trình
        </button>
        <button
          className="chip"
          onClick={() => a.auth() && a.push("tour", trip.id)}
        >
          {suggested ? <Copy /> : <Settings2 />}
          {suggested ? "Tạo bản riêng" : "Chỉnh sửa"}
        </button>
      </div>
      <h2>{trip.body.title}</h2>
      <div className="vehicles" role="group" aria-label="Phương tiện">
        {(
          [
            ["driving", "Xe cơ giới", Car],
            ["walking", "Đi bộ", Footprints],
            ["bicycling", "Xe đạp", Bike],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      <div className="line tripStats" aria-live="polite" key={mode}>
        <Route size={18} />
        {cafes.length} điểm · {distance(km)} ·{" "}
        {legs.reduce((s, l) => s + mins(l.km), 0)} phút dự kiến
      </div>
      {cafes.map((c, i) => (
        <div
          className="waypoint"
          key={c.id}
          style={{ animationDelay: i * 65 + "ms" }}
        >
          <button className="tile" onClick={() => a.details(c.id)}>
            <strong className="number">{i + 1}</strong>
            <img src={c.photos?.[0] || "/favicon.svg"} alt="" />
            <span>
              <small>{trip.body.times[trip.body.ids.indexOf(c.id)]}</small>
              <b>{c.name}</b>
              <small>{c.address}</small>
            </span>
          </button>
          {legs[i] && (
            <small className="leg">
              <Clock3 size={15} />
              {distance(legs[i].km)} · {mins(legs[i].km)} phút
              {legs[i].direct ? " · đường thẳng" : ""}
            </small>
          )}
        </div>
      ))}
      {cafes.length > 0 && (
        <div className="line wrap">
          <a
            className="solid"
            target="_blank"
            rel="noreferrer"
            href={google(cafes, mode)}
          >
            <MapPinned />
            Chỉ đường
          </a>
          <button
            className="outline"
            onClick={() =>
              trip.body.shared
                ? a.share("shared", trip.id)
                : a.push("tour", trip.id)
            }
          >
            <Share2 />
            {trip.body.shared ? "Chia sẻ" : "Cài đặt chia sẻ"}
          </button>
        </div>
      )}
      {cafes.length > 1 && (
        <details>
          <summary>Chỉ đường từng chặng</summary>
          {cafes.slice(1).map((c, i) => (
            <a
              className="chip"
              key={c.id}
              target="_blank"
              rel="noreferrer"
              href={google([cafes[i], c], mode)}
            >
              {cafes[i].name} → {c.name}
            </a>
          ))}
        </details>
      )}
      <small>
        Ước tính với tốc độ {speed} km/h. Kiểm tra giao thông và đường một chiều
        trên Google Maps trước khi đi.
      </small>
    </div>
  );
}
export function GroupForm({
  kind,
  id,
}: {
  kind: "tour" | "collection";
  id?: string;
}) {
  const a = useApp(),
    original: G | undefined =
      a.entry(id || "") || a.suggested.find((t) => t.id === id);
  const editing = original && original.author === a.uid;
  const tour = kind === "tour",
    noun = tour ? "hành trình" : "bộ sưu tập";
  const initial = original?.body || {
    title: "",
    ids: [],
    times: [],
    shared: false,
  };
  const [g, update] = useState<Group>({
    ...initial,
    shared: editing ? initial.shared : false,
  });
  const [remove, ask] = useState(false),
    [busy, setBusy] = useState(false);
  const toggle = (c: Cafe) => {
    const i = g.ids.indexOf(c.id),
      add = i < 0;
    if (tour && add && g.ids.length >= 10)
      return a.toast("Tối đa 10 quán trong một hành trình.");
    const time =
      String(
        Math.min(23, Number(g.times.at(-1)?.split(":")[0] || 6) + 2),
      ).padStart(2, "0") + ":00";
    update({
      ...g,
      ids: add ? [...g.ids, c.id] : g.ids.filter((v) => v !== c.id),
      times: !tour
        ? []
        : add
          ? [...g.times, time]
          : g.times.filter((_, idx) => idx !== i),
    });
  };
  function move(i: number, j: number) {
    const ids = [...g.ids];
    [ids[i], ids[j]] = [ids[j], ids[i]];
    update({ ...g, ids });
  }
  return (
    <Modal title={(editing ? "Sửa " : "Tạo ") + noun}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (tour && g.ids.length === 0)
            return a.toast("Chọn ít nhất một điểm dừng.");
          setBusy(true);
          const ok = await a.post(kind, editing ? id : "", g, "Đã lưu " + noun);
          setBusy(false);
          if (ok) {
            a.back();
            if (!editing && tour && a.tab === "tour") a.setRoute("");
          }
        }}
      >
        <div className="editAlbum">
          <Album ids={g.ids} />
          <b>
            {g.ids.length} {tour ? "điểm dừng" : "quán đã chọn"}
          </b>
          {tour ? <Trail /> : <Bookmark />}
        </div>
        <label>
          Tên {noun}
          <input
            required
            maxLength={90}
            value={g.title}
            onChange={(e) => update({ ...g, title: e.target.value })}
            placeholder={
              tour ? "Một ngày ở " + region.city : "Quán mình muốn ghé"
            }
          />
        </label>
        {tour &&
          g.ids.map((cid, i) => (
            <div className="line stop" key={cid}>
              <input
                type="time"
                required
                value={g.times[i]}
                onChange={(e) =>
                  update({
                    ...g,
                    times: g.times.map((v, j) =>
                      i === j ? e.target.value : v,
                    ),
                  })
                }
              />
              <span>{a.find(cid)?.name || "Quán đã gỡ"}</span>
              <button
                type="button"
                disabled={!i}
                title="Lên"
                onClick={() => move(i, i - 1)}
              >
                <ChevronUp />
              </button>
              <button
                type="button"
                disabled={i === g.ids.length - 1}
                title="Xuống"
                onClick={() => move(i, i + 1)}
              >
                <ChevronDown />
              </button>
              <button
                type="button"
                title="Bỏ điểm"
                onClick={() => toggle({ id: cid } as Cafe)}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        <label className="line inline">
          <input
            type="checkbox"
            checked={g.shared}
            onChange={(e) => update({ ...g, shared: e.target.checked })}
          />
          {deviceMode
            ? "Cho phép chia sẻ bằng liên kết"
            : "Công khai trong cộng đồng"}
        </label>
        {editing && initial.shared && (
          <button
            type="button"
            className="outline"
            onClick={() => a.share("shared", id!)}
          >
            <Share2 />
            Sao chép liên kết đã lưu
          </button>
        )}
        <b>Chọn quán ({g.ids.length})</b>
        <div className="picker">
          {a.cafes.map((c) => (
            <button
              type="button"
              key={c.id}
              className="tile"
              onClick={() => toggle(c)}
            >
              <img alt="" src={c.photos?.[0] || "/favicon.svg"} />
              <span>
                {c.name}
                <small>{c.address}</small>
              </span>
              {g.ids.includes(c.id) ? <Check /> : <Plus />}
            </button>
          ))}
        </div>
        <div className="actions between">
          {editing && (
            <button
              type="button"
              className="danger"
              onClick={async () => {
                if (!remove) return ask(true);
                if (await a.post("remove", id)) {
                  a.nav(tour ? "tour" : "saved");
                }
              }}
            >
              <Trash2 size={18} />
              {remove ? "Xác nhận xóa" : "Xóa"}
            </button>
          )}
          <button className="solid" disabled={busy}>
            Lưu {noun}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function AddTo({
  id,
  kind,
}: {
  id: string;
  kind: "tour" | "collection";
}) {
  const a = useApp(),
    tour = kind === "tour";
  return (
    <Modal title={tour ? "Thêm vào hành trình" : "Thêm vào bộ sưu tập"}>
      <div className="stack">
        {a.mine(kind).map((t: G) => {
          const g = t.body,
            i = g.ids.indexOf(id),
            add = i === -1;
          return (
            <button
              key={t.id}
              className="outline"
              onClick={() => {
                if (tour && add && g.ids.length >= 10)
                  return a.toast("Hành trình đã có đủ 10 quán.");
                const time =
                  String(
                    Math.min(
                      23,
                      Number(g.times.at(-1)?.split(":")[0] || 6) + 2,
                    ),
                  ).padStart(2, "0") + ":00";
                void a.post(
                  kind,
                  t.id,
                  {
                    ...g,
                    ids: add ? [...g.ids, id] : g.ids.filter((v) => v !== id),
                    times: !tour
                      ? []
                      : add
                        ? [...g.times, time]
                        : g.times.filter((_, j) => i !== j),
                  },
                  add ? "Đã thêm quán" : "Đã bỏ quán",
                );
              }}
            >
              {add ? <Plus /> : <Check />}
              {g.title}
            </button>
          );
        })}
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const title = new FormData(e.currentTarget).get("title");
            if (
              await a.post(
                kind,
                "",
                {
                  ids: [id],
                  title,
                  times: tour ? ["08:00"] : [],
                  shared: false,
                },
                "Đã tạo và thêm quán",
              )
            )
              a.back();
          }}
        >
          <input
            name="title"
            required
            maxLength={90}
            placeholder={tour ? "Tên hành trình mới" : "Tên bộ sưu tập mới"}
          />
          <button className="solid">
            <Plus />
            Tạo mới và thêm quán
          </button>
        </form>
      </div>
    </Modal>
  );
}
export function Shared({ id }: { id: string }) {
  const a = useApp(),
    g: G | undefined = a.entry(id) || a.suggested.find((t) => t.id === id),
    tour = g?.kind === "tour";
  if (!g || !["collection", "tour"].includes(g.kind))
    return (
      <Modal title="Liên kết chia sẻ">
        <p>
          {a.ready
            ? "Không tìm thấy hoặc đã chuyển sang riêng tư."
            : "Đang tải…"}
        </p>
      </Modal>
    );
  const cafes = g.body.ids.map(a.find).filter(Boolean) as Cafe[];
  return (
    <Modal title={g.body.title}>
      <div className="stack sharedAlbum">
        <div className="editAlbum">
          <Album ids={g.body.ids} />
          <b>
            {cafes.length} {tour ? "điểm dừng" : "quán cà phê"}
          </b>
          {tour ? <Trail /> : <Bookmark />}
        </div>
        {cafes.map((c) => (
          <button className="tile" key={c.id} onClick={() => a.details(c.id)}>
            <img src={c.photos?.[0] || "/favicon.svg"} alt="" />
            <span>
              <b>{c.name}</b>
              <small>
                {g.body.times[g.body.ids.indexOf(c.id)]} {c.address}
              </small>
            </span>
          </button>
        ))}
        {tour && !!cafes.length && (
          <a
            className="solid"
            target="_blank"
            rel="noreferrer"
            href={google(cafes)}
          >
            <MapPin />
            Chỉ đường
          </a>
        )}
        <button
          className="outline"
          onClick={() => a.auth() && a.push(g.kind, id)}
        >
          <Bookmark />
          {g.author === a.uid ? "Chỉnh sửa" : "Tạo bản riêng"}
        </button>
      </div>
    </Modal>
  );
}
