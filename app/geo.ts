import { region, slug } from "./region";
import type { Coords } from "./model";
export type Point = [number, number];
export type Line = [string, string, number[], string];
export type View = { x: number; y: number; s: number };
export const project = ({ lat, lng }: Coords): Point => [
  ((lng / 180 + 1) * 8192 - region.x) * 4096,
  ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 8192 -
    region.y) *
    4096,
];
export const initial = (): View => {
  const [x, y] = project({ lng: region.lng, lat: region.lat });
  return { x, y, s: 0.1 };
};
export const limit = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export function constrain(v: View, w: number, h: number): View {
  const s = limit(v.s, Math.max(0.038, w / 37000, h / 34000), 1.5);
  return {
    s,
    x: limit(v.x, -16300 + w / (2 * s), 24400 - w / (2 * s)),
    y: limit(v.y, -16300 + h / (2 * s), 20400 - h / (2 * s)),
  };
}
export const screen = (v: View, w: number, h: number, [x, y]: Point): Point => [
  (x - v.x) * v.s + w / 2,
  (y - v.y) * v.s + h / 2,
];
export function fit(coords: Coords[], w: number, h: number): View {
  if (!coords.length) {
    const start = initial();
    if (h < 430)
      return { ...start, s: Math.max(0.038, Math.min(w / 8400, h / 8480)) };
    return {
      ...start,
      s: Math.min(0.14, Math.max(0.042, Math.min(w / 8680, h / 8680))),
    };
  }
  const pts = coords.map(project),
    xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...ys),
    bottom = Math.max(...ys);
  const s = Math.max(
    0.034,
    Math.min(
      0.25,
      (w - 150) / (right - left || 1),
      (h - 200) / (bottom - top || 1),
    ),
  );
  return { x: (left + right) / 2, y: (top + bottom) / 2 - 16 / s, s };
}

const width: Record<string, number> = {
  motorway: 10,
  trunk: 10,
  primary: 9,
  secondary: 7,
  tertiary: 5,
  minor: 2.6,
  service: 1.6,
  path: 1.4,
  track: 1.5,
};
const green = "#bcc9ae",
  blue = "#a9c8c1";
const land: Record<string, string> = {
  park: green,
  pitch: "#c7cfb9",
  stadium: "#b8c6aa",
  grass: green,
  wood: "#a3b59b",
  cemetery: "#cdd3c1",
  farmland: "#d8dcc8",
  residential: "#eee9df",
  hospital: "#ead6cd",
  college: "#e8decb",
  school: "#e7dfce",
  university: "#dddfcf",
  military: "#e4e5d5",
  commercial: "#e8e1d8",
  retail: "#eae1d1",
  building: "#ded8cc",
};
const landmarks: [string, number, number, string][] =
  slug === "da-nang"
    ? [
        ["Đà Nẵng", 108.219, 16.066, "city"],
        ["Sông Hàn", 108.228, 16.071, "water"],
        ["Mỹ Khê", 108.249, 16.061, "water"],
        ["Cầu Rồng", 108.227, 16.061, "landmark"],
      ]
    : slug === "vung-tau"
      ? [
          ["Vũng Tàu", 107.083, 10.353, "city"],
          ["Bãi Trước", 107.07, 10.345, "water"],
          ["Bãi Sau", 107.096, 10.342, "water"],
          ["Núi Nhỏ", 107.08, 10.336, "landmark"],
        ]
      : [
          ["Buôn Ma Thuột", 108.044668, 12.679703, "city"],
          ["Hồ Ea Tam", 108.055773, 12.67426, "water"],
          ["Hồ Ông Giám", 108.07303, 12.673213, "water"],
          ["Công viên Phù Đổng", 108.065225, 12.694325, "park"],
          ["Công viên Thành Nhất", 108.00773, 12.685, "park"],
          ["Công viên Lạng Sơn", 108.02614, 12.68286, "park"],
          ["Công viên Sơn La", 108.03327, 12.6648, "park"],
          ["Công viên Nguyễn Tất Thành", 108.05583, 12.68637, "park"],
          ["Bảo tàng Đắk Lắk", 108.04212, 12.67604, "landmark"],
          ["Lâm viên Buôn Ma Thuột", 108.068824, 12.705765, "park"],
          ["Hoa viên Đinh Tiên Hoàng", 108.04658, 12.68072, "park"],
          ["Ngã Sáu", 108.044658, 12.679808, "landmark"],
        ];
