import { useEffect, useState } from "react";
import { analytics } from "./cloud";

const day = 86400000;
function vietnamDate(time: number) {
  return new Date(time + 7 * 3600000).toISOString().slice(0, 10);
}

export function Analytics() {
  const [selected, selectDay] = useState("");
  const [days, setDays] = useState(7);
  const [result, setResult] = useState<Awaited<ReturnType<typeof analytics>>>();
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let current = true;
    setResult(undefined);
    setError(false);
    analytics(days).then(
      (data) => {
        if (current) setResult(data);
      },
      () => {
        if (current) setError(true);
      },
    );
    return () => {
      current = false;
    };
  }, [days, refresh]);
  const today = Date.now();
  const rows = Array.from({ length: days }, (_, i) => ({
    date: vietnamDate(today - (days - i - 1) * day),
    views: 0,
    searches: 0,
  }));
  const searches = new Map<string, number>();
  for (const event of result?.rows || []) {
    const row = rows.find((r) => r.date === vietnamDate(event.created));
    if (!row) continue;
    if (event.key.startsWith("view:")) row.views++;
    if (event.key.startsWith("search:")) {
      row.searches++;
      const term = event.key.slice(7);
      searches.set(term, (searches.get(term) || 0) + 1);
    }
  }
  const active = rows.find((r) => r.date === selected) || rows[rows.length - 1];
  const maximum = Math.max(1, ...rows.flatMap((r) => [r.views, r.searches]));
  return (
    <section className="stack analytics">
      <div className="between wrap">
        <h3>Thống kê hoạt động</h3>
        <select
          aria-label="Khoảng thời gian"
          value={days}
          onChange={(e) => {
            selectDay("");
            setDays(Number(e.target.value));
          }}
        >
          <option value={7}>7 ngày</option>
          <option value={30}>30 ngày</option>
          <option value={90}>90 ngày</option>
        </select>
        <button className="chip" onClick={() => setRefresh((n) => n + 1)}>
          Làm mới
        </button>
      </div>
      {error ? (
        <p role="alert">Không tải được thống kê. Hãy thử làm mới.</p>
      ) : !result ? (
        <p>Đang tải thống kê…</p>
      ) : (
        <>
          {result.limited && (
            <small>
              Hiển thị tối đa 5.000 sự kiện gần nhất trong khoảng đã chọn.
            </small>
          )}
          <div className="chartKey">
            <span>Lượt xem</span>
            <span>Tìm kiếm</span>
            <small>Giờ Việt Nam</small>
          </div>
          <div
            className="chartWindow"
            key={days}
            ref={(node) => {
              if (node && !node.dataset.ready) {
                node.scrollLeft = node.scrollWidth;
                node.dataset.ready = "true";
              }
            }}
          >
            <div
              className="analyticsChart"
              role="group"
              aria-label="Lượt xem và tìm kiếm theo ngày"
            >
              {rows.map((r) => (
                <button
                  type="button"
                  key={r.date}
                  className="chartDay"
                  aria-pressed={r === active}
                  onClick={() => selectDay(r.date)}
                  aria-label={
                    r.date +
                    " · " +
                    r.views +
                    " lượt xem · " +
                    r.searches +
                    " tìm kiếm"
                  }
                >
                  <div className="chartBars">
                    <i style={{ height: (r.views / maximum) * 100 + "%" }} />
                    <i style={{ height: (r.searches / maximum) * 100 + "%" }} />
                  </div>
                  {<small>{r.date.slice(8) + "/" + r.date.slice(5, 7)}</small>}
                </button>
              ))}
            </div>
          </div>
          <small className="dayStats" aria-live="polite">
            {active.date.split("-").reverse().join("/")} · {active.views} lượt
            xem · {active.searches} tìm kiếm
          </small>
          <div className="grid">
            <div className="note">
              Lượt xem <h2>{rows.reduce((n, r) => n + r.views, 0)}</h2>
            </div>
            <div className="note">
              Tìm kiếm <h2>{rows.reduce((n, r) => n + r.searches, 0)}</h2>
            </div>
          </div>
          <h3>Từ khóa tìm nhiều</h3>
          {!searches.size && (
            <small>Chưa có lượt tìm kiếm trong khoảng này.</small>
          )}
          {[...searches]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([term, count]) => (
              <div className="between" key={term}>
                <span>{term}</span>
                <b>{count}</b>
              </div>
            ))}
        </>
      )}
    </section>
  );
}
