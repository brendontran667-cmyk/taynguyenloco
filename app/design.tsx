import { region, coast, brand } from "./region";
import { useEffect, useState } from "react";
import { useApp } from "./store";
export const colors: Record<string, string[]> = {
  green: ["Xanh núi rừng", "#354936"],
  clay: ["Đất đỏ", "#a64f30"],
  brown: ["Nâu cà phê", "#663e2a"],
  milk: ["Be sữa", "#f1ebdf"],
  sage: ["Xanh lá", "#65745c"],
  muted: ["Chữ phụ", "#716e65"],
  line: ["Đường viền", "#e7e5dd"],
  light: ["Nền nhạt", "#f8f6ef"],
  paper: ["Nền trang", "#ffffff"],
  text: ["Chữ chính", "#272b24"],
  contrast: ["Chữ trên nút", "#ffffff"],
  star: ["Sao", "#e99f29"],
  heart: ["Yêu thích", "#a84d33"],
  open: ["Đang mở", "#378152"],
  tag: ["Nền nhãn", "#f5f0e7"],
  selected: ["Bộ lọc đã chọn", "#edf2e9"],
  search: ["Ô tìm kiếm", "#faf9f6"],
  pin: ["Ghim quán", "#354936"],
  dot: ["Vị trí hiện tại", "#663e2a"],
  water: ["Mặt nước", "#a9c8c1"],
  park: ["Công viên", "#bcc9ae"],
  road: ["Đường phố", "#f2fafb"],
  major: ["Đường chính", "#ebcab1"],
  building: ["Công trình", "#d9cbb9"],
  residential: ["Khu dân cư", "#eae2d4"],
  land: ["Nền bản đồ", "#f1ebdf"],
  path: ["Lộ trình", "#a64f30"],
  street: ["Tên đường", "#65594d"],
};
const labels: Record<string, string[]> = {
  brand: ["Tên thương hiệu", brand],
  city: ["Địa danh", region.city],
  heading: ["Tiêu đề khám phá", "Khám phá cà phê"],
  explore: ["Khám phá", "Khám phá"],
  tour: ["Hành trình", "Hành trình"],
  saved: ["Đã lưu", "Đã lưu"],
  community: ["Cộng đồng", "Cộng đồng"],
  add: ["Đóng góp", "Thêm quán"],
  placeholder: ["Gợi ý tìm kiếm", "Tìm tên quán, khu vực, từ khóa..."],
  filter: ["Nút lọc", "Bộ lọc"],
  ranking: ["Bảng xếp hạng", "Top quán"],
  near: ["Quanh đây", "Gần tôi"],
  opened: ["Trạng thái", "Đang mở"],
  logo: ["Logo (URL HTTPS)", ""],
  art: ["Hình trang trí (URL HTTPS)", ""],
  avatar: ["Ảnh tài khoản mặc định (URL HTTPS)", ""],
};
const sections: Record<string, string> = {
  saved: "Đã lưu",
  tour: "Hành trình",
  community: "Cộng đồng",
  add: "Đóng góp quán",
  art: "Hình trang trí",
  quick: "Bộ lọc nhanh",
  ranking: "Top quán",
  tags: "Nhãn trên thẻ",
  status: "Giờ trên thẻ",
  names: "Tên trên bản đồ",
  rating: "Điểm trên bản đồ",
};
const components: Record<string, string[]> = {
  header: ["Thanh điều hướng", "header"],
  sidebar: ["Danh sách", "aside,.results"],
  card: ["Thẻ quán", ".results article"],
  modal: ["Hộp thoại", "dialog,.modalBody"],
  button: ["Nút chính", ".solid"],
  chip: ["Nút lọc", ".chip:not(.chosen)"],
  menu: ["Menu", ".menu button"],
  map: ["Điều khiển bản đồ", ".map .float button"],
  input: [
    "Biểu mẫu",
    "dialog input:not([type=color]),dialog textarea,dialog select",
  ],
};
type Theme = Record<string, string>;
export const defaults: Theme = {
  ...Object.fromEntries(
    Object.entries({ ...colors, ...labels }).map(([k, v]) => [k, v[1]]),
  ),
  ...(coast
    ? {
        green: region.green,
        clay: region.clay,
        brown: region.brown,
        water: region.water,
        park: region.park,
        land: region.land,
        major: region.major,
        sage: region.sage,
        light: region.light,
        milk: region.milk,
        pin: region.green,
        path: region.clay,
        selected: region.milk,
        tag: region.milk,
        search: region.light,
        building: region.milk,
        residential: region.land,
      }
    : {}),
  size: "16",
  radius: "14",
  font: "Display",
  body: "Arial",
  width: "0",
  minimum: "30",
};
const valid = (v: string) => /^#[a-f0-9]{6}$/i.test(v);
const fonts = ["Display", "Arial", "Georgia", "Verdana", "Tahoma"];
export function useDesign() {
  const a = useApp();
  return { ...defaults, ...a.entry("theme")?.body, ...a.preview } as Theme;
}
export function Design() {
  const t = useDesign();
  useEffect(() => {
    document.title = t.brand + " · " + t.heading + " " + t.city;
    document
      .querySelector("meta[name=theme-color]")
      ?.setAttribute("content", t.green);
  }, [t.brand, t.heading, t.city, t.green]);
  return (
    <style>
      {":root{" +
        Object.keys(colors)
          .filter((k) => valid(t[k]))
          .map((k) => "--" + k + ":" + t[k] + ";")
          .join("") +
        "--display:" +
        (fonts.includes(t.font) ? t.font : "Display") +
        ";--radius:" +
        Number(t.radius) +
        "px;font-size:" +
        Number(t.size) +
        "px;font-family:" +
        (fonts.includes(t.body) ? t.body : "Arial") +
        ",sans-serif}" +
        (Number(t.width)
          ? "@media(min-width:1150px){:root{--rail:" +
            Math.max(380, Number(t.width)) +
            "px}}"
          : "") +
        Object.entries(components)
          .map(
            ([k, [, selector]]) =>
              selector +
              "{" +
              (valid(t[k + "Bg"])
                ? "background-color:" + t[k + "Bg"] + "!important;"
                : "") +
              (valid(t[k + "Fg"])
                ? "color:" + t[k + "Fg"] + "!important"
                : "") +
              "}",
          )
          .join("") +
        Object.entries({
          tags: ".results .tags",
          status: ".results .status",
          names: ".markerName",
          rating: ".marker .badge",
          quick: ".explore .quick",
        })
          .map(([k, s]) =>
            t["hide" + k] ? " " + s + "{display:none!important}" : "",
          )
          .join("")}
    </style>
  );
}
export function Customize() {
  const a = useApp(),
    initial = useDesign(),
    [t, set] = useState(initial);
  useEffect(() => () => a.setPreview(undefined), []);
  function change(k: string, v: string) {
    const next = { ...t, [k]: v };
    set(next);
    a.setPreview(next);
  }
  const palette = (key: string, label: string, fallback: string) => (
    <label className="swatch" key={key}>
      <input
        type="color"
        value={t[key] || fallback}
        onChange={(e) => change(key, e.target.value)}
      />
      {label}
      <button type="button" onClick={() => change(key, defaults[key] || "")}>
        {t[key] || "Tự động"} ↺
      </button>
    </label>
  );
  return (
    <form
      className="stack customize"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await a.post("theme", "", t, "Đã xuất bản giao diện"))
          a.setPreview(undefined);
      }}
    >
      <small>
        Thay đổi hiển thị thử trên màn hình này. Chọn Xuất bản để áp dụng cho
        mọi người.
      </small>
      <details open>
        <summary>Bảng màu và bản đồ</summary>
        <div className="grid">
          {Object.entries(colors).map(([k, [label]]) =>
            palette(k, label, defaults[k]),
          )}
        </div>
      </details>
      <details>
        <summary>Màu từng thành phần</summary>
        <div className="grid">
          {Object.entries(components).map(([k, [name]]) => (
            <div key={k}>
              <b>{name}</b>
              {palette(k + "Bg", "Nền", k === "header" ? t.green : t.paper)}
              {palette(k + "Fg", "Chữ", k === "header" ? t.contrast : t.text)}
            </div>
          ))}
        </div>
      </details>
      <details>
        <summary>Thương hiệu, hình ảnh và nội dung</summary>
        <div className="grid">
          {Object.entries(labels).map(([k, [label, def]]) => (
            <label key={k}>
              {label}
              <input
                type={def ? "text" : "url"}
                required={!!def}
                maxLength={def ? 60 : 500}
                pattern={def ? undefined : "https://.+"}
                value={t[k]}
                onChange={(e) => change(k, e.target.value)}
              />
            </label>
          ))}
        </div>
      </details>
      <details>
        <summary>Kiểu chữ, kích thước và xếp hạng</summary>
        <div className="grid">
          {["font", "body"].map((k) => (
            <label key={k}>
              {k === "font" ? "Phông tiêu đề" : "Phông nội dung"}
              <select value={t[k]} onChange={(e) => change(k, e.target.value)}>
                {fonts.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          ))}
          {(
            [
              ["size", "Cỡ chữ", 14, 19],
              ["radius", "Bo góc", 0, 26],
              ["width", "Chiều rộng danh sách (0 tự động)", 0, 560],
              ["minimum", "Số đánh giá tối thiểu vào Top", 1, 1000],
            ] as const
          ).map(([k, label, min, max]) => (
            <label key={k}>
              {label}
              <input
                type="number"
                required
                value={t[k]}
                min={min}
                max={max}
                onChange={(e) => change(k, e.target.value)}
              />
            </label>
          ))}
        </div>
      </details>
      <details>
        <summary>Hiển thị thành phần</summary>
        <div className="grid">
          {Object.entries(sections).map(([k, v]) => (
            <label key={k} className="line">
              <input
                type="checkbox"
                checked={!t["hide" + k]}
                onChange={(e) =>
                  change("hide" + k, e.target.checked ? "" : "1")
                }
              />
              {v}
            </label>
          ))}
        </div>
      </details>
      <div className="between">
        <button
          type="button"
          className="outline"
          onClick={() => {
            set(defaults);
            a.setPreview(defaults);
          }}
        >
          Về mặc định
        </button>
        <button className="solid">Xuất bản</button>
      </div>
    </form>
  );
}
