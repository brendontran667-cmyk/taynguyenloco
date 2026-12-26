export const regions = {
  "tay-nguyen": {
    name: "Tây Nguyên",
    city: "Buôn Ma Thuột",
    lat: 12.68345,
    lng: 108.0468,
    x: 13109,
    y: 7610,
    south: 12.59,
    north: 12.76,
    west: 107.98,
    east: 108.14,
    green: "#354936",
    clay: "#a64f30",
    water: "#a9c8c1",
    milk: "#f1ebdf",
    light: "#f8f6ef",
    sage: "#65745c",
    land: "#f1ebdf",
    major: "#ebcab1",
    park: "#bcc9ae",
    brown: "#663e2a",
    intro: "Buôn Ma Thuột · Đại ngàn",
  },
  "da-nang": {
    name: "Đà Nẵng",
    city: "Đà Nẵng",
    lat: 16.0625,
    lng: 108.2305,
    x: 13117,
    y: 7451,
    south: 15.99,
    north: 16.15,
    west: 108.14,
    east: 108.32,
    green: "#123f63",
    clay: "#b54b19",
    water: "#80cdda",
    milk: "#e5f1f2",
    light: "#f1f8fa",
    sage: "#397987",
    land: "#f0eee5",
    major: "#f8d18b",
    park: "#b5d5bd",
    brown: "#80401e",
    intro: "Sông Hàn · Cầu Rồng",
  },
  "vung-tau": {
    name: "Vũng Tàu",
    city: "Vũng Tàu",
    lat: 10.3475,
    lng: 107.081,
    x: 13065,
    y: 7718,
    south: 10.28,
    north: 10.44,
    west: 107.0,
    east: 107.16,
    green: "#12504e",
    clay: "#b34232",
    water: "#92d8ce",
    milk: "#f7e9d8",
    light: "#fff7ec",
    sage: "#437775",
    land: "#f7edda",
    major: "#f4b596",
    park: "#a6cdaa",
    brown: "#793832",
    intro: "Hải đăng · Bãi Trước",
  },
};
export type Region = keyof typeof regions;
const path = typeof location === "undefined" ? "" : location.pathname;
export const slug =
  (Object.keys(regions) as Region[]).find((s) => path.split("/").includes(s)) ||
  "tay-nguyen";
export const region = regions[slug],
  coast = slug !== "tay-nguyen",
  brand = region.name + " Lô Cồ";
export const within = ({ lat, lng }: { lat: number; lng: number }) =>
  lat >= region.south &&
  lat <= region.north &&
  lng >= region.west &&
  lng <= region.east;
export const regionalKey = (id: string) => (coast ? slug + ":" + id : id);
