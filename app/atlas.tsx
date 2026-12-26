"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Minus,
  Plus,
  RotateCcw,
  Move,
  MapPinned,
} from "lucide-react";
import { regions, type Region } from "./region";
import { drawTerrain } from "./relief";
import { Highlands } from "./highlands";
import { CoastArt } from "./coast-art";
const ids: Region[] = ["da-nang", "tay-nguyen", "vung-tau"];
const start = { turn: -0.09, tilt: 0.46, zoom: 1 };
export default function Atlas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, set] = useState<Region>();
  const target = useRef({ ...start }),
    drag = useRef<number[]>([]);
  const wake = useRef(() => {});
  useEffect(() => {
    const node = canvas.current!;
    const reduce = matchMedia("(prefers-reduced-motion:reduce)");
    let current = reduce.matches
        ? { ...start }
        : { ...start, tilt: 0.79, turn: -0.25, zoom: 0.91 },
      frame = 0;
    function paint() {
      frame = 0;
      let moving = false;
      for (const k of ["turn", "tilt", "zoom"] as const) {
        const diff = target.current[k] - current[k];
        if (!reduce.matches && Math.abs(diff) > 0.001) {
          current[k] += diff * 0.21;
          moving = true;
        } else current[k] = target.current[k];
      }
      drawTerrain(node, current.turn, current.tilt, current.zoom);
      if (moving) wake.current();
    }
    wake.current = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const observer = new ResizeObserver(wake.current);
    observer.observe(node);
    wake.current();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  function adjust(changes: Partial<typeof start>) {
    Object.assign(target.current, changes);
    wake.current();
  }
  const clamp = (x: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, x));
  function zoom(amount: number) {
    adjust({ zoom: clamp(target.current.zoom + amount, 0.8, 1.15) });
  }
  const events = (id: Region) => ({
    onMouseEnter: () => set(id),
    onMouseLeave: () => set(undefined),
    onFocus: () => set(id),
    onBlur: () => set(undefined),
  });
  return (
    <main className="atlas">
      <section className="atlasCopy">
        <div className="atlasBrand">
          <div className="atlasKicker">
            <i /> Bản đồ cà phê Việt Nam
          </div>
          <h1>
            Lô Cồ
            <img src="./branch.svg" alt="" />
          </h1>
          <p>Chọn một vùng, khám phá một gu cà phê.</p>
        </div>
        <div className="destinations">
          {ids.map((id) => (
            <a
              href={"./" + id + "/"}
              key={id}
              className={active === id ? "hot" : ""}
              {...events(id)}
              style={{ "--accent": regions[id].green } as React.CSSProperties}
            >
              <span className="postmark">
                {id === "tay-nguyen" ? (
                  <Highlands city />
                ) : (
                  <CoastArt city={id} />
                )}
              </span>
              <span>
                <b>{regions[id].name}</b>
                <small>{regions[id].intro}</small>
              </span>
              <ArrowUpRight />
            </a>
          ))}
        </div>
      </section>
      <section className="terrain" aria-label="Bản đồ địa hình Việt Nam">
        <div className="rose" aria-hidden="true">
          B
          <svg viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              r="33"
              strokeDasharray="1 4"
              fill="none"
              stroke="currentColor"
            />
            <path
              d="M40 1L47 34L76 40L47 46L40 79L33 46L4 40L33 34Z"
              fill="#fdf4dc"
              stroke="currentColor"
            />
            <path
              d="M40 1V40L47 34ZM40 79V40L33 46ZM4 40H40L33 34ZM76 40H40L47 46Z"
              fill="currentColor"
            />
          </svg>
        </div>
        <canvas
          ref={canvas}
          aria-label="Kéo để xoay hoặc nghiêng bản đồ. Dùng phím mũi tên khi chọn bằng bàn phím."
          tabIndex={0}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = [
              e.clientX,
              e.clientY,
              target.current.turn,
              target.current.tilt,
            ];
          }}
          onLostPointerCapture={() => (drag.current = [])}
          onPointerMove={(e) => {
            if (!drag.current.length) return;
            const [x, y, t, u] = drag.current;
            adjust({
              turn: clamp(t + (e.clientX - x) * 0.003, -0.32, 0.24),
              tilt: clamp(u + (e.clientY - y) * 0.004, 0.18, 0.9),
            });
          }}
          onKeyDown={(e) => {
            const { turn, tilt } = target.current;
            if (e.key.startsWith("Arrow")) e.preventDefault();
            if (e.key === "ArrowLeft" || e.key === "ArrowRight")
              adjust({
                turn: clamp(
                  turn + (e.key === "ArrowLeft" ? -0.05 : 0.05),
                  -0.32,
                  0.24,
                ),
              });
            if (e.key === "ArrowUp" || e.key === "ArrowDown")
              adjust({
                tilt: clamp(
                  tilt + (e.key === "ArrowUp" ? -0.08 : 0.08),
                  0.18,
                  0.9,
                ),
              });
          }}
        />
        {ids.map((id) => (
          <a
            key={id}
            data-point={id}
            href={"./" + id + "/"}
            {...events(id)}
            className={active === id ? "hot" : ""}
            style={{ "--accent": regions[id].green } as React.CSSProperties}
          >
            <i />
            <b>{regions[id].name}</b>
          </a>
        ))}
        <div className="viewTools">
          {(
            [
              [Plus, "Phóng to", () => zoom(0.1)],
              [Minus, "Thu nhỏ", () => zoom(-0.1)],
              [RotateCcw, "Đặt lại góc nhìn", () => adjust(start)],
            ] as const
          ).map(([Icon, label, run]) => (
            <button key={label} aria-label={label} title={label} onClick={run}>
              <Icon size={18} />
            </button>
          ))}
        </div>
        <span className="dragTip">
          <Move size={15} /> Kéo để xoay bản đồ
        </span>
      </section>
      <footer>
        <MapPinned size={15} /> Bản đồ minh họa ·{" "}
        <a href="https://www.naturalearthdata.com/">Natural Earth</a> ·{" "}
        <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">
          Mapzen
        </a>
      </footer>
    </main>
  );
}
