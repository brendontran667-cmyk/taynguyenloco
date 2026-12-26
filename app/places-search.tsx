import { region } from "./region";
import { useState } from "react";
import { useApp } from "./store";
type Result = {
  id: string;
  displayName: string;
  formattedAddress: string;
  googleMapsURI?: string;
  businessStatus?: string;
  attributions?: { provider: string; providerURI?: string }[];
};
type Places = {
  Place: {
    searchByText: (
      options: Record<string, unknown>,
    ) => Promise<{ places: Result[] }>;
  };
};
let library: Promise<Places> | undefined;
function load(key: string) {
  if (!library)
    library = new Promise<Places>((resolve, reject) => {
      const w = window as unknown as {
        google: { maps: { importLibrary: (name: string) => Promise<Places> } };
        initLoco: () => void;
      };
      w.initLoco = () =>
        w.google.maps.importLibrary("places").then(resolve, reject);
      window.setTimeout(() => reject(Error("timeout")), 15000);
      const script = document.createElement("script");
      script.src =
        "https://maps.googleapis.com/maps/api/js?" +
        new URLSearchParams({
          key,
          loading: "async",
          language: "vi",
          region: "VN",
          callback: "initLoco",
        });
      script.onerror = () => {
        library = undefined;
        reject(Error());
      };
      document.head.appendChild(script);
    });
  return library;
}
export function PlacesSearch() {
  const a = useApp(),
    [key, setKey] = useState(""),
    [id, select] = useState(a.cafes[0]?.id || ""),
    [q, set] = useState(""),
    [rows, show] = useState<Result[]>([]),
    [busy, wait] = useState(false),
    [msg, say] = useState("");
  const current = a.entry("places:" + id)?.body;
  return (
    <div className="stack">
      <h3>Đối chiếu với Google Places</h3>
      <small>
        Cần bật thanh toán, Maps JavaScript API và Places API (New). Dùng khóa
        trình duyệt giới hạn cho https://brendontran667-cmyk.github.io/* và hai
        API này. Khóa chỉ dùng trong trang hiện tại. Mỗi lần tra cứu có thể tính
        phí.
      </small>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          show([]);
          say("");
          try {
            const { Place } = await load(key.trim());
            const { places } = await Place.searchByText({
              textQuery: q.trim() + ", " + region.city + ", Việt Nam",
              language: "vi",
              region: "vn",
              fields: [
                "id",
                "displayName",
                "formattedAddress",
                "googleMapsURI",
                "businessStatus",
                "attributions",
              ],
              maxResultCount: 12,
              locationRestriction: {
                north: region.north,
                south: region.south,
                west: region.west,
                east: region.east,
              },
            });
            show(places);
            if (!places.length) say("Không có kết quả.");
          } catch {
            say(
              "Không thể tra cứu. Kiểm tra thanh toán, API và khóa trình duyệt, sau đó tải lại trang.",
            );
          } finally {
            wait(false);
          }
        }}
      >
        {!library && (
          <label>
            Khóa trình duyệt Google Maps
            <input
              type="password"
              autoComplete="off"
              required
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </label>
        )}
        <label>
          Quán trong danh bạ
          <select
            value={id}
            onChange={(e) => {
              select(e.target.value);
              set(a.find(e.target.value)?.name || "");
              show([]);
            }}
          >
            {a.cafes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.address}
              </option>
            ))}
          </select>
        </label>
        {current && (
          <button
            className="text"
            type="button"
            onClick={() => a.post("places", id, false, "Đã gỡ liên kết")}
          >
            Gỡ liên kết Google Maps
          </button>
        )}
        <input
          required
          aria-label="Tìm trên Google Places"
          placeholder="Tên quán hoặc cà phê theo khu vực"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <button className="solid" disabled={busy || !q.trim()}>
          {busy ? "Đang tra cứu…" : "Tra cứu Google Places"}
        </button>
      </form>
      <small>
        Chỉ liên kết khi tên và địa chỉ trùng khớp. Chỉ mã địa điểm được lưu. Để
        thêm quán mới, hãy dùng thông tin và ảnh được chủ quán cho phép.
      </small>
      {msg && <p role="status">{msg}</p>}
      {rows.length > 0 && (
        <section className="note stack">
          <b
            translate="no"
            style={{ font: "500 16px Arial", color: "#1f1f1f" }}
          >
            Google Maps
          </b>
          {rows.map((r) => (
            <div key={r.id} className="stack section">
              <a href={r.googleMapsURI} target="_blank" rel="noreferrer">
                {r.displayName}
              </a>
              <small>
                {r.formattedAddress} ·{" "}
                {r.businessStatus === "OPERATIONAL"
                  ? "Đang hoạt động"
                  : r.businessStatus === "CLOSED_PERMANENTLY"
                    ? "Đã đóng vĩnh viễn"
                    : r.businessStatus === "CLOSED_TEMPORARILY"
                      ? "Tạm đóng"
                      : "Chưa rõ trạng thái"}
              </small>
              {r.attributions?.map((x, i) => (
                <a
                  key={i}
                  href={x.providerURI}
                  target="_blank"
                  rel="noreferrer"
                >
                  {x.provider}
                </a>
              ))}
              <button
                className="outline"
                disabled={
                  !id ||
                  !!current ||
                  a.of("places").some((e) => e.body === r.id)
                }
                onClick={() =>
                  a.post("places", id, r.id, "Đã liên kết Google Maps")
                }
              >
                Liên kết với {a.find(id)?.name}
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
