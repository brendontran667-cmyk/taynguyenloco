import dn from "./da-nang.json";
import vt from "./vung-tau.json";
import { region, slug } from "./region";
import type { Cafe } from "./model";
const danang = slug === "da-nang";
const more: Record<string, Partial<Cafe>> = {
  "da-nang-28": {
    address: "Lô 422 Ngô Thì Sĩ",
    open: "06:30",
    close: "22:30",
    source: "https://xliiicoffee.com/location/xliii-coffee-da-nang/",
    links: ["https://xliiicoffee.com/location/xliii-coffee-da-nang/"],
    description:
      "Không gian nhiều ánh sáng, có khu rang để khám phá hành trình từ hạt đến tách cà phê.",
    tags: ["Cà phê", "Trong nhà", "Chụp ảnh"],
    drinks: ["Cà phê đặc sản"],
  },
  "vung-tau-10": {
    address: "2 Hẻm 2 Hải Đăng",
    open: "07:00",
    close: "23:00",
    source: "https://ghienvungtau.com/quan-cafe-lightroom-vung-tau/",
    description:
      "Một góc cà phê bên sườn núi với tầm nhìn hướng biển từ sân gỗ.",
    tags: ["Cà phê", "Ngoài trời", "View đẹp", "Chụp ảnh"],
  },
};
export const coastalCafes: Cafe[] = (danang ? dn : vt).map(
  ({ id, name, lat, lng, street }) => ({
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
    description:
      "Vị trí tham khảo gần " +
      street +
      ", " +
      region.city +
      ". Bạn có thể góp ý để bổ sung thông tin quán.",
    ...more[id],
  }),
);
export const coastalTours = danang
  ? ([
      ["Dọc bờ tây sông Hàn", 12, 10, 4],
      ["Buổi sáng ở Mỹ An", 28, 29, 30],
    ] as const)
  : ([
      ["Từ Bãi Trước đến Hải Đăng", 9, 10, 24],
      ["Cà phê phố biển", 1, 16, 17],
    ] as const);
