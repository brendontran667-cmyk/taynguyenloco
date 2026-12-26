import {
  type Cafe,
  type Entry,
  type Coords,
  dist,
  normalize,
  isOpen,
} from "./model";

export const moods = [
  [
    "Yên tĩnh",
    "Muốn trốn cả thế giới",
    "Yên tĩnh|thư giãn|đọc sách|tĩnh lặng",
    "#365e52",
    "#e3efe4",
  ],
  [
    "Chạy deadline",
    "Cần một chỗ tập trung",
    "Làm việc|ổ cắm|học bài|laptop",
    "#3e5982",
    "#e3ebf6",
  ],
  [
    "Hẹn đầu",
    "Hai người, một góc riêng",
    "Hẹn hò|lãng mạn|riêng tư",
    "#984962",
    "#fae5e6",
  ],
  [
    "Săn ảnh",
    "Tìm một khung hình đẹp",
    "Chụp ảnh|check-in|kiến trúc",
    "#774d88",
    "#f4e9f9",
  ],
  [
    "Hoàng hôn",
    "Ngắm chiều xuống",
    "hoàng hôn|chiều tà|nắng chiều|mặt trời lặn",
    "#aa4920",
    "#ffe6cf",
  ],
  [
    "Hoài niệm",
    "Tìm lại ngày xưa",
    "Vintage|hoài cổ|xưa|cổ điển|Đông Dương",
    "#865334",
    "#f4e2c8",
  ],
  [
    "Một mình",
    "Cà phê và một cuốn sách",
    "yên tĩnh|quầy bar|đọc sách|một mình|bàn đơn",
    "#385c70",
    "#e0edf1",
  ],
  [
    "Trú mưa",
    "Một góc ấm trong nhà",
    "Trong nhà|máy lạnh|cửa kính",
    "#326575",
    "#dcebea",
  ],
  ["Tiết kiệm", "Có món dưới 30.000đ", "", "#556932", "#e8edcd"],
] as const;
export function fitsMood(c: Cafe, id: number) {
  if (id < 0) return true;
  if (id === 8) return c.min > 0 && c.min < 30;
  const search = normalize([...c.tags, c.description].join(" "));
  return moods[id][2].split("|").some((k) => search.includes(normalize(k)));
}
export const ttl = 45 * 60000;
export const signals = {
  seats: { many: "Còn nhiều bàn", busy: "Khá đông", full: "Hết bàn" },
  sound: { quiet: "Yên tĩnh", normal: "Vừa phải", noisy: "Hơi ồn" },
  wifi: { good: "Wi-Fi ổn định", weak: "Wi-Fi yếu" },
  power: { yes: "Còn ổ cắm", no: "Hết chỗ gần ổ cắm" },
  parking: { yes: "Còn chỗ đỗ xe", no: "Hết chỗ đỗ xe" },
};
export type Report = {
  seats: keyof typeof signals.seats;
  sound: keyof typeof signals.sound | "unknown";
  wifi: keyof typeof signals.wifi | "unknown";
  power: "yes" | "no" | "unknown";
  parking: "yes" | "no" | "unknown";
};
export type Live = Entry<Report> & { owner: boolean };
export function liveIndex(entries: Entry[], now: number) {
  const byId = new Map(entries.map((e) => [e.id, e])),
    index = new Map<string, Live>();
  for (const e of entries) {
    if (
      e.kind !== "live" ||
      e.created > now + 60000 ||
      now - e.created >= ttl ||
      byId.has("block:" + e.author)
    )
      continue;
    const owner = byId.get("owner:" + e.ref)?.body === e.author;
    const visit = byId.get("check:" + e.author + ":" + e.ref);
    if (
      !owner &&
      (!visit || visit.created > e.created || e.created - visit.created >= ttl)
    )
      continue;
    if ((index.get(e.ref)?.created ?? 0) < e.created)
      index.set(e.ref, { ...e, owner });
  }
  return index;
}
export type Preferences = {
  budget: number;
  radius: number;
  people: number;
  mood: number;
  unvisited: boolean;
  opened: boolean;
};
export function eligible(
  c: Cafe,
  f: Preferences,
  loc: Coords | null,
  visited: string[],
  now: number,
  live?: Live,
) {
  return (
    fitsMood(c, f.mood) &&
    (!f.opened || isOpen(c, now)) &&
    (!f.budget || (c.min > 0 && c.min <= f.budget)) &&
    (!f.radius || (!!loc && dist(c, loc) <= f.radius)) &&
    (!f.unvisited || !visited.includes(c.id)) &&
    live?.body.seats !== "full" &&
    (f.people < 3 ||
      c.tags.includes("Gặp gỡ") ||
      c.tags.includes("Sân vườn") ||
      live?.body.seats === "many")
  );
}
export function sample(pool: Cafe[], n: number) {
  const items = pool.slice();
  for (let i = 0; i < Math.min(n, items.length); i++) {
    const j = i + Math.floor(Math.random() * (items.length - i));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items.slice(0, n);
}
