"use client";
import { slug, coast } from "./region";
import { Lighthouse, Bridge } from "./coast-art";
import { Phin, CityStops } from "./ban-me";
import { Taste } from "./taste";
import { useDesign } from "./design";
import { useEffect, useRef, useState, useMemo } from "react";
import {
  Maximize,
  Minimize,
  LocateFixed,
  Plus,
  Minus,
  Star,
  X,
  Layers,
  Heart,
  MapPinned,
  Navigation,
} from "lucide-react";
import { type Cafe, type Coords, google } from "./model";
import {
  fit,
  initial,
  constrain,
  draw,
  prepare,
  project,
  screen,
  intersects,
  type Rect,
  type Point,
  type View,
} from "./geo";
import { tiles } from "./paths";

import { LiveBadge } from "./discovery-ui";
import { moods, type Live } from "./discovery";
type Props = {
  mood: number;
  live: Map<string, Live>;
  cafes: Cafe[];
  location: Coords | null;
  locate: () => void;
  onOpen: (c: Cafe) => void;
  save: (c: Cafe) => void;
  saved: string[];
  focus: string;
  setFocus: (s: string) => void;
  hover: string;
  full: boolean;
  expand: () => void;
  route?: Point[];
  routeMode: boolean;
  fitKey: string;
  children?: React.ReactNode;
};
type Marker = {
  c: Cafe;
  members: Cafe[];
  x: number;
  y: number;
  label?: string;
  idx: number;
};
export default function CoffeeMap({
  cafes,
  location,
  locate,
  onOpen,
  save,
  saved,
  mood,
  live,
  focus,
  setFocus,
  hover,
  full,
  expand,
  route,
  routeMode,
  fitKey,
  children,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    pane = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<ReturnType<typeof prepare>>([]),
    [failed, setFailed] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 }),
    { w, h } = size;
  const [view, setView] = useState<View>(initial);
  const base = useDesign(),
    palette = moods[mood],
    design = palette
      ? {
          ...base,
          land: palette[4],
          residential: palette[4],
          major: "color-mix(in srgb, " + palette[3] + " 37%, white)",
        }
      : base;
  const [stopsOpen, showStops] = useState<boolean>();
  const [quiet, setQuiet] = useState(false),
    [photos, setPhotos] = useState(true),
    [layers, setLayers] = useState(false),
    [cluster, setCluster] = useState<Cafe[]>([]);
  const previous = useRef(""),
    pointers = useRef(new Map<number, Point>());
  const frame = useRef(0);
  const stopMotion = () => cancelAnimationFrame(frame.current);
  useEffect(() => stopMotion, []);
  function center(v: View, animate = false) {
    stopMotion();
    const target = constrain(v, w, h);
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setView(target);
      return;
    }
    const start = performance.now();
    function step(time: number) {
      const progress = Math.min(1, Math.max(0, (time - start) / 350));
      const t = 1 - (1 - progress) ** 3;
      const s = view.s * (target.s / view.s) ** t;
      setView(
        constrain(
          {
            x: view.x + (target.x - view.x) * t,
            y: view.y + (target.y - view.y) * t,
            s,
          },
          w,
          h,
        ),
      );
      if (progress < 1) frame.current = requestAnimationFrame(step);
    }
    frame.current = requestAnimationFrame(step);
  }
  const close = () => {
    showStops(false);
    setFocus("");
    setLayers(false);
    setCluster([]);
  };
  function zoom(factor: number, px = w / 2, py = h / 2) {
    stopMotion();
    showStops(false);
    setView((v) => {
      const s = constrain({ ...v, s: v.s * factor }, w, h).s;
      return constrain(
        {
          x: v.x + (px - w / 2) * (1 / v.s - 1 / s),
          y: v.y + (py - h / 2) * (1 / v.s - 1 / s),
          s,
        },
        w,
        h,
      );
    });
  }
  useEffect(() => {
    let ready = true;
    tiles()
      .then((lines) => {
        if (ready) setMap(prepare(lines));
      })
      .catch(() => setFailed(true));
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(pane.current!);
    return () => {
      ro.disconnect();
      ready = false;
    };
  }, []);
  useEffect(() => {
    if (!w || !h) return;
    const signature =
      fitKey + (full ? "ext" : "normal") + (w < 500 ? "n" : "d");
    if (previous.current !== signature) {
      previous.current = signature;
      center(fit(fitKey === "explore" ? [] : cafes, w, h), mood >= 0);
      setCluster([]);
    } else center(view);
  }, [w, h, fitKey, full]);
  useEffect(() => {
    if (!location) return;
    const [x, y] = project(location);
    if (x > -16000 && x < 23800 && y > -16000 && y < 20000)
      center({ ...view, x, y, s: Math.max(view.s, 0.135) });
  }, [location]);
  const selected = cafes.find((c) => c.id === focus);
  useEffect(() => {
    if (!selected || !w) return;
    const [x, y] = project(selected),
      s = Math.max(view.s, 0.16);
    center({ x, y: y - 55 / s, s }, true);
  }, [focus, w, h]);
  const { markers, blocks } = useMemo(() => {
    const markers: Marker[] = [],
      blocks: Rect[] = [];
    const ordered = [...cafes].sort(
      (a, b) => Number(b.id === focus) - Number(a.id === focus),
    );
    for (const c of ordered) {
      const [x, y] = screen(view, w, h, project(c));
      if (x < -100 || x > w + 100 || y < -100 || y > h + 100) continue;
      const near = markers.find(
        (m) =>
          Math.abs(m.x - x) < (routeMode ? 31 : h < 430 ? 42 : 53) &&
          Math.abs(m.y - y) < (routeMode ? 34 : h < 430 ? 43 : 52) &&
          m.c.id !== focus,
      );
      if (near) {
        near.members.push(c);
        continue;
      }
      markers.push({ c, x, y, idx: cafes.indexOf(c) + 1, members: [c] });
    }
    for (const m of markers) blocks.push([m.x - 26, m.y - 56, 70, 56]);
    for (const m of markers) {
      if (m.members.length > 1) continue;
      const length = m.c.short.length * 6.9 + 8;
      const bounds: Rect = [m.x - length / 2, m.y + 1, length, 21];
      if (
        m.x > length / 2 - 7 &&
        m.x < w - length / 2 + 7 &&
        !blocks.some((b) => intersects(b, bounds))
      ) {
        m.label = m.c.short;
        blocks.push(bounds);
      }
    }
    return { markers, blocks };
  }, [cafes, view, w, h, focus, routeMode]);
  useEffect(() => {
    if (canvas.current && map.length && w && h)
      draw(
        canvas.current,
        map,
        view,
        w,
        h,
        [...blocks],
        quiet,
        route || [],
        design,
      );
  }, [map, view, w, h, blocks, quiet, route, JSON.stringify(design)]);
  const pin = (m: Marker) => {
    const { x, y, c, members, label } = m,
      group = members.length > 1,
      active = members.some((e) => e.id === focus || e.id === hover);
    const cover = photos
      ? members
          .flatMap((item) => item.photos || [])
          .find((url) => !url.includes("illustration.svg"))
      : undefined;
    return (
      <button
        type="button"
        key={c.id}
        className={
          "marker " +
          (active ? "on " : "") +
          (group ? "cluster " : "") +
          (cover && !routeMode ? (group ? "clusterPhoto" : "photoPin") : "")
        }
        style={{ left: x, top: y }}
        aria-label={group ? members.length + " quán gần nhau" : c.name}
        onClick={() => {
          close();
          if (group) {
            if (view.s > 1.3) setCluster(members);
            else center(fitGroup(members, view.s, w, h), true);
          } else setFocus(c.id === focus ? "" : c.id);
        }}
      >
        {!group && live.has(c.id) && (
          <i className="liveDot" title="Có tin Live" />
        )}
        <span className="pin">
          {group ? (
            cover && !routeMode ? (
              <img
                src={cover}
                alt=""
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
            ) : (
              <b>{members.length}</b>
            )
          ) : routeMode ? (
            <b>{m.idx}</b>
          ) : cover ? (
            <img
              src={cover}
              alt=""
              onError={(event) => {
                event.currentTarget.hidden = true;
                event.currentTarget.parentElement?.classList.add("imageFailed");
              }}
            />
          ) : coast ? (
            slug === "da-nang" ? (
              <Bridge />
            ) : (
              <Lighthouse />
            )
          ) : (
            <Phin />
          )}
        </span>
        {group && cover && !routeMode && (
          <b className="groupNumber">{members.length}</b>
        )}
        {!routeMode && !group && c.rating > 0 && (
          <span className="badge">
            <Star size={11} fill="currentColor" />
            {c.rating.toFixed(1)}
          </span>
        )}
        {label && <span className="markerName">{label}</span>}
      </button>
    );
  };
  const [px, py] = selected ? screen(view, w, h, project(selected)) : [0, 0];
  const [ux, uy] = location ? screen(view, w, h, project(location)) : [0, 0];
  return (
    <div
      ref={pane}
      data-mood={palette?.[0]}
      style={{ "--mood": palette?.[3] } as React.CSSProperties}
      className="map"
      aria-label="Bản đồ quán cà phê"
    >
      <canvas
        ref={canvas}
        onWheel={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          zoom(
            Math.exp(Math.max(-0.4, Math.min(0.4, -e.deltaY * 0.002))),
            e.clientX - b.left,
            e.clientY - b.top,
          );
        }}
        onDoubleClick={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          zoom(1.6, e.clientX - b.left, e.clientY - b.top);
        }}
        onPointerDown={(e) => {
          stopMotion();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
          close();
        }}
        onPointerMove={(e) => {
          const old = pointers.current.get(e.pointerId);
          if (!old) return;
          pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
          const other = [...pointers.current.entries()].find(
            ([id]) => id !== e.pointerId,
          )?.[1];
          if (other) {
            const b = e.currentTarget.getBoundingClientRect(),
              d = Math.hypot(old[0] - other[0], old[1] - other[1]);
            if (d > 0)
              zoom(
                Math.hypot(e.clientX - other[0], e.clientY - other[1]) / d,
                (e.clientX + other[0]) / 2 - b.left,
                (e.clientY + other[1]) / 2 - b.top,
              );
          } else
            setView((v) =>
              constrain(
                {
                  ...v,
                  x: v.x - (e.clientX - old[0]) / v.s,
                  y: v.y - (e.clientY - old[1]) / v.s,
                },
                w,
                h,
              ),
            );
        }}
        onLostPointerCapture={(e) => pointers.current.delete(e.pointerId)}
        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
      />
      {failed && (
        <strong className="failed">
          Không tải được bản đồ. Hãy tải lại trang.
        </strong>
      )}
      {w > 0 && markers.map(pin)}
      {location && (
        <span
          className="myDot"
          style={{ left: ux, top: uy }}
          title="Vị trí của bạn"
        />
      )}
      {children}
      {fitKey === "explore" &&
        !selected &&
        !layers &&
        !cluster.length &&
        !design.hideart &&
        w > 0 && (
          <CityStops
            cafes={cafes}
            expanded={stopsOpen ?? (w >= 685 && h >= 590)}
            setOpen={showStops}
            pick={(c) => {
              setFocus(c.id);
            }}
          />
        )}
      <button
        className="float square expand"
        onClick={expand}
        title={full ? "Thu gọn bản đồ" : "Mở rộng bản đồ"}
      >
        {full ? <Minimize /> : <Maximize />}
      </button>
      <div className="controls">
        <button
          className="float square"
          onClick={() => {
            close();
            center(fit(routeMode ? cafes : [], w, h), true);
          }}
          title="Về trung tâm"
        >
          <MapPinned />
        </button>
        <button
          className="float square"
          onClick={locate}
          title="Vị trí của tôi"
        >
          <LocateFixed />
        </button>
        <div className="float">
          <button
            className="square"
            onClick={() => zoom(1.45)}
            title="Phóng to"
          >
            <Plus />
          </button>
          <button
            className="square"
            onClick={() => zoom(1 / 1.45)}
            title="Thu nhỏ"
          >
            <Minus />
          </button>
        </div>
      </div>
      <button
        className="float square layers"
        onClick={() => setLayers(!layers)}
        title="Lớp bản đồ"
      >
        <Layers />
      </button>
      {layers && (
        <div className="float layerOptions stack">
          <label>
            <input
              type="checkbox"
              checked={photos}
              onChange={() => setPhotos(!photos)}
            />{" "}
            Ảnh quán trên bản đồ
          </label>
          <label>
            <input
              type="checkbox"
              checked={!quiet}
              onChange={() => setQuiet(!quiet)}
            />{" "}
            Tên đường và địa danh
          </label>
        </div>
      )}
      <div className="attr">
        <a target="_blank" rel="noreferrer" href="https://openfreemap.org">
          OpenFreeMap
        </a>{" "}
        ·{" "}
        <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">
          © OpenMapTiles
        </a>{" "}
        ·{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          © OpenStreetMap
        </a>
      </div>
      {cluster.length > 0 && (
        <div className="float clusterPop">
          {cluster.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setCluster([]);
                onOpen(c);
              }}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}
      {selected && (
        <div
          className="float preview"
          style={{
            left: Math.max(12, Math.min(w - 340, px - 164)),
            top: Math.max(10, Math.min(h - 190, py - 197)),
          }}
        >
          <button className="dismiss" title="Đóng" onClick={close}>
            <X size={18} />
          </button>
          <button className="peekPic" onClick={() => onOpen(selected)}>
            <img
              src={selected.photos?.[0] || "/favicon.svg"}
              alt={selected.name}
            />
          </button>
          <div>
            <button className="peekName" onClick={() => onOpen(selected)}>
              {selected.name}
            </button>
            <small>{selected.address}</small>
            <LiveBadge c={selected} />
            <Taste c={selected} />
            <div className="line">
              <button className="solid small" onClick={() => onOpen(selected)}>
                Xem quán
              </button>
              <button title="Lưu quán" onClick={() => save(selected)}>
                <Heart
                  size={19}
                  fill={saved.includes(selected.id) ? "currentColor" : "none"}
                />
              </button>
              <a
                target="_blank"
                rel="noreferrer"
                href={google([selected])}
                title="Chỉ đường"
              >
                <Navigation size={18} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function fitGroup(c: Coords[], s: number, w: number, h: number) {
  const v = fit(c, w, h);
  return { ...v, s: Math.max(v.s, s * 1.9) };
}
