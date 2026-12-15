import type { Cafe } from "./model";
export function Taste({ c }: { c: Cafe }) {
  const n = c.tasteCount || 0,
    score = c.taste || 0;
  return (
    <div
      className="taste"
      title="Điểm vị cà phê từ khách đã gửi hóa đơn được duyệt"
    >
      <div>
        <b>Vị cà phê</b>
        <span>
          {n ? score.toFixed(1) + "/5 · " + n + " khách" : "Chưa có điểm"}
        </span>
      </div>
      <div
        className="tasteTrack"
        role={n ? "meter" : undefined}
        aria-label="Độ ngon cà phê"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={n ? score : undefined}
      >
        <i style={{ width: score * 20 + "%" }} />
      </div>
    </div>
  );
}