type Feature = {
  p: Path2D;
  k: string;
  c: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  xy: number[];
  name: string;
};
export function prepare(lines: Line[]) {
  const result: Feature[] = [];
  for (const [k, c, xy, name] of lines) {
    const p = new Path2D();
    p.moveTo(xy[0], xy[1]);
    let minX = xy[0],
      maxX = xy[0],
      minY = xy[1],
      maxY = xy[1];
    for (let i = 2; i < xy.length; i += 2) {
      p.lineTo(xy[i], xy[i + 1]);
      minX = Math.min(xy[i], minX);
      maxX = Math.max(xy[i], maxX);
      minY = Math.min(xy[i + 1], minY);
      maxY = Math.max(xy[i + 1], maxY);
    }
    result.push({ p, k, c, minX, minY, maxX, maxY, xy, name });
  }
  return result.sort(
    (a, b) =>
      ((a.c === "residential" ? -10 : width[a.c]) || 0) -
      ((b.c === "residential" ? -10 : width[b.c]) || 0),
  );
}
export type Rect = [number, number, number, number];
export const intersects = ([x, y, w, h]: Rect, [a, b, c, d]: Rect) =>
  x < a + c && x + w > a && y < b + d && y + h > b;
export function draw(
  canvas: HTMLCanvasElement,
  features: Feature[],
  view: View,
  w: number,
  h: number,
  blocked: Rect[],
  quiet: boolean,
  path: Point[],
  theme: Record<string, string>,
) {
  const ctx = canvas.getContext("2d")!,
    dpr = Math.min(devicePixelRatio || 1, 2),
    { x, y, s } = view;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = theme.land;
  ctx.fillRect(0, 0, w, h);
  const sx = w / 2 / s + 30,
    sy = h / 2 / s + 30;
  const visible = features.filter(
    (f) =>
      f.maxX >= x - sx &&
      f.minX <= x + sx &&
      f.maxY >= y - sy &&
      f.minY <= y + sy,
  );
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(s, s);
  ctx.translate(-x, -y);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const roads: Feature[] = [],
    names: Feature[] = [],
    water: Feature[] = [];
  for (const f of visible) {
    if (f.k === "r") {
      roads.push(f);
      continue;
    }
    if (f.k === "t") {
      names.push(f);
      continue;
    }
    if (f.k.startsWith("water")) {
      water.push(f);
      continue;
    }
    const color = land[f.k] || land[f.c];
    if (color) {
      ctx.fillStyle =
        color === green
          ? theme.park
          : color === land.building
            ? theme.building
            : color === land.residential
              ? theme.residential
              : color;
      ctx.fill(f.p);
    }
  }
  // Tree groups along landscaped public spaces
  for (const [, lng, lat, t] of landmarks) {
    if (t !== "park") continue;
    const [cx, cy] = project({ lng, lat });
    for (let i = 0; i < 22; i++) {
      const a = i * 7.2,
        r = Math.sqrt(i) * 19;
      ctx.beginPath();
      ctx.fillStyle = ["#afc0a3", "#a3b69b", "#c1cbb4"][i % 3];
      ctx.arc(
        cx + r * Math.cos(a),
        cy + r * Math.sin(a) * 0.76,
        22 + 12 * Math.sin(i * 9),
        0,
        7,
      );
      ctx.fill();
    }
  }
  for (const f of water) {
    if (f.k === "waterway") {
      ctx.lineWidth = Math.max(2 / s, 9);
      ctx.strokeStyle = theme.water || blue;
      ctx.stroke(f.p);
    } else {
      ctx.fillStyle = theme.water || blue;
      ctx.fill(f.p);
    }
  }
  const scale = limit((s / 0.105) ** 0.55, 0.55, 3);
  for (const border of [true, false]) {
    for (const f of roads) {
      const size = width[f.c] || 1.4;
      if (size < 2 && s < 0.065) continue;
      ctx.lineWidth =
        (size * scale + (border ? (size >= 5 ? 1.9 : 0.85) : 0)) / s;
      ctx.strokeStyle = border
        ? size > 6
          ? "#b99d83"
          : size >= 5
            ? "#d5c7b7"
            : "#d9cdbd"
        : size > 6
          ? theme.major
          : theme.road;
      ctx.stroke(f.p);
    }
  }
  if (path.length > 1) {
    ctx.beginPath();
    ctx.moveTo(...path[0]);
    path.slice(1).forEach((pt) => ctx.lineTo(...pt));
    ctx.lineWidth = 8 / s;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
    ctx.lineWidth = 5 / s;
    ctx.strokeStyle = theme.path;
    ctx.stroke();
  }
  ctx.restore();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  function label(
    name: string,
    x: number,
    y: number,
    angle: number,
    size: number,
    color: string,
    bold = false,
    type = "",
  ) {
    ctx.font = (bold ? "bold " : "") + size + "px Arial,sans-serif";
    const length = ctx.measureText(name).width,
      dx = Math.abs(Math.cos(angle)) * length + 18,
      dy = Math.abs(Math.sin(angle)) * length + size + 10;
    const bounds: Rect = [x - dx / 2, y - dy / 2, dx, dy];
    if (
      x < 0 ||
      x > w ||
      y < 0 ||
      y > h ||
      blocked.some((b) => intersects(b, bounds))
    )
      return false;
    blocked.push(bounds);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineWidth = type === "city" ? 4 : 2.8;
    ctx.strokeStyle = type === "city" ? "#fffcf3ed" : "#fdfbf1db";
    ctx.strokeText(name, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(name, 0, 0);
    if (type === "park") {
      ctx.fillStyle = "#65745c";
      ctx.beginPath();
      ctx.arc(0, -18, 8, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-4, -16);
      ctx.lineTo(4, -16);
      ctx.fill();
      ctx.fillRect(-0.9, -16, 1.8, 3);
    }
    ctx.restore();
    return true;
  }
  for (const [name, lng, lat, t] of landmarks) {
    if (quiet || (t === "landmark" && s < 0.16) || (t === "city" && s > 0.23))
      continue;
    const pt = screen(view, w, h, project({ lat, lng }));
    const city = t === "city";
    const ok = label(
      name,
      ...pt,
      0,
      city ? 24 : t === "water" ? 14 : 12,
      city
        ? theme.brown
        : t === "park"
          ? theme.green
          : t === "water"
            ? "#40655b"
            : "#746656",
      city,
      t,
    );
    if (!ok && city)
      for (const yy of [29, -29, 48, -48, 68, -68])
        if (label(name, pt[0], pt[1] + yy, 0, 24, theme.brown, true, t)) break;
  }
  const drawn = new Set<string>();
  for (const { name, xy, c } of names.reverse()) {
    const major = (width[c] || 0) >= 5;
    if ((!major && (s < 0.065 || quiet)) || name.length < 3 || drawn.has(name))
      continue;
    const size = major ? 12 : 11;
    let length = 0;
    const lengths = [0];
    for (let i = 2; i < xy.length; i += 2) {
      length += Math.hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]);
      lengths.push(length);
    }
    if (length * s < name.length * 5) continue;
    for (const fraction of [0.5, 0.25, 0.75, 0.12, 0.88]) {
      const i = lengths.findIndex((d) => d >= length * fraction);
      if (i < 1) continue;
      const j = i * 2 - 2,
        dx = xy[j + 2] - xy[j],
        dy = xy[j + 3] - xy[j + 1],
        u =
          (fraction * length - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
      const angle = Math.atan(dy / (dx || 0.001));
      const pt = screen(view, w, h, [xy[j] + u * dx, xy[j + 1] + u * dy]);
      if (label(name, ...pt, angle, size, major ? theme.brown : theme.street)) {
        drawn.add(name);
        break;
      }
    }
  }
}
