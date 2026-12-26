import { useState } from "react";
import { regions, type Region } from "./region";

const sequence: Region[] = ["tay-nguyen", "da-nang", "vung-tau"];

export function Wordmark({ preview }: { preview?: Region }) {
  const [index, choose] = useState(0);
  const current = preview ?? sequence[index];
  return (
    <h1 className="wordmark" aria-label="Lô Cồ">
      <button
        type="button"
        onClick={() => choose((index + 1) % sequence.length)}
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
                src={id === "da-nang" ? "./da-nang.webp" : "./ca-phe.webp"}
              />
            )}
          </span>
        ))}
      </button>
    </h1>
  );
}
