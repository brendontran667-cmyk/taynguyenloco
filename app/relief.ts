import { pts, rings, faces } from "./terrain.json";
import { regions, type Region } from "./region";

// The texture covers x = -150..150, y = -300..300 in mesh coordinates.
let pixels: Uint32Array | undefined;
let buffer: HTMLCanvasElement | undefined;
export function loadRelief(ready: () => void) {
  const image = new Image();
  image.onload = () => {
    const source = document.createElement("canvas");
    source.width = 900;
    source.height = 1800;
    const ctx = source.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    pixels = new Uint32Array(ctx.getImageData(0, 0, 900, 1800).data.buffer);
    ready();
  };
  image.src = "./relief.webp";
  return () => {
    image.onload = null;
  };
}

// Interpolate texture coordinates over projected triangles in one shared
// pixel buffer. Canvas clip paths per triangle leave antialiased seams.
function terrainSurface(
  ctx: CanvasRenderingContext2D,
  points: ReadonlyArray<readonly [number, number]>,
  density: number,
) {
  if (!pixels) return;
  const size = Math.min(3, Math.max(1, density));
  const width = Math.ceil(540 * size),
    height = Math.ceil(780 * size);
  buffer ??= document.createElement("canvas");
  if (buffer.width !== width || buffer.height !== height) {
    buffer.width = width;
    buffer.height = height;
  }
  const off = buffer.getContext("2d")!,
    frame = off.createImageData(width, height);
  const data = new Uint32Array(frame.data.buffer);
  const screen = points.map(([x, y]) => [(x + 270) * size, (y + 390) * size]);
  for (const [a, b, c] of faces) {
    const [ax, ay] = screen[a],
      [bx, by] = screen[b],
      [cx, cy] = screen[c];
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 0.001) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(width - 1, Math.max(ax, bx, cx));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(height - 1, Math.max(ay, by, cy));
    const [u, v] = pts[c],
      du = pts[a][0] - u,
      dv = pts[a][1] - v,
      eu = pts[b][0] - u,
      ev = pts[b][1] - v;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const s = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det,
          t = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
        if (s < -0.00001 || t < -0.00001 || s + t > 1.00001) continue;
        const i = Math.floor((150 + u + s * du + t * eu) * 3),
          j = Math.floor((300 + v + s * dv + t * ev) * 3);
        data[y * width + x] = pixels[j * 900 + i];
      }
  }
  off.putImageData(frame, 0, 0);
  ctx.drawImage(buffer, -270, -390, width / size, height / size);
}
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
    trace(ring, -15);
    ctx.shadowColor = "#123e3a66";
    ctx.shadowBlur = 18 * scale * ratio;
    ctx.shadowOffsetY = 10 * scale * ratio;
    ctx.fillStyle = "#275d53";
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.shadowOffsetY = 0;
    for (let d = -15; d < 0; d += 2) {
      trace(ring, d);
      ctx.fillStyle =
        d < -11
          ? "#264b42"
          : d < -9
            ? "#54755b"
            : d < -6
              ? "#987345"
              : d < -3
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
  const points = pts.map(([x, y, h]) => project(x, y, h / 32));
  terrainSurface(ctx, points, scale * ratio * 1.35);
  ctx.restore();
  trace(rings[1], 0);
  ctx.strokeStyle = "#fff5d6";
  ctx.lineWidth = 1;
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
