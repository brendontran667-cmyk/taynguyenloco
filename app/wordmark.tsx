import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { regions, type Region } from "./region";

const sequence: Region[] = ["tay-nguyen", "da-nang", "vung-tau"];

export function Wordmark({ preview }: { preview?: Region }) {
  const [index, choose] = useState(0);
  const [paused, pause] = useState(false);
  const [holding, hold] = useState(false);
  const [reduce, setReduce] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReduce(media.matches);
    const visibility = () => setHidden(document.hidden);
    motion();
    visibility();
    media.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      media.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const current = preview ?? sequence[index];
  const auto = !reduce && !hidden && !paused && !preview && !holding;
  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(
      () => choose((i) => (i + 1) % sequence.length),
      5000,
    );
    return () => clearTimeout(timer);
  }, [auto, index]);
  const label = paused ? "Tự động chuyển cảnh" : "Tạm dừng chuyển cảnh";

  return (
    <>
      <div className="atlasKicker">
        <i /> Bản đồ cà phê Việt Nam
        {!reduce && (
          <button
            className="motionControl"
            type="button"
            aria-label={label}
            title={label}
            onClick={() => pause(!paused)}
          >
            {paused ? (
              <Play size={12} fill="currentColor" />
            ) : (
              <Pause size={12} fill="currentColor" />
            )}
          </button>
        )}
      </div>
      <h1
        className="wordmark"
        data-paused={paused}
        data-preview={!!preview}
        aria-label="Lô Cồ"
      >
        <button
          type="button"
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") hold(true);
          }}
          onPointerLeave={() => hold(false)}
          onFocus={(e) => {
            if (e.target.matches(":focus-visible")) hold(true);
          }}
          onBlur={() => hold(false)}
          onClick={() => {
            choose((index + 1) % sequence.length);
            pause(true);
          }}
          aria-label={
            "Lô Cồ · " + regions[current].name + ". Nhấn để đổi phong cảnh."
          }
          title="Đổi phong cảnh trong chữ Lô Cồ"
        >
          {sequence.map((id) => (
            <span
              key={id}
              className={"letterScene " + id}
              data-visible={current === id}
              aria-hidden="true"
            >
              <span className="letterPhoto">Lô Cồ</span>
              {id === "vung-tau" ? (
                <span className="wordBeacon">
                  <img alt="" src="./hai-dang.webp" />
                  <i />
                </span>
              ) : (
                <img
                  alt=""
                  className="wordAccent"
                  src={id === "da-nang" ? "./da-nang.webp" : "./coffee-sprig.svg"}
                />
              )}
            </span>
          ))}
        </button>
      </h1>
    </>
  );
}
