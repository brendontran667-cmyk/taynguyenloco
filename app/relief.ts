import { pts, rings, faces } from "./terrain.json";
import { regions, type Region } from "./region";

const surface = faces.map(([a, b, c]) => {
  const [x, y, h] = pts[a],
    [u, v, s] = pts[b],
    [p, q, t] = pts[c];
  const det = (u - x) * (q - y) - (p - x) * (v - y) || 1;
  const east = ((s - h) * (q - y) - (t - h) * (v - y)) / det / 10;
  const south = ((u - x) * (t - h) - (p - x) * (s - h)) / det / 10;
  const light = Math.max(
    -0.4,
    Math.min(
      0.4,
      (east * 0.55 + south * 0.65) / Math.sqrt(1 + east * east + south * south),
    ),
  );
  const z = (h + s + t) / 30;
  const base =
    z < 1
      ? [183, 197, 121]
      : z < 3
        ? [137, 175, 104]
        : z < 6
          ? [96, 151, 94]
          : z < 12
            ? [66, 125, 87]
            : z < 20
              ? [54, 100, 76]
              : [98, 127, 94];
  return {
    a,
    b,
    c,
    color:
      "rgb(" + base.map((n) => Math.round(n * (1 + light))).join(",") + ")",
  };
});
export function drawTerrain(
  canvas: HTMLCanvasElement,
  turn: number,
  tilt: number,
  zoom: number,
) {
  const ctx = canvas.getContext("2d")!;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  if (
    canvas.width !== Math.round(w * ratio) ||
    canvas.height !== Math.round(h * ratio)
  ) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const scale = Math.min(w / 605, h / 738) * zoom;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w * 0.43, h * 0.5);
  ctx.scale(scale, scale);
  const ct = Math.cos(turn),
    st = Math.sin(turn),
    cs = Math.cos(tilt),
    sn = Math.sin(tilt);
  function project(x: number, y: number, z = 0) {
    const u = x * ct - y * st,
      v = x * st + y * ct;
    const k = 1500 / (1500 - v * sn - z * cs);
    return [u * k, (v * cs - z * sn) * k] as const;
  }
  function trace(ring: number[][], depth: number) {
    ctx.beginPath();
    for (const [x, y] of ring) ctx.lineTo(...project(x, y, depth));
    ctx.closePath();
  }
  ctx.lineJoin = "round";
  for (const ring of rings) {
    trace(ring, -29);
    ctx.shadowColor = "#123e3a66";
    ctx.shadowBlur = 18 * scale * ratio;
    ctx.shadowOffsetY = 10 * scale * ratio;
    ctx.fillStyle = "#275d53";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.shadowOffsetY = 0;
    for (let d = -29; d < 0; d += 2) {
      trace(ring, d);
      ctx.fillStyle =
        d < -23
          ? "#264b42"
          : d < -18
            ? "#54755b"
            : d < -12
              ? "#987345"
              : d < -6
                ? "#c29a5d"
                : "#ebca88";
      ctx.fill();
    }
    trace(ring, 0);
    ctx.fillStyle = "#98b16b";
    ctx.fill();
  }
  ctx.save();
  trace(rings[1], 0);
  ctx.clip();
  const points = pts.map(([x, y, h]) => project(x, y, h / 10));
  ctx.lineWidth = 0.65;
  for (const { a, b, c, color } of surface) {
    ctx.beginPath();
    ctx.moveTo(...points[a]);
    ctx.lineTo(...points[b]);
    ctx.lineTo(...points[c]);
    ctx.closePath();
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  trace(rings[1], 0);
  ctx.strokeStyle = "#fff2b2";
  ctx.lineWidth = 1.35;
  ctx.stroke();
  const locate = (lng: number, lat: number, z = 0) => {
    const [x, y] = project((lng - 106) * 38, (16 - lat) * 40, z);
    return [w * 0.43 + scale * x, h * 0.5 + scale * y];
  };
  for (const [name, lng, lat] of [
    ["Hoàng Sa", 112, 16.55],
    ["Trường Sa", 113.3, 10.1],
  ] as const) {
    const [px, py] = project((lng - 106) * 38, (16 - lat) * 40);
    // Leave room for the touch targets on small screens.
    const x = Math.min(px, (w * 0.57 - 36) / scale);
    const y = py + (lat > 15 ? -1 : 1) * Math.max(0, 62 / scale - 38);
    ctx.fillStyle = "#5f9474";
    for (let i = 0; i < 13; i++) {
      ctx.beginPath();
      ctx.ellipse(
        x + 17 * Math.cos(i * 5) * Math.sin(i),
        y + Math.sin(i * 2.2) * 12,
        1 + (i % 3),
        0.9 + (i % 2),
        0.55,
        0,
        7,
      );
      ctx.fill();
    }
    ctx.textAlign = "center";
    ctx.font = "italic " + Math.max(13, 11 / scale) + "px Georgia";
    ctx.fillStyle = "#346362";
    ctx.fillText(name, x, y + (lat > 15 ? -1 : 1) * Math.max(27, 19 / scale));
  }
  for (const id of Object.keys(regions) as Region[]) {
    const { lat, lng } = regions[id];
    const [x, y] = locate(lng, lat, id === "tay-nguyen" ? 9 : 2);
    const link = canvas.parentElement?.querySelector<HTMLElement>(
      '[data-point="' + id + '"]',
    );
    if (link)
      link.classList.toggle(
        "flip",
        id !== "tay-nguyen" && x > w - (w <= 510 ? 99 : 134),
      );
    if (link) link.style.transform = "translate3d(" + x + "px," + y + "px,0)";
  }
}
