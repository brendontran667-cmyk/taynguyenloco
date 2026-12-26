import { region } from "./region";
export type Coords = { lat: number; lng: number };
export type Cafe = Coords & {
  id: string;
  name: string;
  short: string;
  address: string;
  area: string;
  approx: boolean;
  open: string;
  close: string;
  min: number;
  max: number;
  rating: number;
  count: number;
  tags: string[];
  drinks: string[];
  description: string;
  links: string[];
  source: string;
  pinSource?: string;
  verifiedRating: boolean;
  referenceRating?: number;
  referenceCount?: number;
  taste?: number;
  tasteCount?: number;
  menu?: string;
  promotion?: string;
  promoUntil?: string;
  photos?: string[];
  featured?: boolean;
  created?: number;
};
export type Review = {
  approved?: boolean;
  coffee?: boolean;
  drink?: string;
  scores: number[];
  text: string;
  photos: string[];
};
export type Group = {
  title: string;
  ids: string[];
  times: string[];
  shared: boolean;
};
export type User = {
  id: string;
  name: string;
  admin: boolean;
  verified?: boolean;
};
export type Entry<T = any> = {
  id: string;
  kind: string;
  author: string;
  ref: string;
  body: T;
  created: number;
};
export type Data = {
  me: User | null;
  entries: Entry[];
  stats: { key: string; hits: number }[];
};
export const filters: Record<string, string[]> = {
  "Phong cách": ["Vintage", "Minimalist", "Industrial", "Rustic"],
  "Không gian": ["Sân vườn", "Trong nhà", "Ngoài trời", "Yên tĩnh", "View đẹp"],
  "Mục đích": ["Làm việc", "Hẹn hò", "Chụp ảnh", "Gặp gỡ"],
  "Đồ uống": ["Cà phê", "Trà", "Trà sữa", "Nước ép"],
  "Mức giá": ["Dưới 30k", "30–50k", "50–80k", "Trên 80k"],
  "Tiện ích": ["Wi-Fi", "Máy lạnh", "Ổ cắm", "Bãi đỗ xe"],
};
export const criteria = [
  "Chất lượng đồ uống",
  "Không gian và thiết kế",
  "Dịch vụ",
  "Giá cả",
  "Trải nghiệm tổng thể",
];
export const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]/g, "");
export function dist(a: Coords, b: Coords) {
  const r = Math.PI / 180;
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin(((a.lat - b.lat) * r) / 2) ** 2 +
          Math.cos(a.lat * r) *
            Math.cos(b.lat * r) *
            Math.sin(((a.lng - b.lng) * r) / 2) ** 2,
      ),
    )
  );
}
export const distance = (n: number) =>
  n < 1 ? Math.round(n * 1000) + " m" : n.toFixed(1).replace(".", ",") + " km";
export function isOpen(c: Cafe, now: number) {
  if (!c.open || !c.close) return false;
  const d = new Date(now + 7 * 3600000),
    t = d.toISOString().slice(11, 16);
  return c.close > c.open
    ? t >= c.open && t < c.close
    : t >= c.open || t < c.close;
}
export const target = (c: Cafe) =>
  c.approx ? [c.name, c.address, region.city].join(", ") : c.lat + "," + c.lng;
export function google(
  cafes: Cafe[],
  mode: "driving" | "walking" | "bicycling" = "driving",
) {
  const q = new URLSearchParams({
    api: "1",
    destination: target(cafes[cafes.length - 1]),
    travelmode: mode,
  });
  if (cafes.length > 1)
    q.set("waypoints", cafes.slice(0, -1).map(target).join("|"));
  return "https://www.google.com/maps/dir/?" + q;
}

export function localScore(rows: Entry<Review>[], owner?: string) {
  const unique = new Map<string, Review>();
  for (const row of [...rows].sort((a, b) => b.created - a.created)) {
    const b = row.body;
    if (
      !row.author ||
      row.author === owner ||
      !b.approved ||
      unique.has(row.author) ||
      b.scores.length !== 5 ||
      !b.scores.every((x) => Number.isInteger(x) && x >= 1 && x <= 5)
    )
      continue;
    unique.set(row.author, b);
  }
  const all = [...unique.values()],
    coffee = all.filter((b) => b.coffee);
  return {
    rating: all.length ? mean(all.map((b) => mean(b.scores))) : 0,
    count: all.length,
    taste: coffee.length ? mean(coffee.map((b) => b.scores[0])) : 0,
    tasteCount: coffee.length,
  };
}
