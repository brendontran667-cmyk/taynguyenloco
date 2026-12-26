import dn from "./da-nang.json";
import vt from "./vung-tau.json";
import { region, slug } from "./region";
import type { Cafe } from "./model";
const danang = slug === "da-nang";
import details from "./coastal-details.json";
const more: Record<string, Partial<Cafe>> = details;
const rows = danang ? dn : vt;
function directions(place: (typeof rows)[number]) {
  const closest = rows
    .filter((r) => r.id !== place.id && more[r.id]?.address)
    .map((r) => ({
      name: r.name,
      metres:
        Math.round(
          11132 *
            Math.hypot(
              r.lat - place.lat,
              (r.lng - place.lng) * Math.cos((place.lat * Math.PI) / 180),
            ),
        ) * 10,
    }))
    .sort((a, b) => a.metres - b.metres)[0];
  return (
    "Điểm trên OpenStreetMap gần " +
    place.street +
    ", cách " +
    closest.name +
    " khoảng " +
    closest.metres +
    " m theo đường thẳng. Chưa xác nhận quán còn hoạt động. Hãy kiểm tra trước khi đi."
  );
}
export const coastalCafes: Cafe[] = rows.map((place) => {
  const { id, name, lat, lng, street } = place;
  return {
    id,
    name,
    short: name,
    address: "Gần " + street,
    lat,
    lng,
    approx: true,
    area: danang
      ? lng < 108.226
        ? "Phía tây sông Hàn"
        : lat < 16.057
          ? "Khu Mỹ An"
          : "Phía đông sông Hàn"
      : lat < 10.342
        ? "Khu Núi Nhỏ"
        : lng < 107.075
          ? "Phía Bãi Trước"
          : "Trung tâm Vũng Tàu",
    source:
      "https://www.openstreetmap.org/?mlat=" +
      lat +
      "&mlon=" +
      lng +
      "#map=18/" +
      lat +
      "/" +
      lng,
    open: "",
    close: "",
    min: 0,
    max: 0,
    links: [],
    tags: ["Cà phê"],
    drinks: [],
    rating: 0,
    count: 0,
    verifiedRating: false,
    description: more[id]?.description || directions(place),
    ...more[id],
  };
});
export const coastalTours = danang
  ? ([
      ["Cà phê và vườn xanh", 101, 102, 104],
      ["Dọc bờ tây sông Hàn", 12, 10, 4],
      ["Buổi sáng ở Mỹ An", 28, 29, 30],
    ] as const)
  : ([
      ["Từ Bãi Trước đến Hải Đăng", 102, 10, 213],
      ["Đọc sách và ngắm biển", 211, 212, 201],
      ["Cà phê phố biển", 1, 16, 17],
    ] as const);
